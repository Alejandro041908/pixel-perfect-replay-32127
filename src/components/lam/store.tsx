import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { initialAutomations, initialExecutions, initialSchedules, canRun, buildLogs, type Automation, type Execution, type Schedule } from '@/lib/lam-model';
export interface Settings { name: string; timezone: string; theme: string; root: string; maxProcesses: number; timeout: number; retries: number; python: string; node: string; language: string; recovery: string; duplicates: string; }
const defaults: Settings = {name:'Local Automation Manager', timezone:'America/Monterrey', theme:'Claro', root:'C:\\LAM\\scripts', maxProcesses:4, timeout:300, retries:2, python:'C:\\Python313\\python.exe', node:'C:\\Program Files\\nodejs\\node.exe', language:'Español', recovery:'Marcar como interrumpidas', duplicates:'Bloquear ejecución duplicada'};
function useStoreState() {
 const [automations, setAutomations] = useState(initialAutomations);
 const [executions, setExecutions] = useState(initialExecutions);
 const [schedules, setSchedules] = useState(initialSchedules);
 const [settings, setSettings] = useState(defaults);
 const [collapsed, setCollapsed] = useState(false);
 const [ready, setReady] = useState(false);
 const [detail, setDetail] = useState<number | null>(null);
 const [runTask, setRunTask] = useState<Automation | null>(null);
 const [confirm, setConfirm] = useState<{title:string; description:string; action:()=>void} | null>(null);
 const [notifications, setNotifications] = useState<string[]>(['Extracción de precios web finalizó con errores.', 'Respaldo de base de datos completado.']);
 const [audit, setAudit] = useState<string[]>(['10:00 · Alejandro inició la sesión local', '09:45 · Se validaron los intérpretes']);
 const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
 useEffect(()=>{ setReady(true); return ()=>timers.current.forEach(clearTimeout); },[]);
 useEffect(()=>{ document.documentElement.classList.toggle('dark', settings.theme === 'Oscuro'); },[settings.theme]);
 function logAction(message:string) {setAudit(prev=>[`${new Date().toLocaleTimeString('es-MX',{hour:'2-digit', minute:'2-digit'})} · ${message}`, ...prev]);}
 function run(task: Automation, args = '') {
  if (!canRun(task, executions)) { toast.error('Esta automatización ya tiene una ejecución activa.'); return; }
  if (executions.filter(e=>e.status === 'RUNNING').length >= settings.maxProcesses) {toast.error('Se alcanzó el máximo de procesos simultáneos.');return;}
  const id = Math.max(...executions.map(e=>e.id)) + 1;
  const next: Execution = {id, automationId:task.id, name:task.name, language:task.language, status:'RUNNING', type:'Manual', started:new Date().toISOString(), duration:0, exitCode:null, logs:[...buildLogs(task.name, 'RUNNING'), `[INFO] Parámetros: ${args || task.args || '(sin parámetros)'}`]};
  setExecutions(prev=>[next,...prev]); setRunTask(null); setDetail(id); toast.success('Ejecución iniciada en modo de demostración'); logAction(`Ejecución manual de ${task.name}`);
  timers.current.push(setTimeout(()=>{setExecutions(prev=>prev.map(e=>e.id === id && e.status === 'RUNNING' ? {...e,status:'SUCCESS', duration:8, exitCode:0, logs:[...e.logs,'[INFO] 128 registros procesados.', '[INFO] Proceso completado correctamente. Código de salida: 0']} : e));},8000));
 }
 // Notification watches transitions, so a cancelled execution cannot announce a success.
 const previous = useRef(executions);
 useEffect(()=>{for(const e of executions) { const old = previous.current.find(x=>x.id === e.id); if(old?.status === 'RUNNING' && e.status === 'SUCCESS') {const text = `${e.name} finalizó correctamente.`; toast.success(text); setNotifications(prev=>[text,...prev]);} } previous.current = executions;},[executions]);
 function cancel(e:Execution) {setConfirm({title:'¿Cancelar ejecución?', description:`Se detendrá la ejecución #${e.id} de ${e.name}. En este prototipo la cancelación es simulada.`, action:()=>{setExecutions(prev=>prev.map(x=>x.id===e.id?{...x,status:'CANCELLED',duration:Math.max(1,Math.round((Date.now()-new Date(x.started).getTime())/1000)), exitCode:null,logs:[...x.logs,'[WARNING] Cancelada por el usuario.']}:x)); toast.success('Ejecución cancelada'); logAction(`Canceló la ejecución #${e.id}`);}});}
 return {automations,setAutomations,executions,setExecutions,schedules,setSchedules,settings,setSettings,collapsed,setCollapsed,ready,detail,setDetail,runTask,setRunTask,confirm,setConfirm,notifications,setNotifications,audit,logAction,run,cancel};
}
type Store = ReturnType<typeof useStoreState>;
const Context = createContext<Store | null>(null);
export function LamProvider({children}:{children:ReactNode}) {const store = useStoreState();return <Context.Provider value={store}>{children}</Context.Provider>;}
export function useLam() {const store=useContext(Context);if(!store)throw new Error('LAM provider missing');return store;}
export function downloadText(text:string, filename:string, type='text/plain;charset=utf-8') {const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
