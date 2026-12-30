import {DemoWorkspace} from '@/components/demo/DemoWorkspace';

export default async function Page({searchParams}:{searchParams:Promise<{view?:string}>}){
 const {view}=await searchParams;
 return <DemoWorkspace view={typeof view==='string'?view:'dashboard'}/>;
}
