import planDetails from './meta-plan-details.json';
import serviceRows from './ecosystem-services.json';
import productRows from './ecosystem-products.json';

export const tiers = ['BASIC','STANDARD','PREMIUM','ELITE','ULTRA'] as const;
export const services = serviceRows.map((r) => ({
  id: r.Domain+'-'+r.Level.toLowerCase(), domain: r.Domain, house:r.House,
  title:r.Package, level:r.Level, price:Number(r.Price_INR), monthly:r.Billing==='Monthly',
  timeline:r.Timeline, deliverables:r.Services.split(' | ')
}));
export const products = productRows.map(r=>({id:r['Product ID'],domain:r['Domain ID'],name:r['Product Name'],functionality:r['Core Functionality']}));
export const lifecycleGroups=[{"slug":"business-formation-strategy","title":"Business Formation & Strategy","ids":[1,2,3],"summary":"Validate your business idea, establish the entity and organise applicable licences."},{"slug":"legal-governance-risk","title":"Legal, Governance & Risk","ids":[4,6,25],"summary":"Maintain compliance, manage legal workflows and organise business risk records."},{"slug":"marketing-sales-commerce","title":"Marketing, Sales & Commerce","ids":[7,8,9,10],"summary":"Build your brand, reach customers, convert enquiries and manage digital commerce."},{"slug":"finance-financial-technology","title":"Finance & Financial Technology","ids":[5,27],"summary":"Manage billing, financial records, reconciliation and authorised payment workflows."},{"slug":"human-capital-development","title":"Human Capital & Development","ids":[11,31],"summary":"Organise your workforce, payroll, skills and professional training."},{"slug":"business-customer-operations","title":"Business & Customer Operations","ids":[12,32,17,19],"summary":"Coordinate procurement, business process outsourcing, customer service and fulfilment."},{"slug":"enterprise-technology-ai","title":"Enterprise Technology & AI","ids":[13,14,16,28,33],"summary":"Connect business systems, automate workflows and manage IT, cloud and connectivity."},{"slug":"industrial-engineering-quality","title":"Industrial Engineering & Quality","ids":[22,20,36],"summary":"Support product engineering, inspection, quality systems and factory automation."},{"slug":"infrastructure-asset-management","title":"Infrastructure & Asset Management","ids":[23,24,29,18],"summary":"Manage facilities, premises, technology equipment and electronic security."},{"slug":"sustainability-energy","title":"Sustainability & Energy","ids":[21,35],"summary":"Monitor environmental performance and coordinate utility and renewable energy infrastructure."},{"slug":"research-intelligence-innovation","title":"Research, Intelligence & Innovation","ids":[30,34],"summary":"Develop evidence-led research, data intelligence and innovation programmes."},{"slug":"corporate-growth-expansion","title":"Corporate Growth & Expansion","ids":[15,26],"summary":"Plan funding and expansion, franchise development, corporate travel and events."}];
const imageNames=['research-business-strategy','business-setup-documentation','business-setup-documentation','business-setup-documentation','research-business-strategy','business-setup-documentation','marketing-creator-campaigns','websites-software','marketing-creator-campaigns','marketing-creator-campaigns','business-setup-documentation','research-business-strategy','security-maintenance','ai-automation-business-systems','research-business-strategy','websites-software','ai-automation-business-systems','security-maintenance','research-business-strategy','security-maintenance','research-business-strategy','ai-automation-business-systems','security-maintenance','research-business-strategy','business-setup-documentation','marketing-creator-campaigns','websites-software','ai-automation-business-systems','security-maintenance','research-business-strategy','business-setup-documentation','websites-software','security-maintenance','research-business-strategy','ai-automation-business-systems','ai-automation-business-systems'];
export const houseBrands=["STRATEGY360","SETUP360","LICENCE360","COMPLIANCE360","FINANCE360","LEGAL360","BRAND360","BUILD360","MARKETING360","SALES360","PEOPLE360","SUPPLY360","SECURE360","AUTOMATE360","EXPAND360","ENTERPRISE360","CUSTOMERCARE360","SURVEILLANCE360","LOGISTICS360","QUALITY360","SUSTAIN360","ENGINEER360","FACILITY360","INFRA360","RISK360","EVENTS360","FINTECH360","CLOUD360","TECH360","INNOVATE360","ACADEMY360","OUTSOURCE360","CONNECT360","INTELLIGENCE360","ENERGY360","ROBOTICS360"] as const;
export const houses=Array.from(new Set(services.map(s=>s.domain))).map(id=>{
  const pack=services.filter(s=>s.domain===id);
  const group=lifecycleGroups.find(g=>g.ids.includes(Number(id)))!.title;
  return {id,brand:houseBrands[Number(id)-1],title:pack[0].house,group,packages:pack,products:products.filter(p=>p.domain===id),image:'/assets/divisions/'+imageNames[Number(id)-1]+'.webp'};
});
export const categories=lifecycleGroups.map(g=>g.title);
export const lifecyclePath=(g:typeof lifecycleGroups[number])=>'/ecosystem/lifecycle/'+g.slug;
export const metaPlans=[
 ['Meta Starter','Individual entrepreneurs',24999,4999],
 ['Meta Micro','Local & micro businesses',49999,9999],
 ['Meta Small','Growing small businesses',99999,24999],
 ['Meta Growth','Established SMEs',249999,49999],
 ['Meta Business','Medium-sized companies',499999,99999],
 ['Meta Corporate','Multi-location companies',999999,249999],
 ['Meta Enterprise','Large enterprises & groups',2499999,499999]
] as const;
export const industries=[
 ['Retail',[7,8,9,10,12,5]],['Wholesale & distribution',[8,10,12,19,5,16]],['Manufacturing',[12,16,20,22,36,5]],['Healthcare & hospitals',[16,11,13,17,5,4]],['Construction',[24,22,12,5,20,23]],['Real estate',[24,6,9,10,8,5]],['Restaurants & food',[3,8,12,9,11,5]],['Education',[31,16,8,11,9,5]],['Logistics & warehousing',[19,12,16,13,5,23]],['Professional services',[1,5,6,8,10,14]],['Ecommerce',[8,9,10,12,19,17]],['Textile & leather',[20,22,16,12,35,19]],['uPVC & fabrication',[1,10,12,16,20,22]],['Hospitality',[26,23,9,8,11,17]],['Automotive',[22,36,12,20,19,17]],['Agriculture',[12,19,21,35,22,5]],['Technology & SaaS',[14,16,28,13,8,9]],['Renewable energy',[35,22,24,12,13,10]],['Industrial engineering',[22,36,20,16,28,13]],['Electronics & hardware',[29,18,33,12,8,10]]
] as const;
export const appLinks: Record<string,string>={'InvoicePro360':'https://invoicepro360.unikorn360.com/','Deed360':'https://deeds360.unikorn360.com/','Property360':'https://property360.unikorn360.com/','Advocate360':'https://advocate360.unikorn360.com/app/today'};
export const money=(x:number)=>'₹'+x.toLocaleString('en-IN');
export const detailedMetaPlans=metaPlans.map(([name,target,setup,monthly],i)=>({name,target,setupFee:setup,monthlyFee:monthly,...planDetails[i]}));
export const productPath=(p:typeof products[number])=>'/ecosystem/product/'+p.name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
export const ecosystemPaths=['/ecosystem','/ecosystem/services','/ecosystem/software','/ecosystem/plans','/ecosystem/industries','/ecosystem/builder',...lifecycleGroups.map(lifecyclePath),...detailedMetaPlans.map(p=>'/ecosystem/plans/'+p.slug),...houses.map(h=>'/ecosystem/house/'+h.id),...services.map(s=>'/ecosystem/service/'+s.id),...products.map(productPath),...industries.map((_,i)=>'/ecosystem/industry/'+i)];
export const isEcosystemPath=(p:string)=>p==='/'||ecosystemPaths.includes(p);
export function ecosystemTitle(p:string){
 const slug=p.split('/').pop();
 const lifecycle=lifecycleGroups.find(g=>p===lifecyclePath(g));if(lifecycle)return lifecycle.title;
 const plan=detailedMetaPlans.find(x=>p==='/ecosystem/plans/'+x.slug);if(plan)return plan.name+' — '+plan.label;
 return houses.find(x=>p.includes('/house/')&&x.id===slug)?.brand || services.find(x=>p.includes('/service/')&&x.id===slug)?.title || products.find(x=>p===productPath(x))?.name || ({'/ecosystem/services':'Business service directory','/ecosystem/software':'SaaS product catalogue','/ecosystem/plans':'Meta Plans','/ecosystem/industries':'Industry solutions','/ecosystem/builder':'Build your business solution'}[p]??'Every business function. Connected.');
}
