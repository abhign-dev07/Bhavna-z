import {cookies} from 'next/headers';
import {notFound,redirect} from 'next/navigation';
import {isOwner,ownerKey} from '../../../lib/admin/security.mjs';
import {AdminSection} from '../../../lib/admin/forms';
const tabs={overview:'Dashboard overview',products:'Products',inventory:'Inventory',categories:'Categories',collections:'Collections',homepage:'Homepage management',promotions:'Promotions & discounts',orders:'Orders',settings:'Website settings'};
export const metadata={title:'Owner dashboard',robots:{index:false,follow:false}};
export default async function Admin({params,searchParams}){
 const {path=[]}=await params;
 const tab=path[0]||'overview';
 const owner=await isOwner((await cookies()).get(ownerKey)?.value);
 const {message}=await searchParams;
 const feedback=typeof message==='string'?<p className="notice" role="status">{message.slice(0,160)}</p>:null;
 if(tab==='login'&&path.length===1){
  if(owner)redirect('/admin');
  return <section className="section account-shell"><h1>Owner sign in</h1>{feedback}<form className="account-form" method="post" action="/admin/actions/login"><label className="account-field">Owner password<input required type="password" name="password" autoComplete="current-password" maxLength={128}/></label><button>Sign in to dashboard</button></form></section>;
 }
 if(!owner)redirect('/admin/login');
 if(path.length>1||!Object.hasOwn(tabs,tab))notFound();
 return <div className="owner"><aside><h2>Owner dashboard</h2><nav aria-label="Owner navigation">{Object.entries(tabs).map(([key,label])=><a key={key} aria-current={key===tab?'page':undefined} href={key==='overview'?'/admin':'/admin/'+key}>{label}</a>)}</nav><form method="post" action="/admin/actions/logout"><button>Sign out</button></form></aside><section><h1>{tabs[tab]}</h1>{feedback}<AdminSection tab={tab}/></section></div>;
}