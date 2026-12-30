import {Activity} from '@/components/features/Activity';
import {CatalogView} from '@/components/layout/CatalogView';
import {safePublic} from '@/lib/api/server';
import {rows} from '@/lib/types/domain';
import {MarketplaceCatalog} from '@/components/marketplace/MarketplaceCatalog';
export const dynamic='force-dynamic';
export default async function Page(){
 const {data,error}=await safePublic('/marketplace/pets');
 return <><div className="container"><Activity area="goods"/></div><CatalogView title="Marketplace" category="Marketplace" empty={!rows(data).length} error={!!error}>
  <MarketplaceCatalog items={rows(data)} error={error}/>
 </CatalogView></>;
}
