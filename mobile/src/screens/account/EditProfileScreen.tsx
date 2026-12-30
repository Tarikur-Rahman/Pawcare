import React from 'react';import {EntityForm} from '../shared/EntityForm';import {useAuth} from '../../lib/auth/AuthContext';
export default function EditProfileScreen(){const {user,refreshProfile}=useAuth();return <EntityForm onSaved={refreshProfile} title="Edit profile" path="/users/me" method="PATCH" fields={[
 {name:'displayName',label:'Name',required:true},{name:'timeZone',label:'Time zone',required:true,placeholder:'Asia/Dhaka'},
 {name:'phone',label:'Phone',placeholder:'+880…'},{name:'locale',label:'Locale',required:true,placeholder:'en-BD'}]} initial={{displayName:user?.displayName||'',phone:user?.phone||'',timeZone:user?.timeZone||'Asia/Dhaka',locale:user?.locale||'en-BD'}}/>;}
