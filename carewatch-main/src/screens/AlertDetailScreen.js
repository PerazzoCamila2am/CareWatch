import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Platform
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useAlerts } from '../context/AlertsContext';
import { AppTheme } from '../core/theme/AppTheme';
import { AppConstants } from '../core/constants/AppConstants';
import * as Linking from 'expo-linking';
import { Ionicons } from '@expo/vector-icons';

export default function AlertDetailScreen({ route, navigation }) {
  const { alert, elderName, elderPhone } = route.params;
  const { currentUser } = useAuth();
  const { acknowledgeAlert, resolveAlert } = useAlerts();

  const caregiverName = currentUser?.name || 'Familiar';

  let iconName = 'warning-outline';
  let alertColor = AppTheme.primaryColor;
  let typeLabel = 'Alerta';

  switch (alert.type) {
    case AppConstants.alertTypeSos:
      iconName = 'volume-high';
      alertColor = AppTheme.errorColor;
      typeLabel = 'SOS App';
      break;
    case AppConstants.alertTypeWatchSos:
      iconName = 'watch';
      alertColor = AppTheme.errorColor;
      typeLabel = 'SOS Reloj';
      break;
    case AppConstants.alertTypeFall:
      iconName = 'body';
      alertColor = AppTheme.accentColor;
      typeLabel = 'Caída';
      break;
    case AppConstants.alertTypeBattery:
      iconName = 'battery-dead';
      alertColor = AppTheme.warningColor;
      typeLabel = 'Batería Baja';
      break;
    case AppConstants.alertTypeDisconnected:
      iconName = 'wifi-outline';
      alertColor = '#475569';
      typeLabel = 'Desconexión';
      break;
  }

  const lat = alert.lat ?? AppConstants.defaultLat;
  const lng = alert.lng ?? AppConstants.defaultLng;

  const handleCall = () => {
    if (elderPhone) {
      Linking.openURL(`tel:${elderPhone}`);
    }
  };

  const handleOpenMap = () => {
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`);
  };

  const handleAcknowledge = async () => {
    const success = await acknowledgeAlert(alert.id, caregiverName);
    if (success) {
      navigation.goBack();
    }
  };

  const handleResolve = async () => {
    const success = await resolveAlert(alert.id, caregiverName);
    if (success) {
      navigation.goBack();
    }
  };

  const formatFullDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={AppTheme.textDark} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Detalle de Alerta</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Encabezado Alerta */}
        <View style={styles.alertHeader}>
          <View style={[styles.alertIconWrapper, { backgroundColor: alertColor + '15' }]}>
            <Ionicons name={iconName} size={36} color={alertColor} />
          </View>
          <View style={styles.alertHeaderInfo}>
            <Text style={[styles.alertTypeTag, { color: alertColor }]}>{typeLabel.toUpperCase()}</Text>
            <Text style={styles.alertElderName}>{elderName}</Text>
          </View>
        </View>

        {/* Mensaje de Alerta */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionCardLabel}>Mensaje de Alerta</Text>
          <Text style={styles.sectionCardContent}>{alert.message}</Text>
        </View>

        {/* Contacto de Emergencia */}
        <Text style={styles.subHeader}>Contacto de Emergencia</Text>
        <View style={styles.contactCard}>
          <View style={styles.contactAvatar}>
            <Ionicons name="person" size={22} color="#FFFFFF" />
          </View>
          <View style={styles.contactInfo}>
            <Text style={styles.contactName}>{elderName}</Text>
            <Text style={styles.contactPhone}>{elderPhone || 'Sin teléfono registrado'}</Text>
          </View>
          {elderPhone && (
            <TouchableOpacity style={styles.contactCallBtn} onPress={handleCall}>
              <Ionicons name="call" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          )}
        </View>

        {/* Ubicación Simulada */}
        <Text style={styles.subHeader}>Ubicación Simulada</Text>
        <TouchableOpacity style={styles.mapCard} onPress={handleOpenMap}>
          {/* Cuadrícula simuladora de mapa */}
          <View style={styles.mapGridMock}>
            {/* Líneas simuladas de mapa */}
            <View style={styles.mapLineHorizontal} />
            <View style={[styles.mapLineHorizontal, { top: '66%' }]} />
            <View style={styles.mapLineVertical} />
            <View style={[styles.mapLineVertical, { left: '66%' }]} />

            <View style={styles.mapMarkerContainer}>
              <View style={[styles.mapMarker, { shadowColor: alertColor }]}>
                <Ionicons name="location" size={30} color={alertColor} />
              </View>
              <Text style={styles.mapLinkText}>Toca para abrir en Google Maps</Text>
            </View>
          </View>
          <View style={styles.mapFooter}>
            <Ionicons name="navigate-outline" size={16} color={AppTheme.textMuted} />
            <Text style={styles.mapFooterText}>
              Lat: {lat.toFixed(4)}, Lng: {lng.toFixed(4)} (Buenos Aires, AR)
            </Text>
          </View>
        </TouchableOpacity>

        {/* Bitácora de Alerta */}
        <Text style={styles.subHeader}>Bitácora de la Alerta</Text>
        <View style={styles.timelineCard}>
          {/* Fila Disparada */}
          <View style={styles.timelineRow}>
            <View style={styles.timelineIconWrapper}>
              <Ionicons name="radio-button-on" size={18} color={AppTheme.primaryColor} />
              <View style={styles.timelineLine} />
            </View>
            <View style={styles.timelineContent}>
              <Text style={styles.timelineTitle}>Disparada</Text>
              <Text style={styles.timelineTime}>{formatFullDate(alert.created_at)}</Text>
            </View>
          </View>

          {/* Fila Atendida */}
          {alert.acknowledged_at && (
            <View style={styles.timelineRow}>
              <View style={styles.timelineIconWrapper}>
                <Ionicons name="eye-outline" size={18} color={AppTheme.warningColor} />
                {(alert.resolved_at) && <View style={styles.timelineLine} />}
              </View>
              <View style={styles.timelineContent}>
                <Text style={styles.timelineTitle}>Atendida por {alert.acknowledged_by || 'Familiar'}</Text>
                <Text style={styles.timelineTime}>{formatFullDate(alert.acknowledged_at)}</Text>
              </View>
            </View>
          )}

          {/* Fila Resuelta */}
          {alert.resolved_at && (
            <View style={styles.timelineRow}>
              <View style={styles.timelineIconWrapper}>
                <Ionicons name="checkmark-circle-outline" size={18} color={AppTheme.successColor} />
              </View>
              <View style={styles.timelineContent}>
                <Text style={styles.timelineTitle}>Resuelta por {alert.resolved_by || 'Familiar'}</Text>
                <Text style={styles.timelineTime}>{formatFullDate(alert.resolved_at)}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Botones de Acción */}
        {alert.status !== AppConstants.alertStatusResolved && (
          <View style={styles.actionsContainer}>
            {alert.status === AppConstants.alertStatusActive && (
              <TouchableOpacity style={[styles.actionBtn, styles.ackBtn]} onPress={handleAcknowledge}>
                <Text style={styles.ackBtnText}>Atender Alerta</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={[styles.actionBtn, styles.resolveBtn]} onPress={handleResolve}>
              <Text style={styles.resolveBtnText}>Marcar Resuelta</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AppTheme.backgroundColor,
  },
  header: {
    height: Platform.OS === 'ios' ? 64 : 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: AppTheme.border,
    backgroundColor: AppTheme.cardColor,
  },
  backButton: {
    padding: 6,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: AppTheme.textDark,
  },
  scrollContainer: {
    padding: 24,
    flexGrow: 1,
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  alertIconWrapper: {
    width: 68,
    height: 68,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertHeaderInfo: {
    marginLeft: 16,
    flex: 1,
  },
  alertTypeTag: {
    fontSize: 13,
    fontWeight: 'bold',
    letterSpacing: 0.8,
  },
  alertElderName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: AppTheme.textDark,
    marginTop: 2,
  },
  sectionCard: {
    backgroundColor: AppTheme.cardColor,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    marginBottom: 24,
  },
  sectionCardLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: AppTheme.textMuted,
    marginBottom: 6,
  },
  sectionCardContent: {
    fontSize: 16,
    color: AppTheme.textDark,
    lineHeight: 22,
  },
  subHeader: {
    fontSize: 16,
    fontWeight: 'bold',
    color: AppTheme.textDark,
    marginBottom: 12,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AppTheme.cardColor,
    borderRadius: 16,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    marginBottom: 24,
  },
  contactAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: AppTheme.primaryColor,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactInfo: {
    flex: 1,
    marginLeft: 14,
  },
  contactName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: AppTheme.textDark,
  },
  contactPhone: {
    fontSize: 13,
    color: AppTheme.textMuted,
    marginTop: 2,
  },
  contactCallBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: AppTheme.successColor,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapCard: {
    backgroundColor: AppTheme.cardColor,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    marginBottom: 24,
  },
  mapGridMock: {
    height: 150,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  mapLineHorizontal: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#DBEAFE',
    top: '33%',
  },
  mapLineVertical: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: '#DBEAFE',
    left: '33%',
  },
  mapMarkerContainer: {
    alignItems: 'center',
  },
  mapMarker: {
    backgroundColor: '#FFFFFF',
    padding: 8,
    borderRadius: 30,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 3,
  },
  mapLinkText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: AppTheme.primaryColor,
    marginTop: 8,
  },
  mapFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: AppTheme.border,
    gap: 8,
  },
  mapFooterText: {
    fontSize: 13,
    color: AppTheme.textMuted,
  },
  timelineCard: {
    backgroundColor: AppTheme.cardColor,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    marginBottom: 32,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: 12,
  },
  timelineIconWrapper: {
    alignItems: 'center',
    width: 20,
  },
  timelineLine: {
    width: 2,
    height: 36,
    backgroundColor: '#E2E8F0',
    marginVertical: 4,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: 20,
  },
  timelineTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: AppTheme.textDark,
  },
  timelineTime: {
    fontSize: 12,
    color: AppTheme.textMuted,
    marginTop: 2,
  },
  actionsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  actionBtn: {
    flex: 1,
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ackBtn: {
    backgroundColor: AppTheme.primaryColor,
  },
  ackBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  resolveBtn: {
    backgroundColor: AppTheme.successColor,
  },
  resolveBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
});
