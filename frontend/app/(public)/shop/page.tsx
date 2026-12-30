import {CatalogView} from '@/components/layout/CatalogView';
import {safePublic} from '@/lib/api/server';
import {rows} from '@/lib/types/domain';
import {ShopCatalog} from '@/components/shop/ShopCatalog';

export const dynamic='force-dynamic';

export default async function Page(){
 const [products,categories]=await Promise.all([safePublic('/shop/products'),safePublic('/shop/categories')]);
 return <CatalogView title="Food & treats" category="Store" empty={!rows(products.data).length} error={!!products.error}>
  <ShopCatalog products={rows(products.data)} categories={rows(categories.data)}
  productError={products.error} categoryError={categories.error}/>
 </CatalogView>;
}
