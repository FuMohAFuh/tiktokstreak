import { Temporal } from '@js-temporal/polyfill';
import { z } from 'zod';
import type { Database } from '@/integrations/supabase/types';

export type Contact = Database['public']['Tables']['contacts']['Row'];
export type Schedule = Database['public']['Tables']['schedules']['Row'];
export type Reminder = Database['public']['Tables']['reminders']['Row'];
export type Activity = Database['public']['Tables']['activity']['Row'];
export type Preferences = Database['public']['Tables']['preferences']['Row'];
export type WorkspaceData = { contacts: Contact[]; schedules: Schedule[]; reminders: Reminder[]; activity: Activity[]; preferences: Preferences | null };
export const emptyData: WorkspaceData = {contacts:[],schedules:[],reminders:[],activity:[],preferences:null};
export const timezoneSchema = z.string().refine(value => { try { new Intl.DateTimeFormat('en',{timeZone:value}); return true; } catch { return false; } }, 'Invalid timezone');
export const contactSchema = z.object({id:z.uuid().optional(), name:z.string().trim().min(1).max(100), handle:z.string().trim().transform(v=>v.replace(/^@/,'')).refine(v => v==='' || /^[A-Za-z0-9_.]{2,24}$/.test(v),'Invalid TikTok handle'), notes:z.string().max(2000), status:z.enum(['active','paused']), last_confirmed:z.iso.datetime({offset:true}).nullable(), reminders_enabled:z.boolean()});
export const scheduleSchema = z.object({id:z.uuid().optional(), contact_ids:z.array(z.uuid()).min(1).max(100), local_time:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),timezone:timezoneSchema, enabled:z.boolean(),message:z.string().min(1).max(2000)});
export const reminderActionSchema = z.object({id:z.uuid(),action:z.enum(['done','dismissed','snooze'])});
export const preferenceSchema = z.object({timezone:timezoneSchema,language:z.enum(['ar','en']),clock_24:z.boolean()});
export function tiktokUrl(handle:string) { return /^[A-Za-z0-9_.]{2,24}$/.test(handle) ? `https://www.tiktok.com/@${encodeURIComponent(handle)}` : null; }
export function nextDaily(time:string, timezone:string, after:Date=new Date()):string {
  const instant=Temporal.Instant.from(after.toISOString());
  const local=instant.toZonedDateTimeISO(timezone);
  let candidate=local.toPlainDate().toPlainDateTime(Temporal.PlainTime.from(time)).toZonedDateTime(timezone,{disambiguation:'later'});
  if(Temporal.Instant.compare(candidate.toInstant(),instant)<=0) candidate=local.toPlainDate().add({days:1}).toPlainDateTime(Temporal.PlainTime.from(time)).toZonedDateTime(timezone,{disambiguation:'later'});
  return candidate.toInstant().toString();
}
export function demoData():WorkspaceData {
  const now=new Date(); const date=(hours:number)=>new Date(now.getTime()+hours*3600000).toISOString();
  const names=[['أحمد العتيبي','ahmed.otaibi'],['سارة محمد','sara.m'],['خالد عبدالله','khalid.abd'],['نورة علي','noura.ali'],['عمر الحربي','omar.h']];
  const contacts:Contact[]=names.map((n,i)=>({id:`00000000-0000-4000-8000-00000000000${i}`,user_id:'demo',name:n[0]??'',handle:n[1]??'',notes:'',status:'active',last_confirmed:date(-i*3-1),reminders_enabled:true,created_at:date(-240)}));
  const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone;
  const schedules:Schedule[]=contacts.slice(0,3).map((c,i)=>({id:`10000000-0000-4000-8000-00000000000${i}`,user_id:'demo',contact_id:c.id,local_time:`${20+i}:00:00`,timezone,enabled:true,message:'لا ننسى الستريك اليوم! 🔥',next_due:date(i+1),created_at:date(-24)}));
  const first=schedules[0];
  return {contacts,schedules,reminders:first?[{id:'20000000-0000-4000-8000-000000000000',user_id:'demo',schedule_id:first.id,contact_id:first.contact_id,due_at:date(-0.25),original_due:date(-0.25),message:first.message,status:'pending'}]:[],activity:contacts.slice(0,3).map((c,i)=>({id:crypto.randomUUID(),user_id:'demo',action:i===0?'manual:sent':'contacts:insert',detail:c.name,created_at:date(-i-0.2)})),preferences:{user_id:'demo',timezone,language:'ar',clock_24:true}};
}