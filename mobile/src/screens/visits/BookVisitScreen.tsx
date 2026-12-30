import React,{useState} from 'react';
import {Alert,Text,View,Image} from 'react-native';
import {useNavigation,useRoute} from '@react-navigation/native';
import {Screen,SectionTitle,Surface} from '../../components/ui/Screen';
import {Button} from '../../components/ui/Button';
import {Input} from '../../components/ui/Input';
import {ErrorBanner} from '../../components/ui/ErrorBanner';
import {useQueryState} from '../../lib/hooks/useQueryState';
import {api} from '../../lib/api/http';
import {getErrorMessage} from '../../lib/api/errors';
import {Pet,Visit} from '../../lib/models/domain';
import {slotEnd} from '../../../../frontend/lib/pawcare/design';
import {t} from '../../lib/theme/tokens';

export default function BookVisitScreen(){
 const nav=useNavigation<any>(),params=useRoute<any>().params;
 const visit:Visit|undefined=params?.visit;
 const pets=useQueryState<Pet[]>('/pets'),vets=useQueryState<{id:number;displayName:string;specialty?:string;qualification?:string;feeBdt?:number;photo?:string}[]>('/vets',{publicData:true});
 const [pet,setPet]=useState<number>(visit?.petId||params?.petId||0);
 const [vet,setVet]=useState<number>(visit?.vetId||params?.vetId||0);
 const [search,setSearch]=useState(''),[reason,setReason]=useState(visit?.reason||'');
 const [day,setDay]=useState(''),[start,setStart]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const slots=useQueryState<{startsAt:string}[]>(`/appointments/slots?vetId=${vet}&petId=${pet}`,{enabled:!!pet&&!!vet});
 const times=(slots.data||[]).map(x=>x.startsAt).filter(x=>Date.parse(x)>Date.now());
 const dhakaDay=(x:string)=>new Date(Date.parse(x)+6*3600000).toISOString().slice(0,10);
 const days=Array.from(new Set(times.map(dhakaDay)));
 const selectedDay=days.includes(day)?day:days[0];
 const available=times.filter(x=>dhakaDay(x)===selectedDay);
 const active=(pets.data||[]).filter(x=>x.status==='ACTIVE');
 const alert=error||pets.error||vets.error||slots.error;
 const eligible=available.includes(start)&&!slots.loading&&!slots.error&&active.some(x=>x.id===pet)&&vets.data?.some(x=>x.id===vet);
 async function submit(){
  if(!eligible||busy)return;
  setBusy(true);setError('');
  try{
   await api(visit?`/appointments/${visit.id}`:'/appointments',{method:visit?'PATCH':'POST',
    body:{petId:pet,vetId:vet,startsAt:start,endsAt:slotEnd(start),reason:reason.trim()||null}});
   Alert.alert('Visit requested','Your veterinarian must confirm the request.');
   if(visit)nav.goBack();else nav.replace('Visits');
  }catch(e){setError(getErrorMessage(e));setStart('');void slots.refresh();}finally{setBusy(false);}
 }
 const wrap={flexDirection:'row',flexWrap:'wrap',gap:8} as const;
 return <Screen title={visit?'Reschedule visit':'Book a visit'} back subtitle="Choose a 30-minute visit. Times are shown in Dhaka time."
  onRefresh={()=>void Promise.all([pets.refresh(),vets.refresh(),slots.refresh()])} refreshing={slots.loading}>
  <SectionTitle>Your pet</SectionTitle>
  <View style={wrap}>{active.map(x=><Button key={x.id} title={x.name} disabled={!!visit||busy} variant={pet===x.id?'primary':'outline'} onPress={()=>{setPet(x.id);setStart('');}}/>)}</View>
  {pets.data&&!active.length&&<Button title="Add a pet" onPress={()=>nav.navigate('EditPet')}/>}
  <SectionTitle>Veterinarian</SectionTitle>
  {!visit&&<Input label="Search by name or specialty" value={search} onChangeText={v=>{setSearch(v);setVet(0);setStart('');}}/>}
  {(vets.data||[]).filter(x=>visit?x.id===vet:[x.displayName,x.specialty,x.qualification].join(' ').toLowerCase().includes(search.trim().toLowerCase())).map(x=>
   <View key={x.id} style={{gap:6}}>
    {x.photo&&<Image source={{uri:x.photo}} style={{width:60,height:60,borderRadius:30}}/>}
    <Text style={{color:t.muted}}>{[x.specialty,x.qualification,x.feeBdt!=null?'৳'+x.feeBdt:''].filter(Boolean).join(' · ')}</Text>
    <Button title={x.displayName} disabled={!!visit||busy} variant={vet===x.id?'primary':'outline'} onPress={()=>{setVet(x.id);setStart('');}}/></View>)}
  {vets.data&&!vets.data.length&&<Text>No veterinarians available.</Text>}
  {slots.loading&&<Text>Checking times…</Text>}
  {slots.data&&!days.length&&!slots.loading&&<Text>No open times in the next two weeks.</Text>}
  {!!days.length&&<><SectionTitle>Choose a day</SectionTitle><View style={wrap}>{days.map(d=>
   <Button key={d} variant={d===selectedDay?'primary':'outline'} title={new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'Asia/Dhaka'})} onPress={()=>{setDay(d);setStart('');}}/>)}</View>
   <SectionTitle>Available times</SectionTitle><View style={wrap}>{available.map(x=><Button key={x} title={new Date(x).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Dhaka'})} variant={start===x?'primary':'outline'} onPress={()=>setStart(x)}/>)}</View></>}
  <Surface><Input label="Reason for visit (optional)" multiline maxLength={1000} value={reason} onChangeText={setReason}/>
   {!!alert&&<ErrorBanner message={alert}/>}
   {eligible&&<Text style={{color:t.brand,marginBottom:10}}>{new Date(start).toLocaleString('en-GB',{timeZone:'Asia/Dhaka'})} · Pending vet confirmation</Text>}
   <Button title={visit?'Request new time':'Request appointment'} disabled={!eligible} loading={busy} onPress={submit}/>
  </Surface>
 </Screen>;
}
