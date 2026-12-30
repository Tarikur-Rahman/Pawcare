'use client';
import {useState,useRef} from 'react';
import {useRouter} from 'next/navigation';
import {ChevronDown} from 'lucide-react';
import {ImageUploader} from '@/components/ui/ImageUploader';
import {api} from '@/lib/api/client';
import {sections,filterCards,validate,checkoutUrl,type Result,type Area,type Option,type Card} from '@/lib/pawcare/activity';

export function Activity({area,id=0}:{area:Area;id?:number|string}){
 const [cards,show]=useState<Card[]>([]),[busy,loading]=useState(false),[query,search]=useState('');
 const [selected,select]=useState<Option>(),[values,set]=useState<Record<string,string>>({});
 const [notice,say]=useState(''),[error,fail]=useState('');
 const lock=useRef(false),router=useRouter();
 async function run(action?:Option){
  if(lock.current)return;
  if(action&&validate(action,values)){fail(validate(action,values));return;}
  lock.current=true;loading(true);fail('');say('');
  try{
   if(action){
    const result=await api<Result>('/activity',{method:'POST',body:{action:action.action,id:action.id,values}});
    if(result.checkoutUrl){window.location.assign(checkoutUrl(result.checkoutUrl));return;}
    select(undefined);say(['update','summary'].includes(action.action)?'Saved as a draft. It will need moderation again.':'Saved.');
    router.refresh();
   }
   show(await api<Card[]>('/activity/'+area+'/'+id));
  }catch(e){fail(e instanceof Error?e.message:'Please try again.');}
  finally{loading(false);lock.current=false;}
 }
 const visible=filterCards(cards,query);
 return <details className="pc-activity" onToggle={e=>{if(e.currentTarget.open){select(undefined);void run();}}}>
  <summary>{sections[area]}<ChevronDown size={18}/></summary>
  <div className="pc-actions"><button className="inline-link" disabled={busy} onClick={()=>{select(undefined);void run();}}>Refresh</button>
   {area==='invoice'&&<button className="inline-link" onClick={()=>window.print()}>Print invoice</button>}</div>
  {cards.length>1&&<input type="search" placeholder="Filter by name or details" aria-label={'Search '+sections[area]} className="form-input" value={query} onChange={e=>{search(e.target.value);select(undefined);}}/>}
  {busy&&<p role="status">Loading…</p>}{notice&&<p role="status">{notice}</p>}
  {!busy&&!error&&!visible.length&&<p>{query?'No matches.':'No activity available.'}</p>}
  {error&&!selected&&<p role="alert">{error}</p>}
  {visible.map((c,i)=><article key={i}><h3>{c.title}</h3>
   {c.photos?.map(file=><a key={file} href={'/api/relay/activity/photo/'+file} target="_blank" rel="noreferrer"><img loading="lazy" width={120} height={120} style={{objectFit:'cover',borderRadius:12}} alt={c.title} src={'/api/relay/activity/photo/'+file}/></a>)}
   <p>{c.detail}</p>
   <div className="pc-actions">{c.actions.map(a=><button key={a.action} className="btn btn-secondary" disabled={busy} onClick={()=>{set(a.defaults||{});select(a);fail('');say('');}}>{a.label}</button>)}</div>
   {selected&&c.actions.includes(selected)&&<form onSubmit={e=>{e.preventDefault();void run(selected);}}>
    <strong>{selected.label}?</strong>
    {(selected.fields||[]).map(field=>field==='Photos'?<div key={field}><p>Attach up to five photos. Only approved images become public. {values.Photos?.split(',').length||0} attached.</p>
     <ImageUploader onUploaded={file=>set(old=>({...old,Photos:[old.Photos,file].filter(Boolean).join(',')}))}/></div>:<label key={field}>{field}<input required className="form-input" value={values[field]||''} onChange={e=>set({...values,[field]:e.target.value})}/></label>)}
    {error&&<p role="alert">{error}</p>}
    <div className="pc-actions"><button className="btn btn-primary" disabled={busy}>Confirm</button>
     <button type="button" className="btn btn-secondary" disabled={busy} onClick={()=>{select(undefined);fail('');}}>Cancel</button></div>
   </form>}
  </article>)}
 </details>;
}
