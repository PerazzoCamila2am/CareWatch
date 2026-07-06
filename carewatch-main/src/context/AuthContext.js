import React, { createContext, useState, useEffect, useContext } from 'react';
import { supabase } from '../services/supabase';
import { AppConstants } from '../core/constants/AppConstants';

const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState(null);

  useEffect(() => {
    // 1. Recuperar sesión al iniciar la app
    recoverSession();

    // 2. Escuchar cambios de estado en la sesión de Supabase
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        await fetchAndSetUser(session.user.id);
      } else {
        setCurrentUser(null);
      }
      setIsLoading(false);
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, []);

  const clearError = () => {
    setErrorMessage(null);
  };

  // Recuperar sesión persistente de Supabase
  const recoverSession = async () => {
    setIsLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        await fetchAndSetUser(session.user.id);
      }
    } catch (e) {
      console.log('Error al recuperar sesión de Supabase:', e);
    } finally {
      setIsLoading(false);
    }
  };

  // Buscar el usuario detallado en la tabla de perfiles públicos
  const fetchAndSetUser = async (id) => {
    try {
      // Usamos maybeSingle en vez de single para evitar lanzar errores si no existe la fila
      const { data, error } = await supabase
        .from(AppConstants.tableUsers)
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (error) {
        console.log('Error al consultar perfil en public.users:', error);
      }

      if (data) {
        setCurrentUser({
          uid: id,
          name: data.name,
          email: data.email,
          phone: data.phone,
          role: data.role,
          fcmToken: data.fcm_token,
          createdAt: new Date(data.created_at),
          updatedAt: new Date(data.updated_at),
        });
      } else {
        // Fallback defensivo en caso de que no exista la fila en public.users (por falla del trigger o RLS en signUp)
        console.log('Perfil no encontrado en public.users. Intentando recrear de forma defensiva...');
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user && session.user.id === id) {
          const metadata = session.user.user_metadata || {};
          const fallbackName = metadata.name || 'Usuario';
          const fallbackRole = metadata.role || AppConstants.roleElder;
          const fallbackPhone = metadata.phone || null;

          console.log('Insertando perfil en public.users de forma reactiva:', {
            id, name: fallbackName, email: session.user.email, role: fallbackRole
          });

          const { data: insertedData, error: insertError } = await supabase
            .from(AppConstants.tableUsers)
            .insert({
              id: id,
              name: fallbackName,
              email: session.user.email,
              role: fallbackRole,
              phone: fallbackPhone,
            })
            .select()
            .maybeSingle();

          if (insertError) {
            console.error('Error al insertar perfil defensivo en fetchAndSetUser:', insertError);
          } else if (insertedData) {
            console.log('Perfil defensivo creado con éxito en public.users:', insertedData);
            setCurrentUser({
              uid: id,
              name: insertedData.name,
              email: insertedData.email,
              phone: insertedData.phone,
              role: insertedData.role,
              fcmToken: insertedData.fcm_token,
              createdAt: new Date(insertedData.created_at),
              updatedAt: new Date(insertedData.updated_at),
            });
          }
        } else {
          console.log('No se pudo recrear el perfil: sin sesión activa o el ID no coincide.');
        }
      }
    } catch (e) {
      console.log('Error al mapear usuario de Supabase:', e);
    }
  };

  // Iniciar sesión
  const signIn = async (email, password) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password.trim(),
      });

      if (error) throw error;

      if (data.user) {
        await fetchAndSetUser(data.user.id);
        setIsLoading(false);
        return true;
      }
    } catch (e) {
      setErrorMessage(parseAuthException(e));
    } finally {
      setIsLoading(false);
    }
    return false;
  };

  // Registrar nuevo usuario
  const signUp = async ({ email, password, name, role, phone }) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: password.trim(),
        options: {
          data: {
            name: name.trim(),
            role: role,
            phone: phone?.trim(),
          },
        },
      });

      if (error) throw error;

      if (data.user) {
        // Fallback defensivo: Insertar directamente en public.users si el trigger no está activo.
        // Nota: Si el registro requiere confirmación de email, esta petición fallará por RLS (ya que aún no hay sesión activa).
        // En ese caso, la inserción se pospone hasta el primer inicio de sesión en fetchAndSetUser.
        try {
          const { error: dbErr } = await supabase.from(AppConstants.tableUsers).insert({
            id: data.user.id,
            name: name.trim(),
            email: email.trim(),
            role: role,
            phone: phone?.trim() || null,
          });
          if (dbErr) {
            console.log('Error en inserción fallback en signUp (esperado si requiere verificación por email):', dbErr);
          } else {
            console.log('Perfil creado exitosamente en public.users durante el registro.');
          }
        } catch (dbErr) {
          console.log('Excepción en inserción fallback durante signUp:', dbErr);
        }

        await fetchAndSetUser(data.user.id);
        setIsLoading(false);
        return true;
      }
    } catch (e) {
      setErrorMessage(parseAuthException(e));
    } finally {
      setIsLoading(false);
    }
    return false;
  };

  // Cerrar sesión
  const signOut = async () => {
    setIsLoading(true);
    try {
      await supabase.auth.signOut();
      setCurrentUser(null);
    } catch (e) {
      console.log('Error al cerrar sesión:', e);
    } finally {
      setIsLoading(false);
    }
  };

  // Simulación de actualización de token FCM en Supabase
  const updateFcmToken = async (token) => {
    if (!currentUser || !token) return;
    try {
      const { error } = await supabase
        .from(AppConstants.tableUsers)
        .update({ fcm_token: token, updated_at: new Date().toISOString() })
        .eq('id', currentUser.uid);

      if (!error) {
        setCurrentUser(prev => prev ? { ...prev, fcmToken: token, updatedAt: new Date() } : null);
      }
    } catch (e) {
      console.log('Error al actualizar token FCM en Supabase:', e);
    }
  };

  // Parsear errores de Auth de Supabase al español
  const parseAuthException = (e) => {
    const message = e.message?.toLowerCase() || '';
    if (message.includes('invalid login credentials')) {
      return 'Correo o contraseña incorrectos.';
    } else if (message.includes('email already registered') || message.includes('user already exists')) {
      return 'Este correo electrónico ya está registrado.';
    } else if (message.includes('password should be')) {
      return 'La contraseña debe tener al menos 6 caracteres.';
    } else if (message.includes('invalid email')) {
      return 'El formato del correo electrónico no es válido.';
    } else if (message.includes('email not confirmed')) {
      return 'Por favor confirma tu dirección de correo electrónico.';
    }
    return e.message || 'Ocurrió un error de autenticación.';
  };

  return (
    <AuthContext.Provider value={{
      currentUser,
      isLoading,
      errorMessage,
      signIn,
      signUp,
      signOut,
      clearError,
      updateFcmToken
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
