import {CatalogView} from '@/components/layout/CatalogView';
import {safePublic} from '@/lib/api/server';
import {rows} from '@/lib/types/domain';
import {AdoptionCatalog} from '@/components/adoption/AdoptionCatalog';

export const dynamic='force-dynamic';

export default async function Page(){
 const {data,error}=await safePublic('/adoptions');
 return <CatalogView title="Adopt a pet" category="Adoption" empty={!rows(data).length} error={!!error}>
  <AdoptionCatalog items={rows(data)} error={error}/>
 </CatalogView>;
}
