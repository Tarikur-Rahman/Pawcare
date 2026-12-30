import React,{useState,useRef} from 'react';
import {Text,Linking,View,Image,Pressable} from 'react-native';
import {sections,filterCards,validate,checkoutUrl,type Result,type Area,type Option,type Card} from '../../../../frontend/lib/pawcare/activity';
import {PhotoPicker} from '../../components/media/PhotoPicker';
import {useAuth} from '../../lib/auth/AuthContext';
import {api,API_BASE} from '../../lib/api/http';
import {getErrorMessage} from '../../lib/api/errors';
import {Surface} from '../../components/ui/Screen';
import {Button} from '../../components/ui/Button';
import {Input} from '../../components/ui/Input';
import {t} from '../../lib/theme/tokens';

export function Activity({area,id=0}:{area:Area;id?:number}){
 const {user}=useAuth();
 const [cards,show]=useState<Card[]>([]),[busy,loading]=useState(false),[query,search]=useState('');
 const [selected,select]=useState<Option>(),[values,set]=useState<Record<string,string>>({});
 const [notice,say]=useState(''),[error,fail]=useState(''),[open,toggle]=useState(false);
 const lock=useRef(false);
 async function run(action?:Option){
  if(lock.current)return;
  if(action&&validate(action,values)){fail(validate(action,values));return;}
  lock.current=true;loading(true);fail('');say('');
  try{
   if(action){
    const result=await api<Result>('/activity',{method:'POST',body:{action:action.action,id:action.id,values}});
    if(result.checkoutUrl){await Linking.openURL(checkoutUrl(result.checkoutUrl));return;}
    select(undefined);say(['update','summary'].includes(action.action)?'Saved as a draft. It will need moderation again.':'Saved.');
   }
   show(await api<Card[]>('/activity/'+area+'/'+id,{authenticated:!!user}));
  }catch(e){fail(getErrorMessage(e));}
  finally{loading(false);lock.current=false;}
 }
 const visible=filterCards(cards,query);
 return <View style={{gap:10,marginVertical:10}}>
  <Button title={(open?'Hide · ':'')+sections[area]} variant="outline" onPress={()=>{toggle(!open);select(undefined);if(!open)void run();}}/>
  {open&&<>
   <Button title="Refresh" loading={busy} variant="ghost" onPress={()=>{select(undefined);void run();}}/>
   {cards.length>1&&<Input label="Filter by name or details" value={query} onChangeText={q=>{search(q);select(undefined);}}/>}
   {!!notice&&<Text accessibilityLiveRegion="polite">{notice}</Text>}
   {!busy&&!error&&!visible.length&&<Text>{query?'No matches.':'No activity available.'}</Text>}
   {!!error&&!selected&&<Text style={{color:t.danger}}>{error}</Text>}
   {visible.map((c,i)=><Surface key={i}>
    <Text style={{fontSize:17,color:t.ink,fontWeight:'700'}}>{c.title}</Text><Text style={{marginVertical:10,color:t.muted}}>{c.detail}</Text>
     {c.photos?.map(file=><Pressable key={file} accessibilityLabel="Open photo" onPress={()=>Linking.openURL(API_BASE+'/activity/photo/'+file)}><Image source={{uri:API_BASE+'/activity/photo/'+file}} style={{height:180,borderRadius:12,marginBottom:8}}/></Pressable>)}
    {c.actions.map(a=><Button key={a.action} title={a.label} variant="outline" disabled={busy} style={{marginVertical:4}} onPress={()=>{set(a.defaults||{});select(a);fail('');say('');}}/>)}
    {selected&&c.actions.includes(selected)&&<View style={{gap:10,marginTop:14}}>
     <Text>{selected.label}?</Text>
     {(selected.fields||[]).map(field=>field==='Photos'?<View key={field}><Text>Up to five photos. Only approved images become public. {values.Photos?.split(',').length||0} attached.</Text><PhotoPicker onUploaded={result=>{const file=Number((result as {id:number}).id);if(file>0)set(old=>({...old,Photos:[old.Photos,file].filter(Boolean).join(',')}));}}/></View>:<Input key={field} label={field} value={values[field]||''} onChangeText={v=>set({...values,[field]:v})}/>)}
     {!!error&&<Text style={{color:t.danger}}>{error}</Text>}
     <Button title="Confirm" loading={busy} onPress={()=>void run(selected)}/>
     <Button title="Cancel" disabled={busy} variant="ghost" onPress={()=>{select(undefined);fail('');}}/>
    </View>}
   </Surface>)}
  </>}
 </View>;
}
