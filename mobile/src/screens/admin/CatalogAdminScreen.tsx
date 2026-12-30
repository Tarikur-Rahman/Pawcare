import React from 'react';
import {EntityForm} from '../shared/EntityForm';
export default function CatalogAdminScreen(){
 return <EntityForm title="New product draft" subtitle="Store operators can submit new products for moderation." path="/shop/products" fields={[
  {name:'categoryId',label:'Category ID',numeric:true,required:true},{name:'sku',label:'SKU',required:true},
  {name:'title',label:'Product title',required:true},{name:'species',label:'Species',required:true},
  {name:'priceMinor',label:'Price in minor units',numeric:true,required:true},{name:'currency',label:'Currency',initial:'BDT',required:true},
 ]}/>;
}
