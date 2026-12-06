import { supabase } from '../lib/supabase.js';
import { cleanCelebration, cleanWedding, validateRecord } from '../lib/plannerValidation.js';

export const collections = {
  budget: { table: 'wedding_expenses', order: 'expense_date' },
  guests: { table: 'wedding_guests', order: 'full_name', ascending: true },
  vendors: { table: 'wedding_vendors', order: 'name', ascending: true },
  seating: { table: 'wedding_seating_tables', order: 'name', ascending: true },
  timeline: { table: 'wedding_timeline_events', order: 'starts_at', ascending: true },
  weddingDay: { table: 'wedding_day_tasks', order: 'sort_order', ascending: true },
  bridalParty: { table: 'wedding_party_members', order: 'full_name', ascending: true },
  honeymoon: { table: 'honeymoon_items', order: 'starts_at', ascending: true },
  gifts: { table: 'gift_registry_items', order: 'name', ascending: true },
  splitter: { table: 'shared_expenses', order: 'expense_date' },
  packing: { table: 'packing_items', order: 'category', ascending: true },
  notes: { table: 'wedding_notes', order: 'updated_at' },
};

export async function getWedding(ownerId) {
  const { data, error } = await supabase.from('weddings').select('*').eq('owner_id', ownerId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function createWedding(ownerId, values) {
  const payload = { owner_id: ownerId, ...cleanWedding(values) };
  const { data, error } = await supabase.from('weddings').insert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function updateWedding(id, values) {
  const { data, error } = await supabase.from('weddings').update(cleanWedding(values)).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function listRecords(collectionKey, weddingId, { limit = 2000 } = {}) {
  const config = collections[collectionKey];
  const rows=[],batchSize=500;
  for(let offset=0;offset<limit;offset+=batchSize){
    const {data,error}=await supabase.from(config.table).select('*').eq('wedding_id',weddingId)
      .order(config.order,{ascending:config.ascending??false,nullsFirst:false}).range(offset,Math.min(offset+batchSize,limit)-1);
    if(error)throw error;
    rows.push(...(data||[]));if(!data||data.length<batchSize)break;
  }
  return rows;
}

export async function getRecord(collectionKey, weddingId, id) {
  const config = collections[collectionKey];
  const { data, error } = await supabase.from(config.table).select('*').eq('wedding_id', weddingId).eq('id', id).single();
  if (error) throw error;
  return data;
}

export async function saveRecord(collectionKey, weddingId, record) {
  const config = collections[collectionKey];
  const clean = validateRecord(collectionKey, { ...record, wedding_id: weddingId });
  const payload = { ...clean, wedding_id: weddingId };
  const request = record.id
    ? supabase.from(config.table).update(payload).eq('wedding_id', weddingId).eq('id', record.id)
    : supabase.from(config.table).insert(payload);
  const { data, error } = await request.select().single();
  if (error) throw error;
  return data;
}

export async function deleteRecord(collectionKey, weddingId, id) {
  const config = collections[collectionKey];
  const { error } = await supabase.from(config.table).delete().eq('wedding_id', weddingId).eq('id', id);
  if (error) throw error;
}

export async function listCelebrations(ownerId) {
  const { data, error } = await supabase.from('wedding_celebrations').select('*')
    .eq('owner_id', ownerId).order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function saveCelebration(ownerId, celebration) {
  const payload = { ...cleanCelebration(celebration), owner_id: ownerId };
  const request = celebration.id
    ? supabase.from('wedding_celebrations').update(payload).eq('owner_id', ownerId).eq('id', celebration.id)
    : supabase.from('wedding_celebrations').insert(payload);
  const { data, error } = await request.select().single();
  if (error) throw error;
  return data;
}

export async function deleteCelebration(ownerId, id) {
  const { error } = await supabase.from('wedding_celebrations').delete().eq('owner_id', ownerId).eq('id', id);
  if (error) throw error;
}

export async function listAppointments() {
  const { data, error } = await supabase.from('wedding_appointments').select('*')
    .order('appointment_date', { ascending: true }).order('appointment_time', { ascending: true, nullsFirst: true });
  if (error) throw error;
  return data || [];
}

export async function saveAppointment(appointment) {
  const { id, bride_name, partner_name, contact_email, contact_phone, appointment_date, appointment_time, venue_name, status, notes } = appointment;
  const payload = {
    bride_name: bride_name.trim(),
    partner_name: partner_name.trim(),
    contact_email: contact_email.trim() || null,
    contact_phone: contact_phone.trim() || null,
    appointment_date,
    appointment_time: appointment_time || null,
    venue_name: venue_name.trim(),
    status,
    notes: notes.trim() || null,
  };
  const request = id
    ? supabase.from('wedding_appointments').update(payload).eq('id', id)
    : supabase.from('wedding_appointments').insert(payload);
  const { data, error } = await request.select().single();
  if (error) throw error;
  return data;
}

export async function createAppointmentRequest(appointment) {
  const { bride_name, partner_name, contact_email, contact_phone, appointment_date, appointment_time, venue_name, notes } = appointment;
  const { error } = await supabase.from('wedding_appointments').insert({
    bride_name: bride_name.trim(),
    partner_name: partner_name.trim(),
    contact_email: contact_email.trim(),
    contact_phone: contact_phone.trim() || null,
    appointment_date,
    appointment_time,
    venue_name: venue_name.trim(),
    notes: notes.trim() || null,
  });
  if (error) throw error;
}

export async function updateAppointmentStatus(id, status) {
  const { data, error } = await supabase.from('wedding_appointments').update({ status }).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteAppointment(id) {
  const { error } = await supabase.from('wedding_appointments').delete().eq('id', id);
  if (error) throw error;
}

export async function listGuests(weddingId) { return listRecords('guests', weddingId); }
export async function listVendors(weddingId) { return listRecords('vendors', weddingId); }
export async function listAssignments(weddingId) {
  const { data, error } = await supabase.from('wedding_seating_assignments').select('*').eq('wedding_id', weddingId);
  if (error) throw error;
  return data || [];
}
export async function assignGuest(weddingId, guestId, tableId, isPlusOne = false) {
  const { data, error } = await supabase.rpc('assign_wedding_guest', { p_wedding_id: weddingId, p_guest_id: guestId, p_table_id: tableId, p_is_plus_one: isPlusOne });
  if (error) throw error;
  return data;
}
export async function unassignGuest(weddingId, guestId, isPlusOne = false) {
  const { error } = await supabase.from('wedding_seating_assignments').delete().eq('wedding_id', weddingId).eq('guest_id', guestId).eq('is_plus_one',isPlusOne);
  if (error) throw error;
}
export async function listContributions(weddingId, expenseId) {
  const { data, error } = await supabase.from('shared_expense_contributions').select('*').eq('wedding_id', weddingId).eq('expense_id', expenseId).order('participant_name');
  if (error) throw error;
  return data || [];
}
export async function saveContributions(weddingId, expenseId, participants) {
  const rows = participants.filter((p) => p.participant_name.trim()).map((p) => ({
    wedding_id: weddingId, expense_id: expenseId, participant_name: p.participant_name.trim(),
    share_amount: Number(p.share_amount) || 0, amount_paid: Number(p.amount_paid) || 0,
  }));
  const { data, error } = await supabase.rpc('replace_shared_expense_contributions', { p_wedding_id: weddingId, p_expense_id: expenseId, p_contributions: rows });
  if (error) throw error;
  return data || [];
}
export async function updateContribution(weddingId,id,amountPaid){
  const {data,error}=await supabase.from('shared_expense_contributions').update({amount_paid:Number(amountPaid)||0}).eq('wedding_id',weddingId).eq('id',id).select().single();
  if(error)throw error;return data;
}
export async function logActivity(weddingId, message) {
  const { error } = await supabase.from('wedding_activity').insert({ wedding_id: weddingId, message: String(message).slice(0, 250) });
  if (error) throw error;
}
export async function listActivity(weddingId, limit = 8) {
  const { data, error } = await supabase.from('wedding_activity').select('id,message,created_at').eq('wedding_id', weddingId).order('created_at', { ascending: false }).limit(limit);
  if (error) throw error;
  return data || [];
}

