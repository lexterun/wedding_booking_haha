import { createClient } from '@supabase/supabase-js';

const url = import.meta.env?.VITE_SUPABASE_URL?.trim();
const anonKey = import.meta.env?.VITE_SUPABASE_ANON_KEY?.trim();

export const supabaseConfigured = Boolean(url && anonKey);
export const supabase = supabaseConfigured
  ? createClient(url, anonKey, {
      auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true },
    })
  : null;

export function friendlyError(error) {
  if (!error) return 'Something went wrong. Please try again.';
  const message = String(error.message || '');
  if (/invalid login credentials/i.test(message)) return 'Email or password is incorrect.';
  if (/email not confirmed/i.test(message)) return 'Confirm your email before signing in.';
  if (/user already registered/i.test(message)) return 'This email already has an account. Sign in instead.';
  if (/duplicate key|already exists/i.test(message)) return 'That record already exists.';
  if (/row-level security|permission denied/i.test(message)) return 'You do not have permission to make that change.';
  if (/failed to fetch|network/i.test(message)) return 'Could not reach Supabase. Check the project URL and your connection.';
  if (error.code === '23503') return 'A linked record could not be found. Refresh the page and try again.';
  if (error.code === '23514') return 'Some values do not meet the required limits. Check amounts, dates, and capacity.';
  if (error.code === 'PGRST204' && /wedding_appointments/i.test(message)) {
    return 'Appointment columns are missing from Supabase. Run migration 006_customer_appointment_requests.sql in the Supabase SQL Editor, then reload this page.';
  }
  if (error.code === 'PGRST205' && /wedding_appointments/i.test(message)) {
    return 'The appointment table is missing from Supabase. Run migrations 005_wedding_appointments.sql and 006_customer_appointment_requests.sql in the Supabase SQL Editor, then reload this page.';
  }
  if (['PGRST204','PGRST205'].includes(error.code)) return 'A database migration is missing. Apply the required migrations and reload.';
  if (error.code) return 'Could not save or load your records. Please try again.';
  return message || 'Something went wrong. Please try again.';
}
