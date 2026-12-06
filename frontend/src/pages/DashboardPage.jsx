import { useEffect, useState } from 'react';
import { ArrowUpRight, CalendarDays, CheckCircle2, ChevronRight, Clock3, DollarSign, Gift, Heart, LoaderCircle, MapPin, Pencil, Plane, Sparkles, UserRound, UsersRound, WalletCards } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { listActivity, listRecords } from '../services/plannerApi';
import { friendlyError } from '../lib/supabase';
import { calculateDashboardMetrics } from '../lib/plannerMetrics';
import { usePlanner } from '../context/PlannerContext';
import WeddingPhotoPicker from '../components/common/WeddingPhotoPicker';

const quickLinks=[['Budget Tracker','/budget',DollarSign],['Guest List','/guests',UsersRound],['Vendors','/vendors',WalletCards],['Seating Chart','/seating',CalendarDays],['Timeline','/timeline',Clock3],['Bridal Party','/bridal-party',Heart],['Honeymoon','/honeymoon',Plane],['Gifts','/gifts',Gift]];
export default function DashboardPage(){
  const {wedding,weddingId}=usePlanner(),navigate=useNavigate();
  const [guests,setGuests]=useState([]),[expenses,setExpenses]=useState([]),[tasks,setTasks]=useState([]),[activity,setActivity]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
  async function refresh(){setLoading(true);setError('');try{const [g,e,t,a]=await Promise.all([listRecords('guests',weddingId),listRecords('budget',weddingId),listRecords('weddingDay',weddingId),listActivity(weddingId)]);setGuests(g);setExpenses(e);setTasks(t);setActivity(a)}catch(e){setError(friendlyError(e))}finally{setLoading(false)}}
  useEffect(()=>{refresh()},[weddingId]);
  const metrics=calculateDashboardMetrics(wedding,guests,expenses,tasks);
  const {committed:spent,totalBudget:budget,confirmed,completed:complete,daysRemaining:remainingDays,guestPercent,taskPercent}=metrics;
  return <main className="dashboard">
    <section className="dashboard-heading" aria-labelledby="dashboard-title">
      <div className="dashboard-welcome"><h1 id="dashboard-title"><small>Welcome back, {wedding.bride_name?.split(' ')[0] || 'Dexter'}!</small>Good things are taking shape.</h1><p>Your dream wedding is closer than you think. <Heart size={15}/></p></div>
      <div className="dashboard-occasion"><span><Heart size={14}/>{wedding.bride_name||'Bride'} &amp; {wedding.partner_name||'Partner'}</span><span><CalendarDays size={14}/>{remainingDays===null?'Date to come':`${remainingDays} days to go`}</span></div>
    </section>
    {loading?<div className="loading-state"><LoaderCircle size={23} className="spin"/>Gathering your wedding details…</div>:error?<div className="error-state"><p>{error}</p><button className="button button-quiet" onClick={refresh}>Try again</button></div>:<>
    <section className="stats-grid" aria-label="Wedding summary">
      <Stat icon={DollarSign} label="Total budget" value={money(budget,wedding.currency)} detail={`${money(metrics.remainingBudget,wedding.currency)} remaining · ${money(spent,wedding.currency)} spent`} progress={budget?Math.min(100,spent/budget*100):0}/>
      <Stat icon={Clock3} label="Days until wedding" value={remainingDays??'—'} detail={wedding.wedding_date?formatDate(wedding.wedding_date):'Choose your wedding date'}/>
      <Stat icon={UsersRound} label="Guests confirmed" value={`${confirmed} / ${guests.length}`} detail={`${guestPercent}% of invited guests`} progress={guestPercent}/>
      <Stat icon={CheckCircle2} label="Tasks completed" value={`${complete} / ${tasks.length}`} detail={`${taskPercent}% of day-of checklist`} progress={taskPercent}/>
    </section>
    <section className="dashboard-primary-grid" aria-label="Wedding details and planning links">
      <article className="panel wedding-details">
        <div className="panel-heading"><div className="details-heading-icon"><Clock3 size={15}/><h2>Your Wedding Details</h2></div>
          <button className="button details-edit" type="button" onClick={()=>navigate('/wedding-details')}><Pencil size={13}/> Edit Details</button>
        </div>
        <div className="wedding-details-layout">
          <WeddingPhotoPicker weddingId={weddingId}/>
          <dl className="wedding-facts">{[['Bride’s Name',wedding.bride_name,UserRound],['Partner’s Name',wedding.partner_name,UserRound],['Wedding Date',wedding.wedding_date?formatDate(wedding.wedding_date):'Not set',CalendarDays],['Venue Name',wedding.venue_name,MapPin],['Total Budget',money(budget,wedding.currency),DollarSign],['Wedding Style',wedding.wedding_style,Sparkles]].map(([label,value,Icon])=><div className="wedding-fact" key={label}><dt><Icon size={10}/>{label}</dt><dd><Icon size={10}/><span>{value||'Not set'}</span></dd></div>)}</dl>
        </div>
        <div className="wedding-details-flourish" aria-hidden="true"><span/><Heart size={10}/><span/></div>
      </article>
      <article className="panel quick-navigation">
        <div className="panel-heading"><div><span>YOUR PLANNING DESK</span><h2>Quick navigation</h2></div></div>
        <div className="quick-grid">{quickLinks.map(([label,path,Icon])=><button key={path} className="quick-link" onClick={()=>navigate(path)}><Icon size={19}/><span>{label}</span><ChevronRight size={15} className="quick-arrow"/></button>)}</div>
      </article>
    </section>
    <section className="dashboard-lower" aria-label="Planning progress and recent activity">
      <article className="panel lower-panel planning-progress">
        <div className="panel-heading"><div><span>PLANNING PROGRESS</span><h2>Your progress</h2></div><small>Based on your day-of checklist</small></div>
        <div className="progress-layout"><div className="progress-ring" role="progressbar" aria-label="Task completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow={taskPercent} style={{'--progress':`${taskPercent*3.6}deg`}}><div><strong>{taskPercent}%</strong></div></div><div className="progress-totals"><span><strong>{complete}</strong>Completed tasks</span><span><strong>{tasks.length-complete}</strong>Pending tasks</span></div><button className="button button-primary" onClick={()=>navigate('/wedding-day')}>View checklist <ArrowUpRight size={14}/></button></div>
      </article>
      <article className="panel lower-panel recent-activity">
        <div className="panel-heading"><div><span>RECENT ACTIVITY</span><h2>Your latest updates</h2></div></div>
        {activity.length?<div className="activity-list">{activity.map(item=><div className="activity-row" key={item.id}><span className="activity-dot"/><div><span>{item.message}</span><time dateTime={item.created_at}>{formatActivityDate(item.created_at)}</time></div></div>)}</div>:<p className="subtle-empty">Your recent planning updates will appear here.</p>}
      </article>
    </section>
    <footer className="dashboard-footer"><div className="footer-seal">P</div><div className="footer-brand">PlanifyHer</div><div className="footer-meta">A thoughtful space for your once-in-a-lifetime day · Your plans are private</div></footer></>}
  </main>
}
function Stat({icon:Icon,label,value,detail,progress}){return <article className="stat-card"><div className="stat-label"><Icon size={17}/><span>{label}</span></div><div className="stat-value">{value}</div><div className="stat-detail">{detail}</div>{progress!==undefined&&<div className="progress-track" aria-hidden="true"><div className="progress-fill" style={{width:`${progress||0}%`}}/></div>}</article>}
function money(value,currency='USD'){try{return new Intl.NumberFormat(undefined,{style:'currency',currency:currency||'USD'}).format(Number(value)||0)}catch{return String(value)}}
function formatDate(value){const d=new Date(`${value}T00:00:00`);return Number.isNaN(d.getTime())?value:d.toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'})}
function formatActivityDate(value){const date=new Date(value);return Number.isNaN(date.getTime())?'Date unavailable':date.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})}
