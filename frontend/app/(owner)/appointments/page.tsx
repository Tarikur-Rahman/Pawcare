import {Activity} from '@/components/features/Activity';
import {BookingWorkspace} from '@/components/features/BookingWorkspace';

export default async function Page({searchParams}:{searchParams:Promise<{vetId?:string}>}){
 const {vetId}=await searchParams;
 const initialVetId=typeof vetId==='string'&&/^[1-9]\d*$/.test(vetId)?vetId:'';
 return <><Activity area="visits"/><BookingWorkspace initialVetId={initialVetId}/></>;
}
