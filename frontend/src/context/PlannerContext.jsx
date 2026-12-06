import { createContext, useContext } from 'react';

const PlannerContext = createContext(null);
export function PlannerProvider({ value, children }) { return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>; }
export function usePlanner() {
  const value=useContext(PlannerContext);
  if(!value)throw new Error('usePlanner must be used inside PlannerProvider');
  return value;
}
