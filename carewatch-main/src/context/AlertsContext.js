import React, { createContext, useState, useContext } from 'react';
import { supabase } from '../services/supabase';
import { AppConstants } from '../core/constants/AppConstants';
import WearableSimulator from '../services/wearableSimulator';

const AlertsContext = createContext({});

export const AlertsProvider = ({ children }) => {
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [actionError, setActionError] = useState(null);

  // Acción: Marcar alerta como atendida/recibida por el familiar
  const acknowledgeAlert = async (alertId, caregiverName) => {
    setIsActionLoading(true);
    setActionError(null);

    try {
      const { error } = await supabase
        .from(AppConstants.tableAlerts)
        .update({
          status: AppConstants.alertStatusAcknowledged,
          acknowledged_at: new Date().toISOString(),
          acknowledged_by: caregiverName,
        })
        .eq('id', alertId);

      if (error) throw error;
      return true;
    } catch (e) {
      setActionError(`Error al atender alerta en Supabase: ${e.message || e}`);
    } finally {
      setIsActionLoading(false);
    }
    return false;
  };

  // Acción: Marcar alerta como resuelta
  const resolveAlert = async (alertId, caregiverName) => {
    setIsActionLoading(true);
    setActionError(null);

    try {
      const { error } = await supabase
        .from(AppConstants.tableAlerts)
        .update({
          status: AppConstants.alertStatusResolved,
          resolved_at: new Date().toISOString(),
          resolved_by: caregiverName,
        })
        .eq('id', alertId);

      if (error) throw error;
      return true;
    } catch (e) {
      setActionError(`Error al resolver alerta en Supabase: ${e.message || e}`);
    } finally {
      setIsActionLoading(false);
    }
    return false;
  };

  // --- Suscripciones en tiempo real ---

  // Suscribirse a alertas activas para el Cuidador (active y acknowledged)
  const subscribeToActiveAlertsForCaregiver = (caregiverUid, onUpdate) => {
    const fetchAlerts = async () => {
      try {
        // En Postgres de Supabase notified_users es un array de texto.
        // El filtro contains (cs) comprueba si el array contiene el caregiverUid.
        const { data, error } = await supabase
          .from(AppConstants.tableAlerts)
          .select('*')
          .contains('notified_users', [caregiverUid])
          .in('status', [AppConstants.alertStatusActive, AppConstants.alertStatusAcknowledged]);

        if (error) throw error;

        // Ordenar de forma descendente por fecha de creación
        const sorted = (data || []).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        onUpdate(sorted);
      } catch (e) {
        console.log('Error cargando alertas activas del cuidador:', e);
      }
    };

    fetchAlerts();

    // Replicación en tiempo real al insertar o actualizar cualquier alerta en el sistema
    const channel = supabase
      .channel(`active-alerts-${caregiverUid}-${Math.random().toString(36).substring(2, 9)}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: AppConstants.tableAlerts },
        () => {
          fetchAlerts();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  // Suscribirse al historial de alertas resueltas para el Cuidador (resolved)
  const subscribeToResolvedAlertsForCaregiver = (caregiverUid, onUpdate) => {
    const fetchAlerts = async () => {
      try {
        const { data, error } = await supabase
          .from(AppConstants.tableAlerts)
          .select('*')
          .contains('notified_users', [caregiverUid])
          .eq('status', AppConstants.alertStatusResolved);

        if (error) throw error;

        const sorted = (data || []).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        onUpdate(sorted);
      } catch (e) {
        console.log('Error cargando historial de alertas del cuidador:', e);
      }
    };

    fetchAlerts();

    const channel = supabase
      .channel(`resolved-alerts-${caregiverUid}-${Math.random().toString(36).substring(2, 9)}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: AppConstants.tableAlerts },
        () => {
          fetchAlerts();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  // Suscribirse a alertas activas del propio adulto mayor
  const subscribeToActiveAlertsForElder = (elderUid, onUpdate) => {
    const fetchAlerts = async () => {
      try {
        const { data, error } = await supabase
          .from(AppConstants.tableAlerts)
          .select('*')
          .eq('elder_user_id', elderUid)
          .in('status', [AppConstants.alertStatusActive, AppConstants.alertStatusAcknowledged]);

        if (error) throw error;

        const sorted = (data || []).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        onUpdate(sorted);
      } catch (e) {
        console.log('Error cargando alertas activas del adulto mayor:', e);
      }
    };

    fetchAlerts();

    const channel = supabase
      .channel(`elder-active-alerts-${elderUid}-${Math.random().toString(36).substring(2, 9)}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: AppConstants.tableAlerts,
          filter: `elder_user_id=eq.${elderUid}`,
        },
        () => {
          fetchAlerts();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  // Suscribirse al estado del reloj inteligente del adulto mayor
  const subscribeToDeviceStatus = (elderUid, onUpdate) => {
    const fetchDevice = async () => {
      try {
        const { data, error } = await supabase
          .from(AppConstants.tableDevices)
          .select('*')
          .eq('id', elderUid)
          .maybeSingle();

        if (error) throw error;
        onUpdate(data || null);
      } catch (e) {
        console.log('Error cargando estado del dispositivo:', e);
      }
    };

    fetchDevice();

    const channel = supabase
      .channel(`device-status-${elderUid}-${Math.random().toString(36).substring(2, 9)}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: AppConstants.tableDevices,
          filter: `id=eq.${elderUid}`,
        },
        () => {
          fetchDevice();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  // --- Disparadores de Simulación ---

  const triggerAppSos = async (elderUserId, elderName) => {
    await WearableSimulator.triggerAppSos(elderUserId, elderName);
  };

  const simulateWatchSos = async (elderUserId, elderName) => {
    await WearableSimulator.simulateWatchSos(elderUserId, elderName);
  };

  const simulateFall = async (elderUserId, elderName) => {
    await WearableSimulator.simulateFallDetected(elderUserId, elderName);
  };

  const simulateBatteryLow = async (elderUserId, elderName) => {
    await WearableSimulator.simulateBatteryLow(elderUserId, elderName);
  };

  const simulateDeviceDisconnected = async (elderUserId, elderName) => {
    await WearableSimulator.simulateDeviceDisconnected(elderUserId, elderName);
  };

  const simulateDeviceConnected = async (elderUserId) => {
    await WearableSimulator.simulateDeviceConnected(elderUserId);
  };

  return (
    <AlertsContext.Provider value={{
      isActionLoading,
      actionError,
      acknowledgeAlert,
      resolveAlert,
      subscribeToActiveAlertsForCaregiver,
      subscribeToResolvedAlertsForCaregiver,
      subscribeToActiveAlertsForElder,
      subscribeToDeviceStatus,
      triggerAppSos,
      simulateWatchSos,
      simulateFall,
      simulateBatteryLow,
      simulateDeviceDisconnected,
      simulateDeviceConnected,
    }}>
      {children}
    </AlertsContext.Provider>
  );
};

export const useAlerts = () => useContext(AlertsContext);
