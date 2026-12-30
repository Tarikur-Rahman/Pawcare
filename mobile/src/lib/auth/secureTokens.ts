import * as SecureStore from 'expo-secure-store';
const ACCESS='pawcare_access_v1',REFRESH='pawcare_refresh_v1';
let accessToken:string|null=null;
let writes=Promise.resolve();

// Serialize rotation and logout so a slower write can't restore a signed-out account.
function enqueue(operation:()=>Promise<void>){
 const result=writes.then(operation);
 writes=result.catch(()=>undefined);
 return result;
}
export async function getAccessToken(){
 await writes;
 return accessToken??SecureStore.getItemAsync(ACCESS);
}
export async function getRefreshToken(){
 await writes;
 return SecureStore.getItemAsync(REFRESH);
}
async function removePair(){
 accessToken=null;
 const results=await Promise.allSettled([SecureStore.deleteItemAsync(ACCESS),SecureStore.deleteItemAsync(REFRESH)]);
 for(const result of results)if(result.status==='rejected')throw result.reason;
}
export function storeTokens(access:string,refresh:string){
 return enqueue(async()=>{
   try{
     await SecureStore.setItemAsync(REFRESH,refresh);
     await SecureStore.setItemAsync(ACCESS,access);
     accessToken=access;
   }catch(error){
     await removePair();
     throw error;
   }
 });
}
export function clearTokens(){return enqueue(removePair);}
export function forgetAccessInMemory(){accessToken=null;}
