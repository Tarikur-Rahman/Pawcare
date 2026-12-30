// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {Activity} from '@/components/features/Activity';
import {api} from '@/lib/api/client';
import {checkoutUrl,validate,quote} from '@/lib/pawcare/activity';
vi.mock('next/navigation',()=>({useRouter:()=>({refresh:vi.fn()})}));
vi.mock('@/lib/api/client',()=>({api:vi.fn()}));
afterEach(()=>{cleanup();vi.resetAllMocks();});
it('quotes integer discounts and delivery at the free shipping boundary',()=>{
 expect(quote(199999,'BDT',' paw10 ')).toEqual({discount:19999,shipping:6000,total:186000});
 expect(quote(200000,'BDT','')).toEqual({discount:0,shipping:0,total:200000});
 expect(quote(499,'USD','')).toEqual({discount:0,shipping:0,total:499});
});
it('rejects untrusted checkout destinations',()=>{
 for(const url of ['https://sandbox.sslcommerz.com.evil.example/','https://sandbox.sslcommerz.com@invalid.example/','http://sandbox.sslcommerz.com/','javascript:void(0)'])expect(()=>checkoutUrl(url)).toThrow();
 expect(checkoutUrl('https://sandbox.sslcommerz.com/pay')).toContain('/pay');
});
it('validates availability and ratings',()=>{
 const hours={action:'hours',label:'Hours',id:0,fields:['Open','Close','Days']};
 expect(validate(hours,{Open:'9',Close:'17',Days:'01234'})).toBe('');
 expect(validate(hours,{Open:'17',Close:'9',Days:'01234'})).toBeTruthy();
 expect(validate(hours,{Open:'9',Close:'17',Days:'112'})).toBeTruthy();
 expect(validate({...hours,action:'rate',fields:['Stars']},{Stars:'6'})).toBeTruthy();
});
it('requires confirmation and preserves the listed revision when reserving goods',async()=>{
 const mock=vi.mocked(api);
 mock.mockResolvedValueOnce([{title:'Carrier',detail:'Available',actions:[{action:'reserve',label:'Reserve',id:7,fields:[],defaults:{Revision:'3'}}]}])
 .mockResolvedValueOnce({saved:true}).mockResolvedValueOnce([{title:'Carrier',detail:'Reserved',actions:[]}]);
 const {container}=render(<Activity area="goods"/>);
 fireEvent.click(container.querySelector('summary')!);
 fireEvent.click(await screen.findByText('Reserve'));
 expect(mock).toHaveBeenCalledTimes(1);
 fireEvent.click(screen.getByText('Confirm'));
 expect(await screen.findByText('Reserved')).toBeTruthy();
 expect(mock).toHaveBeenCalledWith('/activity',{method:'POST',body:{action:'reserve',id:7,values:{Revision:'3'}}});
});
