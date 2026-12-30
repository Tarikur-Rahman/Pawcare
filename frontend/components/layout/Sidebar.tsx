'use client';
import {useState} from 'react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {Compass,LogOut} from 'lucide-react';
import {authAction} from '@/lib/api/client';
import {navigation,sectionPath} from '@/lib/pawcare/navigation';
import type {Role} from '@/lib/types/domain';
import {Brand} from './Brand';

export function Sidebar({role,onNavigate}:{role:Role;onNavigate?:()=>void}){
 const current=sectionPath(usePathname());
 const [signingOut,setSigningOut]=useState(false),[error,setError]=useState(false);
 async function signOut(){
   if(signingOut)return;
   setError(false);setSigningOut(true);
   try{await authAction('logout');window.location.replace('/login');}
   catch{setError(true);setSigningOut(false);}
 }
 return <aside className="sidebar">
  <Brand onClick={onNavigate}/>
  <nav aria-label="Workspace navigation">
   {navigation[role].map(({group,items})=><section className="sidebar-links" key={group}>
    <h2 className="sidebar-label">{group}</h2>
    {items.map(([href,label,Icon])=><Link key={href} onClick={onNavigate} href={href}
     className={current===href?'sidebar-link active':'sidebar-link'} aria-current={current===href?'page':undefined}>
     <Icon size={19}/>{label}</Link>)}
   </section>)}
  </nav>
  <div className="sidebar-bottom">
   <Link href="/" onClick={onNavigate} className="sidebar-link"><Compass size={19}/>Explore</Link>
   <button className="sidebar-link logout" type="button" disabled={signingOut} onClick={signOut}><LogOut size={19}/>{signingOut?'Signing out…':'Sign out'}</button>
   {error&&<p role="alert">Could not sign out. Please try again.</p>}
  </div>
 </aside>;
}
