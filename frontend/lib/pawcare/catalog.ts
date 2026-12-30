import examples from './examples.json';
export type Example=typeof examples[number];
export const featured=[8,0,6,1,9,7,2,4,3,5,10,11,12,13,14,15].map(photo=>examples[photo]);
export const categories=['All','Store','Adoption','Veterinarians','Marketplace','Lost & found'];
export function samples(rows:Example[],category:string,query:string){
 const text=query.trim().toLowerCase();
 return rows.filter(item=>(category==='All'||item.category===category)&&
 [item.title,item.description,item.detail].join(' ').toLowerCase().includes(text));
}
// Replace these public placeholders before launch.
export const contacts:Record<string,string>={
 Email:'mailto:support@pawcare.example',Facebook:'https://www.facebook.com/',Instagram:'https://www.instagram.com/',
 X:'https://x.com/',YouTube:'https://www.youtube.com/',LinkedIn:'https://www.linkedin.com/',TikTok:'https://www.tiktok.com/',
};
export const links=Object.entries(contacts).filter(([,href])=>/^(https:\/\/|mailto:)/.test(href));
