import Link from 'next/link';
import {Mail,Instagram,Facebook,Linkedin,Twitter,Youtube,Globe,Music2} from 'lucide-react';
import {publicLinks} from '@/lib/pawcare/navigation';
import {Brand} from './Brand';
import {policies} from '@/lib/pawcare/design';
import {links} from '@/lib/pawcare/catalog';
const icons:Record<string,typeof Mail>={Email:Mail,Instagram,Facebook,LinkedIn:Linkedin,X:Twitter,YouTube:Youtube,TikTok:Music2};
export function Footer(){
 return <footer className="pc-footer"><div className="container">
  <div><Brand/>
  <p>Care, supplies and community for every companion.</p>
  <small>© {new Date().getFullYear()} PawCare</small></div>
  <nav aria-label="Services">{publicLinks.map(item=><Link key={item.route} href={item.href}>{item.title}</Link>)}</nav>
  <div><Link href="/dashboard">My workspace</Link>
   {Object.entries(policies).map(([title,body])=><details key={title}><summary>{title==='Privacy'?'Privacy Policy':'Terms & Conditions'}</summary><p>{body}</p></details>)}
   <small>Temporary links · {links.find(([key])=>key==='Email')?.[1].slice(7)}</small><div className="contact-row">{links.map(([label,url])=>{const Icon=icons[label]||Globe;return <a key={label} href={url} aria-label={label}><Icon size={20}/></a>;})}</div>
  </div>
 </div></footer>;
}
