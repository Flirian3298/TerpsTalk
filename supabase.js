import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
// Werte aus Supabase: Project Settings -> API
export const supabase = createClient('https://jghwxvcwognwglzmhfrf.supabase.co', 'sb_publishable_by00KRGFpa97tqaQAXV0EA_JwbIE2Gb',
  { auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false } });
