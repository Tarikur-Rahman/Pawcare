'use client';
import Link from 'next/link';
import {ArrowRight,RotateCcw} from 'lucide-react';
import {navigation} from '@/lib/pawcare/navigation';
import {formatMoney} from '@/lib/utils/currency';
import {Photo} from './Photo';
import {changeQuantity,initialPreview,usePreview} from './PreviewState';

type Entry=[number,string,string,string?];
const money=(bdt:number)=>formatMoney(bdt*100,'BDT');
const roles=[['OWNER','Owner','dashboard'],['VET','Veterinarian','vet'],['ADMIN','Administrator','admin']] as const;
const url=(view:string)=>'/demo?view='+view;

export function DemoWorkspace({view}:{view:string}){
 const {items,state,set}=usePreview();
 const [role,label,home]=roles.find(([key])=>navigation[key].some(group=>group.items.some(([href])=>href==='/'+view)))||roles[0];
 const groups=navigation[role];
 const [path,title,Icon]=groups.flatMap(group=>[...group.items]).find(([href])=>href==='/'+view)||groups[0].items[0];
 const key=path.slice(1);
 const sample=(id:number)=>items.find(item=>item.photo===id)!;
 const activity=(ids:number[],status:string):Entry[]=>ids.map(id=>[id,sample(id).title,status+' · '+sample(id).description]);
 const visits:Entry[]=Object.entries(state.visits).map(([id,time])=>[+id,sample(+id).title,(id==='6'?'Milo · Wellness visit':'Maple · Checkup')+' · '+time+(state.done['visit'+id]?' · Confirmed':' · Pending')]);
 const products=items.filter(item=>item.category==='Store');
 const cart=products.filter(item=>state.cart[item.photo]);
 const total=cart.reduce((sum,item)=>sum+state.cart[item.photo]*item.price,0);
 const count=Object.values(state.cart).reduce((sum,n)=>sum+n,0);
 const orders:Entry[]=state.orders.map(o=>[o.photo,'Order '+o.number,o.items+' item(s) · '+money(o.total)+' · '+(state.done[o.number]?'Packed':'Processing')]);
 const care:Entry[]=[[1,'Morning walk','Maple · 7:30 am · 30 minutes','Mark done'],[0,'Brush coat','Milo · 6:00 pm · Soft grip brush','Mark done']];
 const pages:Record<string,Entry[]>={
  dashboard:[...care,...visits],
  pets:activity([0,1],'Pet profile'),
  care,
  appointments:visits,
  expenses:[[6,'Wellness visit','December 12 · Consultation · '+money(sample(6).price)],[9,sample(9).title,'December 18 · Food · '+money(sample(9).price)]],
  'my-adoptions':activity(state.requests,'Application in review'),
  'my-listings':activity(state.inquiries,'Inquiry sent'),
  'my-reports':activity(state.sightings,'Sighting shared'),
  favorites:activity(state.saved,'Saved'),
  notifications:[[0,'Application received','Milo · Today, 10:15 am','Mark read'],[9,'Order PC-1048','Your order is being prepared · Yesterday','Mark read']],
  profile:[[0,'Ayesha Karim','Pet owner · ayesha@example.com'],[1,'Delivery address','Road 12 · Dhanmondi, Dhaka']],
  cart:cart.map(x=>[x.photo,x.title,x.description+' · '+money(x.price*state.cart[x.photo])]),
  orders,
  vet:visits,'vet/appointments':visits,
  admin:[[3,'Listing review','Snow · Mirpur · Awaiting review'],[15,'Low stock',sample(15).title+' · 5 left'],...orders],
  'admin/users':[[0,'Ayesha Karim','Owner · Active · 2 pets'],[6,sample(6).title,'Veterinarian · Active']],
  'admin/moderation':[[3,'Review Snow’s listing',sample(3).description,'Approve'],[4,sample(4).title,sample(4).detail,'Approve']],
  'admin/verification':[[7,sample(7).title,sample(7).description,'Verify']],
  'admin/catalog':products.map(x=>[x.photo,x.title,x.description+' · '+money(x.price)]),
  'admin/inventory':products.map(x=>[x.photo,x.title,x.detail]),
  'admin/orders':orders,
  'admin/reports':[[9,'Order value',money(state.orders.reduce((sum,o)=>sum+o.total,0))+' · '+orders.length+' orders'],[6,'Visit requests',visits.length+' visits · '+visits.filter(([id])=>state.done['visit'+id]).length+' confirmed']],
 };
 function checkout(){
  set(s=>({...s,cart:{},orders:[{number:'PC-'+(1048+s.orders.length),items:count,total,photo:cart[0].photo},...s.orders]}));
 }
 return <div className="container preview">
  <header className="preview-intro">
   <span className="eyebrow">Interactive demo</span>
   <h1>Try the PawCare workspace</h1>
   <p>Explore sample accounts. Changes stay in this preview and reset on refresh.</p>
   <div className="role-picker"><nav aria-label="Demo roles" className="choice-bar">
    {roles.map(([id,name,start])=><Link key={id} href={url(start)} aria-current={role===id?'page':undefined}>{name}</Link>)}
   </nav><button className="inline-link" onClick={()=>set(initialPreview())}><RotateCcw size={16}/>Reset demo</button></div>
  </header>
  <div className="preview-layout">
   <nav aria-label={label+' demo sections'}>{groups.map(({group,items})=><section key={group}>
    <h2 className="sidebar-label">{group}</h2>
    {items.map(([href,name,Symbol])=><Link className="sidebar-link" key={href} aria-current={path===href?'page':undefined} href={url(href.slice(1))} scroll={false}><Symbol size={18}/>{name}</Link>)}
   </section>)}</nav>
   <section className="preview-main">
    <h2><Icon size={24}/>{label} · {key===home?'Overview':title}</h2>
    {pages[key].map(([id,name,info,action],i)=>{
     const visit=role==='VET',order=key==='admin/orders';
     const toggle=visit?'visit'+id:order?state.orders[i].number:name;
     const task=visit?'Confirm visit':order?'Pack order':action;
     return <article className="preview-row" key={name}>
      <Photo index={id}/><div><h3>{name}</h3><p>{info}</p></div>
      {task&&<button className="btn btn-secondary" aria-pressed={!!state.done[toggle]} onClick={()=>set(s=>({...s,done:{...s.done,[toggle]:!s.done[toggle]}}))}>{state.done[toggle]?'Done · Undo':task}</button>}
      {key==='cart'&&<div className="quantity"><button aria-label={'Remove one '+name} onClick={()=>set(s=>changeQuantity(s,id,-1))}>−</button>{state.cart[id]}<button disabled={state.cart[id]>=10} aria-label={'Add one '+name} onClick={()=>set(s=>changeQuantity(s,id,1))}>+</button></div>}
     </article>;
    })}
    {key==='cart'&&!!count&&<button className="btn btn-primary" onClick={checkout}>Place demo order · {money(total)}</button>}
    {key==='cart'&&!count&&<p role="status">Your demo cart is clear. <Link className="inline-link" href={url('orders')}>View orders</Link></p>}
    {key==='favorites'&&!state.saved.length&&<p>Use the bookmark on a sample to save it here.</p>}
    <Link className="inline-link" href="/#collection">Explore more samples <ArrowRight size={17}/></Link>
   </section>
  </div>
 </div>;
}
