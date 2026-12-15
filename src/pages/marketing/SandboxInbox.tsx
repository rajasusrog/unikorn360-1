import React,{useEffect,useState} from 'react';
import {supabase} from '../../lib/supabase';
import {AdminMarketingEnquiries} from '../../components/admin/AdminMarketingEnquiries';

export function SandboxInbox(){
 const [signed,setSigned]=useState(false),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 useEffect(()=>{
  if(!supabase){setReady(true);return;}
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{setSigned(!!session);setReady(true);});
  return ()=>subscription.unsubscribe();
 },[]);
 return <main className="max-w-4xl mx-auto px-5 py-28">
 <h1 className="text-2xl font-bold mb-4">Marketing360 sandbox inbox</h1>
 {!ready?<p>Checking sign-in…</p>:!supabase?<p>Sandbox sign-in is not configured.</p>:signed?<><button className="underline mb-4" onClick={async()=>{const {error}=await supabase.auth.signOut({scope:'local'});setMessage(error?'Could not sign out. Try again.':'');}}>Sign out</button><AdminMarketingEnquiries/></>:<>
 <p>Request a fresh sign-in link for your approved Asusrog email.</p>
 <button disabled={busy} className="bg-[#214E78] text-white px-4 py-2 rounded mt-4" onClick={async()=>{
 if(busy)return;
 setBusy(true);setMessage('');
 try{
 const {error}=await supabase.auth.signInWithOtp({email:'raj.asusrog@gmail.com',options:{shouldCreateUser:false,emailRedirectTo:window.location.origin+'/admin/login'}});
 setMessage(error?'Could not send the link. Wait a minute and try again.':'Check your Asusrog inbox for a fresh sign-in link.');
 }catch{setMessage('Could not reach the sign-in service. Try again.');}finally{setBusy(false);}
 }}>Email me a sign-in link</button></>}
 <p role="status" className="mt-4">{message}</p>
 </main>;
}
