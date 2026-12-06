import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Download, LoaderCircle, Plus, Printer, Search, Settings2, Trash2, X } from 'lucide-react';
import { deleteRecord, listRecords, listVendors, logActivity, saveRecord } from '../../services/plannerApi';
import { friendlyError } from '../../lib/supabase';
import { useToast } from '../../context/ToastContext';
import { usePlanner } from '../../context/PlannerContext';
import { toCsv } from '../../lib/csv';
import TimelineCalendar from './TimelineCalendar';
import { getCalendarWeekStart, shiftCalendarWeek } from '../../lib/timelineCalendar';

const PAGE_SIZE = 12;
const asLocalInput = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Date(date.getTime() - date.getTimezoneOffset()*60000).toISOString().slice(0,16);
};
export function downloadCsv(filename, rows, columns) {
  if (!rows.length) return false;
  const content = toCsv(rows,columns);
  const url = URL.createObjectURL(new Blob(['\ufeff',content],{type:'text/csv;charset=utf-8'}));
  const anchor=document.createElement('a');anchor.href=url;anchor.download=filename;anchor.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);return true;
}

function formValue(field,value){return field.type==='datetime-local'?asLocalInput(value):value??''}
function databaseValue(field,value){
  if(field.type==='number')return value===''?0:Number(value);
  if(field.type==='checkbox')return Boolean(value);
  if(field.type==='datetime-local')return value?new Date(value).toISOString():null;
  return value===''?null:value;
}

export default function RecordManager({collectionKey,title,eyebrow,description,fields,primary,meta=[],filters=[],summary,extraHeader,emptyText,onSaveState}){
  const {weddingId,wedding,setSaveState}=usePlanner();
  const notify=useToast();
  const [records,setRecords]=useState([]),[loading,setLoading]=useState(true),[loadError,setLoadError]=useState('');
  const [relatedVendors,setRelatedVendors]=useState([]);
  const [query,setQuery]=useState(''),[filterValues,setFilterValues]=useState({}),[dateRange,setDateRange]=useState({from:'',to:''}),[page,setPage]=useState(1);
  const [editor,setEditor]=useState(null),[form,setForm]=useState({}),[busy,setBusy]=useState(false),[remove,setRemove]=useState(null);
  const [timelineView,setTimelineView]=useState('timeline'),[weekStart,setWeekStart]=useState(()=>getCalendarWeekStart(wedding?.wedding_date));
  async function refresh(){
    if(!weddingId)return;
    setLoading(true);setLoadError('');
    try{setRecords(await listRecords(collectionKey,weddingId,{limit:2000}));}
    catch(error){setLoadError(friendlyError(error));}
    finally{setLoading(false);}
  }
  useEffect(()=>{refresh()},[collectionKey,weddingId]);
  useEffect(()=>{if(collectionKey==='timeline')setWeekStart(getCalendarWeekStart(wedding?.wedding_date))},[collectionKey,wedding?.wedding_date]);
  useEffect(()=>{if(collectionKey==='budget'&&weddingId)listVendors(weddingId).then(setRelatedVendors).catch(()=>setRelatedVendors([]))},[collectionKey,weddingId]);
  const visible=useMemo(()=>records.filter(record=>{
    const search=Object.values(record).join(' ').toLowerCase().includes(query.trim().toLowerCase());
    const dateOk=collectionKey!=='budget'||((!dateRange.from||String(record.expense_date||'')>=dateRange.from)&&(!dateRange.to||String(record.expense_date||'')<=dateRange.to));
    return search&&dateOk&&filters.every(({key})=>!filterValues[key]||String(record[key]??'')===filterValues[key]);
  }),[records,query,filters,filterValues,dateRange,collectionKey]);
  const pageCount=Math.max(1,Math.ceil(visible.length/PAGE_SIZE));
  const shown=visible.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE);
  const primaryCheckbox=fields.find(field=>field.type==='checkbox'&&field.inlineToggle);
  const completionCheckbox=fields.find(field=>field.type==='checkbox'&&field.primaryToggle);
  useEffect(()=>setPage(1),[query,filterValues,dateRange]);
  function openEditor(record=null){
    setEditor(record?.id||'new');
    setForm(record?Object.fromEntries(fields.map(field=>[field.key,formValue(field,record[field.key])])):Object.fromEntries(fields.map(field=>[field.key,field.defaultValue??(field.type==='checkbox'?false:'')])));
  }
  function closeEditor(){setEditor(null);setSaveState('saved')}
  async function submit(event){
    event.preventDefault();setBusy(true);(onSaveState||setSaveState)?.('saving');
    try{
      const payload=Object.fromEntries(fields.map(field=>[field.key,databaseValue(field,form[field.key])]));
      for(const field of fields)if(field.optionsKey==='vendors'&&!field.required&&!payload[field.key])payload[field.key]=null;
      if(editor!=='new')payload.id=editor;
      const saved=await saveRecord(collectionKey,weddingId,payload);
      await refresh();setEditor(null);(onSaveState||setSaveState)?.('saved');notify(`${entityName(collectionKey)} ${editor==='new'?'added':'updated'}.`);
      logActivity(weddingId,`${title} ${editor==='new'?'added':'updated'}: ${saved[primary]||''}`).catch(()=>{});
    }catch(error){(onSaveState||setSaveState)?.('error');notify(friendlyError(error),'error');}
    finally{setBusy(false);}
  }
  async function removeRecord(){
    setBusy(true);(onSaveState||setSaveState)?.('saving');
    try{await deleteRecord(collectionKey,weddingId,remove.id);await refresh();setRemove(null);(onSaveState||setSaveState)?.('saved');notify('Entry deleted.');logActivity(weddingId,`${title} deleted: ${remove[primary]||''}`).catch(()=>{});}
    catch(error){(onSaveState||setSaveState)?.('error');notify(friendlyError(error),'error');}
    finally{setBusy(false);}
  }
  function exportRows(){const cols=fields.map(({key,label})=>[key,label]);if(['budget','vendors'].includes(collectionKey))cols.push(['payment_status','Payment status']);const exportData=collectionKey==='budget'?visible.map(row=>({...row,vendor_id:relatedVendors.find(vendor=>vendor.id===row.vendor_id)?.name||''})):visible;if(downloadCsv(`${collectionKey}-plan.csv`,exportData,cols))notify('CSV export downloaded.');else notify('There are no records to export.','error');}
  async function toggleField(record,field){setSaveState('saving');try{await saveRecord(collectionKey,weddingId,{...record,[field.key]:!record[field.key]});await refresh();setSaveState('saved');logActivity(weddingId,`${entityName(collectionKey)} ${record[primary]} ${record[field.key]?'reopened':'completed'}`).catch(()=>{})}catch(error){setSaveState('error');notify(friendlyError(error),'error')}}

  return <main className="module-page">
    <div className="module-heading"><div className="module-icon">{summary?.icon&&<summary.icon size={21}/>}</div><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div></div>
    {summary?.content?.({records,wedding})}
    {collectionKey==='timeline'&&<div className="timeline-viewbar"><span>VIEW</span><div role="group" aria-label="Timeline view"><button className={timelineView==='timeline'?'active':''} aria-pressed={timelineView==='timeline'} onClick={()=>setTimelineView('timeline')}>Timeline</button><button className={timelineView==='list'?'active':''} aria-pressed={timelineView==='list'} onClick={()=>setTimelineView('list')}>Task list</button></div></div>}
    <div className="module-toolbar"><label className="search-box"><Search size={16}/><input aria-label={`Search ${title}`} value={query} onChange={e=>setQuery(e.target.value)} placeholder={`Search ${title.toLowerCase()}…`}/></label><div className="toolbar-actions">{collectionKey==='budget'&&<div className="date-filter"><label>From<input type="date" value={dateRange.from} onChange={e=>setDateRange({...dateRange,from:e.target.value})}/></label><label>To<input type="date" value={dateRange.to} onChange={e=>setDateRange({...dateRange,to:e.target.value})}/></label></div>}{filters.map(({key,label,options})=><select className="filter-select" key={key} aria-label={label} value={filterValues[key]||''} onChange={e=>setFilterValues(prev=>({...prev,[key]:e.target.value}))}><option value="">All {label.toLowerCase()}</option>{options.map(option=><option key={option} value={option}>{option==='true'?'Yes':option==='false'?'No':option}</option>)}</select>)}<button className="button button-quiet export-button" onClick={exportRows}><Download size={15}/> Export CSV</button><button className="button button-quiet print-module" onClick={()=>window.print()}><Printer size={15}/> Print</button><button className="button button-primary" onClick={()=>openEditor()}><Plus size={16}/> Add</button></div></div>
    {extraHeader?.({records,refresh})}
    {loading?<div className="loading-state"><LoaderCircle className="spin" size={24}/><span>Loading your {title.toLowerCase()}…</span></div>:loadError?<div className="error-state"><p>{loadError}</p><button className="button button-quiet" onClick={refresh}>Try again</button></div>:collectionKey==='timeline'&&timelineView==='timeline'?<TimelineCalendar events={visible} weekStart={weekStart} weddingDate={wedding?.wedding_date} onPrevious={()=>setWeekStart(current=>shiftCalendarWeek(current,-1))} onNext={()=>setWeekStart(current=>shiftCalendarWeek(current,1))} onWeddingWeek={()=>setWeekStart(getCalendarWeekStart(wedding?.wedding_date))} onEdit={openEditor} onDelete={setRemove} onToggle={record=>toggleField(record,{key:'is_complete'})}/>:shown.length?<section className="record-list" aria-label={title}>
      {shown.map(record=><article className={`record-card ${collectionKey==='timeline'&&new Date(record.starts_at)>=new Date()&&!record.is_complete?'upcoming-event':''}`} key={record.id}>{primaryCheckbox&&<button className={`task-check ${record[primaryCheckbox.key]?'checked':''}`} aria-label={`Toggle ${primaryCheckbox.label} for ${record[primary]}`} onClick={()=>toggleField(record,primaryCheckbox)}><Check size={14}/></button>}
       <div className="record-main"><h3 className={completionCheckbox&&record[completionCheckbox.key]?'is-done':''}>{record[primary]||'Untitled'}{collectionKey==='timeline'&&new Date(record.starts_at)>=new Date()&&!record.is_complete&&<span className="upcoming-tag">UPCOMING</span>}</h3><div className="record-meta">{meta.map(({key,label,type})=>record[key]!=null&&record[key]!==''&&<span key={key}>{type==='badge'?<b className={`status-pill status-${String(record[key]).toLowerCase().replaceAll(' ','-')}`}>{formatBadge(key,record[key])}</b>:type==='link'?<><strong>{label}:</strong> {safeImage(record[key])?<a href={safeImage(record[key])} target="_blank" rel="noreferrer">Open</a>:'Invalid link'}</>:type==='vendor'?<><strong>{label}:</strong> {relatedVendors.find(vendor=>vendor.id===record[key])?.name||'Vendor removed'}</>:<><strong>{label}:</strong> {type==='money'?formatMoney(record[key],wedding?.currency):type==='date'?formatDate(record[key]):type==='datetime'?formatDateTime(record[key]):String(record[key])}</>}</span>)}</div>{fields.filter(field=>field.type==='textarea'&&record[field.key]).map(field=><details className="record-detail" key={field.key}><summary>{field.label}</summary><p>{record[field.key]}</p></details>)}</div>
       {record.image_url&&<img className="gift-thumb" src={safeImage(record.image_url)} alt="" onError={event=>event.currentTarget.hidden=true}/>}
       <div className="record-actions"><button className="icon-button" title="Edit" aria-label={`Edit ${record[primary]}`} onClick={()=>openEditor(record)}><Settings2 size={16}/></button><button className="icon-button delete" title="Delete" aria-label={`Delete ${record[primary]}`} onClick={()=>setRemove(record)}><Trash2 size={15}/></button></div></article>)}
      <div className="pagination"><span>{visible.length?`${(page-1)*PAGE_SIZE+1}–${Math.min(page*PAGE_SIZE,visible.length)} of ${visible.length}`:'0 records'}</span><div><button disabled={page<=1} onClick={()=>setPage(p=>p-1)} aria-label="Previous page"><ChevronLeft size={17}/></button><span>Page {page} of {pageCount}</span><button disabled={page>=pageCount} onClick={()=>setPage(p=>p+1)} aria-label="Next page"><ChevronRight size={17}/></button></div></div>
    </section>:<div className="empty-state"><div className="empty-icon">{summary?.icon&&<summary.icon size={22}/>}</div><h3>{query||Object.values(filterValues).some(Boolean)?'No matching entries':'Your planning list is ready'}</h3><p>{query?'Try another search or clear a filter.':emptyText||`Add your first ${title.toLowerCase().replace(/s$/,'')} when you are ready.`}</p>{!query&&<button className="button button-quiet" onClick={()=>openEditor()}><Plus size={15}/> Add first entry</button>}</div>}
    <div className="module-footnote">Records are saved to your private wedding database.</div>
    {editor!==null&&<div className="modal-backdrop" onChange={()=>setSaveState('unsaved')} onMouseDown={e=>e.target===e.currentTarget&&!busy&&closeEditor()}><form className="edit-modal" onSubmit={submit}><button type="button" className="modal-close" disabled={busy} onClick={closeEditor} aria-label="Close"><X size={18}/></button><span className="eyebrow">{editor==='new'?'ADD TO YOUR PLAN':'UPDATE YOUR PLAN'}</span><h2>{editor==='new'?`Add ${title.toLowerCase().replace(/s$/,'')}`:`Edit ${title.toLowerCase().replace(/s$/,'')}`}</h2><div className="modal-fields">{fields.map(field=><label key={field.key} className={field.type==='textarea'?'full':''}><span>{field.label}{field.required&&<i> *</i>}</span>{field.type==='select'?<select required={field.required} value={form[field.key]??''} onChange={e=>setForm({...form,[field.key]:e.target.value})}><option value="">Choose…</option>{(field.optionsKey==='vendors'?relatedVendors.map(v=>({value:v.id,label:v.name})):field.options).map(option=>typeof option==='string'?<option key={option} value={option}>{option}</option>:<option key={option.value} value={option.value}>{option.label}</option>)}</select>:field.type==='textarea'?<textarea rows={3} required={field.required} maxLength={field.maxLength||4000} value={form[field.key]??''} onChange={e=>setForm({...form,[field.key]:e.target.value})}/>:field.type==='checkbox'?<input className="checkbox-input" type="checkbox" checked={!!form[field.key]} onChange={e=>setForm({...form,[field.key]:e.target.checked})}/>:<input required={field.required} type={field.type||'text'} min={field.type==='number'?(field.min??'0'):undefined} max={field.max} step={field.type==='number'?'0.01':undefined} maxLength={field.maxLength||undefined} value={form[field.key]??''} onChange={e=>setForm({...form,[field.key]:e.target.value})}/>}</label>)}</div><div className="modal-actions"><button type="button" className="button button-quiet" disabled={busy} onClick={closeEditor}>Cancel</button><button className="button button-primary" disabled={busy}>{busy?<LoaderCircle className="spin" size={15}/>:<Check size={15}/>} {busy?'Saving…':'Save entry'}</button></div></form></div>}
    {remove&&<div className="modal-backdrop"><section className="confirm-modal"><div className="eyebrow">PLEASE CONFIRM</div><h2>Delete this entry?</h2><p><strong>{remove[primary]}</strong> will be removed from your wedding plan. This can’t be undone.</p><div className="modal-actions"><button className="button button-quiet" disabled={busy} onClick={()=>setRemove(null)}>Keep entry</button><button className="button button-danger" disabled={busy} onClick={removeRecord}>{busy?'Deleting…':'Delete entry'}</button></div></section></div>}
  </main>;
}

function formatMoney(value,currency='USD'){try{return new Intl.NumberFormat(undefined,{style:'currency',currency:currency||'USD'}).format(Number(value)||0)}catch{return `${value}`}}
function formatDate(value){const date=new Date(/^\d{4}-\d{2}-\d{2}$/.test(String(value))?`${value}T00:00:00`:value);return Number.isNaN(date.getTime())?String(value):date.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}
function formatDateTime(value){const date=new Date(value);return Number.isNaN(date.getTime())?String(value):date.toLocaleString(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})}
function formatBadge(key,value){if(typeof value==='boolean')return key==='is_complete'?(value?'Complete':'Open'):key==='is_reminder'?(value?'Reminder':'Regular'):key==='is_purchased'?(value?'Purchased':'Available'):key==='is_packed'?(value?'Packed':'Not packed'):value?'Yes':'No';return value}
function safeImage(value){try{const url=new URL(value);return ['https:','http:'].includes(url.protocol)?url.href:''}catch{return ''}}
function entityName(key){return ({budget:'Expense',guests:'Guest',vendors:'Vendor',seating:'Table',timeline:'Timeline event',weddingDay:'Wedding-day task',bridalParty:'Bridal party member',honeymoon:'Honeymoon plan',gifts:'Registry item',splitter:'Shared expense',packing:'Packing item',notes:'Note'})[key]||'Entry'}
