import React,{useState} from 'react';
import {Text,View} from 'react-native';
import {Button} from '../../components/ui/Button';
import {Screen,SectionTitle,Surface} from '../../components/ui/Screen';
import {Input} from '../../components/ui/Input';
import {ErrorBanner} from '../../components/ui/ErrorBanner';
import {useQueryState} from '../../lib/hooks/useQueryState';
import {patch,post} from '../../lib/api/http';
import {getErrorMessage} from '../../lib/api/errors';
import {useNavigation} from '@react-navigation/native';
import {t} from '../../lib/theme/tokens';

type Item={message?:string;id:number;listingId?:number;title?:string;category?:string;species?:string;generalArea?:string;description?:string;status:string};
export function History({path,title,select}:{path:string;title:string;select?:(id:string)=>void}){
 const list=useQueryState<Item[]>(path);
 return <View style={{gap:10}}>
  <SectionTitle>{title}</SectionTitle>
  {list.error&&<ErrorBanner message={list.error} onRetry={()=>void list.refresh()}/>}
  {list.loading&&<Text>Loading…</Text>}
  {list.data?.length===0&&<Text>No activity yet.</Text>}
  {list.data?.map(row=><Surface key={row.id}>
    <Text style={{color:t.ink,fontWeight:'700'}}>{row.title||[row.category,row.species,row.generalArea].join(' · ')} #{row.id}</Text>
    <Text style={{color:t.brand,marginVertical:8}}>{row.status}{row.listingId?' · Listing #'+row.listingId:''}</Text>
    {!!row.message&&<Text>{row.message}</Text>}
    {select&&<Button title="Select listing" variant="outline" onPress={()=>select(String(row.listingId||row.id))}/>}
    {path==='/lost-found/mine'&&<Report item={row} refresh={list.refresh}/>}
  </Surface>)}
  <Button title="Refresh list" variant="ghost" onPress={()=>void list.refresh()}/>
 </View>;
}
function Report({item,refresh}:{item:Item;refresh:()=>Promise<void>}){
 const [open,toggle]=useState(false),[area,setArea]=useState(item.generalArea||''),[description,setDescription]=useState(item.description||'');
 const [claim,setClaim]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const draft=item.status==='DRAFT',base='/lost-found/'+item.id;
 const sightings=useQueryState<{id:number;approximateArea:string;description:string}[]>(base+'/sightings',{enabled:open&&!draft});
 async function save(){
  if(busy)return;
  setBusy(true);setError('');
  try{
   if(draft)await patch(base,{generalArea:area.trim(),description:description.trim()});
   else await post(base+'/claims/'+claim+'/confirm-reunion');
   await refresh();toggle(false);
  }catch(e){setError(getErrorMessage(e));}finally{setBusy(false);}
 }
 return <>
  <Button title={open?'Close':draft?'Edit draft':'Private sightings'} variant="outline" onPress={()=>toggle(!open)}/>
  {open&&<View style={{marginTop:12}}>
   {draft?<><Input label="General area" value={area} onChangeText={setArea} maxLength={160}/>
    <Input label="Description" multiline maxLength={4000} value={description} onChangeText={setDescription}/>
    <Button title="Save changes" loading={busy} disabled={!area.trim()||description.trim().length<10} onPress={save}/></>:<>
    {sightings.error&&<ErrorBanner message={sightings.error}/>}
    {sightings.data?.length===0&&<Text>No sightings yet.</Text>}
    {sightings.data?.map(x=><Text key={x.id}>{x.approximateArea} · {x.description}</Text>)}
    {['OPEN','VERIFYING'].includes(item.status)&&<><Input label="Verified claim ID" keyboardType="number-pad" value={claim} onChangeText={setClaim}/>
     <Button title="Confirm reunion" disabled={!/^[1-9]\d*$/.test(claim)} loading={busy} onPress={save}/></>}
   </>}
   {!!error&&<ErrorBanner message={error}/>}
  </View>}
 </>;
}
export function MyReports(){
 const nav=useNavigation<any>();
 return <Screen title="My reports" back><Button title="New report" onPress={()=>nav.navigate('CreateLostReport')}/>
  <History title="Lost & found" path="/lost-found/mine"/></Screen>;
}
