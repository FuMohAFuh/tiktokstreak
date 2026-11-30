import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { contactSchema,scheduleSchema,reminderActionSchema,preferenceSchema } from './domain';
import type { WorkspaceData } from './domain';

function check(error:{message:string}|null) { if(error) throw new Error(error.message); }
export const getWorkspace=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context}):Promise<WorkspaceData>=>{
 const db=context.supabase;
 check((await db.rpc('materialize_reminders')).error);
 const contacts=[]; const schedules=[]; const reminders=[];
 for(let offset=0;;offset+=1000){const r=await db.from('contacts').select('*').order('created_at').range(offset,offset+999);check(r.error);contacts.push(...r.data??[]);if((r.data?.length??0)<1000)break;}
 for(let offset=0;;offset+=1000){const r=await db.from('schedules').select('*').order('created_at').range(offset,offset+999);check(r.error);schedules.push(...r.data??[]);if((r.data?.length??0)<1000)break;}
 for(let offset=0;;offset+=1000){const r=await db.from('reminders').select('*').order('due_at',{ascending:false}).range(offset,offset+999);check(r.error);reminders.push(...r.data??[]);if((r.data?.length??0)<1000)break;}
 const activity=[];
 for(let offset=0;;offset+=1000){const r=await db.from('activity').select('*').order('created_at',{ascending:false}).range(offset,offset+999);check(r.error);activity.push(...r.data??[]);if((r.data?.length??0)<1000)break;}
 const p=await db.from('preferences').select('*').eq('user_id',context.userId).maybeSingle();check(p.error);
 return {contacts,schedules,reminders,activity,preferences:p.data};
});
const commandSchema=z.discriminatedUnion('kind',[
 z.object({kind:z.literal('contact'),value:contactSchema}),
 z.object({kind:z.literal('delete-contact'),id:z.uuid()}),
 z.object({kind:z.literal('confirm'),id:z.uuid(),direction:z.enum(['sent','received'])}),
 z.object({kind:z.literal('schedule'),value:scheduleSchema}),
 z.object({kind:z.literal('delete-schedule'),id:z.uuid()}),
 z.object({kind:z.literal('toggle-schedule'),id:z.uuid(),enabled:z.boolean()}),
 z.object({kind:z.literal('reminder'),value:reminderActionSchema}),
 z.object({kind:z.literal('preferences'),value:preferenceSchema}),
 z.object({kind:z.literal('clear-data'),confirmation:z.literal('DELETE')})
]);
export type Command=z.input<typeof commandSchema>;
export const mutateWorkspace=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((v:Command)=>commandSchema.parse(v)).handler(async({data,context})=>{
 const db=context.supabase; const uid=context.userId;
 if(data.kind==='contact') {const {id,...value}=data.value; const r=id?await db.from('contacts').update(value).eq('id',id).eq('user_id',uid).select('id').single():await db.from('contacts').insert({...value,user_id:uid}).select('id').single();check(r.error);}
 else if(data.kind==='delete-contact') check((await db.from('contacts').delete().eq('id',data.id).eq('user_id',uid).select('id').single()).error);
 else if(data.kind==='confirm') check((await db.rpc('confirm_contact',{contact_uuid:data.id,direction:data.direction})).error);
 else if(data.kind==='schedule') {
  const v=data.value;
  const owned=await db.from('contacts').select('id').in('id',v.contact_ids).eq('user_id',uid); check(owned.error);if(new Set(owned.data?.map(c=>c.id)).size!==new Set(v.contact_ids).size)throw new Error('Contact not found');
  const common={local_time:v.local_time,timezone:v.timezone,enabled:v.enabled,message:v.message};
  const firstContact=v.contact_ids[0];if(!firstContact)throw new Error('Contact required');
  if(v.id) check((await db.from('schedules').update({...common,contact_id:firstContact}).eq('id',v.id).eq('user_id',uid).select('id').single()).error);
  else check((await db.from('schedules').insert([...new Set(v.contact_ids)].map(contact_id=>({...common,contact_id,user_id:uid,next_due:new Date().toISOString()})))).error);
 }
 else if(data.kind==='delete-schedule')check((await db.from('schedules').delete().eq('id',data.id).eq('user_id',uid).select('id').single()).error);
 else if(data.kind==='toggle-schedule')check((await db.from('schedules').update({enabled:data.enabled}).eq('id',data.id).eq('user_id',uid).select('id').single()).error);
 else if(data.kind==='reminder') {const v=data.value;check((await db.from('reminders').update(v.action==='snooze'?{due_at:new Date(Date.now()+15*60000).toISOString(),status:'pending'}:{status:v.action}).eq('id',v.id).eq('user_id',uid).select('id').single()).error);}
 else if(data.kind==='preferences')check((await db.from('preferences').upsert({...data.value,user_id:uid})).error);
 else if(data.kind==='clear-data')check((await db.rpc('clear_streakly_data')).error);
 return {ok:true};
});