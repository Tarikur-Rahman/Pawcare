import {Bird,Cat,Dog,Fish,PawPrint} from 'lucide-react';
export function SpeciesIcon({species,size=40}:{species:string;size?:number}){
 const value=species.toLowerCase();
 const Icon=value.includes('cat')?Cat:value.includes('bird')?Bird:value.includes('fish')?Fish:value.includes('dog')?Dog:PawPrint;
 return <Icon size={size} strokeWidth={1.65} aria-hidden="true"/>;
}
