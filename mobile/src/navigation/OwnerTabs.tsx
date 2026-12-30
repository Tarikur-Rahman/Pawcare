import {useSafeAreaInsets} from 'react-native-safe-area-context';
import React from 'react';import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import DashboardScreen from '../screens/home/DashboardScreen';import PetsScreen from '../screens/pets/PetsScreen';import ExploreScreen from '../screens/explore/ExploreScreen';
import CareScreen from '../screens/care/CareScreen';import AccountScreen from '../screens/account/AccountScreen';import {t} from '../lib/theme/tokens';
import {LayoutDashboard,PawPrint,Search,HeartPulse,UserRound} from 'lucide-react-native';
const icons:Record<string,typeof PawPrint>={Home:LayoutDashboard,Pets:PawPrint,Explore:Search,Care:HeartPulse,Account:UserRound};
const Tab=createBottomTabNavigator();
export function OwnerTabs(){const {bottom}=useSafeAreaInsets();return <Tab.Navigator screenOptions={({route})=>({headerShown:false,tabBarActiveTintColor:t.brand,tabBarInactiveTintColor:t.muted,tabBarLabelStyle:{fontSize:10,fontWeight:'700'},tabBarStyle:{height:64+bottom,paddingTop:7,paddingBottom:7+bottom,borderTopColor:t.border,backgroundColor:t.paper},tabBarIcon:({color,size})=>{const Icon=icons[route.name];return <Icon size={size} color={color}/>;}})}>
<Tab.Screen name="Home" component={DashboardScreen}/><Tab.Screen name="Pets" component={PetsScreen}/><Tab.Screen name="Explore" component={ExploreScreen}/><Tab.Screen name="Care" component={CareScreen}/><Tab.Screen name="Account" component={AccountScreen}/>
</Tab.Navigator>}
