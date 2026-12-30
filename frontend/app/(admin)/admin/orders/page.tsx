'use client';
import {Activity} from '@/components/features/Activity';
import {ResourceBoard} from '@/components/features/ResourceBoard';
import {field,str} from '@/lib/types/domain';
import {formatMoney,formatDate} from '@/lib/utils/currency';
import {StatusBadge} from '@/components/ui/StatusBadge';

export default function Page(){
 return <><Activity area="shipping"/><ResourceBoard title="Store orders" subtitle="Review the latest 100 food orders. Order totals include unpaid orders."
  path="/admin/orders" columns={[
    {key:'orderNumber',label:'Order'},
    {key:'createdAt',label:'Placed',render:row=>formatDate(field(row,'createdAt'))},
    {key:'status',label:'Status',render:row=><StatusBadge status={str(row,'status')}/>},
    {key:'totalMinor',label:'Total',render:row=>formatMoney(str(row,'totalMinor'),str(row,'currency'))},
  ]}/></>;
}
