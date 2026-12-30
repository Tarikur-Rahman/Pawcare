import {LayoutDashboard,PawPrint,HeartPulse,CalendarDays,Wallet,HeartHandshake,Store,Search,ShoppingCart,Package,Bookmark,Bell,UserRound,ShieldCheck,Users,CheckCircle2,ChartBar,Boxes,ShoppingBag} from 'lucide-react';
import type {Role} from '@/lib/types/domain';
import {services} from './design';

export const icons={HeartHandshake,Store,Search,ShoppingBag,CalendarDays};
export const publicLinks=services.map(item=>({...item,href:item.route==='VetDirectory'?'/vets':item.href,Icon:icons[item.icon]}));
export const navigation={
 OWNER:[
  {group:'Daily care',items:[
   ['/dashboard','Home',LayoutDashboard],['/pets','My pets',PawPrint],['/care','Care & routines',HeartPulse],
   ['/appointments','Appointments',CalendarDays],['/expenses','Expenses',Wallet]]},
  {group:'Community',items:[
   ['/my-adoptions','Adoptions',HeartHandshake],['/my-listings','My listings',Store],['/my-reports','Lost & found',Search]]},
  {group:'Shopping',items:[['/cart','Cart',ShoppingCart],['/orders','Orders',Package],['/favorites','Saved',Bookmark]]},
  {group:'Account',items:[['/notifications','Notifications',Bell],['/profile','Profile',UserRound]]},
 ],
 VET:[{group:'Veterinary care',items:[['/vet','Home',LayoutDashboard],['/vet/appointments','Appointments',CalendarDays]]}],
 ADMIN:[
  {group:'Operations',items:[['/admin','Home',LayoutDashboard],['/admin/users','Users',Users],['/admin/moderation','Moderation',ShieldCheck],['/admin/verification','Verification',CheckCircle2]]},
  {group:'Store management',items:[['/admin/catalog','Catalog',Store],['/admin/inventory','Inventory',Boxes],['/admin/orders','Orders',Package],['/admin/reports','Reports',ChartBar]]}
 ],
} as const satisfies Record<Role,readonly {group:string;items:readonly (readonly [string,string,typeof PawPrint])[]}[]>;

export function sectionPath(path:string){
 const [,root,sub]=path.split('/');
 if(root==='vet'&&sub==='records')return '/vet/appointments';
 if(root==='checkout')return '/cart';
 return '/'+root+((root==='admin'||root==='vet')&&sub?'/'+sub:'');
}
