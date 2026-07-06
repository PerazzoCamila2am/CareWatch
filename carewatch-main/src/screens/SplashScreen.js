import React, { useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator, Text } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { AppTheme } from '../core/theme/AppTheme';
import { AppConstants } from '../core/constants/AppConstants';
import { Ionicons } from '@expo/vector-icons';

export default function SplashScreen({ navigation }) {
  const { currentUser, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      if (currentUser) {
        if (currentUser.role === AppConstants.roleElder) {
          navigation.replace('ElderHome');
        } else {
          navigation.replace('CaregiverHome');
        }
      } else {
        navigation.replace('Login');
      }
    }
  }, [currentUser, isLoading]);

  return (
    <View style={styles.container}>
      <Ionicons name="shield-half-sharp" size={100} color={AppTheme.cardColor} />
      <Text style={styles.title}>CareWatch</Text>
      <Text style={styles.subtitle}>Monitoreo y Cuidado en Tiempo Real</Text>
      <ActivityIndicator size="large" color={AppTheme.cardColor} style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppTheme.primaryColor,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: AppTheme.cardColor,
    marginTop: 20,
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 8,
  },
  loader: {
    marginTop: 40,
  },
});
