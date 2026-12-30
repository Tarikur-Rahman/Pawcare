'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {authAction} from '@/lib/api/client';
import {ApiError} from '@/lib/api/errors';

let pending:Promise<unknown>|undefined;
export function ResumeSession(){
 const [failed,setFailed]=useState(false);
 useEffect(()=>{
   let active=true;
   pending??=authAction('refresh').finally(()=>{pending=undefined;});
   pending.then(()=>{if(active)window.location.reload();},error=>{
     if(!active)return;
     if(error instanceof ApiError && [400,401,403,404].includes(error.status)){
       const next=encodeURIComponent(location.pathname+location.search);
       location.replace('/login?message=session-expired&next='+next);
     }else setFailed(true);
   });
   return ()=>{active=false;};
 },[]);
 return <main id="main-content" className="container section">
   {failed?<><p role="alert">We couldn’t reconnect to PawCare.</p>
    <button className="btn btn-primary" onClick={()=>location.reload()}>Retry</button>{' '}
    <Link href="/login">Sign in</Link></>:<p role="status">Restoring your session…</p>}
 </main>;
}
