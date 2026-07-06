export const AppConstants = {
  // Roles de usuario
  roleElder: 'elder',
  roleCaregiver: 'caregiver',

  // Tipos de alerta
  alertTypeSos: 'SOS',
  alertTypeWatchSos: 'WATCH_SOS',
  alertTypeFall: 'FALL_DETECTED',
  alertTypeBattery: 'BATTERY_LOW',
  alertTypeDisconnected: 'DEVICE_DISCONNECTED',

  // Estados de alerta
  alertStatusActive: 'active',
  alertStatusAcknowledged: 'acknowledged',
  alertStatusResolved: 'resolved',

  // Ubicaciones simuladas (Centro de Buenos Aires, Argentina por defecto)
  defaultLat: -34.6037,
  defaultLng: -58.3816,

  // Tablas de la base de datos Supabase (PostgreSQL)
  tableUsers: 'users',
  tableRelationships: 'relationships',
  tableAlerts: 'alerts',
  tableDevices: 'devices',

  // Credenciales de Supabase (Reemplazar con los datos de tu consola)
  supabaseUrl: 'https://ndpojgsvfftxnzzhkxpy.supabase.co',
  supabaseAnonKey: 'sb_publishable_3sNxlbaV6PTL5eQtfiUcfQ_Dox8GYOh'
};
