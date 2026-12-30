import {CatalogView} from '@/components/layout/CatalogView';
import {safePublic} from '@/lib/api/server';
import {rows} from '@/lib/types/domain';
import {LostFoundCatalog} from '@/components/lost-found/LostFoundCatalog';
export const dynamic='force-dynamic';
export default async function Page(){
 const {data,error}=await safePublic('/lost-found');
 return <CatalogView title="Lost & found" category="Lost & found" empty={!rows(data).length} error={!!error}>
  <LostFoundCatalog items={rows(data)} error={error}/>
 </CatalogView>;
}
