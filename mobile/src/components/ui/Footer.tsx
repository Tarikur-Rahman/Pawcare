import React,{useState} from 'react';
import {Alert,Linking,Pressable,View,Text} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {PawPrint,Mail,Camera,Play,Music2,BriefcaseBusiness,AtSign,Users} from 'lucide-react-native';
import {links} from '../../../../frontend/lib/pawcare/catalog';
import {policies,services} from '../../../../frontend/lib/pawcare/design';
import {t} from '../../lib/theme/tokens';
const icons:Record<string,typeof Mail>={Email:Mail,Instagram:Camera,YouTube:Play,TikTok:Music2,LinkedIn:BriefcaseBusiness,X:AtSign,Facebook:Users};
export function Footer(){
 const nav=useNavigation<any>();
 const [expanded,setExpanded]=useState('');
 return <View style={{marginTop:34,borderTopWidth:1,borderColor:t.border,paddingTop:20,gap:6}}>
  <View style={{flexDirection:'row',gap:8}}><PawPrint color={t.brand}/><Text style={{fontSize:19,fontWeight:'800',color:t.deep}}>PawCare</Text></View>
  <Text style={{color:t.muted}}>Care, supplies and community for every companion.</Text>
  <View style={{flexDirection:'row',gap:12,flexWrap:'wrap'}}>{services.map(item=><Pressable key={item.route}
    accessibilityRole="button" style={{minHeight:44,justifyContent:'center'}} onPress={()=>nav.navigate(item.route)}>
    <Text style={{fontWeight:'700',color:t.brand}}>{item.title}</Text></Pressable>)}</View>
  {Object.entries(policies).map(([title,body])=><View key={title}>
   <Pressable accessibilityRole="button" accessibilityState={{expanded:expanded===title}}
    style={{minHeight:44,justifyContent:'center'}} onPress={()=>setExpanded(expanded===title?'':title)}>
    <Text style={{fontWeight:'600',color:t.deep}}>{title==='Privacy'?'Privacy Policy':'Terms & Conditions'} {expanded===title?'−':'+'}</Text>
   </Pressable>{expanded===title&&<Text style={{color:t.muted,lineHeight:21}}>{body}</Text>}
  </View>)}
  <Text style={{color:t.muted}}>Temporary links · {links.find(([key])=>key==='Email')?.[1].slice(7)}</Text>
  <View style={{flexDirection:'row',flexWrap:'wrap'}}>{links.map(([name,url])=>{
   const Icon=icons[name]||AtSign;
   return <Pressable key={name} accessibilityRole="link" accessibilityLabel={name}
    style={{minWidth:46,minHeight:52,padding:4,alignItems:'center',justifyContent:'center'}}
    onPress={()=>void Linking.openURL(url).catch(()=>Alert.alert('Unable to open link',url))}>
    <Icon size={18} color={t.brand}/><Text style={{fontSize:11,color:t.brand}}>{name}</Text></Pressable>;
  })}</View>
  <Text style={{color:t.muted}}>© {new Date().getFullYear()} PawCare</Text>
 </View>;
}
