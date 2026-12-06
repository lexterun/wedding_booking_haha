import { useState } from 'react';
import { CalendarHeart, LoaderCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createWedding } from '../services/plannerApi';
import { getLegacySnapshot, importLegacyPlannerData } from '../services/legacyImport';
import { friendlyError } from '../lib/supabase';
import { useToast } from '../context/ToastContext';

export default function OnboardingPage({user,onCreated}){
  const legacy=getLegacySnapshot();const notify=useToast();
  const [form,setForm]=useState({bride_name:legacy.wedding.bride||'',partner_name:legacy.wedding.partner||'',wedding_date:legacy.wedding.date||'',venue_name:legacy.wedding.venue||'',total_budget:legacy.wedding.budget||'',wedding_style:legacy.wedding.style||''});
  const [importOld,setImportOld]=useState(legacy.total>0),[busy,setBusy]=useState(false),[error,setError]=useState('');
  async function submit(event){
    event.preventDefault();setBusy(true);setError('');
    try{
      const wedding=await createWedding(user.id,form);let report=null;
      if(importOld&&legacy.total){try{report=await importLegacyPlannerData(wedding.id)}catch(importError){notify(`Wedding space created. Previous records remain saved in this browser; import could not finish: ${friendlyError(importError)}`,'error')}}
      onCreated(wedding,report);
    }catch(e){setError(friendlyError(e))}finally{setBusy(false)}
  }
  return <main className="setup-screen"><section className="onboarding-card"><div className="module-icon"><CalendarHeart size={21}/></div><div className="eyebrow">YOUR PRIVATE WEDDING SPACE</div><h1>Let’s start with the big picture.</h1><p>These details are saved to your account. You can update them any time.</p><Link className="button button-quiet" to="/appointments">Go to wedding appointments</Link><form className="onboarding-form" onSubmit={submit}><label>Bride’s name<input maxLength={120} value={form.bride_name} onChange={e=>setForm({...form,bride_name:e.target.value})}/></label><label>Partner’s name<input maxLength={120} value={form.partner_name} onChange={e=>setForm({...form,partner_name:e.target.value})}/></label><label>Wedding date<input type="date" value={form.wedding_date} onChange={e=>setForm({...form,wedding_date:e.target.value})}/></label><label>Venue<input maxLength={180} value={form.venue_name} onChange={e=>setForm({...form,venue_name:e.target.value})}/></label><label>Total budget<input type="number" min="0" step="0.01" value={form.total_budget} onChange={e=>setForm({...form,total_budget:e.target.value})}/></label><label>Wedding style<input maxLength={120} value={form.wedding_style} onChange={e=>setForm({...form,wedding_style:e.target.value})}/></label>{legacy.total>0&&<label className="legacy-import"><input type="checkbox" checked={importOld} onChange={e=>setImportOld(e.target.checked)}/><span>Import {legacy.total} records I added in the previous planner from this browser. Prototype starter examples are excluded; source records remain untouched.</span></label>}{error&&<div className="form-alert error">{error}</div>}<button className="button button-primary" disabled={busy}>{busy?<><LoaderCircle size={16} className="spin"/>{importOld?'Importing…':'Saving…'}</>:'Create my wedding space'}</button></form></section></main>;
}
