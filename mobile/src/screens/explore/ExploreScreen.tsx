import React,{useState} from 'react';
import {Alert,View,Text,Pressable,Image,StyleSheet,useWindowDimensions} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {SvgXml} from 'react-native-svg';
import {HeartHandshake,Search,Store,ShoppingBag,CalendarDays,ArrowRight} from 'lucide-react-native';
import {companions} from '../../../../frontend/lib/pawcare/companions';
import {services} from '../../../../frontend/lib/pawcare/design';
import {categories,featured,samples,type Example} from '../../../../frontend/lib/pawcare/catalog';
import {Screen,SectionTitle} from '../../components/ui/Screen';
import {Button} from '../../components/ui/Button';
import {Input} from '../../components/ui/Input';
import {useAuth} from '../../lib/auth/AuthContext';
import {useQueryState} from '../../lib/hooks/useQueryState';
import {t} from '../../lib/theme/tokens';

const icons={HeartHandshake,Search,Store,ShoppingBag,CalendarDays};
const photo=require('../../../../frontend/public/images/pawcare-samples.png');
export default function ExploreScreen(){
 const nav=useNavigation<any>(),{user}=useAuth();
 const {width,fontScale}=useWindowDimensions();
 const two=width>=370&&fontScale<1.35;
 return <Screen title="PawCare">
  <View style={s.hero}>
   <Text style={s.heading}>Everyday care,{'\n'}<Text style={{color:t.brand}}>made simpler.</Text></Text>
   <Text style={s.copy}>Keep your pets’ health records, routines and appointments together.</Text>
   <SvgXml xml={companions} width="100%" height={Math.min(width*.5,240)}/>
   <Button title={user?'My workspace':'Sign in'} onPress={()=>nav.navigate(user?'Home':'Login')}/>
   {!user&&<Button title="Create account" variant="outline" onPress={()=>nav.navigate('Register')}/>}
  </View>
  <View style={s.grid}>{services.map(item=>{
    const Icon=icons[item.icon];
    return <Pressable key={item.route} accessibilityRole="button" onPress={()=>nav.navigate(item.route)}
     style={({pressed})=>[s.card,{flexBasis:two?'46%':'100%',backgroundColor:pressed?t.mint:t.paper}]}>
      <View style={s.row}><Icon size={23} color={t.brand}/><ArrowRight size={17} color={t.muted}/></View>
      <Text style={s.label}>{item.title}</Text><Text style={s.copy}>{item.copy}</Text>
    </Pressable>;
  })}</View>
  <Examples/>
 </Screen>;
}
const s=StyleSheet.create({
 hero:{backgroundColor:t.tint,padding:22,borderRadius:24,gap:10},
 heading:{fontSize:33,fontWeight:'800',letterSpacing:-1.4,color:t.deep},
 grid:{flexDirection:'row',flexWrap:'wrap',gap:12},
 row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
 card:{borderWidth:1,borderColor:t.border,borderRadius:t.radius,padding:14,backgroundColor:t.paper,flexGrow:1,gap:7},
 label:{color:t.deep,fontWeight:'800',fontSize:16},copy:{color:t.muted,fontSize:14,lineHeight:21},
 meta:{fontWeight:'700',fontSize:12,color:t.brand},crop:{aspectRatio:1,width:'100%',overflow:'hidden',borderRadius:12},
});

export function Examples({fixed}:{fixed?:string}){
 const {width,fontScale}=useWindowDimensions(),two=width>=370&&fontScale<1.35;
 const [category,select]=useState('All'),[query,search]=useState('');
 const {data}=useQueryState<Example[]>('/demo',{publicData:true,enabled:process.env.EXPO_PUBLIC_DEMO_DATABASE==='true'});
 const visible=samples(data?.length?data:featured,fixed||category,query);
 return <>
  <SectionTitle>{fixed||"Explore PawCare"}</SectionTitle>
  <Text style={s.copy}>Demo collection · Preview only. Use the services above for real bookings and orders.</Text>
  <Input label="Search examples" value={query} onChangeText={search} placeholder="Breed, brand or area"/>
  {!fixed&&<View style={s.grid}>{categories.map(c=><Button key={c} title={c} variant={category===c?'primary':'outline'} onPress={()=>select(c)}/>)}</View>}
  {!visible.length&&<Text style={s.copy}>No examples match your search.</Text>}
  <View style={s.grid}>{visible.map(item=><Pressable accessibilityRole="button" onPress={()=>Alert.alert(item.title+" · Demo",item.description+"\n"+item.detail)} key={item.photo} style={[s.card,{flexBasis:two?'46%':'100%'}]}>
   <View style={s.crop}><Image source={photo} accessible={false} style={{position:'absolute',width:'400%',height:'400%',left:`-${(item.photo%4)*100}%`,top:`-${Math.floor(item.photo/4)*100}%`}}/></View>
   <Text style={s.meta}>{item.category} · Demo</Text>
   <Text style={s.label}>{item.title}</Text><Text style={s.copy}>{item.description}</Text><Text style={s.copy}>{item.detail}</Text>
   {item.price>0&&<Text style={s.label}>৳{item.price.toLocaleString('en-BD')}</Text>}
  </Pressable>)}</View>
 </>;
}
