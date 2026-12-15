import React,{useEffect,useState} from 'react';
import {supabase} from '../../lib/supabase';
const stages=['New','Follow up','Quoted','Won','Closed'];
type Lead={id:string;business:string;contact:string;brief:string;status:string;follow_up:string|null;quote:number|null};
export function AdminMarketingEnquiries(){
 const [rows,setRows]=useState<Lead[]>([]);
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const [filter,setFilter]=useState('');
 const refresh=async()=>{
   if(!supabase){setError('The enquiry database is not configured.');return;}
   const r=await supabase.from('marketing_enquiries').select('*').order('created_at',{ascending:false}).limit(100);
   if(r.error){setError('Could not load the inbox. Check deployment and inbox permissions.');return;}
   setError('');setRows(r.data||[]);
 };
 useEffect(()=>{void refresh();},[]);
 const save=async(e:React.FormEvent<HTMLFormElement>,id?:string)=>{
   e.preventDefault();if(!supabase||busy)return;
   const form=e.currentTarget,f=new FormData(form);
   const value=(key:string)=>String(f.get(key)||'').trim();
   if(!id&&(!value('business')||!value('brief'))){setError('Enter a business and an enquiry brief.');return;}
   setBusy(true);setError('');
   try {
    const table=supabase.from('marketing_enquiries');
    const result=id ? await table.update({status:value('status'),follow_up:value('follow_up')||null,quote:value('quote')===''?null:Number(value('quote'))}).eq('id',id).select('id').single()
      : await table.insert({business:value('business'),contact:value('contact'),brief:value('brief')}).select('id').single();
    if(result.error){setError('Could not save. Check your inbox permissions and try again.');return;}
    if(!id)form.reset();
    await refresh();
   } catch {setError('Could not reach the inbox. Try again.');}
   finally {setBusy(false);}
 };
 const input='block border rounded p-2 w-full mt-1';
 return <section className="rounded-xl border bg-white p-5 space-y-4">
 <h2 className="font-bold text-xl">Marketing360 enquiries</h2>
 <p>Log enquiries you’ve received on WhatsApp, then track the next follow-up and quote.</p>
 {error&&<p role="alert" className="text-red-700">{error}</p>}
 <form onSubmit={e=>void save(e)} className="grid gap-3">
 <label>Business<input className={input} name="business" required maxLength={120}/></label>
 <label>Contact<input className={input} name="contact" maxLength={160}/></label>
 <label>Enquiry brief<textarea className={input} name="brief" required maxLength={4000}/></label>
 <button disabled={busy} className="border rounded p-2" type="submit">Log enquiry</button></form>
 <label>Filter by status<select className={input} value={filter} onChange={e=>setFilter(e.target.value)}><option value="">All statuses</option>{stages.map(x=><option key={x}>{x}</option>)}</select></label>
 {!error&&!rows.filter(r=>!filter||r.status===filter).length&&<p>No enquiries match this view.</p>}
 {rows.filter(r=>!filter||r.status===filter).map(r=><article key={r.id} className="border rounded p-4">
 <h3 className="font-bold">{r.business}</h3><p>{r.contact}</p><p className="whitespace-pre-wrap break-words my-2">{r.brief}</p>
 <form className="grid gap-3 sm:grid-cols-3" onSubmit={e=>void save(e,r.id)}>
 <label>Status<select name="status" defaultValue={r.status} className={input}>{stages.map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Follow-up date<input className={input} name="follow_up" type="date" defaultValue={r.follow_up||''}/></label>
 <label>Quote (₹)<input className={input} name="quote" type="number" min="0" max="999999999" step="1" defaultValue={r.quote??''}/></label>
 <button type="submit" disabled={busy} className="border rounded p-2">Save follow-up</button></form>
 </article>)}</section>;
}
