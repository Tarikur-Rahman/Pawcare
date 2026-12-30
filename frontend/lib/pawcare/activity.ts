export const sections={
 shipping:'Ship paid and cash-on-delivery orders',hours:'Manage weekly availability',visits:'Visit reminders & consultation fees',goods:'Buy & sell pet supplies',inbox:'Private messages',
 moderate:'Review marketplace items',returns:'Returns & product reviews',invoice:'Invoice, delivery & returns',reviews:'Customer reviews',
 reports:'Manage active reports',lost:'Contact report owner',adopt:'Contact adoption owner',
};
export type Area=keyof typeof sections;
export type Option={label:string;action:string;id:number;fields?:string[]|null;defaults?:Record<string,string>|null};
export type Card={title:string;detail:string;photos?:number[];actions:Option[]};
export type Result={checkoutUrl?:string};
export function validate(option:Option,values:Record<string,string>){
 for(const key of option.fields||[]){
  const value=values[key]?.trim();
  if(!value)return 'Enter '+key.toLowerCase()+'.';
  if(['Open','Close','Stars','Price BDT'].includes(key)&&!/^\d+$/.test(value))return key+' must be a whole number.';
  if(key==='Stars'&&!(Number(value)>=1&&Number(value)<=5))return 'Choose between 1 and 5 stars.';
  if(key==='Days'&&(!/^[0-6]{1,7}$/.test(value)||new Set(value).size!==value.length))return 'Use a different number for each day, from 0 to 6.';
 }
 if(option.action==='hours'&&(+values.Open>=+values.Close||+values.Close>24))return 'Choose hours between 0 and 24 with closing after opening.';
 return '';
}
export function checkoutUrl(url:string){
 if(!/^https:\/\/sandbox\.sslcommerz\.com\//.test(url))throw new Error('Invalid payment destination.');
 return url;
}
export function quote(subtotal:number,currency:string,promo:string){
 const discount=promo.trim().toUpperCase()==='PAW10'?Math.floor(subtotal/10):0;
 const shipping=currency==='BDT'&&subtotal<200000?6000:0;
 return {discount,shipping,total:subtotal-discount+shipping};
}
export function filterCards(cards:Card[],query:string){
 return cards.filter(c=>(c.title+' '+c.detail).toLowerCase().includes(query.trim().toLowerCase()));
}
