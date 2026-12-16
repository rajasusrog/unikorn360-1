import React, { useState } from 'react';

const questions = [
 ['Business type','Local shop or service','B2B or manufacturing','Online store','Other'],
 ['Main goal','Get more enquiries','Improve my brand','Publish regularly','Improve follow-up'],
 ['What do you already have?','Starting from scratch','Website or social profiles','Tracked enquiries and follow-up'],
 ['Monthly agency budget','Under ₹12,000','₹12,000–₹24,999','₹25,000 or more','Not sure']
];
export function MarketingAssessment({onReview}: {onReview:(brief:string)=>void}) {
 const [answers,setAnswers]=useState(['','','','']);
 const [show,setShow]=useState(false);
 const [business,goal,stage,budget]=answers;
 const ready=answers.every(Boolean);
 const action=goal===questions[1][1] ? (business===questions[0][2]?'build a quote request page and qualify buyer enquiries':business===questions[0][3]?'fix product pages and measure checkout enquiries or orders':'make it easy for local buyers to find you and request a quote') :
 goal===questions[1][2]?'clarify your offer and gather proof customers can verify':
 goal===questions[1][3]?'plan a month of posts based on buyer questions':'assign an owner and next step to each enquiry';
 const starter=stage===questions[2][1], high=budget===questions[3][3], low=budget===questions[3][1]||budget===questions[3][4];
 const [plan,price,why]= starter||low
 ? ['Focused audit or one-time setup','Quoted after scope','Start with the immediate gap before committing to monthly management.']
 : goal===questions[1][4]||goal===questions[1][2]
 ? ['One-time '+(goal===questions[1][4]?'lead capture setup':'brand foundation'),goal===questions[1][4]?'₹15,000–₹30,000 one-time':'₹20,000–₹40,000 one-time','Fix this specific gap first. Confirm your separate setup budget before booking.']
 : high&&goal===questions[1][1]
 ? ['Social Growth','₹25,000–₹30,000/month','Coordinate campaign content, enquiry capture and follow-up. Confirm the final fee fits your budget.']
 : ['Social Foundation','₹12,000–₹15,000/month','Build consistency on two profiles and review results before expanding spending. Confirm the final fee fits your budget.'];
 return <details className="my-8 rounded-2xl border bg-white p-6">
 <summary className="cursor-pointer text-xl font-semibold">Help me choose</summary>
 <form onSubmit={e=>{e.preventDefault();if(ready)setShow(true);}}>
 <div className="grid gap-4 mt-5 sm:grid-cols-2">{questions.map(([name,...options],i)=><label key={name} className="block font-semibold">{name}
 <select required className="block w-full p-3 mt-2 border rounded-lg font-normal" value={answers[i]} onChange={e=>{const value=e.target.value;setAnswers(prev=>prev.map((x,j)=>j===i?value:x));setShow(false);}}>
 <option value="">Choose an answer</option>{options.map(x=><option key={x}>{x}</option>)}
 </select></label>)}</div>
 <button className="mt-5 rounded-lg bg-[#214E78] text-white font-semibold px-5 py-3" type="button" aria-disabled={!ready} onClick={()=>{if(ready)setShow(true);else setShow(false);}}>See my recommendation</button>
 {!ready && <p className="mt-2 text-sm">Answer all four questions to see your recommendation.</p>}
 </form>
 {show&&ready&&<div aria-live="polite" className="mt-5 p-5 rounded-xl bg-[#FAF9F6]">
 <h2 className="font-bold text-xl">{plan}</h2><p className="mt-2 font-semibold">{price}</p><p className="mt-2">{why}</p>
 <p className="mt-2">First step: {action}.</p><p className="text-sm mt-2">Indicative agency fees. Advertising spend is separate.</p>
 <button type="button" className="underline font-semibold mt-4" onClick={()=>onReview('Marketing360 · '+questions.map(([q],i)=>q+': '+answers[i]).join(' · ')+' · Suggested: '+plan+' ('+price+') · First step: '+action)}>Review WhatsApp enquiry</button>
 </div>}
 </details>;
}
