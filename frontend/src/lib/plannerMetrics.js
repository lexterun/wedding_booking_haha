export function calculateDashboardMetrics(wedding, guests, expenses, tasks, now = new Date()) {
  const totalBudget=Number(wedding?.total_budget)||0;
  const committed=expenses.reduce((sum,item)=>sum+(Number(item.amount)||0),0);
  const confirmed=guests.filter(guest=>guest.rsvp_status==='Confirmed').length;
  const completed=tasks.filter(task=>task.is_complete).length;
  const date=wedding?.wedding_date?new Date(`${wedding.wedding_date}T00:00:00`):null;
  return {totalBudget,committed,remainingBudget:Math.max(0,totalBudget-committed),confirmed,guestCount:guests.length,guestPercent:guests.length?Math.round(confirmed/guests.length*100):0,completed,taskCount:tasks.length,taskPercent:tasks.length?Math.round(completed/tasks.length*100):0,daysRemaining:date&&!Number.isNaN(date.getTime())?Math.max(0,Math.ceil((date-new Date(now.getFullYear(),now.getMonth(),now.getDate()))/86400000)):null};
}

export function splitEvenly(totalAmount, names) {
  const total=Math.round((Number(totalAmount)||0)*100);
  const participants=names.map(name=>String(name).trim()).filter(Boolean);
  if(!participants.length)return [];
  const base=Math.floor(total/participants.length),remainder=total-base*participants.length;
  return participants.map((participant_name,index)=>({participant_name,share_amount:(base+(index<remainder?1:0))/100,amount_paid:0}));
}

export function groupExpensesByCategory(expenses) {
  const groups=new Map();
  for(const expense of expenses){const category=expense.category||'Other';groups.set(category,(groups.get(category)||0)+(Number(expense.amount)||0));}
  return [...groups.entries()].map(([category,total])=>({category,total})).sort((a,b)=>b.total-a.total);
}

export function groupExpensesByMonth(expenses) {
  const groups=new Map();
  for(const expense of expenses){
    const date=String(expense.expense_date||'');const key=/^\d{4}-\d{2}/.test(date)?date.slice(0,7):'undated';
    groups.set(key,(groups.get(key)||0)+(Number(expense.amount)||0));
  }
  return [...groups.entries()].sort(([a],[b])=>a==='undated'?1:b==='undated'?-1:a.localeCompare(b)).map(([month,total])=>({month,label:month==='undated'?'Undated':new Date(`${month}-01T00:00:00`).toLocaleDateString(undefined,{month:'short',year:'numeric'}),total}));
}
