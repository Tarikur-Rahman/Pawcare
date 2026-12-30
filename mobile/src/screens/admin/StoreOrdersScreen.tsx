import React from 'react';
import {ResourceList} from '../shared/ResourceList';
export default function StoreOrdersScreen(){
 return <ResourceList title="Store orders" subtitle="Latest 100 orders, including unpaid orders." path="/admin/orders"/>;
}
