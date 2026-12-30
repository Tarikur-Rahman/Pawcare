import React,{useState} from 'react';
import {Text} from 'react-native';
import {Screen,Surface} from '../../components/ui/Screen';
import {Button} from '../../components/ui/Button';
import {Input} from '../../components/ui/Input';
import {ErrorBanner} from '../../components/ui/ErrorBanner';
import {api} from '../../lib/api/http';
import {getErrorMessage} from '../../lib/api/errors';
import {validEmail} from '../../lib/validation/forms';
import {t} from '../../lib/theme/tokens';

export default function ResetPasswordScreen(){
 const [email,setEmail]=useState(''),[error,setError]=useState('');
 const [busy,setBusy]=useState(false),[sent,setSent]=useState(false);
 async function submit(){
   if(busy)return;
   if(!validEmail(email)){setError('Enter a valid email address.');return;}
   setError('');setBusy(true);
   try{
     await api('/auth/forgot-password',{method:'POST',authenticated:false,body:{email:email.trim().toLowerCase()}});
     setSent(true);
   }catch(e){setError(getErrorMessage(e));}finally{setBusy(false);}
 }
 return <Screen title="Reset your password" subtitle="Use the email address you registered with." back>
  <Surface>{sent?<Text accessibilityLiveRegion="polite" style={{color:t.ink,lineHeight:22}}>
    If your account is eligible, we’ll email you a link. Open it to choose a new password. Check your spam folder too.
  </Text>:<>
   <Input label="Email address" autoComplete="email" autoCapitalize="none" autoCorrect={false}
    keyboardType="email-address" value={email} onChangeText={setEmail} editable={!busy} onSubmitEditing={submit}/>
   {!!error&&<ErrorBanner message={error}/>}
   <Button title="Send reset link" loading={busy} onPress={submit}/>
  </>}</Surface>
 </Screen>;
}
