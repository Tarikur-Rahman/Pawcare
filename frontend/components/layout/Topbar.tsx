'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {Menu,X,ArrowUpRight,LayoutDashboard} from 'lucide-react';
import {useEffect,useRef,useState} from 'react';
import {publicLinks} from '@/lib/pawcare/navigation';
import {Brand} from './Brand';
export function Topbar({signedIn=false}:{signedIn?:boolean}){
 const path=usePathname(),[open,setOpen]=useState(false);
 const button=useRef<HTMLButtonElement>(null),header=useRef<HTMLElement>(null);
 const close=()=>setOpen(false);
 useEffect(close,[path]);
 useEffect(()=>{
  if(!open)return;
  function outside(event:PointerEvent){if(!header.current?.contains(event.target as Node))close();}
  document.addEventListener('pointerdown',outside);
  return ()=>document.removeEventListener('pointerdown',outside);
 },[open]);
 return <header ref={header} className="public-header" onKeyDown={event=>{
   if(open&&event.key==='Escape'){close();button.current?.focus();}
 }} onBlur={event=>{if(event.relatedTarget&&!event.currentTarget.contains(event.relatedTarget))close();}}>
  <nav className="container nav-content" aria-label="Main navigation">
   <Brand onClick={close}/>
   <button ref={button} className="mobile-menu" aria-controls="browse-links" aria-label={open?'Close menu':'Open menu'} aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
   <div id="browse-links" className={open?'nav-links nav-open':'nav-links'}>
    {publicLinks.map(({href,title,Icon})=><Link key={href} href={href} onClick={close} aria-current={path===href||path.startsWith(href+'/')?'page':undefined}><Icon size={18}/>{title}</Link>)}
    {!signedIn&&<Link className="mobile-register" onClick={close} href="/register">Create account</Link>}
   </div>
   <div className="nav-actions">{signedIn?<Link className="nav-login" href="/dashboard" onClick={close}><LayoutDashboard size={17}/>Workspace</Link>:<>
    <Link className="nav-login" href="/login" onClick={close}>Sign in</Link>
    <Link className="btn btn-primary btn-small" href="/register" onClick={close}>Create account <ArrowUpRight size={16}/></Link>
   </>}</div>
  </nav>
 </header>;
}
