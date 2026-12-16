export const divisions = [
 ['Business strategy','01 Corporate strategy|02 Category creation|49 Brand and product integration|58 Resource allocation|59 Marketing portfolio|60 Short and long-term planning'],
 ['Brand intelligence','03 Brand strategy|04 Brand equity|12 Founder and executive branding'],
 ['Market and customer intelligence','05 Audience research|06 Customer psychology|07 Customer journey|17 Customer conversations|18 Social listening|42 Competitor analysis|43 Market intelligence|44 Cultural intelligence'],
 ['Content and creative','08 Editorial strategy|09 Short-form video|10 Long-form content|24 AI creative production|48 Original content and rights'],
 ['Social distribution','11 Social platforms and publishing'],
 ['Creators and community','13 Employee advocacy|14 Creator partnerships|15 User-generated content (UGC)|16 Community management|45 Network effects'],
 ['Search and authority','19 Search engine optimization (SEO) and Maps|20 AI discovery monitoring|21 Answer engine optimization (AEO / GEO)|46 Knowledge assets'],
 ['Demand and revenue','22 Paid media and ads|28 Demand generation|29 Sales enablement|30 Account-based marketing|34 Commerce and conversion'],
 ['PR and partnerships','31 Partnerships and referrals|32 PR and earned media|33 Events|35 Local marketing|36 International expansion|47 Owned media'],
 ['Reputation and governance','37 Reputation and reviews|38 Crisis communication|54 Privacy and brand safety'],
 ['AI and technology','23 AI advertising|25 Marketing agents|26 Workflow automation|51 Marketing technology|52 AI model selection|53 Human review and oversight'],
 ['Data and growth systems','27 CRM and follow-up|39 Marketing data|40 Attribution|41 Experiments|50 Growth loops|55 Marketing operations|56 Executive dashboards|57 Marketing economics']
].map(([name,list]) => ({name, items:list.split('|').map(item=>'U'+item)}));

type Offer = [string, number, number, string, boolean?];
export const plans: Offer[] = [
 ['Social Foundation',12,15,'Content calendar, two social profiles and a monthly performance review.'],
 ['Social Growth',25,30,'Campaign content, enquiry capture and a follow-up tracker.'],
 ['Brand + Growth',45,60,'Positioning, campaign concepts and conversion experiments.'],
 ['Performance Growth',60,75,'Paid acquisition, landing page tests and lead qualification.'],
 ['Omni-Growth',90,125,'Coordinated search, paid media, creators and CRM.'],
 ['AI Growth OS',125,200,'Discovery monitoring, assisted production and reporting workflows.'],
 ['AI Command Center',200,350,'Campaign oversight, reviewed agents and executive dashboards.',true],
 ['Fractional CMO',300,500,'Marketing leadership, budget planning and delivery coordination.',true],
 ['Enterprise Command Center',500,1500,'Multi-brand operations, governance and board reporting.',true]
];
export const setup: Offer[] = [
 ['Brand foundation',20,40,'Positioning, voice and messaging guide.'],
 ['Content engine',15,30,'Editorial calendar, scripts and reusable templates.'],
 ['Social launch',15,25,'Profile setup, bios and launch assets.'],
 ['Lead generation',15,30,'Enquiry page, form and CRM handoff.']
];
export const extras: Offer[] = [
 ['Paid ads',20,35,'Campaign management and creative tests.'],
 ['SEO',20,40,'Technical checks, search content and local discovery.'],
 ['Creator campaigns',20,50,'Creator shortlist, briefs and coordination.'],
 ['Founder brand',25,50,'Executive interviews and thought leadership posts.'],
 ['Community',20,40,'Member onboarding, moderation and activities.']
];
export const range = (items:Offer[]) => {
 const amount = (i:1|2) => '₹'+(items.reduce((sum,item)=>sum+item[i],0)*1000).toLocaleString('en-IN');
 return items.length ? amount(1)+' – '+amount(2)+(items.some(x=>x[4])?'+':'') : '—';
};
