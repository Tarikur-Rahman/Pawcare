import {PreviewProvider} from '@/components/demo/PreviewState';
import {Footer} from '@/components/layout/Footer';
import {cookies} from 'next/headers';
import {ACCESS_COOKIE,REFRESH_COOKIE} from '@/lib/auth/session';
import {Topbar} from '@/components/layout/Topbar';
export default async function Layout({children}:{children:React.ReactNode}){const jar=await cookies();return <><Topbar signedIn={jar.has(ACCESS_COOKIE)||jar.has(REFRESH_COOKIE)}/><main id="main-content"><PreviewProvider>{children}</PreviewProvider></main><Footer/></>; }