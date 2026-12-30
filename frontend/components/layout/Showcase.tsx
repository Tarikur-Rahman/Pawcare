'use client';
import Link from 'next/link';
import {useState} from 'react';
import {Bookmark,Search,ArrowUpRight,ShoppingBag,Check} from 'lucide-react';
import {categories,samples,type Example} from '@/lib/pawcare/catalog';
import {Modal} from '@/components/ui/Modal';
import {changeQuantity,usePreview} from '@/components/demo/PreviewState';
import {Photo} from '@/components/demo/Photo';
import {formatMoney} from '@/lib/utils/currency';

const actions:Record<string,[string,string,'requests'|'inquiries'|'sightings']>={
 Adoption:['Try applying','my-adoptions','requests'],
 Marketplace:['Try an inquiry','my-listings','inquiries'],
 'Lost & found':['Try a sighting','my-reports','sightings'],
};
function Detail({item}:{item:Example}){
 const {state,set}=usePreview();
 const id=item.photo,action=actions[item.category],quantity=state.cart[id]||0;
 const [slot,choose]=useState('');
 const times=id===6?['Sunday · 9:00 am','Monday · 10:30 am','Thursday · 12:00 pm']:['Saturday · 1:30 pm','Tuesday · 3:00 pm','Wednesday · 4:30 pm'];
 return <div className="sample-detail">
  <Photo index={id} label={item.title}/>
  <strong>{item.description}</strong><p>{item.detail}</p>
  {item.price>0&&<strong>{formatMoney(item.price*100,'BDT')}</strong>}
  <p className="hint">Demo only. Changes stay in this preview until you refresh.</p>
  {item.category==='Store'?<>
   <button className="btn btn-primary" disabled={quantity>=10} onClick={()=>set(s=>changeQuantity(s,id,1))}><ShoppingBag size={18}/>Add to demo cart</button>
   <Link className="btn btn-secondary" href="/demo?view=cart">View cart · {quantity} of this item</Link>
  </>:item.category==='Veterinarians'?<>
   <label>Sample times in Dhaka<select className="form-input" value={slot} onChange={e=>choose(e.target.value)}>
    <option value="">Choose a visit</option>{times.map(x=><option key={x}>{x}</option>)}
   </select></label>
   <button className="btn btn-primary" disabled={!slot} onClick={()=>set(s=>({...s,visits:{...s.visits,[id]:slot},done:{...s.done,['visit'+id]:false}}))}>Request demo visit</button>
   {state.visits[id]&&<Link className="inline-link" href="/demo?view=appointments">View request · {state.visits[id]}</Link>}
  </>:action&&<>{state[action[2]].includes(id)?
    <Link href={'/demo?view='+action[1]} className="btn btn-secondary"><Check size={17}/>View demo activity</Link>:
    <button className="btn btn-primary" onClick={()=>set(s=>({...s,[action[2]]:[...s[action[2]],id]}))}>{action[0]}</button>}</>}
 </div>;
}

export function Showcase({category:fixed}:{category?:string}){
 const {items,state,set}=usePreview();
 const [category,select]=useState(fixed||'All'),[query,search]=useState(''),[sort,order]=useState('featured');
 const [item,show]=useState<Example|null>(null);
 const visible=samples(items,fixed||category,query);
 if(sort==='name')visible.sort((a,b)=>a.title.localeCompare(b.title));
 if(sort==='price')visible.sort((a,b)=>a.price-b.price);
 const priced=['Store','Marketplace','Veterinarians'].includes(fixed||category);
 return <section className="sample-gallery" aria-label="Demo collection" id="collection">
  <div className="collection-head">
   <div><span className="eyebrow">Demo collection</span>
   <h2>{fixed?'Sample '+fixed.toLowerCase():'Explore PawCare'}</h2></div>
  </div>
  <div className="sample-toolbar">
   <label><Search size={18}/><input className="form-input" type="search" aria-label="Search examples" placeholder="Search by name, brand, breed or area" value={query} onChange={event=>search(event.target.value)}/></label>
   <select className="form-input" aria-label="Sort examples" value={sort} onChange={e=>order(e.target.value)}>
    <option value="featured">Featured first</option><option value="name">Name A–Z</option>{priced&&<option value="price">Lowest price</option>}
   </select>
  </div>
  {!fixed&&<div className="sample-filters">{categories.map(label=><button key={label} className="btn btn-secondary" aria-pressed={category===label} onClick={()=>{select(label);order('featured');}}>{label}</button>)}</div>}
  {!visible.length&&<p role="status">No matching examples. <button className="inline-link" onClick={()=>search('')}>Clear search</button></p>}
  <div className="collection-grid">{visible.map(example=>{
   const saved=state.saved.includes(example.photo);
   return <article className="example-card" key={example.photo}>
    <button className="example-open" onClick={()=>show(example)} aria-label={'View '+example.title}>
     <Photo index={example.photo} label={example.title}/>
     <span className="example-copy"><small>{example.category} · Demo</small>
      <strong>{example.title}</strong><span>{example.description}</span>
      <span className="example-link">{example.price?formatMoney(example.price*100,'BDT'):'View details'}<ArrowUpRight size={17}/></span>
     </span>
    </button>
    <button className="save-example" aria-label={'Save '+example.title} aria-pressed={saved}
     onClick={()=>set(s=>({...s,saved:saved?s.saved.filter(x=>x!==example.photo):[...s.saved,example.photo]}))}>
     <Bookmark size={19} fill={saved?'currentColor':'none'}/>
    </button>
   </article>;
  })}</div>
  <Link className="inline-link" href="/demo?view=favorites">Saved examples ({state.saved.length})</Link>
  {item&&<Modal open title={item.title} onClose={()=>show(null)}><Detail item={item}/></Modal>}
 </section>;
}
