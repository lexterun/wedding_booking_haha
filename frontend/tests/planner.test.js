import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanCelebration, cleanWedding, validateRecord } from '../src/lib/plannerValidation.js';
import { calculateDashboardMetrics, groupExpensesByCategory, groupExpensesByMonth, splitEvenly } from '../src/lib/plannerMetrics.js';
import { toCsv } from '../src/lib/csv.js';
import { friendlyError } from '../src/lib/supabase.js';
import { getLegacySnapshot } from '../src/services/legacyImport.js';

test('appointment schema errors identify the migration to apply',()=>{
  assert.match(friendlyError({code:'PGRST204',message:"Could not find the 'appointment_date' column of 'wedding_appointments' in the schema cache"}),/006_customer_appointment_requests\.sql/);
  assert.match(friendlyError({code:'PGRST205',message:"Could not find the table 'public.wedding_appointments' in the schema cache"}),/005_wedding_appointments\.sql/);
});

test('wedding details are normalized and invalid budgets are rejected',()=>{
  assert.deepEqual(cleanWedding({bride_name:'  Ada ',partner_name:'Lee',total_budget:'12500',currency:'usd'}),{
    bride_name:'Ada',partner_name:'Lee',wedding_date:null,venue_name:'',total_budget:12500,wedding_style:'',currency:'USD',
  });
  assert.throws(()=>cleanWedding({total_budget:'-2'}),/Budget/);
  assert.throws(()=>cleanWedding({total_budget:'many'}),/Budget/);
});

test('additional celebrations are normalized independently and reject invalid budgets or photos',()=>{
  assert.deepEqual(cleanCelebration({
    bride_name:' Ada ',partner_name:'Lee',wedding_date:'2027-06-14',venue_name:'Garden',
    total_budget:'12000',wedding_style:'Romantic',photo_data:'data:image/png;base64,aGVsbG8=',
  }),{
    bride_name:'Ada',partner_name:'Lee',wedding_date:'2027-06-14',venue_name:'Garden',
    total_budget:12000,wedding_style:'Romantic',photo_data:'data:image/png;base64,aGVsbG8=',
  });
  assert.throws(()=>cleanCelebration({total_budget:'not a number'}),/Total budget/);
  assert.throws(()=>cleanCelebration({photo_data:'data:image/svg+xml;base64,PHN2Zz4='}),/supported photo/);
});

test('all twelve planner record types validate their required fields',()=>{
  const cases={
    budget:{name:'Venue',amount:100,amount_paid:0},guests:{full_name:'Ada'},vendors:{name:'Florist',contract_amount:10},
    seating:{name:'Table 1',capacity:8},timeline:{title:'Ceremony',starts_at:'2027-02-25T16:00:00Z'},weddingDay:{title:'Collect rings'},
    bridalParty:{full_name:'Lee'},honeymoon:{title:'Flight'},gifts:{name:'Serving set'},splitter:{name:'Dinner',total_amount:30},
    packing:{name:'Passport',quantity:2},notes:{title:'Reading',body:'A note'},
  };
  for(const [type,record] of Object.entries(cases))assert.equal(validateRecord(type,record),record,type);
  for(const [type] of Object.entries(cases))assert.throws(()=>validateRecord(type,{}),undefined,type);
});

test('record validation rejects invalid email, links, payment amounts, and seat counts',()=>{
  assert.throws(()=>validateRecord('guests',{full_name:'Ada',email:'nope'}),/email/i);
  assert.throws(()=>validateRecord('gifts',{name:'Gift',item_url:'javascript:alert(1)'}),/http or https/i);
  assert.throws(()=>validateRecord('budget',{name:'Venue',amount:50,amount_paid:60}),/cannot exceed/i);
  assert.throws(()=>validateRecord('vendors',{name:'Band',contract_amount:50,amount_paid:60}),/cannot exceed/i);
  assert.throws(()=>validateRecord('seating',{name:'Table',capacity:0}),/capacity/i);
  assert.throws(()=>validateRecord('packing',{name:'Shoes',quantity:1.5}),/whole number/i);
});

test('dashboard totals use wedding records for budget, RSVP, tasks, and countdown',()=>{
  const now=new Date(2026,10,19,12);
  const metrics=calculateDashboardMetrics({total_budget:1000,wedding_date:'2026-11-20'},[
    {rsvp_status:'Confirmed'},{rsvp_status:'Declined'},{rsvp_status:'Pending'},
  ],[{amount:200},{amount:125.5}],[{is_complete:true},{is_complete:false}],now);
  assert.deepEqual(metrics,{totalBudget:1000,committed:325.5,remainingBudget:674.5,confirmed:1,guestCount:3,guestPercent:33,completed:1,taskCount:2,taskPercent:50,daysRemaining:1});
});

test('split allocations preserve every cent and expense categories sort by spend',()=>{
  const shares=splitEvenly(10,['Ada','Lee','Noor']);
  assert.deepEqual(shares.map(x=>x.share_amount),[3.34,3.33,3.33]);
  assert.equal(shares.reduce((sum,row)=>sum+row.share_amount,0),10);
  assert.deepEqual(groupExpensesByCategory([{category:'Venue',amount:200},{category:'Flowers',amount:20},{category:'Venue',amount:10}]),[
    {category:'Venue',total:210},{category:'Flowers',total:20},
  ]);
  assert.deepEqual(groupExpensesByMonth([{expense_date:'2026-11-08',amount:50},{expense_date:'2026-10-03',amount:20},{amount:5}]).map(x=>[x.month,x.total]),[['2026-10',20],['2026-11',50],['undated',5]]);
});

test('CSV safely quotes values and neutralizes spreadsheet formulas',()=>{
  assert.equal(toCsv([{name:'=1+1',note:'she said "yes"'}],[['name','Name'],['note','Notes']]),'"Name","Notes"\r\n"\'=1+1","she said ""yes"""');
});

test('legacy import preview ignores unchanged prototype rows but includes edits and user entries',()=>{
  const map=new Map([['planifyher-budget',JSON.stringify([
    {id:'seed-planifyher-budget-0',item:'Venue deposit',category:'Venue',amount:'3000',paid:'Deposit paid'},
    {id:'seed-planifyher-budget-1',item:'Photographer',category:'Photography',amount:'2550',paid:'Unpaid'},
    {id:'manual-1',item:'Florist',category:'Flowers',amount:'900',paid:'Unpaid'},
  ])]]);
  const snapshot=getLegacySnapshot({getItem:key=>map.get(key)||null});
  assert.equal(snapshot.counts.budget,2);
  assert.equal(snapshot.total,2);
});
