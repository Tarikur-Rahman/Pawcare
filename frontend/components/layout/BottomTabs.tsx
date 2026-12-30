'use client';
import {usePathname} from 'next/navigation';
import Link from 'next/link';
import {LayoutDashboard,PawPrint,Search,HeartPulse,UserRound} from 'lucide-react';
import {sectionPath} from '@/lib/pawcare/navigation';
const tabs=[['/dashboard','Home',LayoutDashboard],['/pets','Pets',PawPrint],['/','Explore',Search],['/care','Care',HeartPulse],['/profile','Account',UserRound]] as const;
export function BottomTabs(){
 const active=sectionPath(usePathname());
 return <nav className="bottom-tabs" aria-label="Quick navigation">{tabs.map(([href,label,Icon])=>
  <Link key={href} href={href} aria-current={active===href?'page':undefined}><Icon size={21}/>{label}</Link>)}</nav>;
}
