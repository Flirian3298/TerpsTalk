import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
// Werte aus Supabase: Project Settings -> API
export const supabase = createClient('https://DEIN-PROJEKT.supabase.co', 'DEIN-ANON-KEY',
  { auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false } });
