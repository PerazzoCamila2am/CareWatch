import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Configurar comportamiento para que la notificación se muestre en primer plano
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

class NotificationService {
  // Inicialización de servicios locales de notificaciones y permisos
  static async initialize() {
    try {
      // 1. Solicitar permisos de notificación
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      
      if (finalStatus !== 'granted') {
        console.log('Permiso de notificación local no concedido.');
        return false;
      }

      // 2. Configurar canal de notificaciones en Android para alta prioridad
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('care_alerts_channel', {
          name: 'Alertas de Cuidado',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#DC2626',
          sound: 'default',
        });
      }
      return true;
    } catch (e) {
      console.log('Error de inicialización de Notificaciones:', e);
      return false;
    }
  }

  // Mostrar una notificación local manual instantánea (para pruebas del MVP)
  static async showLocalNotification(title, body) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: title,
          body: body,
          sound: true,
        },
        trigger: null, // trigger nulo indica envío inmediato
      });
    } catch (e) {
      console.log('Error al disparar notificación local:', e);
    }
  }
}

export default NotificationService;
