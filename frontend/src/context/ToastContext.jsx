import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, X, XCircle } from 'lucide-react';

const ToastContext = createContext(() => {});
export function ToastProvider({ children }) {
  const [toasts,setToasts]=useState([]);
  const notify=useCallback((message,type='success')=>{
    const id=Date.now()+Math.random(); setToasts(items=>[...items,{id,message,type}]);
    window.setTimeout(()=>setToasts(items=>items.filter(item=>item.id!==id)),4500);
  },[]);
  return <ToastContext.Provider value={notify}>{children}<div className="toast-stack" aria-live="polite">{toasts.map(item=><div className={`toast ${item.type}`} key={item.id}>{item.type==='error'?<XCircle size={17}/>:<CheckCircle2 size={17}/>}<span>{item.message}</span><button onClick={()=>setToasts(items=>items.filter(x=>x.id!==item.id))} aria-label="Dismiss"><X size={14}/></button></div>)}</div></ToastContext.Provider>;
}
export function useToast(){return useContext(ToastContext)}
