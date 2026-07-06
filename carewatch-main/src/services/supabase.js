import { createClient } from '@supabase/supabase-js';
import { AppConstants } from '../core/constants/AppConstants';

// Inicializar el cliente Supabase
export const supabase = createClient(AppConstants.supabaseUrl, AppConstants.supabaseAnonKey);
