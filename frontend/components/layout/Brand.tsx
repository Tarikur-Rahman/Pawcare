import Link from 'next/link';
import {PawPrint} from 'lucide-react';
export function Brand({onClick}:{onClick?:()=>void}){
 return <Link href="/" className="brand pc-brand" onClick={onClick}>
  <span aria-hidden="true"><PawPrint size={21} strokeWidth={2.3}/></span>PawCare
 </Link>;
}
