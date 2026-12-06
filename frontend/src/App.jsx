 import { useEffect, useState } from 'react';
import { BrowserRouter, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Armchair, BarChart3, CalendarDays, CalendarHeart, ChevronDown, ChevronLeft, CircleCheck, Clock3, DollarSign, Heart, Home, ListChecks, LoaderCircle, LogOut, Menu, Moon, Printer, Settings, Sparkles, Sun, UserRound, UsersRound, X } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { PlannerProvider, usePlanner } from './context/PlannerContext';
import { supabaseConfigured, friendlyError } from './lib/supabase';
import { getWedding } from './services/plannerApi';
import SetupPage from './pages/SetupPage';
import AuthPage from './pages/AuthPage';
import OnboardingPage from './pages/OnboardingPage';
import DashboardPage from './pages/DashboardPage';
import WeddingDetailsPage from './pages/WeddingDetailsPage';
import AppointmentsPage from './pages/AppointmentsPage';
import { BudgetTracker, GuestList, Vendors, SeatingChart, Timeline, WeddingDay, BridalParty, Honeymoon, Gifts, Splitter, Packing, Notes } from './pages/PlannerPages';

const groups=[
  {title:'OVERVIEW',items:[['Dashboard','/',Home],['Wedding Appointments','/appointments',CalendarHeart]]},
  {title:'PLANNING',items:[['Wedding Details','/wedding-details',Heart],['Guests Management','/guests',UsersRound],['Vendor Management','/vendors',Sparkles],['Budget Tracker','/budget',DollarSign],['Tasks & Checklist','/wedding-day',ListChecks],['Seating Chart','/seating',Armchair],['Timeline','/timeline',Clock3]]},
  {title:'WORKSPACE',items:[['Reports','/reports',BarChart3],['Settings','/settings',Settings]]},
];
const secondaryRouteTitles={
  '/bridal-party':'Bridal Party',
  '/gifts':'Gifts & Registry',
  '/honeymoon':'Honeymoon',
};

function App(){return <BrowserRouter><AuthProvider><ToastProvider><AppRoot/></ToastProvider></AuthProvider></BrowserRouter>}
function AppRoot(){
  const {loading,user,signOut}=useAuth();
  const notify=useToast();
  const where=useLocation();
  const [wedding,setWedding]=useState(null),[weddingLoading,setWeddingLoading]=useState(false),[weddingError,setWeddingError]=useState('');
  useEffect(()=>{
    if(!user||!supabaseConfigured){setWedding(null);return}
    let live=true;setWeddingLoading(true);setWeddingError('');
    getWedding(user.id).then(record=>{if(live)setWedding(record)}).catch(error=>{if(live)setWeddingError(friendlyError(error))}).finally(()=>{if(live)setWeddingLoading(false)});
    return()=>{live=false};
  },[user?.id]);
  if(!supabaseConfigured)return <SetupPage/>;
  if(loading)return <FullLoader label="Opening your private planning space…"/>;
  if(!user)return <AuthPage/>;
  if(weddingLoading)return <FullLoader label="Loading your wedding…"/>;
  if(weddingError)return <main className="setup-screen"><section className="setup-card"><div className="eyebrow">A CONNECTION ISSUE</div><h1>We couldn’t load your wedding details.</h1><p>{weddingError}</p><button className="button button-primary" onClick={()=>location.reload()}>Try again</button></section></main>;
  if(!wedding&&where.pathname==='/appointments')return <AppointmentsOnly onSignOut={signOut}/>;
  if(!wedding)return <OnboardingPage user={user} onCreated={(record,report)=>{setWedding(record);if(report?.errors?.length)notify(`Imported ${report.imported} records; ${report.errors.length} need attention. Original browser records were kept.`,'error');else if(report?.imported)notify(`Imported ${report.imported} previous planning records.`)}}/>;
  return <AppLayout wedding={wedding} setWedding={setWedding} onSignOut={signOut}/>;
}
function FullLoader({label}){return <main className="loading-screen"><div className="brand-seal">P</div><LoaderCircle size={23} className="spin"/><span>{label}</span></main>}
function AppointmentsOnly({onSignOut}){return <div className="app-shell"><div className="workspace" style={{width:'100%',marginLeft:0}}><header className="topbar"><div className="topbar-title"><CalendarDays size={14}/><span className="topbar-name">Wedding Appointments</span></div><div className="topbar-actions"><button className="print-button" onClick={onSignOut}>Sign out</button></div></header><AppointmentsPage/></div></div>}
function AppLayout({wedding,setWedding,onSignOut}){
  const [mobileOpen,setMobileOpen]=useState(false),[collapsed,setCollapsed]=useState(false),[profileOpen,setProfileOpen]=useState(false),[saveState,setSaveState]=useState('saved');
  const [theme,setTheme]=useState(()=>localStorage.getItem('planner-theme')||'light');
  useEffect(()=>{document.documentElement.dataset.theme=theme;localStorage.setItem('planner-theme',theme)},[theme]);
  const where=useLocation();
  const activeTitle=groups.flatMap(g=>g.items).find(([,to])=>to===where.pathname)?.[0]||secondaryRouteTitles[where.pathname]||'Dashboard';
  const days=wedding.wedding_date?Math.max(0,Math.ceil((new Date(`${wedding.wedding_date}T00:00:00`)-new Date())/86400000)):null;
  return (<div className={`app-shell ${collapsed?'sidebar-collapsed':''}`}><aside className={`sidebar ${mobileOpen?'open':''} ${collapsed?'collapsed':''}`}><button className="sidebar-close" onClick={()=>setMobileOpen(false)} aria-label="Close navigation"><X size={20}/></button><NavLink to="/" className="brand" onClick={()=>setMobileOpen(false)}><div className="brand-seal">P</div><div className="brand-name">PlanifyHer</div><div className="brand-subtitle">PLAN WITH INTENTION</div></NavLink><nav className="sidebar-nav" aria-label="Primary navigation">{groups.map(group=><section className="nav-section" key={group.title}><div className="nav-heading">{group.title}</div>{group.items.map(([label,path,Icon])=><NavLink key={path} to={path} end={path==='/'} onClick={()=>setMobileOpen(false)} className={({isActive})=>`nav-item ${isActive?'active':''}`} title={collapsed?label:undefined}><Icon size={17} strokeWidth={1.7}/><span>{label}</span></NavLink>)}</section>)}</nav><button className="sidebar-collapse" onClick={()=>setCollapsed(v=>!v)} aria-label={collapsed?'Expand sidebar':'Collapse sidebar'}><ChevronLeft size={17}/></button><div className="sidebar-bottom"><span><Sparkles size={14}/> Made for your moment</span></div></aside>{mobileOpen&&<button className="sidebar-backdrop" aria-label="Close menu" onClick={()=>setMobileOpen(false)}/>}
    <div className="workspace"><header className="topbar"><button className="mobile-menu" aria-label="Open navigation" onClick={()=>setMobileOpen(true)}><Menu size={20}/></button><div className="topbar-title">{where.pathname==='/'?<><CalendarDays size={14}/><span>{[wedding.bride_name,wedding.partner_name].filter(Boolean).join(' & ')||'Dexter & Louise'}</span>{days!==null&&<><span className="topbar-divider">·</span><span>{days} Days to Go</span></>}</>:<><span className="topbar-name">{activeTitle}</span><span className="topbar-divider">·</span><span>{[wedding.bride_name,wedding.partner_name].filter(Boolean).join(' & ')||'Your wedding'}</span></>}</div><div className="topbar-actions"><span className={`saved ${saveState==='error'?'save-error':''} ${saveState==='unsaved'?'save-unsaved':''}`}>{saveState==='saving'?<LoaderCircle size={13} className="spin"/>:saveState==='error'?<X size={13}/>:saveState==='unsaved'?<Clock3 size={13}/>:<CircleCheck size={13}/>} {saveState==='saving'?'Saving...':saveState==='error'?'Save Failed':saveState==='unsaved'?'Unsaved Changes':'All Changes Saved'}</span><button className="theme-button" onClick={()=>setTheme(v=>v==='dark'?'light':'dark')} title="Toggle theme" aria-label="Toggle theme">{theme==='dark'?<Sun size={16}/>:<Moon size={16}/>}</button><button className="print-button" onClick={()=>window.print()}><PrinterIcon/> Print</button><div className="profile-menu"><button className="profile-button" onClick={()=>setProfileOpen(v=>!v)} aria-label="Open profile menu"><span>{(wedding.bride_name||'P').charAt(0)}</span><ChevronDown size={13}/></button>{profileOpen&&<div className="profile-dropdown"><button onClick={()=>{setProfileOpen(false);window.location.assign('/settings')}}><Settings size={14}/> Settings</button><button onClick={()=>{setProfileOpen(false);onSignOut()}}><LogOut size={14}/> Logout</button></div>}</div></div></header>
      <PlannerProvider value={{wedding,weddingId:wedding.id,setWedding,setSaveState}}><Routes><Route path="/" element={<DashboardPage/>}/><Route path="/appointments" element={<AppointmentsPage/>}/><Route path="/wedding-details" element={<WeddingDetailsPage/>}/><Route path="/budget" element={<BudgetTracker/>}/><Route path="/guests" element={<GuestList/>}/><Route path="/vendors" element={<Vendors/>}/><Route path="/seating" element={<SeatingChart/>}/><Route path="/timeline" element={<Timeline/>}/><Route path="/wedding-day" element={<WeddingDay/>}/><Route path="/bridal-party" element={<BridalParty/>}/><Route path="/honeymoon" element={<Honeymoon/>}/><Route path="/gifts" element={<Gifts/>}/><Route path="/reports" element={<ReportsPage/>}/><Route path="/settings" element={<SettingsPage/>}/><Route path="*" element={<Navigate to="/" replace/>}/></Routes></PlannerProvider>
    </div></div>
  );
}

function ReportsPage(){const {wedding}=usePlanner();return <main className="module-page"><div className="module-heading"><div className="module-icon"><BarChart3 size={22}/></div><div><span className="eyebrow">THE BIG PICTURE</span><h1>Wedding Reports</h1><p>Summary insights for your current planning progress.</p></div></div><div className="panel lower-panel"><div className="panel-heading"><span>REPORT SUMMARY</span><h2>{wedding.bride_name||'Bride'} & {wedding.partner_name||'Partner'}</h2></div><div className="module-summary" style={{marginTop:18}}><span>Wedding date<strong>{wedding.wedding_date||'Not set'}</strong></span><span>Venue<strong>{wedding.venue_name||'Not set'}</strong></span><span>Budget<strong>{wedding.total_budget||0}</strong></span></div><button className="button button-primary" onClick={()=>window.print()}>Print report</button></div></main>}

function SettingsPage(){const {wedding,setWedding,setSaveState}=usePlanner();const [theme,setTheme]=useState(()=>localStorage.getItem('planner-theme')||'light');function toggle(){const next=theme==='dark'?'light':'dark';setTheme(next);document.documentElement.dataset.theme=next;localStorage.setItem('planner-theme',next)}return <main className="module-page"><div className="module-heading"><div className="module-icon"><Settings size={22}/></div><div><span className="eyebrow">YOUR WORKSPACE</span><h1>Settings</h1><p>Personalize your planning experience.</p></div></div><section className="panel lower-panel"><div className="panel-heading"><span>PREFERENCES</span><h2>Appearance & account</h2></div><div className="settings-grid"><button className="settings-row" onClick={toggle}>{theme==='dark'?<Moon size={18}/>:<Sun size={18}/>}<span><strong>Theme</strong><small>{theme==='dark'?'Dark':'Light'} appearance</small></span><ChevronRightIcon/></button><div className="settings-row"><UserRound size={18}/><span><strong>Couple</strong><small>{wedding.bride_name||'Bride'} & {wedding.partner_name||'Partner'}</small></span></div></div></section></main>}
function PrinterIcon(){return <Printer size={14}/>} 
function ChevronRightIcon(){return <span className="settings-chevron">›</span>}
export default App;
