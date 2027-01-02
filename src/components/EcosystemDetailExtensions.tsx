import React,{useState} from 'react';
import {ArrowUpRight,ArrowRight,Check,ClipboardList,Workflow,Boxes} from 'lucide-react';
import {houses,lifecycleGroups,lifecyclePath,products,productPath,industries,money} from '../data/ecosystem';
import {getHouseProfile,getServiceProfile} from '../data/service-profiles';
import {getProductSpecification} from '../data/product-specifications';
import {UNIKORN_FOUR_PRODUCTS} from '../data/productsData';
import {getProductDesign} from '../data/mediaAssets';

type Offer=typeof houses[number]['packages'][number];
type Product=typeof products[number];
type Nav=(p:string)=>void;
type Ask=(p:string)=>void;
function DetailLink({to,go,children,className='eco-outline'}:{key?:string;to:string;go:Nav;children:React.ReactNode;className?:string}){
 return <a href={to} className={className} onClick={e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();go(to)}}}>{children}</a>
}
function FAQs({items}:{items:{q:string,a:string}[]}){
 return <div className="eco-faq-list">{items.map(item=><details key={item.q}><summary>{item.q}</summary><p>{item.a}</p></details>)}</div>
}
export function ServiceExpandedDetails({offer,go,ask}:{offer:Offer;go:Nav;ask:Ask}){
 const profile=getServiceProfile(offer);
 const house=houses.find(h=>h.id===offer.domain)!;
 const lifecycle=lifecycleGroups.find(g=>g.title===house.group)!;
 return <div className="eco-expanded-details">
  <section className="eco-saas-section"><h2>Business need and intended customers</h2><div className="eco-saas-benefit"><div><h3>Problems addressed</h3><p>{profile.problem}</p><h3>Suitable businesses</h3><p>{profile.audience}</p></div><div><h3>Expected result</h3><p>{profile.expected}</p><h3>Acceptance criteria</h3><p>{profile.acceptance}.</p></div></div></section>
  <section className="eco-saas-section"><h2>How we deliver</h2><div className="eco-four-step">{profile.process.map((step,i)=><article key={step.title}><span>{String(i+1).padStart(2,'0')}</span><h3>{step.title}</h3><p>{step.body}</p></article>)}</div><div className="eco-saas-benefit"><div><h3>Client responsibilities</h3><p>{profile.inputs}.</p><p>Nominate a decision-maker and provide authorised data, approvals and access within the agreed timelines.</p></div><div><h3>Exclusions and additional costs</h3><p>{profile.exclusions}</p><p>Work beyond the agreed quantities and revisions requires a separate written quote.</p></div></div></section>
  <section className="eco-saas-section"><h2>Frequently asked questions</h2><FAQs items={profile.faqs}/></section>
  <section className="eco-saas-section"><h2>Related services and software</h2><div className="eco-meta-links">{house.packages.filter(p=>p.id!==offer.id).map(p=><DetailLink key={p.id} to={'/ecosystem/service/'+p.id} go={go}>{p.level} · {p.title}<ArrowUpRight size={15}/></DetailLink>)}</div><div className="eco-meta-links">{house.products.map(p=><DetailLink key={p.id} to={productPath(p)} go={go}>{p.name}<ArrowUpRight size={15}/></DetailLink>)}</div><div className="eco-meta-links"><DetailLink to={lifecyclePath(lifecycle)} go={go}>Explore {lifecycle.title}<ArrowRight size={15}/></DetailLink><button className="eco-button" onClick={()=>ask(offer.title+' — detailed scope consultation')}>Request detailed written scope <ArrowRight size={16}/></button></div></section>
 </div>
}

export function ProductSupplement({product,go,ask}:{key?:string;product:Product;go:Nav;ask:Ask}){
 const spec=getProductSpecification(product);
 const house=houses.find(h=>h.id===product.domain)!;
 const lifecycle=lifecycleGroups.find(g=>g.title===house.group)!;
 const actual=UNIKORN_FOUR_PRODUCTS.find(p=>p.name===product.name||(p.slug==='deeds360'&&product.name==='Deed360'));
 const design=actual?getProductDesign(actual.slug):null;
 const [active,setActive]=useState(0);
 const [expanded,setExpanded]=useState(false);
 const faqs=actual?actual.faqs.map(f=>({q:f.question,a:f.answer})):[
 {q:'What business problem is '+product.name+' designed to solve?',a:product.functionality+' The proposed workflow focuses on '+spec.modules.join(', ')+'.'},
 {q:'Who can use this product?',a:spec.audience+'. Role permissions and scope are defined during discovery.'},
 {q:'Can we import existing records?',a:spec.prerequisites+' Migration format, capacity and cleanup are quoted separately.'},
 {q:'Are AI assistance and third-party integrations included?',a:'AI assistance and third-party integrations require a scoped implementation. AI and provider usage costs are quoted separately.'},
 {q:'How can I request a demo or implementation?',a:'Choose a proposed subscription level and request a written scope. Availability, integration limits and delivery timelines are confirmed during consultation.'}
 ];
 return <div className="eco-expanded-details">
  {actual&&<section className="eco-saas-section"><h2>{actual.name} · Existing application capabilities</h2><p>{actual.fullDescription}</p><h3>Intended users</h3><ul className="eco-detail-list">{actual.intendedUsers.map(v=><li key={v}><Check size={17}/>{v}</li>)}</ul><h3>Published verified features</h3><div className="eco-saas-modules">{actual.verifiedFeatures.map(f=><article key={f.title}><h3>{f.title}</h3><p>{f.description}</p></article>)}</div>{design&&<figure className="eco-existing-preview"><button type="button" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)} className="eco-outline">{expanded?'Reduce design preview':'Expand design preview'}</button><img src={design.src} alt={design.alt} loading="lazy" className={expanded?'expanded':''}/><figcaption>{design.detailCaption}</figcaption></figure>}<p>Access the standalone application using its independent sign-in. The new subscription tiers are proposed commercial offers.</p><a href={actual.appUrl} className="eco-button" target="_blank" rel="noreferrer">Open {actual.name} <ArrowUpRight size={17}/></a></section>}
  <section className="eco-saas-section"><h2>Illustrative workspace demonstration</h2><p>Explore how the proposed modules could operate with fictional sample records.</p><div className="eco-demo-workspace"><div className="eco-demo-sidebar"><Boxes size={26}/><strong>{product.name}</strong>{spec.modules.map((module,i)=><button key={module} aria-pressed={active===i} onClick={()=>setActive(i)}>{module}</button>)}</div><div className="eco-demo-main"><small>Illustrative design · fictional sample data</small><h3>{spec.modules[active]}</h3><p>{spec.modulesDetail[active].description}</p><div className="eco-demo-metrics"><span><strong>12</strong> Sample records</span><span><strong>4</strong> In review</span><span><strong>8</strong> Completed</span></div><div className="eco-demo-table"><div><strong>Sample record</strong><strong>Owner</strong><strong>Status</strong></div>{['001','002','003'].map((ref,i)=><div key={ref}><span>{spec.modules[active]} · {ref}</span><span>{['Operations','Reviewer','Administrator'][i]}</span><span>{['Draft','In review','Approved'][i]}</span></div>)}</div></div></div></section>
  <section className="eco-saas-section"><h2>Proposed roles & access</h2><div className="eco-saas-modules"><article><h3>Workspace administrator</h3><p>Configure {spec.modules[0]}, access policies, imports and organisation settings.</p></article><article><h3>Operational user</h3><p>Maintain authorised {spec.modules[1]} and complete assigned tasks or exceptions.</p></article><article><h3>Reviewer and manager</h3><p>Review {spec.modules[2]}, approvals, status reports and export permissions.</p></article></div><p className="eco-note">Actual permissions and scope are confirmed during implementation.</p></section>
  <section className="eco-saas-section"><h2>Frequently asked questions</h2><FAQs items={faqs}/><div className="eco-meta-links"><DetailLink to={lifecyclePath(lifecycle)} go={go}>Explore {lifecycle.title}<ArrowRight size={15}/></DetailLink><button className="eco-button" onClick={()=>ask('Guided product walkthrough — '+product.name)}>Request guided walkthrough <ArrowRight size={16}/></button></div></section>
 </div>
}

const sectorBriefs=[
 ['Store owners and multi-location retailers','Stock accuracy, local customer acquisition, billing and follow-up','Customer acquisition through billing and stock reconciliation'],
 ['Wholesalers and distributors','Dealer pricing, order visibility, warehouse coordination and collections','Dealer enquiry to order, dispatch and receivables'],
 ['Manufacturers and production teams','Raw materials, work orders, quality inspection and cost visibility','Purchase, production, inspection and dispatch'],
 ['Clinics and hospital administrators','Operational records, staff management, service enquiries and authorised data access','Patient-service administration and non-clinical financial reporting'],
 ['Builders, contractors and owners','Budget control, procurement, site coordination and progress evidence','Estimate, purchase approval, work orders and handover'],
 ['Property businesses and developers','Property enquiries, document coordination and site records','Customer enquiry, property evidence and transaction milestones'],
 ['Restaurants and food ventures','Applicable licences, food inventory, customer orders and staff shifts','Order intake, stock, billing and routine operations'],
 ['Training institutes and education providers','Admissions, training records, staff and learner communications','Enquiry, enrolment, course administration and reporting'],
 ['Warehouse and logistics operators','Shipment visibility, inventory accuracy and service exceptions','Receiving, pick and pack, dispatch and delivery confirmation'],
 ['Consultants and professional firms','Client intake, document management, billing and follow-up','Enquiry, proposal, work delivery and invoice'],
 ['Online merchants and marketplace sellers','Catalogue consistency, online payments, fulfilment and returns','Product publishing, order fulfilment and customer support'],
 ['Textile, leather and footwear businesses','Material traceability, supplier quality and environmental evidence','Material receipt, manufacturing, inspection and shipment'],
 ['uPVC fabricators and window manufacturers','Site measurement, quotation, BOM, installation quality and dealer enquiries','Enquiry, site measurement, quotation, fabrication and installation'],
 ['Hotels and hospitality businesses','Guest bookings, facilities, staff coordination and service feedback','Booking, guest service, workplace operations and reporting'],
 ['Automotive suppliers and service businesses','Parts traceability, technical design, quality records and after-sales requests','Order, component preparation, quality checks and warranty support'],
 ['Agricultural operators and agro-businesses','Input purchasing, inventory, resource use and distribution','Purchasing, stock or produce handling, transport and invoicing'],
 ['Technology firms and SaaS startups','Cloud operations, application development, data access and customer acquisition','Product discovery, deployment, marketing and support'],
 ['Renewable energy businesses','Site feasibility, procurement, installation milestones and energy performance','Project enquiry, engineering, site execution and generation monitoring'],
 ['Industrial engineering firms','Design evidence, industrial technology, quality and production coordination','Requirements, engineering, testing and production handoff'],
 ['Electronics and hardware distributors','Specification validation, technology procurement and equipment lifecycle','Catalogue, sourcing, order, deployment and warranty']
];
export function IndustryExpanded({index,go,ask}:{index:number;go:Nav;ask:Ask}){
 const [name,ids]=industries[index];
 const [audience,problem,journey]=sectorBriefs[index];
 const relevant=houses.filter(h=>ids.includes(Number(h.id) as never));
 return <section className="eco-saas-section"><h2>{name} operating blueprint</h2><div className="eco-saas-benefit"><div><h3>Who we support</h3><p>{audience}</p><h3>Business challenges</h3><p>{problem}.</p></div><div><h3>Cross-house workflow</h3><p>{journey}.</p><h3>Expected implementation</h3><p>Agree the scope and acceptance standard for each selected service. Connect related records and approvals where technically feasible.</p></div></div><h2>Recommended service implementation</h2><div className="eco-industry-detail-grid">{relevant.map(h=>{const standard=h.packages.find(p=>p.level==='STANDARD')!;return <article key={h.id}><h3>{h.brand}</h3><strong>{standard.title}</strong><p>{money(standard.price)}{standard.monthly?'/mo':''} · {standard.timeline}</p><ul>{standard.deliverables.map(d=><li key={d}>{d}</li>)}</ul><DetailLink to={'/ecosystem/house/'+h.id} go={go}>Compare all five levels <ArrowRight size={14}/></DetailLink></article>})}</div><h2>Suggested SaaS ecosystem</h2><div className="eco-meta-links">{relevant.flatMap(h=>h.products.slice(0,3)).map(p=><DetailLink key={p.id} to={productPath(p)} go={go}>{p.name}<ArrowUpRight size={14}/></DetailLink>)}</div><div className="eco-meta-links"><DetailLink to="/ecosystem/plans" go={go}>Explore company-size Meta Plans <ArrowRight size={14}/></DetailLink><DetailLink to="/ecosystem/builder" go={go}>Build a custom solution <ArrowRight size={14}/></DetailLink><button className="eco-button" onClick={()=>ask(name+' operating blueprint')}>Request industry proposal</button></div></section>
}
