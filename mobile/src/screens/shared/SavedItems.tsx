import React,{useState} from 'react';
import {Text,Alert,View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {Button} from '../../components/ui/Button';
import {Input} from '../../components/ui/Input';
import {Screen,Surface} from '../../components/ui/Screen';
import {ErrorBanner} from '../../components/ui/ErrorBanner';
import {api,post} from '../../lib/api/http';
import {useAuth} from '../../lib/auth/AuthContext';
import {getErrorMessage} from '../../lib/api/errors';
import {useQueryState} from '../../lib/hooks/useQueryState';
import {t} from '../../lib/theme/tokens';

const destinations={ADOPTION:'AdoptionDetails',PET_SALE:'SaleDetails',LOST_FOUND:'LostReportDetails',FOOD_PRODUCT:'ProductDetails'};
type Kind=keyof typeof destinations;
type Favorite={id:number;entityType:Kind;entityId:number};

export function ListingActions({entityType,entityId}:{entityType:Kind;entityId:number}){
 const nav=useNavigation<any>(),{user}=useAuth();
 const [busy,setBusy]=useState(false),[report,show]=useState(false),[details,setDetails]=useState('');
 const list=useQueryState<Favorite[]>('/favorites',{enabled:user?.role==='OWNER'});
 const saved=list.data?.find(item=>item.entityType===entityType&&item.entityId===entityId);
 if(!user)return <Button title="Sign in to continue" onPress={()=>nav.navigate('Login')}/>;
 async function submit(isReport:boolean){
  if(busy)return;
  setBusy(true);
  try{
   if(isReport){
    await post('/reports/listings',{entityType,entityId,reasonCode:'OTHER',details:details.trim()});
    setDetails('');show(false);Alert.alert('Report submitted','The moderation team can now review it.');
   }else{
    if(saved)await api('/favorites/'+saved.id,{method:'DELETE'});
    else await post('/favorites',{entityType,entityId});
    await list.refresh();
   }
  }catch(e){Alert.alert('Could not save',getErrorMessage(e));}finally{setBusy(false);}
 }
 return <View style={{gap:8}}>
  {user.role==='OWNER'&&<Button title={saved?'Remove from saved':'Save for later'} disabled={busy||list.loading} variant="outline" onPress={()=>void submit(false)}/>}
  <Button title={report?'Close report':'Report listing'} variant="ghost" onPress={()=>show(!report)}/>
  {report&&<Surface><Input label="What should we review?" value={details} onChangeText={setDetails} multiline maxLength={1000}/>
   <Button title="Send report" loading={busy} disabled={!details.trim()} onPress={()=>void submit(true)}/></Surface>}
 </View>;
}

export function Favorites(){
 const nav=useNavigation<any>(),list=useQueryState<Favorite[]>('/favorites');
 const [busy,setBusy]=useState(false);
 async function remove(id:number){
  setBusy(true);
  try{await api('/favorites/'+id,{method:'DELETE'});await list.refresh();}
  catch(e){Alert.alert('Could not remove',getErrorMessage(e));}finally{setBusy(false);}
 }
 return <Screen title="Saved" back refreshing={list.loading} onRefresh={list.refresh}>
  {list.error&&<ErrorBanner message={list.error} onRetry={list.refresh}/>}
  {list.data?.length===0&&<Text>No saved items yet.</Text>}
  {list.data?.map(row=><Surface key={row.id}>
   <Text style={{color:t.ink,fontWeight:'700',marginBottom:10}}>{row.entityType.replace(/_/g,' ')} #{row.entityId}</Text>
   {!!destinations[row.entityType]&&<Button title="View details" onPress={()=>nav.navigate(destinations[row.entityType],{id:row.entityId})}/>}
   <Button title="Remove" variant="ghost" disabled={busy} onPress={()=>void remove(row.id)}/>
  </Surface>)}
 </Screen>;
}
