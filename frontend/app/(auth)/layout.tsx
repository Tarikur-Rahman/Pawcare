import {Footer} from '@/components/layout/Footer';
import {Brand} from '@/components/layout/Brand';
import {companions} from '@/lib/pawcare/companions';

export default function Layout({children}:{children:React.ReactNode}){
 return <><main id="main-content" className="auth-shell">
  <aside className="auth-aside">
   <Brand/>
   <div className="auth-message">
    <h2>Everyday care,<br/>made simpler.</h2>
    <div className="companions" aria-hidden="true" dangerouslySetInnerHTML={{__html:companions}}/>
   </div>
  </aside>
  <section className="auth-content">{children}</section>
 </main><Footer/></>;
}
