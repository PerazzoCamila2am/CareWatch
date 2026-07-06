import { supabase } from './supabase';
import { AppConstants } from '../core/constants/AppConstants';

class WearableSimulator {
  // Buscar los cuidadores vinculados a un adulto mayor en Supabase
  static async _getNotifiedCaregivers(elderUserId) {
    try {
      const { data, error } = await supabase
        .from(AppConstants.tableRelationships)
        .select('caregiver_user_id')
        .eq('elder_user_id', elderUserId)
        .eq('status', 'active');

      if (error) throw error;
      return data.map(row => row.caregiver_user_id);
    } catch (e) {
      console.log('Error obteniendo cuidadores vinculados desde Supabase:', e);
      return [];
    }
  }

  // Crear una alerta e incrementar el estado del dispositivo
  static async _createAlert({ elderUserId, type, message, location }) {
    try {
      // 1. Buscar cuidadores vinculados
      const caregivers = await this._getNotifiedCaregivers(elderUserId);

      // 2. Insertar alerta en Supabase (la base de datos autogenera el uuid y created_at)
      const { error } = await supabase
        .from(AppConstants.tableAlerts)
        .insert({
          elder_user_id: elderUserId,
          type: type,
          status: AppConstants.alertStatusActive,
          message: message,
          lat: location?.lat ?? AppConstants.defaultLat,
          lng: location?.lng ?? AppConstants.defaultLng,
          notified_users: caregivers,
        });

      if (error) throw error;

      // 3. Actualizar el estado del dispositivo
      await this._updateDeviceStatus({
        elderUserId,
        batteryLevel: type === AppConstants.alertTypeBattery ? 12 : null,
        connectionStatus: type === AppConstants.alertTypeDisconnected ? 'disconnected' : 'connected',
      });
    } catch (e) {
      console.log(`Error al crear alerta simulada en Supabase (${type}):`, e);
      throw e;
    }
  }

  // Actualizar o insertar el estado del reloj de forma interna con upsert
  static async _updateDeviceStatus({ elderUserId, batteryLevel, connectionStatus }) {
    try {
      let currentBattery = batteryLevel ?? 85;
      let currentStatus = connectionStatus ?? 'connected';

      // Obtener el estado previo para conservar batería si no se está actualizando explícitamente
      if (batteryLevel === null || connectionStatus === null) {
        try {
          const { data, error } = await supabase
            .from(AppConstants.tableDevices)
            .select('battery_level, connection_status')
            .eq('id', elderUserId)
            .maybeSingle();

          if (data && !error) {
            if (batteryLevel === null) currentBattery = data.battery_level;
            if (connectionStatus === null) currentStatus = data.connection_status;
          }
        } catch (e) {
          console.log('No se pudo leer estado previo del dispositivo, usando defaults.');
        }
      }

      const { error } = await supabase
        .from(AppConstants.tableDevices)
        .upsert({
          id: elderUserId,
          device_name: 'Reloj Inteligente CareWatch v1 (Simulado)',
          device_ble_id: 'BLE:AA:BB:CC:DD:EE:FF',
          battery_level: currentBattery,
          connection_status: currentStatus,
          last_seen_at: new Date().toISOString(),
        });

      if (error) throw error;
    } catch (e) {
      console.log('Error al hacer upsert del dispositivo:', e);
    }
  }

  // Simular botón SOS manual en la App
  static async triggerAppSos(elderUserId, elderName) {
    await this._createAlert({
      elderUserId,
      type: AppConstants.alertTypeSos,
      message: `${elderName} pidió ayuda urgente desde la aplicación.`,
    });
  }

  // Simular SOS físico del Reloj
  static async simulateSosButton(elderUserId, elderName) {
    await this._createAlert({
      elderUserId,
      type: AppConstants.alertTypeWatchSos,
      message: `${elderName} presionó el botón SOS físico del reloj.`,
    });
  }

  // Alias para mantener compatibilidad
  static async simulateWatchSos(elderUserId, elderName) {
    await this.simulateSosButton(elderUserId, elderName);
  }

  // Simular caída detectada
  static async simulateFallDetected(elderUserId, elderName) {
    await this._createAlert({
      elderUserId,
      type: AppConstants.alertTypeFall,
      message: `Se detectó una posible caída de ${elderName}.`,
    });
  }

  // Simular batería baja
  static async simulateBatteryLow(elderUserId, elderName) {
    await this._createAlert({
      elderUserId,
      type: AppConstants.alertTypeBattery,
      message: `El reloj inteligente de ${elderName} tiene batería muy baja (12%).`,
    });
  }

  // Simular desconexión del reloj
  static async simulateDeviceDisconnected(elderUserId, elderName) {
    await this._createAlert({
      elderUserId,
      type: AppConstants.alertTypeDisconnected,
      message: `Se perdió la conexión con el dispositivo de ${elderName}.`,
    });
  }

  // Simular conexión del reloj (este actualiza el estado del dispositivo únicamente)
  static async simulateDeviceConnected(elderUserId) {
    await this._updateDeviceStatus({
      elderUserId,
      batteryLevel: 98,
      connectionStatus: 'connected',
    });
  }
}

export default WearableSimulator;
