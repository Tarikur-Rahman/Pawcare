'use client';
import {useState,type ReactNode} from 'react';
import {useRouter} from 'next/navigation';
import {RefreshCw} from 'lucide-react';
import {Showcase} from './Showcase';

export function CatalogView({category,title,empty,error,children}:{category:string;title:string;empty:boolean;error:boolean;children:ReactNode}){
 const [demo,toggle]=useState(empty||error);
 const router=useRouter();
 return <div className="catalog-view">
  <div className="container catalog-controls">
   <div className="choice-bar"><button aria-pressed={!demo} onClick={()=>toggle(false)}>Live listings</button>
   <button aria-pressed={demo} onClick={()=>toggle(true)}>Demo collection</button></div>
   {error&&<button className="inline-link" onClick={()=>router.refresh()}><RefreshCw size={16}/>Retry live listings</button>}
  </div>
  {demo?<div className="container demo-catalog">
   <h1>{title}</h1>
   <p>{error?'Live listings are unavailable. ':empty?'No live listings yet. ':''}These are interactive examples. No real requests or orders will be sent.</p>
   <Showcase category={category}/>
  </div>:children}
 </div>;
}
