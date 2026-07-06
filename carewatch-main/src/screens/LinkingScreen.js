import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Platform,
  Alert
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useRelationship } from '../context/RelationshipContext';
import { AppTheme } from '../core/theme/AppTheme';
import { AppConstants } from '../core/constants/AppConstants';
import { Ionicons } from '@expo/vector-icons';

export default function LinkingScreen({ navigation }) {
  const { currentUser } = useAuth();
  const {
    linkElder,
    isLoading,
    errorMessage,
    successMessage,
    clearMessages,
    subscribeToLinkedElders,
    subscribeToLinkedCaregivers
  } = useRelationship();

  const [uidInput, setUidInput] = useState('');
  const [linkedUsers, setLinkedUsers] = useState([]);
  const [loadingList, setLoadingList] = useState(true);

  const isElder = currentUser?.role === AppConstants.roleElder;

  useEffect(() => {
    if (!currentUser) return;

    setLoadingList(true);
    let unsubscribe;

    if (isElder) {
      unsubscribe = subscribeToLinkedCaregivers(currentUser.uid, (data) => {
        setLinkedUsers(data);
        setLoadingList(false);
      });
    } else {
      unsubscribe = subscribeToLinkedElders(currentUser.uid, (data) => {
        setLinkedUsers(data);
        setLoadingList(false);
      });
    }

    return () => {
      if (unsubscribe) unsubscribe();
      clearMessages();
    };
  }, [currentUser]);

  if (!currentUser) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={AppTheme.primaryColor} />
      </View>
    );
  }

  const handleLink = async () => {
    if (!uidInput.trim()) {
      Alert.alert('Error', 'Por favor ingresa un código UID válido.');
      return;
    }

    const success = await linkElder({
      elderUid: uidInput,
      caregiverUid: currentUser.uid
    });

    if (success) {
      setUidInput('');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={AppTheme.textDark} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Vinculación de Cuentas</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        {isElder ? (
          // Vista para el Adulto Mayor
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Código para vincular familiar</Text>
            <Text style={styles.sectionDesc}>
              Comparte este código con tu familiar responsable para que pueda monitorear tus alertas y el estado de tu reloj.
            </Text>

            <View style={styles.codeContainer}>
              {/* Usamos un TextInput de lectura que permite seleccionar y copiar nativamente sin dependencias adicionales */}
              <TextInput
                style={styles.codeText}
                value={currentUser.uid}
                editable={false}
                selectTextOnFocus={true}
                showSoftInputOnFocus={false}
              />
              <Text style={styles.codeInstruction}>Mantén presionado el código para copiarlo</Text>
            </View>
          </View>
        ) : (
          // Vista para el Familiar / Cuidador
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Vincular con un Adulto Mayor</Text>
            <Text style={styles.sectionDesc}>
              Ingresa el código UID que aparece en la aplicación del adulto mayor que vas a cuidar.
            </Text>

            {errorMessage && (
              <View style={[styles.messageBox, styles.errorBox]}>
                <Ionicons name="alert-circle-outline" size={20} color={AppTheme.errorColor} />
                <Text style={[styles.messageText, { color: AppTheme.errorColor }]}>{errorMessage}</Text>
              </View>
            )}

            {successMessage && (
              <View style={[styles.messageBox, styles.successBox]}>
                <Ionicons name="checkmark-circle-outline" size={20} color={AppTheme.successColor} />
                <Text style={[styles.messageText, { color: AppTheme.successColor }]}>{successMessage}</Text>
              </View>
            )}

            <View style={styles.inputGroup}>
              <TextInput
                style={styles.input}
                placeholder="Pega el código UID aquí"
                placeholderTextColor={AppTheme.textMuted}
                value={uidInput}
                onChangeText={(val) => {
                  setUidInput(val);
                  if (errorMessage || successMessage) clearMessages();
                }}
                autoCapitalize="none"
              />
            </View>

            {isLoading ? (
              <ActivityIndicator size="large" color={AppTheme.secondaryColor} style={styles.loader} />
            ) : (
              <TouchableOpacity style={styles.linkButton} onPress={handleLink}>
                <Ionicons name="link-outline" size={22} color="#FFFFFF" style={{ marginRight: 8 }} />
                <Text style={styles.linkButtonText}>Vincular Adulto Mayor</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <View style={styles.divider} />

        {/* Listado de Vinculaciones Activas */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {isElder ? 'Familiares que te cuidan' : 'Personas mayores que cuidas'}
          </Text>

          {loadingList ? (
            <ActivityIndicator size="small" color={AppTheme.primaryColor} style={{ marginTop: 20 }} />
          ) : linkedUsers.length === 0 ? (
            <View style={styles.emptyList}>
              <Ionicons name="people-outline" size={48} color={AppTheme.textMuted + '60'} />
              <Text style={styles.emptyListText}>
                {isElder
                  ? 'Aún no tienes ningún familiar vinculado.'
                  : 'No has vinculado a ningún adulto mayor.'}
              </Text>
            </View>
          ) : (
            <View style={styles.list}>
              {linkedUsers.map((user) => (
                <View key={user.uid} style={styles.listItem}>
                  <View
                    style={[
                      styles.listAvatar,
                      { backgroundColor: isElder ? AppTheme.secondaryColor : AppTheme.primaryColor },
                    ]}
                  >
                    <Ionicons
                      name={isElder ? 'people-outline' : 'man-outline'}
                      size={20}
                      color="#FFFFFF"
                    />
                  </View>
                  <View style={styles.listItemContent}>
                    <Text style={styles.listItemName}>{user.name}</Text>
                    <Text style={styles.listItemEmail}>{user.email}</Text>
                    {user.phone && <Text style={styles.listItemPhone}>Tel: {user.phone}</Text>}
                  </View>
                  <Ionicons name="checkmark-circle" size={24} color={AppTheme.successColor} />
                </View>
              ))}
            </View>
          )}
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
  section: {
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: AppTheme.primaryColor,
    marginBottom: 8,
  },
  sectionDesc: {
    fontSize: 15,
    color: AppTheme.textMuted,
    lineHeight: 20,
    marginBottom: 20,
  },
  codeContainer: {
    backgroundColor: 'rgba(30, 58, 138, 0.08)',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(30, 58, 138, 0.2)',
    padding: 24,
    alignItems: 'center',
  },
  codeText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: AppTheme.primaryColor,
    textAlign: 'center',
    width: '100%',
    letterSpacing: 0.8,
  },
  codeInstruction: {
    fontSize: 12,
    color: AppTheme.textMuted,
    marginTop: 12,
    fontWeight: '500',
  },
  inputGroup: {
    marginBottom: 16,
  },
  input: {
    backgroundColor: AppTheme.cardColor,
    height: 56,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: AppTheme.border,
    paddingHorizontal: 16,
    fontSize: 16,
    color: AppTheme.textDark,
  },
  linkButton: {
    backgroundColor: AppTheme.secondaryColor,
    height: 56,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: AppTheme.secondaryColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 2,
  },
  linkButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  loader: {
    marginVertical: 12,
  },
  divider: {
    height: 1,
    backgroundColor: AppTheme.border,
    marginVertical: 32,
  },
  messageBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  errorBox: {
    backgroundColor: 'rgba(220, 38, 38, 0.08)',
    borderColor: 'rgba(220, 38, 38, 0.2)',
  },
  successBox: {
    backgroundColor: 'rgba(22, 163, 74, 0.08)',
    borderColor: 'rgba(22, 163, 74, 0.2)',
  },
  messageText: {
    flex: 1,
    fontWeight: 'bold',
    fontSize: 14,
    marginLeft: 10,
  },
  emptyList: {
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    marginTop: 12,
  },
  emptyListText: {
    fontSize: 15,
    color: AppTheme.textMuted,
    textAlign: 'center',
    marginTop: 12,
  },
  list: {
    gap: 12,
    marginTop: 12,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AppTheme.cardColor,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: AppTheme.border,
  },
  listAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listItemContent: {
    flex: 1,
    marginLeft: 14,
  },
  listItemName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: AppTheme.textDark,
  },
  listItemEmail: {
    fontSize: 13,
    color: AppTheme.textMuted,
    marginTop: 1,
  },
  listItemPhone: {
    fontSize: 12,
    color: AppTheme.textMuted,
    marginTop: 1,
  },
});
