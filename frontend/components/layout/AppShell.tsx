'use client';
import {Footer} from '@/components/layout/Footer';
import {useRef} from 'react';
import Link from 'next/link';
import {BottomTabs} from './BottomTabs';
import {Menu,Bell,Home,X,ShoppingCart} from 'lucide-react';
import {Sidebar} from './Sidebar';
import type {User} from '@/lib/types/domain';

export function AppShell({user,area,children}:{user:User;area:'owner'|'vet'|'admin';children:React.ReactNode}){
 const drawer=useRef<HTMLDialogElement>(null);
 const close=()=>drawer.current?.close();
 return <div className="app-shell">
  <div className="sidebar-wrap"><Sidebar role={user.role}/></div>
  <dialog className="workspace-drawer" ref={drawer} aria-label="Workspace menu"
   onClick={event=>{if(event.target===event.currentTarget)close();}}>
    <button type="button" className="icon-button drawer-close" onClick={close} aria-label="Close menu"><X/></button>
    <Sidebar role={user.role} onNavigate={close}/>
  </dialog>
  <div className="main-wrap">
   <header className="workspace-topbar">
    <button className="icon-button mobile-only" onClick={()=>drawer.current?.showModal()} aria-label="Open workspace navigation" aria-haspopup="dialog"><Menu/></button>
    <div className="workspace-greeting">
     <span className="eyebrow">{area==='admin'?'ADMINISTRATION':area==='vet'?'VETERINARY WORKSPACE':'YOUR PAWCARE SPACE'}</span>
     <strong>Welcome back, {user.displayName.split(' ')[0]}</strong>
    </div>
    <div className="topbar-right">
     {area==='owner'?<><Link className="icon-button" href="/cart" aria-label="Cart"><ShoppingCart size={20}/></Link><Link className="icon-button" href="/notifications" aria-label="Notifications"><Bell size={20}/></Link></>:
      <Link className="icon-button" href="/" aria-label="PawCare home"><Home size={20}/></Link>}
     <div className="avatar" aria-label={user.displayName}>{user.displayName.charAt(0).toUpperCase()}</div>
    </div>
   </header>
   <main id="main-content" className="workspace-body">{children}

   </main>
   {area==='owner'&&<BottomTabs/>}
   <Footer/>
  </div>
 </div>;
}
