/** Browser-only data boundary. Never submit a real password, payment or address. */
export const prefix='bimketha.web.1.'
export function read<T>(key:string,fallback:T):T {
  const value=localStorage.getItem(prefix+key)
  return value===null ? fallback : JSON.parse(value)
}
export function save<T>(key:string,value:T){
  localStorage.setItem(prefix+key,JSON.stringify(value))
  window.dispatchEvent(new Event('bim-change'))
}
export function subscribe(notify:()=>void){
  window.addEventListener('storage',notify)
  window.addEventListener('bim-change',notify)
  return ()=>{ window.removeEventListener('storage',notify);window.removeEventListener('bim-change',notify) }
}
