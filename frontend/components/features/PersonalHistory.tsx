'use client';
import {useEffect,useState} from 'react';
import {api} from '@/lib/api/client';
import {rows,str,type Row} from '@/lib/types/domain';
import {StatusBadge} from '@/components/ui/StatusBadge';
import {ErrorState} from '@/components/ui/ErrorState';
import {Button} from '@/components/ui/Button';
import {FormField} from '@/components/ui/FormField';

export function PersonalHistory({path,title}:{path:string;title:string}){
 const [items,setItems]=useState<Row[]>([]),[version,bump]=useState(0);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 const [editing,edit]=useState(''),[area,setArea]=useState(''),[description,setDescription]=useState('');
 function refresh(){bump(x=>x+1);}
 useEffect(()=>{
   const controller=new AbortController();
   setLoading(true);setError('');
   api(path,{signal:controller.signal}).then(result=>{if(!controller.signal.aborted)setItems(rows(result));})
    .catch(e=>{if(!controller.signal.aborted)setError(e.message);})
    .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
   window.addEventListener('focus',refresh);
   return ()=>{controller.abort();window.removeEventListener('focus',refresh);};
 },[path,version]);
 async function save(){
  setBusy(true);setError('');
  try{await api('/lost-found/'+editing,{method:'PATCH',body:{generalArea:area.trim(),description:description.trim()}});edit('');refresh();}
  catch(e){setError(e instanceof Error?e.message:'Could not update draft.');}finally{setBusy(false);}
 }
 return <section className="panel" style={{marginBlock:18}}>
  <h2>{title}</h2>
  <Button variant="secondary" disabled={busy||loading} onClick={refresh}>Refresh list</Button>
  {error&&<ErrorState message={error}/>}
  {loading?<p role="status">Loading…</p>:!error&&!items.length?<p>No activity yet.</p>:null}
  {items.map(row=>{
    const id=str(row,'id'),status=str(row,'status');
    return <div key={id} style={{paddingBlock:12,borderBottom:'1px solid var(--line)'}}>
     <strong>{str(row,'title')||[str(row,'category'),str(row,'species'),str(row,'generalArea')].join(' · ')} #{id}</strong>{' '}
     <StatusBadge status={status}/>
     {str(row,'listingId')&&<p>Listing #{str(row,'listingId')}</p>}
     {path==='/lost-found/mine'&&status==='DRAFT'&&(editing===id?
      <form onSubmit={e=>{e.preventDefault();void save();}}>
       <FormField label="General area" name="generalArea" value={area} onChange={e=>setArea(e.target.value)} required maxLength={160}/>
       <FormField label="Description" name="description" as="textarea" value={description} onChange={e=>setDescription(e.target.value)} required minLength={10} maxLength={4000}/>
       <Button type="submit" loading={busy}>Save draft</Button>
       <Button type="button" variant="ghost" disabled={busy} onClick={()=>edit('')}>Cancel</Button>
      </form>:<Button variant="ghost" disabled={busy} onClick={()=>{edit(id);setArea(str(row,'generalArea'));setDescription(str(row,'description'));}}>Edit draft</Button>)}
    </div>;
  })}
 </section>;
}
