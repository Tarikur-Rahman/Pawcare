import React,{useState} from 'react';import {Alert,Text} from 'react-native';import {Screen,Surface} from '../../components/ui/Screen';import {Input} from '../../components/ui/Input';import {Button} from '../../components/ui/Button';
import {ErrorBanner} from '../../components/ui/ErrorBanner';import {useQueryState} from '../../lib/hooks/useQueryState';import {post} from '../../lib/api/http';import {getErrorMessage} from '../../lib/api/errors';
export default function InventoryAdminScreen(){const [productId,setProductId]=useState(''),[delta,setDelta]=useState(''),[reason,setReason]=useState('RESTOCK'),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const stock=useQueryState<{productId:number;title:string;onHandQty:number;reservedQty:number}[]>('/admin/inventory');
 async function adjust(){try{setBusy(true);setError('');await post('/admin/inventory/adjust',{productId:Number(productId),quantityDelta:Number(delta),reason:reason.toUpperCase()});setDelta('');await stock.refresh();Alert.alert('Stock adjusted');}catch(e){setError(getErrorMessage(e));}finally{setBusy(false);}}
 return <Screen title="Inventory" subtitle="Authorized store staff only." back onRefresh={stock.refresh} refreshing={stock.loading}>{error&&<ErrorBanner message={error}/>}
 <Surface><Input label="Product ID" value={productId} onChangeText={setProductId} keyboardType="number-pad"/><Input label="Quantity delta" value={delta} onChangeText={setDelta} keyboardType="numeric" helper="Positive to add; negative to reduce."/>
 <Input label="Reason code" value={reason} onChangeText={setReason} placeholder="RESTOCK"/><Button title="Apply adjustment" loading={busy} onPress={()=>void adjust()}/></Surface>
 {stock.error&&<ErrorBanner message={stock.error} onRetry={stock.refresh}/>}
 {stock.data?.map(item=><Surface key={item.productId}>
  <Text>{item.title} · #{item.productId}</Text><Text>Available {item.onHandQty-item.reservedQty} · Reserved {item.reservedQty}</Text>
  <Button title="Select product" variant="outline" onPress={()=>setProductId(String(item.productId))}/>
 </Surface>)}</Screen>;
}
