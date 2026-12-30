import Link from 'next/link';
import {Stethoscope} from 'lucide-react';
import {safePublic} from '@/lib/api/server';
import {rows,str} from '@/lib/types/domain';
import {matches} from '@/lib/pawcare/design';
import {CatalogView} from '@/components/layout/CatalogView';
import {cookies} from 'next/headers';
import {ACCESS_COOKIE,REFRESH_COOKIE} from '@/lib/auth/session';

export default async function Page({searchParams}:{searchParams:Promise<{q?:string}>}){
 const [{data,error},{q},jar]=await Promise.all([safePublic('/vets'),searchParams,cookies()]);
 const vets=rows(data),query=typeof q==='string'?q:'';
 function booking(vetId:string){
  const path='/appointments?vetId='+encodeURIComponent(vetId);
  return signedIn?path:'/login?next='+encodeURIComponent(path);
 }
 const results=vets.filter(v=>matches(v,query));
 const signedIn=jar.has(ACCESS_COOKIE)||jar.has(REFRESH_COOKIE);
 return <CatalogView category="Veterinarians" title="Vet visits" empty={!vets.length} error={!!error}>
  <section className="container page-section">
   <div className="page-heading"><div><span className="eyebrow">Vet visits</span><h1>Find a veterinarian</h1></div>
   <Link href={signedIn?'/appointments':'/login?next=%2Fappointments'} className="btn btn-primary">Request a visit</Link></div>
   <form className="sample-toolbar" action="/vets"><input type="search" name="q" className="form-input" aria-label="Find a vet" placeholder="Name or specialty" defaultValue={query}/><button className="btn btn-secondary">Search</button></form>
   {error?<p role="alert">{error}</p>:!results.length&&<p>No matching veterinarians. <Link href="/vets" className="inline-link">Clear search</Link></p>}
   {results.map(v=><article key={str(v,'id','userId')} className="preview-row">
    {str(v,'photo').startsWith('https://')?<img src={str(v,'photo')} width={64} height={64} alt="" loading="lazy" referrerPolicy="no-referrer" className="vet-portrait"/>:<Stethoscope/>}
    <div><h2>{str(v,'displayName','name')}</h2><p>{[str(v,'qualification'),str(v,'specialty')].filter(Boolean).join(' · ')}</p>
    {str(v,'days')&&<p>{str(v,'days').split('').map(d=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][Number(d)]).join(', ')} · {str(v,'opens')}:00–{str(v,'closes')}:00 Dhaka</p>}</div>
    {str(v,'feeBdt')&&<strong>৳{str(v,'feeBdt')}</strong>}
    <Link className="btn btn-secondary" href={booking(str(v,'id','userId'))}>Book with {str(v,'displayName','name')}</Link>
   </article>)}
  </section>
 </CatalogView>;
}
