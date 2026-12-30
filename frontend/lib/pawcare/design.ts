export const palette={
 bg:'#fbfcfa',paper:'#ffffff',ink:'#183631',muted:'#526b63',brand:'#23614f',deep:'#123f35',
 tint:'#edf7ef',mint:'#d8efe2',border:'#e3ece8',warning:'#885215',warningBg:'#fff5e8',
 danger:'#ab3838',dangerBg:'#fceef0',success:'#147353',shadow:'#0d29261a',radius:18,
};
export const services=[
 {href:'/adopt',route:'AdoptionList',title:'Adopt a pet',copy:'Meet animals looking for a home.',icon:'HeartHandshake'},
 {href:'/lost-found',route:'LostFound',title:'Lost & found',copy:'Check reports and share sightings.',icon:'Search'},
 {href:'/marketplace',route:'Marketplace',title:'Marketplace',copy:'Browse listings and ask questions.',icon:'Store'},
 {href:'/shop',route:'FoodStore',title:'Food & treats',copy:'Shop for your pet’s next meal.',icon:'ShoppingBag'},
 {href:'/appointments',route:'VetDirectory',title:'Vet visits',copy:'Find a vet and request a visit.',icon:'CalendarDays'},
] as const;
export const policies={
 Privacy:'Your account, addresses and pet records are private. Published listings show public details. Keep phone numbers, exact locations and identification documents out of public descriptions. The mobile app stores credentials in secure storage and caches public lists for up to 24 hours.',
 Terms:'Use accurate information and protect animal welfare. Adoption requires both parties to confirm the handover. Marketplace listings accept inquiries only. A booking request needs veterinarian confirmation. Store checkout reserves stock without collecting payment.',
};
export function slotEnd(start:string){return new Date(Date.parse(start)+1800000).toISOString();}
export function localInput(date:string){
 const d=new Date(date);
 return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
}
export function matches(item:Record<string,unknown>,query:string){
 const terms=query.toLowerCase().trim().split(/\s+/);
 const text=Object.values(item).filter(v=>typeof v==='string'||typeof v==='number').join(' ').toLowerCase();
 return terms.every(word=>text.includes(word));
}
