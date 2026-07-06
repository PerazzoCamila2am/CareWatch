import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AlertsProvider } from './src/context/AlertsContext';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { RelationshipProvider } from './src/context/RelationshipContext';
import NotificationService from './src/services/notificationService';

// Pantallas de la aplicación
import AlertDetailScreen from './src/screens/AlertDetailScreen';
import CaregiverHomeScreen from './src/screens/CaregiverHomeScreen';
import ElderHomeScreen from './src/screens/ElderHomeScreen';
import LinkingScreen from './src/screens/LinkingScreen';
import LoginScreen from './src/screens/LoginScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import RoleSelectionScreen from './src/screens/RoleSelectionScreen';
import SplashScreen from './src/screens/SplashScreen';

const Stack = createStackNavigator();

function NavigationStack() {
  const { currentUser, isLoading } = useAuth();

  useEffect(() => {
    // Inicializar el canal de notificaciones locales para alertas de emergencia
    NotificationService.initialize();
  }, []);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {isLoading ? (
        // Cargador inicial o pantalla Splash
        <Stack.Screen name="Splash" component={SplashScreen} />
      ) : currentUser ? (
        // Rutas protegidas para usuarios autenticados
        <>
          {currentUser.role === 'elder' ? (
            <Stack.Screen name="ElderHome" component={ElderHomeScreen} />
          ) : (
            <Stack.Screen name="CaregiverHome" component={CaregiverHomeScreen} />
          )}
          <Stack.Screen name="Linking" component={LinkingScreen} />
          <Stack.Screen name="AlertDetail" component={AlertDetailScreen} />
          <Stack.Screen name="Profile" component={ProfileScreen} />
        </>
      ) : (
        // Rutas públicas de registro y login
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="RoleSelection" component={RoleSelectionScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <RelationshipProvider>
        <AlertsProvider>
          <NavigationContainer>
            <NavigationStack />
            <StatusBar style="light" />
          </NavigationContainer>
        </AlertsProvider>
      </RelationshipProvider>
    </AuthProvider>
  );
}
