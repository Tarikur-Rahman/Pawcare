export function Photo({index,label}:{index:number;label?:string}){
 const x=index%4,y=Math.floor(index/4);
 return <span className="pc-photo" style={{backgroundPosition:x*100/3+'% '+y*100/3+'%'}}
  role={label?'img':undefined} aria-label={label} aria-hidden={!label}/>;
}
