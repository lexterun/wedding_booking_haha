import { useEffect, useState } from 'react';
import { CalendarHeart, Check, Heart, LoaderCircle } from 'lucide-react';
import { createAppointmentRequest } from '../services/plannerApi';
import { friendlyError, supabaseConfigured } from '../lib/supabase';
import './CustomerAppointmentPage.css';

const initialForm = {
  bride_name: '',
  partner_name: '',
  contact_email: '',
  contact_phone: '',
  appointment_date: '',
  appointment_time: '',
  venue_name: '',
  notes: '',
};

export default function CustomerAppointmentPage() {
  const [form, setForm] = useState(initialForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const updateField = event => setForm(current => ({ ...current, [event.target.name]: event.target.value }));
  useEffect(() => { document.title = 'Request an Appointment | PlanifyHer'; }, []);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await createAppointmentRequest(form);
      setSubmitted(true);
      setForm(initialForm);
    } catch (requestError) {
      setError(friendlyError(requestError));
    } finally {
      setBusy(false);
    }
  }

  return <main className="customer-portal">
    <header className="customer-header"><a className="customer-brand" href="/"><span className="brand-seal">P</span><span><strong>PlanifyHer</strong><small>WEDDING APPOINTMENTS</small></span></a><span className="customer-header-note"><Heart size={14}/> A day worth planning beautifully</span></header>
    <section className="customer-content">
      <div className="customer-intro"><span className="eyebrow">LET’S MAKE IT OFFICIAL</span><h1>Request your wedding appointment.</h1><p>Share your preferred date and contact details. Our team will review your request and confirm it with you.</p></div>
      {submitted ? <section className="customer-success" role="status"><div className="customer-success-icon"><Check size={23}/></div><span className="eyebrow">REQUEST RECEIVED</span><h2>Your appointment is pending review.</h2><p>The administrator will review your preferred date and use your contact details to follow up. Your appointment is not confirmed until it has been approved.</p><button className="button button-primary" onClick={() => setSubmitted(false)}>Submit another request</button></section>
        : <form className="customer-form" onSubmit={submit}>
          {!supabaseConfigured && <div className="form-alert error" role="alert">Appointment requests are unavailable until the Supabase URL and public anon key are configured.</div>}
          <div className="customer-form-heading"><CalendarHeart size={19}/><span>YOUR DETAILS</span></div>
          <div className="customer-form-grid">
            <label>Bride’s name<input name="bride_name" required maxLength={120} value={form.bride_name} onChange={updateField} autoComplete="given-name"/></label>
            <label>Partner’s name<input name="partner_name" required maxLength={120} value={form.partner_name} onChange={updateField}/></label>
            <label>Email address<input name="contact_email" type="email" required maxLength={254} value={form.contact_email} onChange={updateField} autoComplete="email" placeholder="you@example.com"/></label>
            <label>Phone number <span className="customer-optional">Optional</span><input name="contact_phone" type="tel" maxLength={40} value={form.contact_phone} onChange={updateField} autoComplete="tel"/></label>
            <label>Preferred appointment date<input name="appointment_date" type="date" min={localToday()} required value={form.appointment_date} onChange={updateField}/></label>
            <label>Preferred appointment time<input name="appointment_time" type="time" required value={form.appointment_time} onChange={updateField}/></label>
            <label className="customer-field-wide">Preferred venue <span className="customer-optional">Optional</span><input name="venue_name" maxLength={180} value={form.venue_name} onChange={updateField} placeholder="Venue or location"/></label>
            <label className="customer-field-wide">Anything else we should know? <span className="customer-optional">Optional</span><textarea name="notes" maxLength={4000} rows={4} value={form.notes} onChange={updateField} placeholder="Add any helpful details"/></label>
          </div>
          {error && <div className="form-alert error" role="alert">{error}</div>}
          <div className="customer-submit-row"><span>Your request remains pending until approved.</span><button className="button button-primary" disabled={busy || !supabaseConfigured}>{busy ? <LoaderCircle size={16} className="spin"/> : <CalendarHeart size={16}/>} {busy ? 'Sending request…' : 'Request appointment'}</button></div>
        </form>}
    </section>
    <footer className="customer-footer"><Heart size={13}/> Thoughtfully planned, one detail at a time.</footer>
  </main>;
}

function localToday() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
}
