import Link from 'next/link';
import {ArrowRight} from 'lucide-react';
import {cookies} from 'next/headers';
import {ACCESS_COOKIE,REFRESH_COOKIE} from '@/lib/auth/session';
import {publicLinks} from '@/lib/pawcare/navigation';
import {companions} from '@/lib/pawcare/companions';
import {Showcase} from '@/components/layout/Showcase';

export default async function Home(){
 const jar=await cookies(), signedIn=jar.has(ACCESS_COOKIE)||jar.has(REFRESH_COOKIE);
 return <div className="container home">
  <section className="welcome">
    <div>
     <span className="eyebrow">PAWCARE • PET COMPANION</span>
     <h1>Everyday care,<br/><em>made simpler.</em></h1>
     <p>Keep your pets’ health records, routines and appointments together. Find a new companion or help a lost pet get home.</p>
     <div className="hero-actions">
      {signedIn?<Link href="/dashboard" className="btn btn-primary">My workspace <ArrowRight size={18}/></Link>
      :<><Link href="/login" className="btn btn-primary">Sign in <ArrowRight size={18}/></Link>
      <Link href="/register" className="btn btn-secondary">Create account</Link></>}
     </div>
    </div>
    <div className="companions" aria-hidden="true" dangerouslySetInnerHTML={{__html:companions}}/>
  </section>
  <nav className="home-links" aria-label="Explore PawCare">{publicLinks.map(({href,title,copy,Icon})=>
    <Link key={href} href={href}><Icon size={25}/><h2>{title}<ArrowRight size={17}/></h2><p>{copy}</p></Link>
  )}</nav>
  <Showcase/>
 </div>;
}
