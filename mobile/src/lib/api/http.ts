import {normalizeFields} from '../models/domain';
import {ApiError,fromApiResponse} from './errors';
import {clearTokens,getAccessToken,getRefreshToken,storeTokens} from '../auth/secureTokens';
const url=(process.env.EXPO_PUBLIC_API_URL||'').trim().replace(/\/+$/,'');
export const API_BASE = url.endsWith('/api/v1')?url:url+'/api/v1';
export function apiConfigured(){return /^https?:\/\/[^/]+/i.test(url) && !/10\.0\.2\.2/.test(url);}
type Method='GET'|'POST'|'PUT'|'PATCH'|'DELETE';
export type RequestOptions={method?:Method;body?:unknown;authenticated?:boolean;headers?:Record<string,string>;timeoutMs?:number;retryAuth?:boolean};
let refreshRunning:Promise<boolean>|null=null;
let generation=0;
const listeners=new Set<()=>void>();
export function onSessionEnd(listener:()=>void){
 listeners.add(listener);
 return ()=>{listeners.delete(listener);};
}
export async function endSession(){
 generation++;
 listeners.forEach(listener=>listener());
 await clearTokens();
}
function safePath(path:string){if(!path.startsWith('/')||path.startsWith('//')||path.includes('..')||/[\r\n]/.test(path))throw new Error('Invalid API path.'); return path;}
async function raw(path:string,opts:RequestOptions={},bearer?:string|null){
 if(!apiConfigured())throw new ApiError(0,'API_NOT_CONFIGURED','Set EXPO_PUBLIC_API_URL to your server address in mobile/.env.');
 if(!__DEV__&&!url.startsWith('https://'))throw new ApiError(0,'INSECURE_URL','Production requires an HTTPS API URL.');
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),opts.timeoutMs||15000);
 try{
  const form=opts.body instanceof FormData?opts.body:null;
  const response=await fetch(API_BASE+safePath(path),{method:opts.method||'GET',headers:{Accept:'application/json',...(form||opts.body===undefined?{}:{'Content-Type':'application/json'}),...(bearer?{Authorization:`Bearer ${bearer}`}:{ }),...opts.headers},body:form??JSON.stringify(opts.body),signal:controller.signal});
  const contentType=response.headers.get('content-type')||'';
  let result:unknown=null;
  if(contentType.includes('json')){try{result=await response.json();}catch{result=null;}}
  if(!response.ok)throw fromApiResponse(response.status,result);
  const envelope=result as {data?:unknown}|null;
  return normalizeFields(envelope&&Object.hasOwn(envelope,'data')?envelope.data:result);
 }catch(error){
  if(error instanceof ApiError)throw error;
  if((error as Error)?.name==='AbortError')throw new ApiError(0,'TIMEOUT','The server took too long to respond.');
  throw new ApiError(0,'NETWORK_ERROR','Could not reach PawCare. Check Wi-Fi and that the API is running.');
 }finally{clearTimeout(timer);}
}
async function renew(version:number):Promise<boolean>{
 const refresh=await getRefreshToken();
 if(version!==generation)return false;
 if(!refresh){await endSession();return false;}
 try{
  const output=await raw('/auth/refresh',{method:'POST',body:{refreshToken:refresh},authenticated:false});
  const r=output as {accessToken:string;refreshToken:string};
  if(!r?.accessToken||!r?.refreshToken)throw new Error('Missing tokens');
  if(version!==generation)return false;
  await storeTokens(r.accessToken,r.refreshToken);
  return version===generation;
 }catch(error){
  if(version!==generation)return false;
  if(error instanceof ApiError && [400,401,403,404].includes(error.status)){
    await endSession();return false;
  }
  throw error;
 }
}
export async function api<T>(path:string,opts:RequestOptions={}):Promise<T>{
 const version=generation;
 const secured=opts.authenticated!==false;
 const token=secured?await getAccessToken():null;
 if(secured&&(!token||version!==generation))throw new ApiError(401,'UNAUTHORIZED','Please sign in.');
 try{return await raw(path,opts,token) as T;}
 catch(error){
  if(secured && token && generation===version && error instanceof ApiError&&error.status===401&&opts.retryAuth!==false){
   const current=await getAccessToken();
   if(version!==generation)throw error;
   if(current===token){
     refreshRunning??=renew(version).finally(()=>{refreshRunning=null;});
     if(!await refreshRunning)throw error;
   }
   const next=await getAccessToken();
   if(next&&version===generation)return await raw(path,{...opts,retryAuth:false},next) as T;
  }
  throw error;
 }
}
export const get=<T,>(p:string,authenticated=true)=>api<T>(p,{authenticated});
export const post=<T,>(p:string,body?:unknown,headers?:Record<string,string>)=>api<T>(p,{method:'POST',body,headers});
export const patch=<T,>(p:string,body:unknown)=>api<T>(p,{method:'PATCH',body});
export const put=<T,>(p:string,body:unknown)=>api<T>(p,{method:'PUT',body});
export async function uploadFile(uri:string,fileName:string,mimeType:string):Promise<unknown>{
 const form=new FormData();
 form.append('file',{uri,name:fileName,type:mimeType} as unknown as Blob);
 return api('/media',{method:'POST',body:form,timeoutMs:30000});
}
