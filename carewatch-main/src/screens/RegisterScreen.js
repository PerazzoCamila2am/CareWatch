import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  SafeAreaView
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { AppTheme } from '../core/theme/AppTheme';
import { AppConstants } from '../core/constants/AppConstants';
import { Ionicons } from '@expo/vector-icons';

export default function RegisterScreen({ route, navigation }) {
  const { role } = route.params || { role: AppConstants.roleElder };
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [secureText, setSecureText] = useState(true);
  
  const { signUp, isLoading, errorMessage, clearError } = useAuth();

  const isElder = role === AppConstants.roleElder;
  const roleLabel = isElder ? 'Adulto Mayor' : 'Familiar / Responsable';
  const roleColor = isElder ? AppTheme.primaryColor : AppTheme.secondaryColor;

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      return;
    }
    
    const success = await signUp({
      email,
      password,
      name,
      role,
      phone: phone.trim() || null
    });
    
    if (success) {
      // AuthContext cambiará el estado y App.js nos redirigirá
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <TouchableOpacity onPress={() => {
              clearError();
              navigation.goBack();
            }} style={styles.backButton}>
              <Ionicons name="chevron-back" size={24} color={AppTheme.textDark} />
            </TouchableOpacity>
            <Text style={styles.title}>Crear Cuenta</Text>
            <View style={[styles.badge, { backgroundColor: roleColor + '1F', borderColor: roleColor + '40' }]}>
              <Text style={[styles.badgeText, { color: roleColor }]}>Rol: {roleLabel.toUpperCase()}</Text>
            </View>
          </View>

          <View style={styles.form}>
            {errorMessage && (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle-outline" size={20} color={AppTheme.errorColor} />
                <Text style={styles.errorText}>{errorMessage}</Text>
                <TouchableOpacity onPress={clearError}>
                  <Ionicons name="close" size={20} color={AppTheme.errorColor} />
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nombre Completo</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="person-outline" size={20} color={AppTheme.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Ej. Juan Pérez"
                  placeholderTextColor={AppTheme.textMuted}
                  value={name}
                  onChangeText={(val) => {
                    setName(val);
                    if (errorMessage) clearError();
                  }}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Correo Electrónico</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="mail-outline" size={20} color={AppTheme.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="ejemplo@correo.com"
                  placeholderTextColor={AppTheme.textMuted}
                  value={email}
                  onChangeText={(val) => {
                    setEmail(val);
                    if (errorMessage) clearError();
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Teléfono de Contacto (Opcional)</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="phone-portrait-outline" size={20} color={AppTheme.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Ej. +5491112345678"
                  placeholderTextColor={AppTheme.textMuted}
                  value={phone}
                  onChangeText={(val) => {
                    setPhone(val);
                    if (errorMessage) clearError();
                  }}
                  keyboardType="phone-pad"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Contraseña</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="lock-closed-outline" size={20} color={AppTheme.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Mínimo 6 caracteres"
                  placeholderTextColor={AppTheme.textMuted}
                  value={password}
                  onChangeText={(val) => {
                    setPassword(val);
                    if (errorMessage) clearError();
                  }}
                  secureTextEntry={secureText}
                  autoCapitalize="none"
                />
                <TouchableOpacity onPress={() => setSecureText(!secureText)} style={styles.eyeIcon}>
                  <Ionicons
                    name={secureText ? "eye-off-outline" : "eye-outline"}
                    size={20}
                    color={AppTheme.textMuted}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {isLoading ? (
              <ActivityIndicator size="large" color={roleColor} style={styles.loader} />
            ) : (
              <TouchableOpacity style={[styles.button, { backgroundColor: roleColor }]} onPress={handleRegister}>
                <Text style={styles.buttonText}>Registrarse</Text>
              </TouchableOpacity>
            )}

            <View style={styles.footer}>
              <Text style={styles.footerText}>¿Ya tienes una cuenta?</Text>
              <TouchableOpacity onPress={() => {
                clearError();
                navigation.navigate('Login');
              }}>
                <Text style={[styles.loginLink, { color: roleColor }]}> Inicia sesión</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AppTheme.backgroundColor,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    padding: 24,
    justifyContent: 'center',
  },
  header: {
    marginBottom: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: AppTheme.cardColor,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: AppTheme.textDark,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  form: {
    backgroundColor: AppTheme.cardColor,
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 15,
    elevation: 2,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(220, 38, 38, 0.08)',
    borderColor: 'rgba(220, 38, 38, 0.2)',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
  },
  errorText: {
    flex: 1,
    color: AppTheme.errorColor,
    fontWeight: '600',
    fontSize: 14,
    marginLeft: 10,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: AppTheme.textDark,
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  inputIcon: {
    paddingLeft: 16,
  },
  input: {
    flex: 1,
    height: 56,
    paddingHorizontal: 12,
    fontSize: 16,
    color: AppTheme.textDark,
  },
  eyeIcon: {
    paddingRight: 16,
  },
  button: {
    height: 56,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  loader: {
    marginVertical: 20,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
  },
  footerText: {
    color: AppTheme.textMuted,
    fontSize: 15,
  },
  loginLink: {
    fontWeight: 'bold',
    fontSize: 15,
  },
});
