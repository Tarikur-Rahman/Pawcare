import Link from 'next/link';
import {requireRole} from '@/lib/auth/session';
import {serverApi} from '@/lib/api/server';
import {rows,str} from '@/lib/types/domain';
import {appointmentId,appointmentStatus,formatAppointmentTime} from '@/lib/appointments/booking';
import {StatusBadge} from '@/components/ui/StatusBadge';

export default async function Page({params}:{params:Promise<{id:string}>}){
 if(!await requireRole(['VET']))return null;
 const {id}=await params;
 const data=await serverApi('/appointments',true).catch(()=>null);
 const visit=rows(data).find(row=>appointmentId(row)===id);
 return <section className="page-section">
  <div className="page-heading"><div><span className="eyebrow">Veterinary care</span><h1>Visit summary</h1></div></div>
  <div className="panel">
   {visit?<><StatusBadge status={appointmentStatus(visit)}/>
    <h2>Pet #{str(visit,'petId')} · Booking #{id}</h2>
    <p>{formatAppointmentTime(str(visit,'startsAt'))} – {formatAppointmentTime(str(visit,'endsAt'))}</p>
    <p>{str(visit,'reason')||'No visit reason supplied.'}</p></>:
    <p role="status">{data?'This booking is not in your appointment list.':'We couldn’t load your appointments. Please try again.'}</p>}
   <Link href="/vet/appointments" className="btn btn-secondary">Manage appointments</Link>
  </div>
 </section>;
}
