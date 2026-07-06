import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  FlatList,
  ActivityIndicator,
  Platform
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useAlerts } from '../context/AlertsContext';
import { AppTheme } from '../core/theme/AppTheme';
import { AppConstants } from '../core/constants/AppConstants';
import { supabase } from '../services/supabase';
import * as Linking from 'expo-linking';
import { Ionicons } from '@expo/vector-icons';

// Componente para renderizar cada tarjeta de alerta con datos dinámicos del Adulto Mayor
function AlertCard({ alert, caregiverName, onAcknowledge, onResolve, onPress }) {
  const [elder, setElder] = useState(null);
  const [loadingElder, setLoadingElder] = useState(true);

  useEffect(() => {
    let active = true;
    const fetchElderData = async () => {
      try {
        const { data, error } = await supabase
          .from(AppConstants.tableUsers)
          .select('*')
          .eq('id', alert.elder_user_id)
          .single();

        if (error) throw error;
        if (active && data) {
          setElder(data);
        }
      } catch (e) {
        console.log('Error obteniendo datos del adulto mayor:', e);
      } finally {
        if (active) setLoadingElder(false);
      }
    };

    fetchElderData();
    return () => {
      active = false;
    };
  }, [alert.elder_user_id]);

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

  const elderName = loadingElder ? 'Cargando...' : elder?.name || 'Usuario';
  const formattedDate = new Date(alert.created_at).toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
  });

  const handleCall = () => {
    if (elder?.phone) {
      Linking.openURL(`tel:${elder.phone}`);
    }
  };

  const statusLabel = () => {
    switch (alert.status) {
      case AppConstants.alertStatusActive:
        return 'Activa • Sin Atender';
      case AppConstants.alertStatusAcknowledged:
        return 'Atendida / En Proceso';
      case AppConstants.alertStatusResolved:
        return 'Resuelta';
      default:
        return 'Desconocido';
    }
  };

  const statusBadgeColor = () => {
    switch (alert.status) {
      case AppConstants.alertStatusActive:
        return AppTheme.errorColor;
      case AppConstants.alertStatusAcknowledged:
        return AppTheme.warningColor;
      case AppConstants.alertStatusResolved:
        return AppTheme.successColor;
      default:
        return AppTheme.textMuted;
    }
  };

  return (
    <TouchableOpacity
      style={[
        styles.card,
        alert.status === AppConstants.alertStatusActive && { borderColor: alertColor + '80', borderWidth: 1.5 },
      ]}
      onPress={() => onPress(elderName, elder?.phone)}
    >
      <View style={styles.cardHeader}>
        <View style={[styles.badgeType, { backgroundColor: alertColor + '15' }]}>
          <Ionicons name={iconName} size={16} color={alertColor} />
          <Text style={[styles.badgeTypeText, { color: alertColor }]}>{typeLabel.toUpperCase()}</Text>
        </View>
        <Text style={styles.cardTime}>{formattedDate}</Text>
      </View>

      <Text style={styles.cardElderName}>{elderName}</Text>
      <Text style={styles.cardMessage}>{alert.message}</Text>

      <View style={styles.cardFooter}>
        <View style={[styles.badgeState, { backgroundColor: statusBadgeColor() + '15', borderColor: statusBadgeColor() + '30' }]}>
          <Text style={[styles.badgeStateText, { color: statusBadgeColor() }]}>{statusLabel()}</Text>
        </View>

        {alert.status !== AppConstants.alertStatusResolved && (
          <View style={styles.cardActions}>
            {elder?.phone && (
              <TouchableOpacity style={styles.callBtn} onPress={handleCall} tooltip="Llamar">
                <Ionicons name="call" size={20} color={AppTheme.secondaryColor} />
              </TouchableOpacity>
            )}
            {alert.status === AppConstants.alertStatusActive && (
              <TouchableOpacity style={styles.ackBtn} onPress={() => onAcknowledge(alert.id)}>
                <Text style={styles.ackBtnText}>Atender</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.resolveBtn} onPress={() => onResolve(alert.id)}>
              <Text style={styles.resolveBtnText}>Resolver</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

export default function CaregiverHomeScreen({ navigation }) {
  const { currentUser } = useAuth();
  const {
    subscribeToActiveAlertsForCaregiver,
    subscribeToResolvedAlertsForCaregiver,
    acknowledgeAlert,
    resolveAlert,
    isActionLoading
  } = useAlerts();

  const [activeTab, setActiveTab] = useState('active'); // 'active' o 'history'
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;

    setLoading(true);
    let unsubscribe;

    if (activeTab === 'active') {
      unsubscribe = subscribeToActiveAlertsForCaregiver(currentUser.uid, (data) => {
        setAlerts(data);
        setLoading(false);
      });
    } else {
      unsubscribe = subscribeToResolvedAlertsForCaregiver(currentUser.uid, (data) => {
        setAlerts(data);
        setLoading(false);
      });
    }

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [currentUser, activeTab]);

  if (!currentUser) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={AppTheme.primaryColor} />
      </View>
    );
  }

  const handleAcknowledge = async (id) => {
    await acknowledgeAlert(id, currentUser.name);
  };

  const handleResolve = async (id) => {
    await resolveAlert(id, currentUser.name);
  };

  const handleCardPress = (alertItem, elderName, elderPhone) => {
    navigation.navigate('AlertDetail', {
      alert: alertItem,
      elderName,
      elderPhone,
    });
  };

  const renderEmptyState = () => {
    const isActiveList = activeTab === 'active';
    return (
      <View style={styles.emptyContainer}>
        <Ionicons
          name={isActiveList ? 'shield-checkmark-outline' : 'archive-outline'}
          size={80}
          color={isActiveList ? AppTheme.successColor + '60' : AppTheme.textMuted + '60'}
        />
        <Text style={styles.emptyTitle}>
          {isActiveList ? '¡Todo está en orden!' : 'No hay historial de alertas.'}
        </Text>
        <Text style={styles.emptyText}>
          {isActiveList
            ? 'No hay alertas activas de tus familiares en este momento.'
            : 'Las alertas resueltas se mostrarán aquí.'}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* AppBar */}
      <View style={styles.appBar}>
        <Text style={styles.appBarTitle}>CareWatch - Familiar</Text>
        <View style={styles.appBarActions}>
          <TouchableOpacity style={styles.actionIcon} onPress={() => navigation.navigate('Linking')}>
            <Ionicons name="person-add" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionIcon} onPress={() => navigation.navigate('Profile')}>
            <Ionicons name="person-circle" size={26} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'active' && styles.activeTab]}
          onPress={() => setActiveTab('active')}
        >
          <Ionicons
            name="warning-outline"
            size={18}
            color={activeTab === 'active' ? AppTheme.primaryColor : AppTheme.textMuted}
          />
          <Text style={[styles.tabText, activeTab === 'active' && styles.activeTabText]}>
            Alertas Activas
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'history' && styles.activeTab]}
          onPress={() => setActiveTab('history')}
        >
          <Ionicons
            name="time-outline"
            size={18}
            color={activeTab === 'history' ? AppTheme.primaryColor : AppTheme.textMuted}
          />
          <Text style={[styles.tabText, activeTab === 'history' && styles.activeTabText]}>
            Historial
          </Text>
        </TouchableOpacity>
      </View>

      {/* Listado de Alertas */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={AppTheme.primaryColor} />
        </View>
      ) : (
        <FlatList
          data={alerts}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <AlertCard
              alert={item}
              caregiverName={currentUser.name}
              onAcknowledge={handleAcknowledge}
              onResolve={handleResolve}
              onPress={(elderName, elderPhone) => handleCardPress(item, elderName, elderPhone)}
            />
          )}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={renderEmptyState}
          showsVerticalScrollIndicator={false}
        />
      )}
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
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: AppTheme.border,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: AppTheme.primaryColor,
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
    color: AppTheme.textMuted,
  },
  activeTabText: {
    color: AppTheme.primaryColor,
  },
  listContent: {
    padding: 16,
    flexGrow: 1,
  },
  card: {
    backgroundColor: AppTheme.cardColor,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  badgeType: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 6,
  },
  badgeTypeText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  cardTime: {
    fontSize: 12,
    color: AppTheme.textMuted,
  },
  cardElderName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: AppTheme.primaryColor,
    marginBottom: 4,
  },
  cardMessage: {
    fontSize: 15,
    color: AppTheme.textDark,
    lineHeight: 20,
    marginBottom: 16,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badgeState: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  badgeStateText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  callBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(15, 118, 110, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 4,
  },
  ackBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: 'transparent',
  },
  ackBtnText: {
    color: AppTheme.primaryColor,
    fontSize: 14,
    fontWeight: 'bold',
  },
  resolveBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: AppTheme.successColor,
  },
  resolveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 64,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: AppTheme.textDark,
    marginTop: 16,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: AppTheme.textMuted,
    marginTop: 6,
    textAlign: 'center',
  },
});
