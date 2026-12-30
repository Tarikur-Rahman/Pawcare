import React from 'react';import {ResourceList} from '../shared/ResourceList';
export default function VetQueueScreen(){return <ResourceList accountLink title="My vet queue" subtitle="Upcoming appointments assigned to your account." path="/appointments" detail="VisitNotes"/>}
