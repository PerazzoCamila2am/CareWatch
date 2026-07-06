import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, ScrollView } from 'react-native';
import { AppTheme } from '../core/theme/AppTheme';
import { AppConstants } from '../core/constants/AppConstants';
import { Ionicons } from '@expo/vector-icons';

export default function RoleSelectionScreen({ navigation }) {
  const handleSelectRole = (role) => {
    navigation.navigate('Register', { role });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={24} color={AppTheme.textDark} />
          </TouchableOpacity>
          <Text style={styles.title}>Selecciona tu Rol</Text>
          <Text style={styles.subtitle}>¿Cómo vas a utilizar CareWatch?</Text>
        </View>

        <View style={styles.cardsContainer}>
          {/* Tarjeta de Adulto Mayor */}
          <TouchableOpacity
            style={[styles.card, { borderColor: AppTheme.primaryColor }]}
            onPress={() => handleSelectRole(AppConstants.roleElder)}
          >
            <View style={[styles.iconContainer, { backgroundColor: 'rgba(30, 58, 138, 0.1)' }]}>
              <Ionicons name="man-outline" size={44} color={AppTheme.primaryColor} />
            </View>
            <View style={styles.cardContent}>
              <Text style={[styles.cardTitle, { color: AppTheme.primaryColor }]}>Adulto Mayor</Text>
              <Text style={styles.cardDescription}>
                Quiero que me cuiden, poder presionar el botón SOS, registrar mi reloj inteligente y alertar a mis familiares en emergencias.
              </Text>
            </View>
            <Ionicons name="arrow-forward-circle" size={32} color={AppTheme.primaryColor} style={styles.arrow} />
          </TouchableOpacity>

          {/* Tarjeta de Familiar / Responsable */}
          <TouchableOpacity
            style={[styles.card, { borderColor: AppTheme.secondaryColor }]}
            onPress={() => handleSelectRole(AppConstants.roleCaregiver)}
          >
            <View style={[styles.iconContainer, { backgroundColor: 'rgba(15, 118, 110, 0.1)' }]}>
              <Ionicons name="people-outline" size={44} color={AppTheme.secondaryColor} />
            </View>
            <View style={styles.cardContent}>
              <Text style={[styles.cardTitle, { color: AppTheme.secondaryColor }]}>Familiar / Responsable</Text>
              <Text style={styles.cardDescription}>
                Quiero cuidar a un adulto mayor, vincular mi cuenta con la suya y recibir notificaciones SOS o alertas en tiempo real.
              </Text>
            </View>
            <Ionicons name="arrow-forward-circle" size={32} color={AppTheme.secondaryColor} style={styles.arrow} />
          </TouchableOpacity>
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
  container: {
    flexGrow: 1,
    padding: 24,
  },
  header: {
    marginTop: 10,
    marginBottom: 40,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: AppTheme.cardColor,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: AppTheme.textDark,
  },
  subtitle: {
    fontSize: 16,
    color: AppTheme.textMuted,
    marginTop: 6,
  },
  cardsContainer: {
    gap: 24,
  },
  card: {
    backgroundColor: AppTheme.cardColor,
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardContent: {
    flex: 1,
    marginLeft: 16,
    marginRight: 8,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  cardDescription: {
    fontSize: 13,
    color: AppTheme.textMuted,
    marginTop: 6,
    lineHeight: 18,
  },
  arrow: {
    alignSelf: 'center',
  },
});
