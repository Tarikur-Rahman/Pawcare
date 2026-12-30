import {Activity} from '../shared/Activity';
import React,{useState} from 'react';import {Alert,Text} from 'react-native';import {useRoute} from '@react-navigation/native';import {Screen,Surface,LabeledValue} from '../../components/ui/Screen';
import {Button} from '../../components/ui/Button';import {ErrorBanner} from '../../components/ui/ErrorBanner';import {useQueryState} from '../../lib/hooks/useQueryState';
import {post} from '../../lib/api/http';import {Order} from '../../lib/models/domain';import {getErrorMessage} from '../../lib/api/errors';import {formatMoney} from '../../lib/utils/money';import {t} from '../../lib/theme/tokens';
export default function OrderDetailsScreen(){const route=useRoute<any>(),id=Number(route.params?.id||0),{data,error,refresh}=useQueryState<Order>(`/orders/${id}`),[busy,setBusy]=useState(false);
 const shipments=useQueryState<{id:number;carrier:string;status:string;trackingRef?:string}[]>('/orders/'+id+'/shipments',{enabled:['SHIPPED','DELIVERED'].includes(data?.status||'')});
 async function cancel(){try{setBusy(true);await post(`/orders/${id}/cancel`);Alert.alert('Cancelled','Eligible unpaid order cancelled.');await refresh();}catch(e){Alert.alert('Cannot cancel',getErrorMessage(e));}finally{setBusy(false);}}
 return <Screen title={`Order #${id}`} subtitle="Order status and reserved stock" back>{error&&<ErrorBanner message={error} onRetry={()=>void refresh()}/>}{data?<Surface>
 <LabeledValue label="Status" value={data.status}/><LabeledValue label="Order number" value={data.orderNumber}/><LabeledValue label="Total" value={formatMoney(data.totalMinor,data.currency)}/>
 {data.status==='PLACED'&&<Button title="Cancel unpaid order" variant="danger" loading={busy} onPress={()=>Alert.alert('Cancel unpaid order?',data.orderNumber,[{text:'Keep',style:'cancel'},{text:'Cancel order',style:'destructive',onPress:()=>void cancel()}])}/>}</Surface>:null}
 {shipments.error&&<ErrorBanner message={shipments.error} onRetry={shipments.refresh}/>}
 {shipments.data?.map(item=><Surface key={item.id}><LabeledValue label="Carrier" value={item.carrier}/><LabeledValue label="Tracking" value={item.trackingRef}/><LabeledValue label="Status" value={item.status}/></Surface>)}
 <Text style={{color:t.muted,fontSize:12}}>Sandbox tests never settle a real order. Only eligible unpaid placed orders may be cancelled.</Text><Activity area="invoice" id={id}/></Screen>;
}
