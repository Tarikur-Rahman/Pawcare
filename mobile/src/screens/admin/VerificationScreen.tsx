import React,{useState} from 'react';
import {Alert,View,Text,Switch} from 'react-native';
import {Button} from '../../components/ui/Button';
import {Screen,Surface} from '../../components/ui/Screen';
import {Input} from '../../components/ui/Input';
import {ErrorBanner} from '../../components/ui/ErrorBanner';
import {post} from '../../lib/api/http';
import {getErrorMessage} from '../../lib/api/errors';
import {positiveId} from '../../lib/validation/forms';

const operations=['Activate owner','Grant capability','Revoke capability','Verify reunion claim'];
export default function VerificationScreen(){
 const [mode,choose]=useState(0),[id,setId]=useState(''),[evidence,file]=useState(''),[reason,setReason]=useState('');
 const [cap,setCap]=useState(''),[checked,review]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 function reset(){setId('');file('');setReason('');setCap('');review(false);setError('');}
 async function submit(){
  if(!checked||busy||!reason.trim())return;
  setBusy(true);setError('');
  try{
   const key=positiveId(id),reasonCode=reason.trim();
   const route=['users/'+key+'/activate','users/'+key+'/capabilities','capabilities/'+key+'/revoke','reunification-claims/'+key+'/verify'][mode];
   await post('/admin/'+route,{reasonCode,...(mode===0?{identityReviewed:true}:mode===1?{capability:cap,evidenceFileId:positiveId(evidence)}:{})});
   reset();Alert.alert('Review saved');
  }catch(e){setError(getErrorMessage(e));}finally{setBusy(false);}
 }
 return <Screen title="Verification" subtitle="Record decisions only after reviewing the supporting evidence." back>
  {operations.map((name,i)=><Button key={name} title={name} disabled={busy} variant={mode===i?'primary':'outline'} onPress={()=>{reset();choose(i);}}/>)}
  <Surface>
   <Input label={mode===3?'Claim ID':mode===2?'Capability ID':'User ID'} value={id} keyboardType="number-pad" onChangeText={v=>{setId(v);review(false);}}/>
   {mode===1&&<>
    {['APPROVED_SELLER','STORE_OPERATOR','VERIFIED_BENEFICIARY'].map(name=><Button key={name} title={name.replace(/_/g,' ')} variant={cap===name?'primary':'outline'} onPress={()=>{setCap(name);review(false);}}/>)}
    <Input label="Evidence file ID" value={evidence} keyboardType="number-pad" onChangeText={v=>{file(v);review(false);}}/>
   </>}
   <Input label="Reason code" value={reason} maxLength={80} onChangeText={v=>{setReason(v);review(false);}}/>
   <View style={{flexDirection:'row',alignItems:'center',marginBottom:16}}>
    <Text style={{flex:1}}>I reviewed the identity and evidence for this decision.</Text>
    <Switch accessibilityLabel="Review completed" value={checked} onValueChange={review}/>
   </View>
   {!!error&&<ErrorBanner message={error}/>}
   <Button title="Confirm decision" loading={busy} disabled={!checked||!reason.trim()||!id||(mode===1&&(!cap||!evidence))}
    onPress={()=>Alert.alert(operations[mode]+'?', '#'+id+' '+cap,[{text:'Back',style:'cancel'},{text:'Confirm',onPress:submit}])}/>
  </Surface>
 </Screen>;
}
