import { supabase } from '../lib/supabase.js';
import { assignGuest, saveRecord, listGuests } from './plannerApi.js';

const keys={budget:'budget',guests:'guests',vendors:'vendors',seating:'seating',timeline:'timeline',weddingDay:'wedding-day',bridalParty:'bridal-party',honeymoon:'honeymoon',gifts:'gifts',splitter:'splitter',packing:'packing',notes:'notes'};
const prototypes={
  budget:[{item:'Venue deposit',category:'Venue',amount:'3000',paid:'Deposit paid'},{item:'Photographer',category:'Photography',amount:'2400',paid:'Unpaid'}],
  guests:[{name:'Olivia Bennett',email:'olivia@example.com',group:'Bride’s family',rsvp:'Attending',meal:'Vegetarian'},{name:'Noah Carter',email:'noah@example.com',group:'Friends',rsvp:'Awaiting reply',meal:'Not selected'}],
  vendors:[{name:'The Grand Conservatory',service:'Venue',contact:'hello@grandconservatory.com',amount:'8500',status:'Deposit paid'},{name:'Luna Rose Studio',service:'Photography',contact:'(555) 204-0188',amount:'2400',status:'Not paid'}],
  seating:[{table:'Garden table 1',seats:'8',guests:'Olivia Bennett, Noah Carter',notes:'Near the dance floor'},{table:'Garden table 2',seats:'8',guests:'',notes:''}],
  timeline:[{time:'15:00',event:'Guest arrival',date:'2027-02-25',notes:'Welcome drinks in the garden'},{time:'16:00',event:'Ceremony',date:'2027-02-25',notes:'The Conservatory lawn'}],
  weddingDay:[{done:false,task:'Collect the rings',time:'14:00',owner:'Maid of honor',notes:''},{done:false,task:'Pack emergency kit',time:'12:00',owner:'Bride',notes:'Keep with bridal party'}],
  bridalParty:[{name:'Olivia Bennett',role:'Maid of honor',contact:'olivia@example.com',outfit:'Dusty rose, size 6',notes:'Speech confirmed'}],
  honeymoon:[{item:'Departure flight',type:'Flight',date:'2027-02-27',location:'Maldives',confirmation:''}],
  gifts:[{from:'Olivia Bennett',gift:'Crystal serving set',received:'',thankyou:'Not yet',notes:''}],
  splitter:[{expense:'Bridal shower brunch',amount:'240',people:'4',share:'60',status:'Pending'}],
  packing:[{packed:false,item:'Wedding shoes',category:'Wedding day',quantity:'1',notes:''},{packed:false,item:'Passports',category:'Documents',quantity:'2',notes:'Check expiry dates'}],
  notes:[{title:'Ceremony reading',category:'Idea',date:'',body:'Ask Olivia to read “Union” by Robert Fulghum.'}],
};
const baseline={bride:'Emma',partner:'James',date:'2027-02-25',venue:'The Grand Conservatory',budget:'32000',style:'Garden romantic'};
function read(storage,key,fallback){try{const value=JSON.parse(storage.getItem(key));return value??fallback}catch{return fallback}}
export function getLegacySnapshot(storage=globalThis.localStorage){
  if(!storage)return {counts:{},total:0,wedding:{}};
  const counts={};let total=0;
  for(const [key,old] of Object.entries(keys)){
    const rows=read(storage,`planifyher-${old}`,[]);
    const count=(Array.isArray(rows)?rows:[]).filter(row=>!isUnchangedPrototype(key,row)).length;
    counts[key]=count;total+=count;
  }
  const old=read(storage,'planifyher-wedding',{});
  const wedding={};for(const [key,value] of Object.entries({bride:'bride',partner:'partner',date:'date',venue:'venue',budget:'budget',style:'style'}))if(old[value]&&String(old[value])!==baseline[value])wedding[key]=old[value];
  return {counts,total,wedding};
}
function isUnchangedPrototype(key,row){
  if(!String(row.id||'').startsWith('seed-'))return false;
  const samples=prototypes[key]||[];
  const identity={budget:'item',guests:'name',vendors:'name',seating:'table',timeline:'event',weddingDay:'task',bridalParty:'name',honeymoon:'item',gifts:'gift',splitter:'expense',packing:'item',notes:'title'}[key];
  const sample=samples.find(item=>item[identity]===row[identity]);
  return Boolean(sample&&Object.keys(sample).every(field=>String(sample[field]??'')===String(row[field]??''))&&Object.keys(row).filter(field=>field!=='id').every(field=>Object.hasOwn(sample,field)));
}

export async function importLegacyPlannerData(weddingId,storage=globalThis.localStorage){
  if(!storage)return {imported:0,errors:[]};
  const {data: wedding,error: loadError}=await supabase.from('weddings').select('legacy_imported_at').eq('id',weddingId).single();
  if(loadError)throw loadError;
  if(wedding.legacy_imported_at)return {imported:0,errors:[],alreadyImported:true};
  const raw={};for(const [key,old] of Object.entries(keys)){const rows=read(storage,`planifyher-${old}`,[]);raw[key]=(Array.isArray(rows)?rows:[]).filter(row=>!isUnchangedPrototype(key,row))}
  let imported=0;const errors=[];
  async function put(collection,record,source){try{const saved=await saveRecord(collection,weddingId,record);imported+=1;return saved}catch(error){errors.push(`${source}: ${error.message||'could not import'}`);return null}}

  for(const row of raw.guests)await put('guests',{full_name:row.name||row.full_name,guest_group:groupName(row.group),email:row.email||null,phone:row.phone||null,rsvp_status:guestRsvp(row.rsvp||row.rsvp_status),invitation_status:row.invitation_status||'Not sent',meal_preference:row.meal||row.meal_preference||null,plus_one:Boolean(row.plus_one),plus_one_name:row.plus_one_name||null,notes:row.notes||null},row.name||'Guest');
  for(const row of raw.vendors){const amount=Number(row.amount||row.contract_amount)||0;const contact=String(row.contact||'');await put('vendors',{name:row.name||'Imported vendor',category:vendorCategory(row.service),service_description:row.service||null,email:/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)?contact:row.email||null,phone:contact&&!contact.includes('@')?contact:row.phone||null,contract_amount:amount,amount_paid:Number(row.amount_paid)||0,booking_status:row.status==='Paid in full'?'Booked':'Considering',notes:[row.notes,row.status?`Previous planner payment status: ${row.status}`:null].filter(Boolean).join('\n')||null},row.name||'Vendor')}
  for(const row of raw.budget){const amount=Number(row.amount)||0;await put('budget',{name:row.item||row.name||'Imported expense',category:categoryName(row.category),amount,amount_paid:Number(row.amount_paid)||(row.paid==='Paid in full'?amount:0),notes:[row.notes,row.paid==='Deposit paid'?'Previous planner marked a deposit as paid.':null].filter(Boolean).join('\n')||null},row.item||'Expense')}
  for(const row of raw.timeline)await put('timeline',{title:row.event||row.title||'Imported event',starts_at:legacyDateTime(row.date,row.time),description:row.notes||row.description||null,location:row.location||null,responsible_person:row.owner||row.responsible_person||null},row.event||'Event');
  for(const row of raw.weddingDay)await put('weddingDay',{title:row.task||row.title||'Imported task',task_time:row.time||null,responsible_person:row.owner||row.responsible_person||null,description:row.notes||row.description||null,is_complete:Boolean(row.done??row.is_complete)},row.task||'Task');
  for(const row of raw.bridalParty){const contact=String(row.contact||'');await put('bridalParty',{full_name:row.name||row.full_name||'Imported member',role:partyRole(row.role),email:contact.includes('@')?contact:null,phone:contact&&!contact.includes('@')?contact:null,outfit:row.outfit||null,responsibilities:row.responsibilities||null,preparation_task:row.notes||null},row.name||'Member')}
  for(const row of raw.honeymoon)await put('honeymoon',{title:row.item||row.title||'Imported itinerary item',item_type:honeymoonType(row.type),starts_at:legacyDateTime(row.date),location:row.location||null,confirmation_code:row.confirmation||null,booking_status:'Planned',notes:row.notes||null},row.item||'Honeymoon item');
  for(const row of raw.gifts)await put('gifts',{name:row.gift||row.name||'Imported gift',description:row.notes||null,is_purchased:true,purchased_by:row.from||row.purchased_by||null},row.gift||'Gift');
  for(const row of raw.splitter){const people=Number(row.people)||0;await put('splitter',{name:row.expense||row.name||'Imported shared expense',total_amount:Number(row.amount)||0,description:[people?`Previous participant count: ${people}`:null,row.share?`Previous per-person share: ${row.share}`:null,row.status?`Previous settlement: ${row.status}`:null].filter(Boolean).join('. ')||null},row.expense||'Shared expense')}
  for(const row of raw.packing)await put('packing',{name:row.item||row.name||'Imported packing item',category:row.category||'Other',list_owner:String(row.category||'').toLowerCase()==='honeymoon'?'Honeymoon':'Shared',quantity:Number(row.quantity)||1,is_packed:Boolean(row.packed??row.is_packed),notes:row.notes||null},row.item||'Packing item');
  for(const row of raw.notes)await put('notes',{title:row.title||'Imported note',category:row.category||'General',body:row.body||row.notes||''},row.title||'Note');
  const guestRows=await listGuests(weddingId);
  for(const row of raw.seating){
    const table=await put('seating',{name:row.table||row.name||'Imported table',capacity:Math.max(1,Number(row.seats)||8),notes:row.notes||null},row.table||'Table');
    if(!table)continue;
    for(const name of String(row.guests||'').split(',').map(x=>x.trim()).filter(Boolean)){
      const guest=guestRows.find(item=>item.full_name.toLowerCase()===name.toLowerCase());
      if(!guest){errors.push(`${name}: guest not found, so they were left unassigned.`);continue}
      try{await assignGuest(weddingId,guest.id,table.id)}catch(error){errors.push(`${name}: ${error.message||'could not assign the guest.'}`)}
    }
  }
  const {error: markError}=await supabase.from('weddings').update({legacy_imported_at:new Date().toISOString()}).eq('id',weddingId);
  if(markError)throw markError;
  return {imported,errors};
}

function groupName(value){const v=String(value||'').toLowerCase();return v.includes('family')?'Family':v.includes('friend')?'Friends':v.includes('work')?'Work':'Other'}
function guestRsvp(value){const v=String(value||'').toLowerCase();return v.includes('attend')||v==='confirmed'?'Confirmed':v.includes('declin')?'Declined':v.includes('invit')?'Invited':'Pending'}
function vendorCategory(value){const v=String(value||'').toLowerCase();const match=['venue','photography','catering','florals','planning','music','beauty','transportation','attire','cake'].find(x=>v.includes(x));return ({venue:'Venue',photography:'Photography',catering:'Catering',florals:'Florals',planning:'Planning',music:'Music',beauty:'Beauty',transportation:'Transportation',attire:'Attire',cake:'Cake'})[match]||'Other'}
function categoryName(value){const v=String(value||'').toLowerCase();return ['Venue','Attire','Flowers','Photography','Catering','Music','Stationery','Transportation','Beauty','Other'].find(x=>x.toLowerCase()===v)||'Other'}
function partyRole(value){const v=String(value||'').toLowerCase();return v.includes('maid')?'Maid of honor':v.includes('bridesmaid')?'Bridesmaid':v.includes('best')?'Best man':v.includes('groom')?'Groomsman':v.includes('flower')?'Flower person':'Other'}
function honeymoonType(value){const v=String(value||'').toLowerCase();return ['Flight','Hotel','Transport','Activity','Reminder','Expense','Destination'].find(x=>v.includes(x.toLowerCase()))||'Other'}
function legacyDateTime(date,time='09:00'){if(!date)return null;const value=new Date(`${date}T${time||'09:00'}:00`);return Number.isNaN(value.getTime())?null:value.toISOString()}
