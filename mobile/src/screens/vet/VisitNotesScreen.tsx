import React,{useState} from 'react';
import {Alert,Text} from 'react-native';
import {useRoute,useNavigation} from '@react-navigation/native';
import {Screen,Surface,LabeledValue} from '../../components/ui/Screen';
import {Button} from '../../components/ui/Button';
import {ErrorBanner} from '../../components/ui/ErrorBanner';
import {useQueryState} from '../../lib/hooks/useQueryState';
import {post} from '../../lib/api/http';
import {Visit} from '../../lib/models/domain';
import {prettyDate} from '../../lib/utils/date';
import {getErrorMessage} from '../../lib/api/errors';

export default function VisitNotesScreen(){
 const {params}=useRoute<any>(),nav=useNavigation<any>();
 const list=useQueryState<Visit[]>('/appointments');
 const visit=list.data?.find(x=>x.id===Number(params?.id));
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 async function act(action:string){
  if(!visit||busy)return;
  setBusy(true);setError('');
  try{await post('/appointments/'+visit.id+'/'+action);nav.goBack();}
  catch(e){setError(getErrorMessage(e));void list.refresh();}finally{setBusy(false);}
 }
 const actions=visit?.status==='REQUESTED'?[['confirm','Confirm visit'],['reject','Reject request']]:
  visit?.status==='CONFIRMED'?[['complete','Complete visit'],['no-show','Mark no-show']]:[];
 return <Screen title="Visit details" back onRefresh={list.refresh} refreshing={list.loading}>
  {!!(error||list.error)&&<ErrorBanner message={error||list.error||''}/>}
  {visit?<Surface>
    <LabeledValue label="Pet" value={visit.petId}/>
    <LabeledValue label="Scheduled" value={prettyDate(visit.startsAt)}/>
    <LabeledValue label="Status" value={visit.status}/>
    <LabeledValue label="Reason" value={visit.reason}/>
    {actions.map(([action,label])=><Button key={action} title={label} disabled={busy} style={{marginTop:10}}
     variant={['reject','no-show'].includes(action)?'outline':'primary'}
     onPress={()=>Alert.alert(label+'?',prettyDate(visit.startsAt),[{text:'Back',style:'cancel'},{text:label,onPress:()=>void act(action)}])}/>)}
  </Surface>:!list.loading&&!list.error?<Text>Visit unavailable.</Text>:null}
 </Screen>;
}
