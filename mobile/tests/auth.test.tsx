import {validEmail,validPassword} from '../src/lib/validation/forms';
import {normalizeAccount,normalizeFields} from '../src/lib/models/domain';
import {storeTokens,getAccessToken,clearTokens} from '../src/lib/auth/secureTokens';
describe('authentication primitives',()=>{
 it('normalizes nested database results without changing values or quoted aliases',()=>{
  expect(normalizeFields([{TITLE:'Meal',priceMinor:80,items:[{PRODUCT_ID:4,QUANTITY:2}]}]))
    .toEqual([{title:'Meal',priceMinor:80,items:[{productId:4,quantity:2}]}]);
 });
 it('rejects invalid account profiles',()=>{
  for(const account of [{id:8,status:'ACTIVE'},{id:8,role:'UNKNOWN',status:'ACTIVE'},{id:8,role:'OWNER',status:'SUSPENDED'},{role:'ADMIN',status:'ACTIVE'}])
   expect(()=>normalizeAccount(account)).toThrow();
 });
 it('rejects invalid email addresses',()=>{expect(validEmail('invalid')).toBe(false);expect(validEmail('owner@example.com')).toBe(true);});
 it('requires strong length',()=>{expect(validPassword('short')).toBe(false);expect(validPassword('very-long-passphrase!')).toBe(true);});
 it('normalizes Oracle result key casing and role',()=>{expect(normalizeAccount({ID:17,ROLE:'vet',STATUS:'ACTIVE',DISPLAY_NAME:'Dr. Moon'}).role).toBe('VET');});
 it('keeps a simultaneous logout final while tokens are being written',async()=>{
  await Promise.all([storeTokens('new-access','new-refresh'),clearTokens()]);
  expect(await getAccessToken()).toBeNull();
 });
 it('stores then clears the access token',async()=>{await storeTokens('access','refresh');expect(await getAccessToken()).toBe('access');await clearTokens();expect(await getAccessToken()).toBeNull();});
});
