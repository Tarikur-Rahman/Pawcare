import {Activity} from '../shared/Activity';
import {Examples} from '../explore/ExploreScreen';
import {matches} from '../../../../frontend/lib/pawcare/design';
import React,{useMemo,useState} from 'react';
import {Image,Text,View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {Screen,Surface} from '../../components/ui/Screen';
import {Input} from '../../components/ui/Input';
import {Button} from '../../components/ui/Button';
import {EmptyState} from '../../components/ui/EmptyState';
import {LoadingSkeleton} from '../../components/ui/LoadingSkeleton';
import {ErrorBanner} from '../../components/ui/ErrorBanner';
import {PetSummaryCard} from '../../components/pets/PetSummaryCard';
import {AdoptionCard} from '../../components/adoption/AdoptionCard';
import {SaleCard} from '../../components/marketplace/SaleCard';
import {LostPetCard} from '../../components/lostfound/LostPetCard';
import {ProductCard} from '../../components/shop/ProductCard';
import {useQueryState} from '../../lib/hooks/useQueryState';
import {t} from '../../lib/theme/tokens';
import {useAuth} from '../../lib/auth/AuthContext';
import type {Pet,Adoption,SaleListing,LostPost,Product} from '../../lib/models/domain';
type Props={accountLink?:boolean;title:string;subtitle:string;path:string;detail?:string;create?:string;createLabel?:string;
 kind?:'pet'|'adoption'|'sale'|'lost'|'product'|'generic';publicData?:boolean;cacheKey?:string;emptyText?:string};
export function ResourceList(props:Props){
 const nav=useNavigation<any>(); const {user}=useAuth(); const {data,loading,error,stale,refresh}=useQueryState<unknown>(props.path,{publicData:props.publicData,cacheKey:props.cacheKey});
 const [filter,setFilter]=useState(''),[group,setGroup]=useState(''),[sort,setSort]=useState(false),[limit,setLimit]=useState(16);
 const [facets,setFacets]=useState<Record<string,string>>({});
 const facet=props.kind==='lost'?'category':'species';
 const rows=useMemo(()=>{
  const items=Array.isArray(data)?data:(data as {items?:unknown})?.items;
  return Array.isArray(items)?items.filter((item):item is Record<string,unknown>=>!!item&&typeof item==='object'):[];
 },[data]);
 const options=Array.from(new Set(rows.map(x=>String(x[facet]||'')).filter(Boolean)));
 const visible=useMemo(()=>{
  const filtered=rows.filter(row=>(!group||row[facet]===group)&&Object.entries(facets).every(([k,v])=>!v||String(row[k])===v)&&matches(row,filter));
  return sort?filtered.sort((a,b)=>Number(a.priceMinor??a.askingMinor)-Number(b.priceMinor??b.askingMinor)):filtered;
 },[rows,filter,group,sort,facet,facets]);
 const open=(item:Record<string,unknown>)=>{if(props.detail)nav.navigate(props.detail,{id:Number(item.id),petId:Number(item.id)});};
 return <Screen back={nav.getState().type==='stack'&&nav.getState().index>0} title={props.title} subtitle={props.subtitle} refreshing={loading&&data!==null} onRefresh={()=>void refresh()}>
    {props.path==='/appointments'&&user?.role==='VET'&&<Activity area="hours"/>}
  {props.kind==='sale'&&<Activity area="goods"/>}
  {props.kind==='lost'&&user?.role==='OWNER'&&<Activity area="reports"/>}
  {['sale','lost','adoption'].includes(props.kind||'')&&user?.role==='OWNER'&&<Activity area="inbox"/>}
 {props.path==='/admin/orders'&&<Activity area="shipping"/>}
 {props.accountLink&&<Button title="My account" variant="outline" onPress={()=>nav.navigate('Account')}/>}
  {!!props.create&&user?.role==='OWNER'&&<Button title={props.createLabel||'Create new'} onPress={()=>nav.navigate(props.create)}/>}
  {!!error&&<ErrorBanner message={error} onRetry={()=>void refresh()}/>}
  {stale&&<Text style={{color:t.warning,fontSize:12}}>Offline saved public data · may be outdated</Text>}
  <Input label="Search" placeholder="Find by name, area, or type" value={filter} onChangeText={setFilter} autoCapitalize="none"/>
  {props.kind==='adoption'&&Object.entries({breed:'Breed',gender:'Gender',ageYears:'Age in years',generalArea:'Location'}).map(([key,label])=>{
   const choices=Array.from(new Set(rows.map(row=>String(row[key]??'')).filter(Boolean)));
   return choices.length?<View key={key} style={{flexDirection:'row',flexWrap:'wrap',gap:6}}><Text>{label}</Text>
    {choices.map(v=><Button key={v} title={v} variant={facets[key]===v?'primary':'outline'} onPress={()=>setFacets({...facets,[key]:facets[key]===v?'':v})}/>)}</View>:null;
  })}
  {options.length>0&&<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
   {['',...options].map(value=><Button key={value} title={value||'All'} variant={group===value?'primary':'outline'} onPress={()=>{setGroup(value);setLimit(16);}}/>)}
  </View>}
  {(props.kind==='product'||props.kind==='sale')&&<Button title={sort?'Sort by newest':'Sort by lowest price'} variant="outline" onPress={()=>setSort(!sort)}/>}
  {loading&&!data?<LoadingSkeleton/>:error&&!data?null:visible.length===0?<EmptyState message={props.emptyText||'There are no matching records yet.'}/>:
   visible.slice(0,limit).map((r,i)=><View key={String(r.id??i)}>
   {props.kind==='pet'?<PetSummaryCard pet={r as Pet} onPress={()=>open(r)}/>:
    props.kind==='adoption'?<AdoptionCard item={r as Adoption} onPress={()=>open(r)}/>:
    props.kind==='sale'?<SaleCard item={r as SaleListing} onPress={()=>open(r)}/>:
    props.kind==='lost'?<LostPetCard item={r as LostPost} onPress={()=>open(r)}/>:
    props.kind==='product'?<ProductCard item={r as Product} onPress={()=>open(r)}/>:
    <Surface>{props.path==='/vets'&&typeof r.photo==='string'&&<Image source={{uri:r.photo}} style={{width:64,height:64,borderRadius:32}}/>}<Text style={{color:t.ink,fontWeight:'800',fontSize:15}}>{String(r.title||r.name||r.displayName||r.orderNumber||r.id||'Record')}</Text>
     {Object.entries(r).filter(([k])=>!['title','name','displayName','id','description','photo'].includes(k)).slice(0,props.path==='/vets'?10:5).map(([k,v])=><Text key={k} style={{color:t.muted,fontSize:12,marginTop:5}}>{k.replace(/[A-Z]/g,c=>' '+c)}: {v===null?'—':String(v)}</Text>)}
     {props.path==='/vets'&&user?.role==='OWNER'&&<Button title="Book a visit" onPress={()=>nav.navigate('BookVisit',{vetId:r.id})}/>}
     {!!props.detail&&<Button title="View details" variant="outline" onPress={()=>open(r)} style={{marginTop:10}}/>}</Surface>}
   </View>)}
 {visible.length>limit&&<Button title="Show more" variant="outline" onPress={()=>setLimit(x=>x+16)}/>}
 {props.publicData&&(props.path==='/vets'||['adoption','sale','lost','product'].includes(props.kind||''))&&<Examples fixed={props.path==='/vets'?'Veterinarians':props.kind==='product'?'Store':props.kind==='adoption'?'Adoption':props.kind==='sale'?'Marketplace':'Lost & found'}/>}
 </Screen>;
}
