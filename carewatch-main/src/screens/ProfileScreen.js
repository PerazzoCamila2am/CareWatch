import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Platform,
  Alert
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { AppTheme } from '../core/theme/AppTheme';
import { AppConstants } from '../core/constants/AppConstants';
import { Ionicons } from '@expo/vector-icons';

export default function ProfileScreen({ navigation }) {
  const { currentUser, signOut } = useAuth();

  if (!currentUser) {
    return null;
  }

  const isElder = currentUser.role === AppConstants.roleElder;
  const roleLabel = isElder ? 'Adulto Mayor' : 'Familiar / Responsable';
  const roleColor = isElder ? AppTheme.primaryColor : AppTheme.secondaryColor;

  const handleLogout = () => {
    if (Platform.OS === 'web') {
      const confirmLogout = window.confirm('¿Estás seguro de que deseas cerrar sesión en CareWatch?');
      if (confirmLogout) {
        signOut();
      }
    } else {
      Alert.alert(
        'Cerrar Sesión',
        '¿Estás seguro de que deseas cerrar sesión en CareWatch?',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Cerrar Sesión',
            style: 'destructive',
            onPress: async () => {
              await signOut();
            }
          }
        ]
      );
    }
  };

  const formatDate = (date) => {
    if (!date) return '';
    return new Date(date).toLocaleDateString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={AppTheme.textDark} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mi Perfil</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Perfil info header */}
        <View style={styles.profileHeader}>
          <View style={[styles.avatar, { backgroundColor: roleColor + '15' }]}>
            <Ionicons
              name={isElder ? 'elderly-outline' : 'people-outline'}
              size={52}
              color={roleColor}
            />
          </View>
          <Text style={styles.name}>{currentUser.name}</Text>
          <View style={[styles.roleBadge, { backgroundColor: roleColor + '10', borderColor: roleColor + '30' }]}>
            <Text style={[styles.roleBadgeText, { color: roleColor }]}>
              {roleLabel.toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Información personal */}
        <Text style={styles.sectionTitle}>Información Personal</Text>
        <View style={styles.infoCard}>
          {/* Email */}
          <View style={styles.infoRow}>
            <Ionicons name="mail" size={22} color={AppTheme.primaryColor} style={styles.infoIcon} />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Correo Electrónico</Text>
              <Text style={styles.infoVal}>{currentUser.email}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Teléfono */}
          <View style={styles.infoRow}>
            <Ionicons name="call" size={22} color={AppTheme.primaryColor} style={styles.infoIcon} />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Teléfono de Contacto</Text>
              <Text style={styles.infoVal}>{currentUser.phone || 'No registrado'}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Fecha de Creación */}
          <View style={styles.infoRow}>
            <Ionicons name="calendar" size={22} color={AppTheme.primaryColor} style={styles.infoIcon} />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Fecha de Registro</Text>
              <Text style={styles.infoVal}>{formatDate(currentUser.createdAt)}</Text>
            </View>
          </View>
        </View>

        {/* Botón Cerrar Sesión */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={22} color="#FFFFFF" style={{ marginRight: 8 }} />
          <Text style={styles.logoutBtnText}>Cerrar Sesión</Text>
        </TouchableOpacity>

        <Text style={styles.versionText}>CareWatch MVP v1.0.0</Text>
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
  profileHeader: {
    alignItems: 'center',
    marginBottom: 40,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
    color: AppTheme.textDark,
    textAlign: 'center',
  },
  roleBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 8,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: AppTheme.textMuted,
    marginBottom: 12,
  },
  infoCard: {
    backgroundColor: AppTheme.cardColor,
    borderRadius: 16,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    marginBottom: 48,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  infoIcon: {
    width: 24,
    textAlign: 'center',
  },
  infoContent: {
    marginLeft: 16,
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: AppTheme.textMuted,
  },
  infoVal: {
    fontSize: 15,
    fontWeight: '600',
    color: AppTheme.textDark,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: AppTheme.border,
    marginLeft: 56,
  },
  logoutBtn: {
    backgroundColor: AppTheme.errorColor,
    height: 56,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: AppTheme.errorColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 2,
  },
  logoutBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  versionText: {
    fontSize: 12,
    color: AppTheme.textMuted,
    textAlign: 'center',
    marginTop: 24,
  },
});
