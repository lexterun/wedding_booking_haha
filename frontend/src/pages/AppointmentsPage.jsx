import { useEffect, useMemo, useState } from 'react';
import { CalendarHeart, Check, LoaderCircle, Plus, Search, Settings2, Trash2, X } from 'lucide-react';
import { friendlyError } from '../lib/supabase';
import { deleteAppointment, listAppointments, saveAppointment, updateAppointmentStatus } from '../services/plannerApi';
import { useToast } from '../context/ToastContext';
import './AppointmentsPage.css';

const emptyForm = {
  bride_name: '',
  partner_name: '',
  contact_email: '',
  contact_phone: '',
  appointment_date: '',
  appointment_time: '',
  venue_name: '',
  status: 'pending',
  notes: '',
};
const statuses = ['pending', 'approved', 'rejected', 'completed', 'cancelled'];

export default function AppointmentsPage() {
  const notify = useToast();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [editor, setEditor] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState('');

  async function refresh() {
    setLoadError('');
    try {
      setRecords(await listAppointments());
    } catch (error) {
      setLoadError(friendlyError(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); }, []);

  const visible = useMemo(() => records.filter(record => {
    const matchesQuery = Object.values(record).join(' ').toLowerCase().includes(query.trim().toLowerCase());
    return matchesQuery && (!statusFilter || record.status === statusFilter);
  }), [records, query, statusFilter]);

  function openEditor(record) {
    setEditor(record?.id || 'new');
    setForm(record ? { ...emptyForm, ...record, appointment_time: record.appointment_time?.slice(0, 5) || '' } : { ...emptyForm });
  }

  function closeEditor() {
    setEditor(null);
    setForm(emptyForm);
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await saveAppointment({ ...form, ...(editor === 'new' ? {} : { id: editor }) });
      await refresh();
      closeEditor();
      notify(`Wedding appointment ${editor === 'new' ? 'created' : 'updated'}.`);
    } catch (error) {
      notify(friendlyError(error), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function removeAppointment() {
    setBusy(true);
    try {
      await deleteAppointment(removing.id);
      setRecords(current => current.filter(record => record.id !== removing.id));
      setRemoving(null);
      notify('Wedding appointment deleted.');
    } catch (error) {
      notify(friendlyError(error), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function reviewAppointment(record, status) {
    setUpdatingStatus(record.id);
    try {
      const updated = await updateAppointmentStatus(record.id, status);
      setRecords(current => current.map(item => item.id === updated.id ? updated : item));
      notify(`Appointment ${status}.`);
    } catch (error) {
      notify(friendlyError(error), 'error');
    } finally {
      setUpdatingStatus('');
    }
  }

  const updateField = event => setForm(current => ({ ...current, [event.target.name]: event.target.value }));
  const counts = Object.fromEntries(statuses.map(status => [status, records.filter(record => record.status === status).length]));

  return <main className="module-page">
    <div className="module-heading"><div className="module-icon"><CalendarHeart size={21}/></div><div><div className="eyebrow">ADMIN BOOKING DESK</div><h1>Wedding Appointments</h1><p>Create wedding bookings and track each couple’s date, venue, and booking status.</p></div></div>
    <div className="module-summary"><span>Total<strong>{records.length}</strong></span><span>Pending review<strong>{counts.pending}</strong></span><span>Approved<strong>{counts.approved}</strong></span><span>Rejected<strong>{counts.rejected}</strong></span></div>
    <div className="module-toolbar"><label className="search-box"><Search size={16}/><input aria-label="Search wedding appointments" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search couples, contacts, venues…"/></label><div className="toolbar-actions"><select className="filter-select" aria-label="Filter by status" value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="">All statuses</option>{statuses.map(status => <option key={status} value={status}>{capitalize(status)}</option>)}</select><button className="button button-primary" onClick={() => openEditor(null)}><Plus size={16}/> New appointment</button></div></div>
    {loading ? <div className="loading-state"><LoaderCircle className="spin" size={24}/><span>Loading appointments…</span></div> : loadError ? <div className="error-state"><p>{loadError}</p><button className="button button-quiet" onClick={() => { setLoading(true); refresh(); }}>Try again</button></div> : visible.length ? <section className="record-list" aria-label="Wedding appointments">
      {visible.map(record => <article className="record-card appointment-record-card" key={record.id}><div className="record-main"><h3>{[record.bride_name, record.partner_name].filter(Boolean).join(' & ') || 'Wedding appointment'}</h3><div className="record-meta">
        <span><strong>Appointment:</strong> {formatDate(record.appointment_date)}{record.appointment_time ? ` · ${formatTime(record.appointment_time)}` : ''}</span>
        {record.venue_name && <span><strong>Venue:</strong> {record.venue_name}</span>}
        {record.contact_email && <span><strong>Email:</strong> {record.contact_email}</span>}
        {record.contact_phone && <span><strong>Phone:</strong> {record.contact_phone}</span>}
        <span><b className={`status-pill status-${record.status}`}>{capitalize(record.status)}</b></span>
      </div>{record.notes && <details className="record-detail"><summary>Notes</summary><p>{record.notes}</p></details>}</div><div className="appointment-actions">{record.status === 'pending' && <><button className="button button-quiet" disabled={updatingStatus === record.id} onClick={() => reviewAppointment(record, 'approved')}><Check size={14}/>{updatingStatus === record.id ? 'Saving…' : 'Approve'}</button><button className="button button-quiet appointment-reject" disabled={updatingStatus === record.id} onClick={() => reviewAppointment(record, 'rejected')}><X size={14}/>Reject</button></>}<div className="record-actions"><button className="icon-button" title="Edit" aria-label={`Edit ${record.bride_name} and ${record.partner_name}`} onClick={() => openEditor(record)}><Settings2 size={16}/></button><button className="icon-button delete" title="Delete" aria-label={`Delete ${record.bride_name} and ${record.partner_name}`} onClick={() => setRemoving(record)}><Trash2 size={15}/></button></div></div></article>)}
    </section> : <div className="empty-state"><div className="empty-icon"><CalendarHeart size={22}/></div><h3>{query || statusFilter ? 'No matching appointments' : 'No wedding appointments yet'}</h3><p>{query || statusFilter ? 'Try another search or status filter.' : 'Create an appointment to add your first couple booking.'}</p>{!query && !statusFilter && <button className="button button-quiet" onClick={() => openEditor(null)}><Plus size={15}/> New appointment</button>}</div>}
    <div className="module-footnote">Customer requests stay pending until you approve or reject them. Appointment details are visible only to the administrator.</div>
    {editor !== null && <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && !busy && closeEditor()}><form className="edit-modal" onSubmit={submit}><button type="button" className="modal-close" disabled={busy} onClick={closeEditor} aria-label="Close"><X size={18}/></button><span className="eyebrow">{editor === 'new' ? 'CREATE A BOOKING' : 'UPDATE BOOKING DETAILS'}</span><h2>{editor === 'new' ? 'New wedding appointment' : 'Edit appointment'}</h2><div className="modal-fields">
      <label><span>Bride’s name *</span><input name="bride_name" required maxLength={120} value={form.bride_name} onChange={updateField}/></label>
      <label><span>Partner’s name *</span><input name="partner_name" required maxLength={120} value={form.partner_name} onChange={updateField}/></label>
      <label><span>Contact email</span><input name="contact_email" type="email" maxLength={254} value={form.contact_email} onChange={updateField}/></label>
      <label><span>Contact phone</span><input name="contact_phone" type="tel" maxLength={40} value={form.contact_phone} onChange={updateField}/></label>
      <label><span>Appointment date *</span><input name="appointment_date" type="date" required value={form.appointment_date} onChange={updateField}/></label>
      <label><span>Appointment time *</span><input name="appointment_time" type="time" required value={form.appointment_time} onChange={updateField}/></label>
      <label><span>Venue</span><input name="venue_name" maxLength={180} value={form.venue_name} onChange={updateField}/></label>
      <label><span>Status</span><select name="status" value={form.status} onChange={updateField}>{statuses.map(status => <option key={status} value={status}>{capitalize(status)}</option>)}</select></label>
      <label className="full"><span>Notes</span><textarea name="notes" rows={3} maxLength={4000} value={form.notes} onChange={updateField}/></label>
    </div><div className="modal-actions"><button type="button" className="button button-quiet" disabled={busy} onClick={closeEditor}>Cancel</button><button className="button button-primary" disabled={busy}>{busy ? <LoaderCircle className="spin" size={15}/> : <Check size={15}/>} {busy ? 'Saving…' : 'Save appointment'}</button></div></form></div>}
    {removing && <div className="modal-backdrop"><section className="confirm-modal"><div className="eyebrow">PLEASE CONFIRM</div><h2>Delete this appointment?</h2><p><strong>{[removing.bride_name, removing.partner_name].filter(Boolean).join(' & ')}</strong> will be permanently removed.</p><div className="modal-actions"><button className="button button-quiet" disabled={busy} onClick={() => setRemoving(null)}>Keep appointment</button><button className="button button-danger" disabled={busy} onClick={removeAppointment}>{busy ? 'Deleting…' : 'Delete appointment'}</button></div></section></div>}
  </main>;
}

function capitalize(value) { return value.charAt(0).toUpperCase() + value.slice(1); }
function formatDate(value) {
  if (!value) return 'Date not set';
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatTime(value) {
  const [hours, minutes] = value.split(':');
  const date = new Date();
  date.setHours(Number(hours), Number(minutes), 0, 0);
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}
