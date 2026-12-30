'use client';
import {createContext,useContext,useEffect,useMemo,useState,type ReactNode} from 'react';
import {featured,type Example} from '@/lib/pawcare/catalog';
import {api} from '@/lib/api/client';

export type PreviewData={
 saved:number[];cart:Record<number,number>;orders:{number:string;photo:number;total:number;items:number}[];
 requests:number[];inquiries:number[];sightings:number[];visits:Record<number,string>;
 done:Record<string,boolean>;
};
export function initialPreview():PreviewData{
 return {saved:[1,13],cart:{8:1,11:2},orders:[{number:'PC-1048',photo:9,total:1490,items:1}],
  requests:[0],inquiries:[2],sightings:[5],visits:{6:'Requested'},done:{}};
}
export function changeQuantity(state:PreviewData,id:number,delta:number):PreviewData{
 const cart={...state.cart};
 const quantity=Math.max(0,Math.min(10,(cart[id]||0)+delta));
 if(quantity)cart[id]=quantity;else delete cart[id];
 return {...state,cart};
}
type Context={items:Example[];state:PreviewData;set:React.Dispatch<React.SetStateAction<PreviewData>>};
const Preview=createContext<Context|null>(null);
export function PreviewProvider({children}:{children:ReactNode}){
 const [items,setItems]=useState(featured),[state,set]=useState(initialPreview);
 useEffect(()=>{
  if(process.env.NEXT_PUBLIC_DEMO_DATABASE!=='true')return;
  const controller=new AbortController();
  api<Example[]>('/demo',{signal:controller.signal}).then(data=>{
   if(!Array.isArray(data)||controller.signal.aborted)return;
   setItems(featured.map(original=>data.find(x=>x.photo===original.photo&&x.category===original.category&&
    typeof x.title==='string'&&typeof x.description==='string'&&typeof x.detail==='string'&&Number.isFinite(x.price))??original));
  }).catch(()=>{ /* The bundled collection remains available offline. */ });
  return ()=>controller.abort();
 },[]);
 const value=useMemo(()=>({items,state,set}),[items,state]);
 return <Preview.Provider value={value}>{children}</Preview.Provider>;
}
export function usePreview(){
 const context=useContext(Preview);
 if(!context)throw new Error('Preview provider missing');
 return context;
}
