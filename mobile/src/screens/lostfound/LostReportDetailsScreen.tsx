import {useAuth} from '../../lib/auth/AuthContext';
import React from 'react';import {ResourceDetail} from '../shared/ResourceDetail';
export default function LostReportDetailsScreen(){const {user}=useAuth();return <ResourceDetail title="Lost / found report" path="/lost-found/:id" publicData actions={user?.role==='OWNER'?[{label:'Report a sighting or claim',route:'Sighting'}]:[]} description="Only general areas are public. Identity evidence and exact locations remain private."/>;}
