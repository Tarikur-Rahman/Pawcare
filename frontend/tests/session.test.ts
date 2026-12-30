import {beforeEach,describe,it,expect,vi} from 'vitest';
import {normalizeUser} from '@/lib/types/domain';
import {rotateSession} from '@/lib/auth/rotation';
import {backendRequest} from '@/lib/api/server';
import {POST} from '@/app/api/relay/[...path]/route';
import {NextRequest} from 'next/server';

vi.mock('server-only',()=>({}));
vi.mock('@/lib/api/server',()=>({backendRequest:vi.fn()}));
vi.mock('next/headers',()=>({cookies:async()=>({get:()=>undefined})}));
const request=vi.mocked(backendRequest);

describe('session boundaries',()=>{
 beforeEach(()=>request.mockReset());
 it.each([{}, {id:3}, {id:4,role:'unknown'}, {role:'ADMIN',id:0}])('rejects malformed identities',profile=>{
   expect(()=>normalizeUser(profile)).toThrow();
 });
 it('shares overlapping rotations but never reuses a completed rotation',async()=>{
   const data={accessToken:'access',refreshToken:'next'};
   request.mockResolvedValueOnce(Response.json({data})).mockResolvedValueOnce(new Response(null,{status:401}));
   const result=await Promise.all([rotateSession('first'),rotateSession('first')]);
   expect(result).toEqual([{ok:true,data},{ok:true,data}]);
   expect(request).toHaveBeenCalledTimes(1);
   expect(await rotateSession('first')).toEqual({ok:false,status:401});
 });
 it('rejects an incomplete rotation',async()=>{
   request.mockResolvedValueOnce(Response.json({data:{accessToken:'access'}}));
   expect(await rotateSession('first')).toEqual({ok:false,status:502});
 });
 function relay(path:string[]){
   return POST(new NextRequest('https://example.test/api/relay/'+path.join('/'),{
     method:'POST',headers:{'X-PawCare-Request':'web',origin:'https://example.test'}
   }),{params:Promise.resolve({path})});
 }
 it('keeps authentication and payment callbacks outside the relay regardless of casing',async()=>{
   expect((await relay(['Auth','login'])).status).toBe(404);
   expect((await relay(['payments','WebHook','test'])).status).toBe(404);
   expect(request).not.toHaveBeenCalled();
 });
 it('allows bodyless actions and no-content responses',async()=>{
   request.mockResolvedValueOnce(new Response(null,{status:204}));
   expect((await relay(['notifications','2','read'])).status).toBe(204);
 });
});
