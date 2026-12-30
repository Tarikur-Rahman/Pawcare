import React,{useState} from 'react';
import {View,Text,Alert} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {Visit} from '../../lib/models/domain';
import {prettyDate} from '../../lib/utils/date';
import {StatusBadge} from '../ui/StatusBadge';
import {Surface} from '../ui/Screen';
import {Button} from '../ui/Button';
import {t} from '../../lib/theme/tokens';
import {post} from '../../lib/api/http';
import {getErrorMessage} from '../../lib/api/errors';
export function VisitCalendar({visits,refresh}:{visits:Visit[];refresh?:()=>void}){
 const nav=useNavigation<any>(),[busy,setBusy]=useState(false);
 async function cancel(id:number){
  setBusy(true);
  try{await post('/appointments/'+id+'/cancel');refresh?.();}
  catch(e){Alert.alert('Could not cancel',getErrorMessage(e));}finally{setBusy(false);}
 }
 return <View style={{gap:10}}>{visits.map(v=><Surface key={v.id}>
  <Text style={{fontWeight:'800',color:t.ink}}>Visit #{v.id} · Pet #{v.petId}</Text>
  <Text style={{marginVertical:7,color:t.muted}}>{prettyDate(v.startsAt)}</Text>
  <StatusBadge value={v.status}/>
  {['REQUESTED','CONFIRMED'].includes(v.status)&&Date.parse(v.startsAt)>Date.now()&&<>
   <Button title="Reschedule" variant="outline" disabled={busy} style={{marginTop:10}} onPress={()=>nav.navigate('BookVisit',{visit:v})}/>
   <Button title="Cancel visit" variant="ghost" disabled={busy} onPress={()=>Alert.alert('Cancel this visit?',prettyDate(v.startsAt),[
    {text:'Keep visit',style:'cancel'},{text:'Cancel visit',style:'destructive',onPress:()=>void cancel(v.id)}])}/>
  </>}
 </Surface>)}</View>;
}
