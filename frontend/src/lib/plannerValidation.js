const requiredFields={
  budget:['name'],guests:['full_name'],vendors:['name'],seating:['name'],timeline:['title','starts_at'],weddingDay:['title'],
  bridalParty:['full_name'],honeymoon:['title'],gifts:['name'],splitter:['name'],packing:['name'],notes:['title'],
};
const labels={amount:'Amount',amount_paid:'Amount paid',contract_amount:'Contract amount',total_amount:'Total amount',price:'Price',share_amount:'Share amount'};

export function cleanWedding(value={}){
  const budget=Number(value.total_budget??0);
  if(!Number.isFinite(budget)||budget<0)throw new Error('Budget must be a valid amount of zero or more.');
  return {bride_name:String(value.bride_name||'').trim().slice(0,120),partner_name:String(value.partner_name||'').trim().slice(0,120),wedding_date:value.wedding_date||null,venue_name:String(value.venue_name||'').trim().slice(0,180),total_budget:budget,wedding_style:String(value.wedding_style||'').trim().slice(0,120),currency:String(value.currency||'USD').trim().toUpperCase().slice(0,3)};
}

export function cleanCelebration(value={}){
  const budget=Number(value.total_budget??0);
  if(!Number.isFinite(budget)||budget<0)throw new Error('Total budget must be a valid amount of zero or more.');
  const photoData=value.photo_data||null;
  if(photoData&&(!/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(photoData)||photoData.length>4200000)){
    throw new Error('Choose a supported photo smaller than 3 MB.');
  }
  return {
    bride_name:String(value.bride_name||'').trim().slice(0,120),
    partner_name:String(value.partner_name||'').trim().slice(0,120),
    wedding_date:value.wedding_date||null,
    venue_name:String(value.venue_name||'').trim().slice(0,180),
    total_budget:budget,
    wedding_style:String(value.wedding_style||'').trim().slice(0,120),
    photo_data:photoData,
  };
}

export function validateRecord(collectionKey,record={}){
  for(const key of requiredFields[collectionKey]||[])if(!String(record[key]??'').trim())throw new Error(`${titleCase(key)} is required.`);
  for(const [key,value] of Object.entries(record)){
    if(key==='email'&&value&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))throw new Error('Enter a valid email address.');
    if(['amount','amount_paid','contract_amount','total_amount','share_amount','price'].includes(key)&&value!==''&&value!=null&&(!Number.isFinite(Number(value))||Number(value)<0))throw new Error(`${labels[key]||titleCase(key)} must be zero or more.`);
    if(['website','contract_url','image_url','item_url'].includes(key)&&value){let url;try{url=new URL(value)}catch{throw new Error(`${titleCase(key)} must be a valid web link.`)}if(!['http:','https:'].includes(url.protocol))throw new Error(`${titleCase(key)} must use http or https.`)}
  }
  if(collectionKey==='budget'&&Number(record.amount_paid||0)>Number(record.amount||0))throw new Error('Amount paid cannot exceed the expense amount.');
  if(collectionKey==='vendors'&&Number(record.amount_paid||0)>Number(record.contract_amount||0))throw new Error('Amount paid cannot exceed the contract amount.');
  if(collectionKey==='packing'&&(!Number.isInteger(Number(record.quantity))||Number(record.quantity)<1))throw new Error('Quantity must be a whole number of at least one.');
  if(collectionKey==='seating'&&(!Number.isInteger(Number(record.capacity))||Number(record.capacity)<1))throw new Error('Seat capacity must be a whole number of at least one.');
  return record;
}
function titleCase(value){return value.replaceAll('_',' ').replace(/\b\w/g,char=>char.toUpperCase())}
