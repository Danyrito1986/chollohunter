import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Verificamos si las claves existen y son válidas
const isConfigured = 
    supabaseUrl && 
    supabaseAnonKey && 
    supabaseUrl !== 'https://tu-proyecto.supabase.co' && 
    supabaseAnonKey !== 'tu-clave-anon-aqui';

if (!isConfigured) {
    console.warn(
        "⚠️ CholloHunter: Las credenciales de Supabase no están configuradas en .env.local.\n" +
        "La aplicación funcionará en MODO DEMO usando localStorage para persistencia temporal."
    );
}

export const supabase = isConfigured ? createClient(supabaseUrl, supabaseAnonKey) : null;
export const isSupabaseConfigured = isConfigured;
