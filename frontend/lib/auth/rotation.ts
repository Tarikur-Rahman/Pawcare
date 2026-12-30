import 'server-only';
import {backendRequest} from '@/lib/api/server';
import {jsonOrNull} from '@/lib/api/errors';

type Rotation = {ok:true;data:{accessToken:string;refreshToken:string}} | {ok:false;status:number};
const pending = new Map<string,Promise<Rotation>>();

async function rotate(refreshToken:string):Promise<Rotation>{
 const response=await backendRequest('/auth/refresh',{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({refreshToken}),
 });
 if(!response.ok)return {ok:false,status:response.status};
 const payload=await jsonOrNull(response) as {data?:{accessToken?:unknown;refreshToken?:unknown}}|null;
 const data=payload?.data;
 if(typeof data?.accessToken!=='string'||!data.accessToken||
    typeof data.refreshToken!=='string'||!data.refreshToken)return {ok:false,status:502};
 return {ok:true,data:{accessToken:data.accessToken,refreshToken:data.refreshToken}};
}

// Concurrent requests in this server process must share a single-use rotation.
export function rotateSession(previous:string){
 const existing=pending.get(previous);
 if(existing)return existing;
 const operation=rotate(previous).finally(()=>pending.delete(previous));
 pending.set(previous,operation);
 return operation;
}
