export type Role = 'OWNER'|'VET'|'ADMIN';
export type Account = {id:number;email:string;role:Role;status:string;displayName:string;phone?:string;timeZone?:string;locale?:string};
export type Pet={id:number;name:string;species:string;breed?:string|null;sex?:string;dateOfBirth?:string;status?:string};
export type Adoption={breed?:string;gender?:string;ageYears?:number;id:number;title:string;description:string;species:string;generalArea:string;postedAt?:string};
export type SaleListing={id:number;title:string;description:string;species:string;generalArea:string;askingMinor:number;currency:string};
export type LostPost={id:number;category:string;species:string;generalArea:string;observedAt:string};
export type Product={id:number;title:string;brand?:string;description?:string;species?:string;priceMinor:number;currency:string;availableQuantity:number;ingredients?:string;allergens?:string};
export type CartLine={productId:number;title:string;quantity:number;priceMinor:number;currency:string};
export type Order={id:number;orderNumber?:string;status:string;totalMinor:number;currency:string;createdAt?:string};
export type Visit={id:number;petId:number;vetId:number;startsAt:string;endsAt:string;status:string;reason?:string};
export type ApiEnvelope<T>={data:T;requestId:string};
export const field=(obj:Record<string,unknown>|null|undefined,key:string):unknown=>{
 if(!obj)return undefined; const k=Object.keys(obj).find(v=>v.toLowerCase()===key.toLowerCase()); return k?obj[k]:undefined;
};
// Oracle returns unquoted column names in uppercase. Preserve quoted aliases.
export function normalizeFields(value:unknown):unknown{
 if(Array.isArray(value))return value.map(normalizeFields);
 if(!value||typeof value!=='object')return value;
 return Object.fromEntries(Object.entries(value).map(([key,item])=>{
   const name=/^[A-Z][A-Z0-9_]*$/.test(key)
    ?key.toLowerCase().replace(/_([a-z0-9])/g,(_,c:string)=>c.toUpperCase()):key;
   return [name,normalizeFields(item)];
 }));
}
export function normalizeAccount(input:unknown):Account{
 const obj=(input||{}) as Record<string,unknown>;
 const id=Number(field(obj,'id')??field(obj,'userId')??field(obj,'USER_ID'));
 const role=String(field(obj,'role')||'').toUpperCase();
 const status=String(field(obj,'status')||'').toUpperCase();
 if(!Number.isSafeInteger(id)||id<=0||!['OWNER','VET','ADMIN'].includes(role)||status!=='ACTIVE')
   throw new Error('Account unavailable. Please sign in again.');
 return {id,email:String(field(obj,'email')||''),role:role as Role,status,displayName:String(field(obj,'displayName')||field(obj,'DISPLAY_NAME')||'PawCare member'),
 timeZone:String(field(obj,'timeZone')||'Asia/Dhaka'),locale:String(field(obj,'locale')||'en-BD'),
 phone:String(field(obj,'phone')||'')};
}
