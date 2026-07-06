import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  Platform
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useAlerts } from '../context/AlertsContext';
import { AppTheme } from '../core/theme/AppTheme';
import NotificationService from '../services/notificationService';
import { Ionicons } from '@expo/vector-icons';

export default function ElderHomeScreen({ navigation }) {
  const { currentUser } = useAuth();
  const {
    subscribeToActiveAlertsForElder,
    subscribeToDeviceStatus,
    triggerAppSos,
    simulateWatchSos,
    simulateFall,
    simulateBatteryLow,
    simulateDeviceDisconnected,
    simulateDeviceConnected
  } = useAlerts();

  const [activeAlerts, setActiveAlerts] = useState([]);
  const [deviceStatus, setDeviceStatus] = useState(null);
  const [isSimulating, setIsSimulating] = useState(false);

  useEffect(() => {
    if (!currentUser) return;

    // 1. Suscribirse a alertas activas del adulto mayor
    const unsubscribeAlerts = subscribeToActiveAlertsForElder(currentUser.uid, (alerts) => {
      setActiveAlerts(alerts);
    });

    // 2. Suscribirse al estado del dispositivo
    const unsubscribeDevice = subscribeToDeviceStatus(currentUser.uid, (device) => {
      setDeviceStatus(device);
    });

    return () => {
      unsubscribeAlerts();
      unsubscribeDevice();
    };
  }, [currentUser]);

  if (!currentUser) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={AppTheme.primaryColor} />
        <Text style={styles.loadingText}>Cargando datos...</Text>
      </View>
    );
  }

  const hasActiveAlert = activeAlerts.length > 0;

  const handleSimulateEvent = async (action, successMessage) => {
    setIsSimulating(true);
    try {
      await action();
      // Mostrar notificación local
      await NotificationService.showLocalNotification('Simulación Exitosa', successMessage);
    } catch (e) {
      console.log('Error en simulación:', e);
    } finally {
      setIsSimulating(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.appBar}>
        <Text style={styles.appBarTitle}>CareWatch - Adulto Mayor</Text>
        <View style={styles.appBarActions}>
          <TouchableOpacity
            style={styles.actionIcon}
            onPress={() => navigation.navigate('Linking')}
            tooltip="Ver código"
          >
            <Ionicons name="qr-code-outline" size={24} color={AppTheme.cardColor} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionIcon}
            onPress={() => navigation.navigate('Profile')}
            tooltip="Perfil"
          >
            <Ionicons name="person-circle-outline" size={26} color={AppTheme.cardColor} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Banner de Estado del Usuario */}
        <View
          style={[
            styles.banner,
            {
              backgroundColor: hasActiveAlert ? 'rgba(220, 38, 38, 0.08)' : 'rgba(22, 163, 74, 0.08)',
              borderColor: hasActiveAlert ? 'rgba(220, 38, 38, 0.3)' : 'rgba(22, 163, 74, 0.3)',
            },
          ]}
        >
          <View
            style={[
              styles.avatarBanner,
              { backgroundColor: hasActiveAlert ? AppTheme.errorColor : AppTheme.successColor },
            ]}
          >
            <Ionicons
              name={hasActiveAlert ? 'warning-outline' : 'checkmark-circle-outline'}
              size={24}
              color="#FFFFFF"
            />
          </View>
          <View style={styles.bannerTexts}>
            <Text style={styles.bannerTitle}>Hola, {currentUser.name}</Text>
            <Text
              style={[
                styles.bannerSubtitle,
                { color: hasActiveAlert ? AppTheme.errorColor : AppTheme.successColor },
              ]}
            >
              {hasActiveAlert ? 'ALERTA ACTIVA: Se ha enviado ayuda.' : 'Sistema Activo • Estás protegido'}
            </Text>
          </View>
        </View>

        {/* Gran Botón SOS */}
        <View style={styles.sosContainer}>
          <View style={styles.sosPulseOuter}>
            <View style={styles.sosPulseInner}>
              <TouchableOpacity
                disabled={isSimulating}
                onPress={() =>
                  handleSimulateEvent(
                    () => triggerAppSos(currentUser.uid, currentUser.name),
                    '¡SOS Enviado! Un familiar ha sido notificado.'
                  )
                }
                style={styles.sosButton}
              >
                <Ionicons name="volume-medium-outline" size={40} color="#FFFFFF" />
                <Text style={styles.sosText}>SOS</Text>
                <Text style={styles.sosSubtext}>Necesito Ayuda</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Sección de Estado del Dispositivo */}
        <View style={styles.deviceSection}>
          {!deviceStatus ? (
            <View style={styles.deviceCard}>
              <Ionicons name="watch-outline" size={36} color={AppTheme.textMuted} />
              <View style={styles.deviceInfo}>
                <Text style={styles.deviceTitle}>Sin reloj conectado</Text>
                <Text style={styles.deviceSub}>Usa el panel inferior para simular uno.</Text>
              </View>
            </View>
          ) : (
            <View style={styles.deviceCard}>
              <Ionicons
                name={deviceStatus.connection_status === 'connected' ? 'watch' : 'watch-outline'}
                size={36}
                color={deviceStatus.connection_status === 'connected' ? AppTheme.secondaryColor : AppTheme.textMuted}
              />
              <View style={styles.deviceInfo}>
                <Text style={styles.deviceTitle}>Mi Reloj Inteligente</Text>
                <Text
                  style={[
                    styles.deviceStatusText,
                    {
                      color:
                        deviceStatus.connection_status === 'connected'
                          ? AppTheme.secondaryColor
                          : AppTheme.errorColor,
                    },
                  ]}
                >
                  {deviceStatus.connection_status === 'connected'
                    ? `Conectado • Batería: ${deviceStatus.battery_level}%`
                    : 'Desconectado'}
                </Text>
              </View>
              {deviceStatus.connection_status === 'connected' && (
                <Ionicons
                  name={deviceStatus.battery_level > 20 ? 'battery-charging' : 'battery-dead'}
                  size={28}
                  color={deviceStatus.battery_level > 20 ? AppTheme.successColor : AppTheme.errorColor}
                />
              )}
            </View>
          )}
        </View>

        {/* Panel de Simulación BLE */}
        <View style={styles.simulationSection}>
          <Text style={styles.simulationHeader}>Herramientas de Simulación BLE (MVP)</Text>
          <View style={styles.simCard}>
            {/* Simular Caída */}
            <TouchableOpacity
              disabled={isSimulating}
              onPress={() =>
                handleSimulateEvent(
                  () => simulateFall(currentUser.uid, currentUser.name),
                  'Simulación: Caída detectada. Enviando alerta...'
                )
              }
              style={[styles.simButton, { backgroundColor: AppTheme.accentColor }]}
            >
              <Ionicons name="body-outline" size={20} color="#FFFFFF" style={styles.simIcon} />
              <Text style={styles.simBtnText}>Simular Caída del Reloj</Text>
            </TouchableOpacity>

            {/* Simular SOS Reloj */}
            <TouchableOpacity
              disabled={isSimulating}
              onPress={() =>
                handleSimulateEvent(
                  () => simulateWatchSos(currentUser.uid, currentUser.name),
                  'Simulación: Botón SOS físico del reloj presionado.'
                )
              }
              style={[styles.simButton, { backgroundColor: AppTheme.errorColor }]}
            >
              <Ionicons name="radio-outline" size={20} color="#FFFFFF" style={styles.simIcon} />
              <Text style={styles.simBtnText}>Simular Botón SOS del Reloj</Text>
            </TouchableOpacity>

            {/* Simular Batería Baja */}
            <TouchableOpacity
              disabled={isSimulating}
              onPress={() =>
                handleSimulateEvent(
                  () => simulateBatteryLow(currentUser.uid, currentUser.name),
                  'Simulación: Batería baja en el reloj.'
                )
              }
              style={[styles.simButton, { backgroundColor: AppTheme.warningColor }]}
            >
              <Ionicons name="battery-dead-outline" size={20} color="#FFFFFF" style={styles.simIcon} />
              <Text style={styles.simBtnText}>Simular Batería Baja (12%)</Text>
            </TouchableOpacity>

            <View style={styles.simRow}>
              {/* Desconectar */}
              <TouchableOpacity
                disabled={isSimulating}
                onPress={() =>
                  handleSimulateEvent(
                    () => simulateDeviceDisconnected(currentUser.uid, currentUser.name),
                    'Simulación: Reloj desconectado.'
                  )
                }
                style={[styles.simHalfBtn, { backgroundColor: AppTheme.textMuted }]}
              >
                <Ionicons name="wifi-outline" size={20} color="#FFFFFF" style={styles.simIcon} />
                <Text style={styles.simBtnText}>Desconectar</Text>
              </TouchableOpacity>

              {/* Conectar */}
              <TouchableOpacity
                disabled={isSimulating}
                onPress={() =>
                  handleSimulateEvent(
                    () => simulateDeviceConnected(currentUser.uid),
                    'Simulación: Reloj conectado nuevamente.'
                  )
                }
                style={[styles.simHalfBtn, { backgroundColor: AppTheme.secondaryColor }]}
              >
                <Ionicons name="refresh" size={20} color="#FFFFFF" style={styles.simIcon} />
                <Text style={styles.simBtnText}>Conectar Reloj</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AppTheme.backgroundColor,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: AppTheme.backgroundColor,
  },
  loadingText: {
    fontSize: 16,
    color: AppTheme.textDark,
    marginTop: 10,
  },
  appBar: {
    height: Platform.OS === 'ios' ? 64 : 56,
    backgroundColor: AppTheme.primaryColor,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  appBarTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  appBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionIcon: {
    padding: 6,
  },
  scrollContainer: {
    padding: 16,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 20,
    padding: 16,
    marginBottom: 24,
  },
  avatarBanner: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTexts: {
    marginLeft: 14,
    flex: 1,
  },
  bannerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: AppTheme.textDark,
  },
  bannerSubtitle: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  sosContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
  },
  sosPulseOuter: {
    width: 230,
    height: 230,
    borderRadius: 115,
    backgroundColor: 'rgba(220, 38, 38, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosPulseInner: {
    width: 194,
    height: 194,
    borderRadius: 97,
    backgroundColor: 'rgba(220, 38, 38, 0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosButton: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: AppTheme.errorColor,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: AppTheme.errorColor,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 5,
  },
  sosText: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 4,
  },
  sosSubtext: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '600',
    marginTop: 2,
  },
  deviceSection: {
    marginBottom: 28,
  },
  deviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AppTheme.cardColor,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  deviceInfo: {
    flex: 1,
    marginLeft: 16,
  },
  deviceTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: AppTheme.textDark,
  },
  deviceSub: {
    fontSize: 13,
    color: AppTheme.textMuted,
    marginTop: 2,
  },
  deviceStatusText: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  simulationSection: {
    marginBottom: 20,
  },
  simulationHeader: {
    fontSize: 16,
    fontWeight: 'bold',
    color: AppTheme.textMuted,
    marginBottom: 12,
    paddingLeft: 4,
  },
  simCard: {
    backgroundColor: '#F1F5F9',
    borderRadius: 20,
    padding: 16,
    gap: 12,
  },
  simButton: {
    flexDirection: 'row',
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 1,
  },
  simHalfBtn: {
    flex: 1,
    flexDirection: 'row',
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 1,
  },
  simRow: {
    flexDirection: 'row',
    gap: 12,
  },
  simIcon: {
    marginRight: 8,
  },
  simBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
});
