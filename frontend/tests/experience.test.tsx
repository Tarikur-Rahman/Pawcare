// @vitest-environment jsdom
import {afterEach,beforeAll,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {DemoWorkspace} from '@/components/demo/DemoWorkspace';
import {PreviewProvider,changeQuantity,initialPreview} from '@/components/demo/PreviewState';
import {Showcase} from '@/components/layout/Showcase';
import {CatalogView} from '@/components/layout/CatalogView';
import {Topbar} from '@/components/layout/Topbar';
import {navigation} from '@/lib/pawcare/navigation';

vi.mock('next/navigation',()=>({usePathname:()=>'/adopt',useRouter:()=>({refresh:vi.fn()})}));
beforeAll(()=>{
 HTMLDialogElement.prototype.showModal=function(){this.open=true;};
});
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
const preview=(view:string)=><PreviewProvider><DemoWorkspace view={view}/></PreviewProvider>;
const click=(name:string|RegExp)=>fireEvent.click(screen.getByRole('button',{name}));

describe('Workspace previews',()=>{
 for(const groups of Object.values(navigation))for(const group of groups)for(const [href] of group.items){
  it('provides sample activity for '+href,()=>{
   const {container}=render(preview(href.slice(1)));
   expect(container.querySelector('.preview-main article')).toBeTruthy();
   expect(container.querySelector('.preview-layout [aria-current]')?.getAttribute('href')).toBe('/demo?view='+href.slice(1));
  });
 }
 it('keeps simulated checkout and packing out of the live API',()=>{
  const request=vi.fn();
  vi.stubGlobal('fetch',request);
  const {rerender}=render(preview('cart'));
  click('Add one Mini biscuits');
  click(/Place demo order/);
  rerender(preview('admin/orders'));
  expect(screen.getByText('Order PC-1049')).toBeTruthy();
  fireEvent.click(screen.getAllByText('Pack order')[0]);
  rerender(preview('orders'));
  expect(screen.getByText(/4 item.*Packed/)).toBeTruthy();
  click('Reset demo');
  expect(screen.queryByText('Order PC-1049')).toBeNull();
  expect(request).not.toHaveBeenCalled();
 });
 it('bounds cart quantities and removes zero rows',()=>{
  const s=initialPreview();
  expect(changeQuantity(s,8,22).cart[8]).toBe(10);
  expect(changeQuantity(s,8,-1).cart[8]).toBeUndefined();
  expect(s.cart[8]).toBe(1);
 });
 it('shares visit requests and confirmation with both roles',()=>{
  const {rerender}=render(<PreviewProvider><Showcase category="Veterinarians"/></PreviewProvider>);
  click('View Dr Arif Hasan');
  fireEvent.change(screen.getByRole('combobox',{name:/Sample times/}),{target:{value:'Tuesday · 3:00 pm'}});
  click('Request demo visit');
  rerender(preview('vet/appointments'));
  fireEvent.click(screen.getAllByText('Confirm visit')[1]);
  rerender(preview('appointments'));
  expect(screen.getByText(/Tuesday · 3:00 pm · Confirmed/)).toBeTruthy();
 });
 it('keeps live content reachable when the list is empty',()=>{
  render(<PreviewProvider><CatalogView category="Adoption" title="Adopt" empty error={false}><p>Live form</p></CatalogView></PreviewProvider>);
  click('Save Milo');
  expect(screen.getByText('Saved examples (3)')).toBeTruthy();
  fireEvent.change(screen.getByRole('searchbox'),{target:{value:'Uttara'}});
  expect(screen.queryByText('Milo')).toBeNull();
  click('Live listings');
  expect(screen.getByText('Live form')).toBeTruthy();
 });
 it('closes the compact menu on Escape and restores focus',()=>{
  render(<Topbar/>);
  click('Open menu');
  const menu=screen.getByRole('button',{name:'Close menu'});
  fireEvent.keyDown(menu,{key:'Escape'});
  expect(document.activeElement).toBe(menu);
  expect(menu.getAttribute('aria-expanded')).toBe('false');
 });
});
