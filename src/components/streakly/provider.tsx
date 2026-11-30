import { createContext,useContext,useEffect,useState,useRef,type ReactNode } from 'react';
import { useQuery,useQueryClient } from '@tanstack/react-query';
import { useRouter,useNavigate } from '@tanstack/react-router';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { demoData,emptyData,nextDaily,type WorkspaceData } from '@/lib/streakly/domain';
import { mutateWorkspace,type Command } from '@/lib/streakly/workspace.functions';
import { workspaceQuery } from '@/lib/streakly/queries';

type State={user:User|null;authLoading:boolean;lang:'ar'|'en';setLang:(l:'ar'|'en')=>void;demo:WorkspaceData;setDemo:(fn:(d:WorkspaceData)=>WorkspaceData)=>void;signOut:()=>Promise<void>};
const AppContext=createContext<State|null>(null);
export function AppProvider({children}:{children:ReactNode}) {
 const [user,setUser]=useState<User|null>(null);const [authLoading,setAuthLoading]=useState(true);const [lang,setLang]=useState<'ar'|'en'>('ar');const [demo,setDemo]=useState(emptyData);
 const queryClient=useQueryClient();const router=useRouter();const navigate=useNavigate();
 useEffect(()=>{setDemo(demoData());let live=true;void supabase.auth.getUser().then(r=>{if(live){setUser(r.data.user);setAuthLoading(false);}}).catch(()=>{if(live)setAuthLoading(false);});
  const {data}=supabase.auth.onAuthStateChange((event,session)=>{if(!['SIGNED_IN','SIGNED_OUT','USER_UPDATED'].includes(event))return;setUser(session?.user??null);setAuthLoading(false);void router.invalidate();if(event!=='SIGNED_OUT')void queryClient.invalidateQueries();});
  return ()=>{live=false;data.subscription.unsubscribe();};
 },[queryClient,router]);
 useEffect(()=>{document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';},[lang]);
 const signOut=async()=>{await queryClient.cancelQueries();queryClient.clear();const r=await supabase.auth.signOut();if(r.error)throw r.error;await navigate({to:'/auth',replace:true});};
 return <AppContext.Provider value={{user,authLoading,lang,setLang,demo,setDemo,signOut}}>{children}</AppContext.Provider>;
}
export function useApp(){const app=useContext(AppContext);if(!app)throw new Error('Missing application provider');return app;}
export function useWorkspace(isDemo:boolean){
 const app=useApp();const client=useQueryClient();const q=useQuery({...workspaceQuery(),enabled:!isDemo});const [busy,setBusy]=useState(false);const [tick,setTick]=useState(Date.now());
 const data=isDemo?app.demo:q.data??emptyData;const notified=useRef(new Set<string>());
 useEffect(()=>{if(!isDemo&&q.data?.preferences)app.setLang(q.data.preferences.language as 'ar'|'en');},[isDemo,q.data?.preferences,app.setLang]);
 useEffect(()=>{const timer=setInterval(()=>{setTick(Date.now());if(!isDemo)return;app.setDemo(old=>{
  const additions=old.schedules.filter(s=>s.enabled&&Date.parse(s.next_due)<=Date.now()&&old.contacts.some(c=>c.id===s.contact_id&&c.status==='active'&&c.reminders_enabled));
  if(!additions.length)return old;
  return {...old,reminders:[...old.reminders,...additions.map(s=>({id:crypto.randomUUID(),user_id:'demo',schedule_id:s.id,contact_id:s.contact_id,due_at:s.next_due,original_due:s.next_due,message:s.message,status:'pending'}))],schedules:old.schedules.map(s=>additions.includes(s)?{...s,next_due:nextDaily(s.local_time,s.timezone)}:s),activity:[...additions.map(s=>({id:crypto.randomUUID(),user_id:'demo',action:'reminders:insert',detail:s.message,created_at:new Date().toISOString()})),...old.activity]};
 });},15000);return()=>clearInterval(timer);},[isDemo,app.setDemo]);
 useEffect(()=>{for(const reminder of data.reminders){const key=reminder.id+reminder.due_at;if(reminder.status==='pending'&&Date.parse(reminder.due_at)<=tick&&!notified.current.has(key)){notified.current.add(key);toast(app.lang==='ar'?'حان وقت تذكير الستريك':'Your streak reminder is due',{description:reminder.message});if(typeof Notification!=='undefined'&&Notification.permission==='granted')new Notification('Streakly',{body:reminder.message,tag:key});}}},[data.reminders,tick,app.lang]);
 const execute=async(command:Command)=>{
  setBusy(true);
  try {
   if(!isDemo){await mutateWorkspace({data:command});await client.invalidateQueries({queryKey:['workspace']});}
   else app.setDemo(old=>{
    let next={...old};const now=new Date().toISOString();let detail='';
    if(command.kind==='contact'){const value=command.value;const id=value.id??crypto.randomUUID();detail=value.name;const c={...value,id,user_id:'demo',created_at:now,handle:value.handle.replace(/^@/,'')};next.contacts=value.id?old.contacts.map(x=>x.id===id?{...x,...c}:x):[c,...old.contacts];}
    if(command.kind==='delete-contact'){next.contacts=old.contacts.filter(c=>c.id!==command.id);next.schedules=old.schedules.filter(s=>s.contact_id!==command.id);next.reminders=old.reminders.filter(r=>r.contact_id!==command.id);}
    if(command.kind==='confirm'){next.contacts=old.contacts.map(c=>c.id===command.id?{...c,last_confirmed:now}:c);detail=old.contacts.find(c=>c.id===command.id)?.name??'';}
    if(command.kind==='schedule'){const v=command.value;const schedules=v.contact_ids.map(contact_id=>({id:v.id??crypto.randomUUID(),user_id:'demo',contact_id,local_time:v.local_time,timezone:v.timezone,enabled:v.enabled,message:v.message,next_due:nextDaily(v.local_time,v.timezone),created_at:now}));next.schedules=v.id?[...old.schedules.filter(s=>s.id!==v.id),...schedules]:[...schedules,...old.schedules];detail=v.message;}
    if(command.kind==='toggle-schedule')next.schedules=old.schedules.map(s=>s.id===command.id?{...s,enabled:command.enabled,next_due:nextDaily(s.local_time,s.timezone)}:s);
    if(command.kind==='delete-schedule'){next.schedules=old.schedules.filter(s=>s.id!==command.id);next.reminders=old.reminders.filter(r=>r.schedule_id!==command.id);}
    if(command.kind==='reminder')next.reminders=old.reminders.map(r=>r.id===command.value.id?{...r,...(command.value.action==='snooze'?{due_at:new Date(Date.now()+15*60000).toISOString(),status:'pending'}:{status:command.value.action})}:r);
    if(command.kind==='preferences'){next.preferences={...command.value,user_id:'demo'};app.setLang(command.value.language);}
    if(command.kind==='clear-data')return {...emptyData};
    next.activity=[{id:crypto.randomUUID(),user_id:'demo',action:command.kind==='confirm'?`manual:${command.direction}`:command.kind,detail,created_at:now},...next.activity];return next;
   });
   toast.success(app.lang==='ar'?'تم الحفظ':'Saved');return true;
  }catch(error){toast.error(error instanceof Error?error.message:'Something went wrong');return false;}finally{setBusy(false);}
 };
 return {data,execute,busy,error:q.error,loading:!isDemo&&q.isPending,refresh:q.refetch,now:tick,...app};
}