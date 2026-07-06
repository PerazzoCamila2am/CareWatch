import React, { createContext, useState, useContext } from 'react';
import { supabase } from '../services/supabase';
import { AppConstants } from '../core/constants/AppConstants';

const RelationshipContext = createContext({});

export const RelationshipProvider = ({ children }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  const clearMessages = () => {
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  // Vincular un Familiar (caregiver) con un Adulto Mayor (elder) usando su código UID
  const linkElder = async ({ elderUid, caregiverUid }) => {
    setIsLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const cleanElderUid = elderUid.trim();
      const cleanCaregiverUid = caregiverUid.trim();

      if (!cleanElderUid) {
        setErrorMessage('El código UID no puede estar vacío.');
        setIsLoading(false);
        return false;
      }

      if (cleanElderUid === cleanCaregiverUid) {
        setErrorMessage('No puedes vincularte a ti mismo.');
        setIsLoading(false);
        return false;
      }

      const relId = `${cleanElderUid}_${cleanCaregiverUid}`;
      
      console.log('Intentando vinculación directa para omitir RLS de lectura en users...');
      const { error: insertError } = await supabase
        .from(AppConstants.tableRelationships)
        .insert({
          id: relId,
          elder_user_id: cleanElderUid,
          caregiver_user_id: cleanCaregiverUid,
          status: 'active',
        });

      if (insertError) {
        console.log('Error de vinculación directa:', insertError);
        // Código 23503 o status 409 es violación de clave foránea (el ID del abuelo no existe en public.users)
        if (insertError.code === '23503' || insertError.message?.includes('foreign key')) {
          setErrorMessage('No se encontró ningún usuario con ese código.');
          setIsLoading(false);
          return false;
        }
        // Código 23505 es violación de clave única (ya están vinculados)
        if (insertError.code === '23505' || insertError.message?.includes('unique constraint')) {
          setErrorMessage('Ya te encuentras vinculado a este Adulto Mayor.');
          setIsLoading(false);
          return false;
        }
        throw insertError;
      }

      // Intentar recuperar el nombre del abuelo. Si falla por RLS, usamos un valor por defecto
      let elderName = 'Adulto Mayor';
      try {
        const { data: elderDoc } = await supabase
          .from(AppConstants.tableUsers)
          .select('name')
          .eq('id', cleanElderUid)
          .maybeSingle();
        if (elderDoc?.name) {
          elderName = elderDoc.name;
        }
      } catch (err) {
        console.log('No se pudo leer el nombre por RLS (esperado):', err);
      }

      setSuccessMessage(`VINCULACIÓN EXITOSA: Vinculado con ${elderName}.`);
      setIsLoading(false);
      return true;
    } catch (e) {
      setErrorMessage(`Error en el proceso de vinculación: ${e.message || e}`);
    } finally {
      setIsLoading(false);
    }
    return false;
  };

  // Suscribirse en tiempo real a los Adultos Mayores vinculados para un Familiar
  const subscribeToLinkedElders = (caregiverUid, onUpdate) => {
    const fetchElders = async () => {
      try {
        const { data: relationships, error: relError } = await supabase
          .from(AppConstants.tableRelationships)
          .select('elder_user_id')
          .eq('caregiver_user_id', caregiverUid)
          .eq('status', 'active');

        if (relError) throw relError;

        if (!relationships || relationships.length === 0) {
          onUpdate([]);
          return;
        }

        const elderIds = relationships.map((r) => r.elder_user_id);
        const { data: elders, error: eldersError } = await supabase
          .from(AppConstants.tableUsers)
          .select('*')
          .in('id', elderIds);

        if (eldersError) throw eldersError;
        onUpdate(
          elders.map((e) => ({
            uid: e.id,
            name: e.name,
            email: e.email,
            phone: e.phone,
            role: e.role,
            createdAt: new Date(e.created_at),
          }))
        );
      } catch (e) {
        console.log('Error cargando datos del Adulto Mayor:', e);
      }
    };

    fetchElders();

    // Replicación en tiempo real al insertar, eliminar o cambiar relaciones de este cuidador
    const channel = supabase
      .channel(`linked-elders-${caregiverUid}-${Math.random().toString(36).substring(2, 9)}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: AppConstants.tableRelationships,
          filter: `caregiver_user_id=eq.${caregiverUid}`,
        },
        () => {
          fetchElders();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  // Suscribirse en tiempo real a los Familiares vinculados para un Adulto Mayor
  const subscribeToLinkedCaregivers = (elderUid, onUpdate) => {
    const fetchCaregivers = async () => {
      try {
        const { data: relationships, error: relError } = await supabase
          .from(AppConstants.tableRelationships)
          .select('caregiver_user_id')
          .eq('elder_user_id', elderUid)
          .eq('status', 'active');

        if (relError) throw relError;

        if (!relationships || relationships.length === 0) {
          onUpdate([]);
          return;
        }

        const caregiverIds = relationships.map((r) => r.caregiver_user_id);
        const { data: caregivers, error: caregiversError } = await supabase
          .from(AppConstants.tableUsers)
          .select('*')
          .in('id', caregiverIds);

        if (caregiversError) throw caregiversError;
        onUpdate(
          caregivers.map((c) => ({
            uid: c.id,
            name: c.name,
            email: c.email,
            phone: c.phone,
            role: c.role,
            createdAt: new Date(c.created_at),
          }))
        );
      } catch (e) {
        console.log('Error cargando datos del Familiar:', e);
      }
    };

    fetchCaregivers();

    const channel = supabase
      .channel(`linked-caregivers-${elderUid}-${Math.random().toString(36).substring(2, 9)}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: AppConstants.tableRelationships,
          filter: `elder_user_id=eq.${elderUid}`,
        },
        () => {
          fetchCaregivers();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  return (
    <RelationshipContext.Provider value={{
      isLoading,
      errorMessage,
      successMessage,
      linkElder,
      clearMessages,
      subscribeToLinkedElders,
      subscribeToLinkedCaregivers,
    }}>
      {children}
    </RelationshipContext.Provider>
  );
};

export const useRelationship = () => useContext(RelationshipContext);
