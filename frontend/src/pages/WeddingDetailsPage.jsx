import { useEffect, useRef, useState } from 'react';
import { CalendarDays, Heart, ImagePlus, LoaderCircle, MapPin, Pencil, Plus, Trash2, Upload, UsersRound, X } from 'lucide-react';
import WeddingPhotoPicker from '../components/common/WeddingPhotoPicker';
import { usePlanner } from '../context/PlannerContext';
import { useToast } from '../context/ToastContext';
import { friendlyError } from '../lib/supabase';
import { deleteCelebration, listCelebrations, logActivity, saveCelebration, updateWedding } from '../services/plannerApi';

const fields = [
  ['bride_name', 'Bride’s name', 'text'],
  ['partner_name', 'Partner’s name', 'text'],
  ['wedding_date', 'Wedding date', 'date'],
  ['venue_name', 'Venue name', 'text'],
  ['total_budget', 'Total budget', 'number'],
  ['wedding_style', 'Wedding style', 'text'],
];
const celebrationFields = [
  ['bride_name', "Bride's Name", 'text', 120],
  ['partner_name', "Partner's Name", 'text', 120],
  ['wedding_date', 'Wedding Date', 'date'],
  ['venue_name', 'Venue Name', 'text', 180],
  ['total_budget', 'Total Budget', 'number'],
  ['wedding_style', 'Wedding Style', 'text', 120],
];

export default function WeddingDetailsPage() {
  const { wedding, weddingId, setWedding, setSaveState } = usePlanner();
  const notify = useToast();
  const [form, setForm] = useState(wedding);
  const [saving, setSaving] = useState(false);
  const [celebrations, setCelebrations] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [editing, setEditing] = useState({});
  const [loadingCelebrations, setLoadingCelebrations] = useState(true);
  const [celebrationsError, setCelebrationsError] = useState('');
  const [celebrationBusy, setCelebrationBusy] = useState(false);
  const [removing, setRemoving] = useState(null);
  const nextDraft = useRef(0);

  useEffect(() => setForm(wedding), [wedding]);
  useEffect(() => {
    let active = true;
    setLoadingCelebrations(true);
    setCelebrationsError('');
    listCelebrations(wedding.owner_id).then(records => {
      if (active) setCelebrations(records);
    }).catch(error => {
      if (active) setCelebrationsError(friendlyCelebrationError(error));
    }).finally(() => {
      if (active) setLoadingCelebrations(false);
    });
    return () => { active = false; };
  }, [wedding.owner_id]);

  async function saveDetails(event) {
    event.preventDefault();
    setSaving(true);
    setSaveState('saving');
    try {
      const updated = await updateWedding(weddingId, form);
      setWedding(updated);
      setSaveState('saved');
      notify('Wedding details saved.');
      logActivity(weddingId, 'Wedding details updated').catch(() => {});
    } catch (error) {
      setSaveState('error');
      notify(friendlyError(error), 'error');
    } finally {
      setSaving(false);
    }
  }

  function addCelebration() {
    const key = `new-${Date.now()}-${nextDraft.current++}`;
    setDrafts(current => [...current, { key, values: blankCelebration() }]);
  }

  function changeDraft(key, values) {
    setDrafts(current => current.map(draft => draft.key === key ? { ...draft, values } : draft));
    setSaveState('unsaved');
  }

  function changeEditing(id, values) {
    setEditing(current => ({ ...current, [id]: values }));
    setSaveState('unsaved');
  }

  async function saveCelebrationForm(values, draftKey) {
    setCelebrationBusy(true);
    setSaveState('saving');
    try {
      const saved = await saveCelebration(wedding.owner_id, values);
      setCelebrations(current => {
        const updated = current.some(item => item.id === saved.id)
          ? current.map(item => item.id === saved.id ? saved : item)
          : [...current, saved];
        return updated.sort((left, right) => left.created_at.localeCompare(right.created_at));
      });
      if (draftKey) setDrafts(current => current.filter(draft => draft.key !== draftKey));
      if (saved.id) setEditing(current => {
        const updated = { ...current };
        delete updated[saved.id];
        return updated;
      });
      setSaveState('saved');
      notify('Celebration saved.');
    } catch (error) {
      setSaveState('error');
      notify(friendlyCelebrationError(error), 'error');
    } finally {
      setCelebrationBusy(false);
    }
  }

  async function deleteCelebrationRecord() {
    setCelebrationBusy(true);
    setSaveState('saving');
    try {
      await deleteCelebration(wedding.owner_id, removing.id);
      setCelebrations(current => current.filter(item => item.id !== removing.id));
      setRemoving(null);
      setSaveState('saved');
      notify('Celebration deleted.');
    } catch (error) {
      setSaveState('error');
      notify(friendlyCelebrationError(error), 'error');
    } finally {
      setCelebrationBusy(false);
    }
  }

  async function retryCelebrations() {
    setLoadingCelebrations(true);
    setCelebrationsError('');
    try {
      setCelebrations(await listCelebrations(wedding.owner_id));
    } catch (error) {
      setCelebrationsError(friendlyCelebrationError(error));
    } finally {
      setLoadingCelebrations(false);
    }
  }

  return (
    <main className="module-page wedding-details-page">
      <div className="module-heading">
        <div className="module-icon"><Heart size={22} /></div>
        <div>
          <span className="eyebrow">YOUR CELEBRATION</span>
          <h1>Wedding details</h1>
          <p>Update your wedding information and choose the photo that represents your day.</p>
        </div>
      </div>
      <article className="panel wedding-details wedding-details-page-panel">
        <div className="panel-heading">
          <span className="details-heading-icon"><Heart size={15} /> YOUR CELEBRATION</span>
          <h2>Wedding details</h2>
        </div>
        <div className="wedding-details-layout">
          <WeddingPhotoPicker weddingId={weddingId} />
          <form className="details-form" onSubmit={saveDetails}>
            {fields.map(([key, label, type]) => (
              <label key={key}>
                <span>{label}</span>
                <input
                  type={type}
                  min={type === 'number' ? '0' : undefined}
                  step={type === 'number' ? '0.01' : undefined}
                  value={form[key] ?? ''}
                  onChange={event => {
                    setForm({ ...form, [key]: event.target.value });
                    setSaveState('unsaved');
                  }}
                />
              </label>
            ))}
            <div className="details-actions">
              <button className="button button-primary" disabled={saving}>
                {saving ? <LoaderCircle size={15} className="spin" /> : 'Save wedding details'}
              </button>
            </div>
          </form>
        </div>
      </article>
      <section className="celebrations-section" aria-labelledby="celebrations-heading">
        <div className="celebrations-heading">
          <div>
            <span className="eyebrow">EVERY CHAPTER, ALL IN ONE PLACE</span>
            <h2 id="celebrations-heading">Your celebrations</h2>
            <p>Add independent celebrations without changing your active wedding plan.</p>
          </div>
          <button type="button" className="button button-primary add-celebration-button" onClick={addCelebration}>
            <Plus size={16} /> Add Your Celebration
          </button>
        </div>
        {loadingCelebrations ? <div className="loading-state"><LoaderCircle size={22} className="spin" /><span>Loading your celebrations…</span></div>
          : <div className="celebrations-list">
              {celebrationsError && <div className="error-state"><p>{celebrationsError}</p><button type="button" className="button button-quiet" onClick={retryCelebrations}>Try again</button></div>}
              {drafts.map(draft => <CelebrationForm
                key={draft.key}
                values={draft.values}
                title="New celebration"
                busy={celebrationBusy}
                onChange={values => changeDraft(draft.key, values)}
                onSave={() => saveCelebrationForm(draft.values, draft.key)}
                onCancel={() => setDrafts(current => current.filter(item => item.key !== draft.key))}
                saveLabel="Save celebration"
              />)}
              {!celebrationsError && celebrations.map(celebration => editing[celebration.id]
                ? <CelebrationForm
                  key={celebration.id}
                  values={editing[celebration.id]}
                  title="Edit celebration"
                  busy={celebrationBusy}
                  onChange={values => changeEditing(celebration.id, values)}
                  onSave={() => saveCelebrationForm(editing[celebration.id])}
                  onCancel={() => setEditing(current => {
                    const updated = { ...current };
                    delete updated[celebration.id];
                    return updated;
                  })}
                  saveLabel="Save changes"
                />
                : <CelebrationCard
                  key={celebration.id}
                  celebration={celebration}
                  currency={wedding.currency}
                  busy={celebrationBusy}
                  onEdit={() => setEditing(current => ({ ...current, [celebration.id]: { ...celebration } }))}
                  onDelete={() => setRemoving(celebration)}
                />)}
              {!celebrationsError && !drafts.length && !celebrations.length && <div className="empty-state celebrations-empty">
                <div className="empty-icon"><Heart size={21} /></div>
                <h3>Make room for another celebration</h3>
                <p>Add another complete set of wedding details and a photo. It will be saved independently from your active wedding.</p>
                <button type="button" className="button button-quiet" onClick={addCelebration}><Plus size={15} /> Add your first celebration</button>
              </div>}
            </div>}
      </section>
      {removing && <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && !celebrationBusy && setRemoving(null)}>
        <section className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="delete-celebration-title">
          <span className="eyebrow">PLEASE CONFIRM</span>
          <h2 id="delete-celebration-title">Delete this celebration?</h2>
          <p>This celebration and its photo will be removed. This can’t be undone.</p>
          <div className="modal-actions">
            <button type="button" className="button button-quiet" disabled={celebrationBusy} onClick={() => setRemoving(null)}>Keep celebration</button>
            <button type="button" className="button button-danger" disabled={celebrationBusy} onClick={deleteCelebrationRecord}>{celebrationBusy ? 'Deleting…' : 'Delete celebration'}</button>
          </div>
        </section>
      </div>}
    </main>
  );
}

function blankCelebration() {
  return { bride_name: '', partner_name: '', wedding_date: '', venue_name: '', total_budget: '', wedding_style: '', photo_data: null };
}

function friendlyCelebrationError(error) {
  if (['PGRST204', 'PGRST205'].includes(error?.code)) {
    return 'The celebrations table is missing. Run database/migrations/003_wedding_celebrations.sql in your Supabase SQL Editor, then refresh this page.';
  }
  return friendlyError(error);
}

function CelebrationForm({ values, title, busy, onChange, onSave, onCancel, saveLabel }) {
  const notify = useToast();
  const [uploading, setUploading] = useState(false);

  async function handlePhotoChange(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      notify('Choose a JPEG, PNG, WebP, or GIF photo.', 'error');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      notify('Choose a photo smaller than 3 MB.', 'error');
      return;
    }
    setUploading(true);
    try {
      const photoData = await readPhoto(file);
      onChange({ ...values, photo_data: photoData });
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setUploading(false);
    }
  }

  return <form className="celebration-form-card" onSubmit={event => { event.preventDefault(); onSave(); }}>
    <div className="celebration-form-heading">
      <span className="celebration-form-mark"><Heart size={17} /></span>
      <div><span className="eyebrow">YOUR CELEBRATION</span><h3>{title}</h3></div>
    </div>
    <div className="celebration-fields">
      {celebrationFields.map(([key, label, type, maxLength]) => <label key={key}>
        <span>{label}</span>
        <input
          type={type}
          maxLength={maxLength}
          disabled={busy || uploading}
          min={type === 'number' ? '0' : undefined}
          step={type === 'number' ? '0.01' : undefined}
          value={values[key] ?? ''}
          onChange={event => onChange({ ...values, [key]: event.target.value })}
        />
      </label>)}
      <div className="celebration-photo-field">
        <span>Wedding Photo <small>Optional · up to 3 MB</small></span>
        {values.photo_data ? <div className="celebration-photo-preview">
          <img src={values.photo_data} alt="Celebration preview" />
          <button type="button" className="button button-quiet" disabled={busy || uploading} onClick={() => onChange({ ...values, photo_data: null })}><X size={14} /> Remove photo</button>
        </div> : <label className="celebration-photo-upload">
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={busy || uploading} onChange={handlePhotoChange} />
          {uploading ? <LoaderCircle size={17} className="spin" /> : <><ImagePlus size={18} /><span>Choose a wedding photo</span><Upload size={15} /></>}
        </label>}
      </div>
    </div>
    <div className="celebration-form-actions">
      <button type="button" className="button button-quiet" disabled={busy || uploading} onClick={onCancel}>Cancel</button>
      <button className="button button-primary" disabled={busy || uploading}>{busy ? <LoaderCircle size={15} className="spin" /> : <><Plus size={15} /> {saveLabel}</>}</button>
    </div>
  </form>;
}

function CelebrationCard({ celebration, currency, busy, onEdit, onDelete }) {
  const couple = [celebration.bride_name, celebration.partner_name].filter(Boolean).join(' & ');
  const amount = formatCelebrationBudget(celebration.total_budget, currency);
  return <article className="celebration-card">
    {celebration.photo_data
      ? <img className="celebration-card-photo" src={celebration.photo_data} alt={`${couple || 'Wedding'} celebration`} />
      : <div className="celebration-card-photo celebration-photo-placeholder"><Heart size={25} /></div>}
    <div className="celebration-card-main">
      <div className="celebration-card-title"><span className="eyebrow">YOUR CELEBRATION</span><h3>{couple || 'Wedding celebration'}</h3></div>
      <div className="celebration-card-facts">
        <span><UsersRound size={14} /><strong>Bride:</strong> {celebration.bride_name || 'Not set'}</span>
        <span><UsersRound size={14} /><strong>Partner:</strong> {celebration.partner_name || 'Not set'}</span>
        <span><CalendarDays size={14} /><strong>Date:</strong> {celebration.wedding_date || 'Not set'}</span>
        <span><MapPin size={14} /><strong>Venue:</strong> {celebration.venue_name || 'Not set'}</span>
        <span><Heart size={14} /><strong>Budget:</strong> {amount}</span>
        <span><Heart size={14} /><strong>Style:</strong> {celebration.wedding_style || 'Not set'}</span>
      </div>
    </div>
    <div className="celebration-card-actions">
      <button type="button" className="button button-quiet" disabled={busy} onClick={onEdit}><Pencil size={14} /> Edit</button>
      <button type="button" className="button button-danger" disabled={busy} onClick={onDelete}><Trash2 size={14} /> Delete</button>
    </div>
  </article>;
}

function formatCelebrationBudget(value, currency) {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: currency || 'USD' }).format(Number(value) || 0);
  } catch {
    return String(value || 0);
  }
}

function readPhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('The selected photo could not be read.'));
    reader.readAsDataURL(file);
  });
}
