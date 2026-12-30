/// <reference types="node" />
import React from 'react';
import {render,fireEvent} from '@testing-library/react-native';
import {readdirSync} from 'node:fs';
import {join} from 'node:path';
import {Favorites} from '../src/screens/shared/SavedItems';
import {MyReports} from '../src/screens/shared/PersonalHistory';
import Explore from '../src/screens/explore/ExploreScreen';
import BookVisit from '../src/screens/visits/BookVisitScreen';

const mockNavigate=jest.fn();
const mockApi=jest.fn(async()=>({id:1}));
let mockWidth=320;
let mockRole:string|null='OWNER';
let mockResults:Record<string,unknown>={};
jest.mock('@react-navigation/native',()=>({
 useNavigation:()=>({navigate:mockNavigate,replace:mockNavigate,goBack:jest.fn(),getState:()=>({index:1,type:'stack'})}),
 useRoute:()=>({params:{id:1,petId:1}}),useIsFocused:()=>true,
}));
jest.mock('react-native-safe-area-context',()=>({useSafeAreaInsets:()=>({top:20,bottom:18,left:0,right:0})}));
jest.mock('react-native/Libraries/Utilities/useWindowDimensions',()=>({__esModule:true,default:()=>({width:mockWidth,height:780,fontScale:1,scale:2})}));
jest.mock('../src/lib/api/http',()=>({api:(...args:unknown[])=>(mockApi as Function)(...args),apiConfigured:()=>true}));
jest.mock('../src/lib/auth/AuthContext',()=>({useAuth:()=>({user:mockRole?{id:1,displayName:'Owner',role:mockRole,status:'ACTIVE'}:null})}));
jest.mock('../src/lib/hooks/useQueryState',()=>({useQueryState:(path:string)=>({data:mockResults[path]??null,loading:false,error:null,refresh:jest.fn()})}));
jest.mock('../src/lib/hooks/useNotifications',()=>({useNotifications:()=>({permission:'undetermined'})}));
jest.mock('../src/lib/media/uploads',()=>({}));
jest.mock('@react-native-async-storage/async-storage',()=>({getItem:jest.fn(async()=>null)}));

const root=join(__dirname,'../src/screens');
const modules=readdirSync(root).flatMap(folder=>readdirSync(join(root,folder)).filter(name=>name.endsWith('Screen.tsx')).map(name=>folder+'/'+name));
const screens:[string,React.ComponentType][]=[...modules.map(name=>[name,require('../src/screens/'+name).default] as [string,React.ComponentType]),['Favorites',Favorites],['MyReports',MyReports]];
beforeEach(()=>{mockResults={};mockNavigate.mockClear();mockRole='OWNER';});
for(const width of [320,768]){
 it.each(screens)('renders %s at '+width+' logical pixels',async(name,Component)=>{
  mockWidth=width;
  mockRole=name.startsWith('admin/')?'ADMIN':name.startsWith('vet/')?'VET':name.startsWith('auth/')?null:'OWNER';
  const view=await render(<Component/>);
  expect(view.toJSON()).toBeTruthy();
 });
}
it('lets a guest explore and sign in',async()=>{
 mockRole=null;
 const view=await render(<Explore/>);
 await fireEvent.press(view.getByText('Sign in'));
 expect(mockNavigate).toHaveBeenCalledWith('Login');
 await fireEvent.press(view.getAllByText('Adopt a pet')[0]);
 expect(mockNavigate).toHaveBeenCalledWith('AdoptionList');
});
it('submits the selected pet and a 30-minute vet slot',async()=>{
 mockResults={'/pets':[{id:1,name:'Milo',status:'ACTIVE'}],'/vets':[{id:7,displayName:'Dr Ali'}],
 '/appointments/slots?vetId=7&petId=1':[{startsAt:'2099-04-12T03:30:00Z'}]};
 const view=await render(<BookVisit/>);
 await fireEvent.press(view.getByText('Dr Ali'));
 await fireEvent.press(view.getByText('09:30'));
 await fireEvent.press(view.getByText('Request appointment'));
 expect(mockApi).toHaveBeenCalledWith('/appointments',{method:'POST',body:{petId:1,vetId:7,startsAt:'2099-04-12T03:30:00Z',endsAt:'2099-04-12T04:00:00.000Z',reason:null}});
});
