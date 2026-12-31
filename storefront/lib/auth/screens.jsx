import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {query} from '../database.mjs';
import {session,sessionKey,challengeKey,digest} from './core.mjs';
import {googleReady} from './google.mjs';

const titles={login:'Welcome back',register:'Create your account',phone:'Sign in with your phone',forgot:'Reset your password',verify:'Verify your details',account:'My account'};
function Field({label,name,type='text',value='',autoComplete,maxLength=120,minLength,pattern,placeholder}){
 return <label className="account-field">{label}<input required name={name} type={type} defaultValue={value||''} autoComplete={autoComplete} maxLength={maxLength} minLength={minLength} pattern={pattern} placeholder={placeholder}/></label>;
}
const emailField=<Field label="Email address" name="email" type="email" maxLength={254} autoComplete="email"/>;
const phoneField=<Field label="Phone number with country code" name="phone" type="tel" autoComplete="tel" placeholder="+91…"/>;
const newPassword=<Field label="New password (12–128 characters)" name="password" type="password" autoComplete="new-password" maxLength={128} minLength={12}/>;
function Form({action,button,children}){return <form className="account-form" method="post" action={'/auth/'+action}>{children}<button>{button}</button></form>}
function GoogleButton(){return <><form action="/auth/google" method="post"><button disabled={!googleReady()}>Continue with Google</button></form>{!googleReady()&&<small>Google sign-in awaits provider configuration.</small>}</>}
async function Account({user}){
 const [[address={}],orders]=await Promise.all([
  query('SELECT street,locality,region,postal_code,country FROM customer_addresses WHERE customer_id=$1',[user.id]),
  query('SELECT order_number,status,payment_method,payment_status,total_rupees,created_at FROM orders WHERE customer_id=$1 ORDER BY created_at DESC',[user.id])
 ]);
 return <div className="account-grid"><section><h2>Profile</h2><Form action="name" button="Save name"><Field label="Name" name="name" value={user.name} autoComplete="name"/></Form><Form action="email" button="Verify email"><Field label="Email address" type="email" name="email" value={user.email} maxLength={254} autoComplete="email"/></Form><Form action="mobile" button="Verify phone"><Field label="Phone number with country code" name="phone" type="tel" value={user.phone} autoComplete="tel"/></Form></section><section><h2>Saved delivery address</h2><p>Keep one delivery address on file. Saving changes replaces the previous address.</p><Form action="address" button="Save delivery address">{[
 ['Street address','street','street-address',240],['City or locality','locality','address-level2',100],['State or region','region','address-level1',100],['Postal code','postal_code','postal-code',100],['Country','country','country-name',100]
 ].map(([label,name,auto,max])=><Field key={name} label={label} name={name} autoComplete={auto} maxLength={max} value={address[name]}/>)}</Form></section><section><h2>Your orders</h2>{orders.length===0?<p>No orders yet.</p>:orders.map(o=><p key={o.order_number}><a className="text-link" href={'/orders/'+o.order_number}>{o.order_number}</a> · {o.status} · ₹{Number(o.total_rupees).toLocaleString('en-IN')} ({o.payment_method==='cod'?'COD':o.payment_status})</p>)}</section><Form action="logout" button="Sign out"/></div>;
}
export async function AuthScreen({page,searchParams}){
 const jar=await cookies();
 const user=await session(jar.get(sessionKey)?.value);
 if(page==='account'&&!user)redirect('/login');
 if(user&&['login','register','phone','forgot'].includes(page))redirect('/account');
 const {message}=await searchParams;
 let request=null;
 if(page==='verify'&&jar.has(challengeKey)){
   [request]=await query('SELECT purpose FROM auth_challenges WHERE token_hash=$1 AND expires_at>now() AND attempts<5',[digest(jar.get(challengeKey).value)]);
 }
 return <section className={'section account-shell '+(page==='account'?'wide':'')}><p className="crumb"><a href="/">Home</a> / Customer account</p><h1>{titles[page]}</h1>{typeof message==='string'&&<p className="notice" role="status">{message.slice(0,150)}</p>}
 {page==='login'&&<><Form action="login" button="Sign in">{emailField}<Field label="Password" name="password" type="password" autoComplete="current-password" maxLength={128}/></Form><p><a href="/forgot">Forgot password?</a></p><div className="account-alternatives"><a className="text-link" href="/phone">Use a phone code</a><GoogleButton/></div><p>New to Bhavna’z? <a href="/register">Create an account</a></p></>}
 {page==='register'&&<><Form action="register" button="Verify email and register"><Field label="Name" name="name" autoComplete="name"/>{emailField}{newPassword}</Form><div className="account-alternatives"><GoogleButton/></div><a href="/login">Back to sign in</a></>}
 {page==='phone'&&<><p>A verified phone number signs you in or creates your account.</p><Form action="phone" button="Request a code">{phoneField}</Form><a href="/login">Other sign-in methods</a></>}
 {page==='forgot'&&<><p>If your email has a password account, you’ll receive a one-time recovery code.</p><Form action="forgot" button="Request recovery code">{emailField}</Form><a href="/login">Back to sign in</a></>}
 {page==='verify'&&(request?<><p>Enter the six-digit code sent to your contact if this request is eligible. It expires in ten minutes.</p><Form action="verify" button={request.purpose==='reset'?'Reset password':'Verify code'}><Field label="Verification code" name="code" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6}/>{request.purpose==='reset'&&newPassword}</Form><a href={user?'/account':'/login'}>Start again</a></>:<p>This request has expired. <a href={user?'/account':'/login'}>Start again</a></p>)}
 {page==='account'&&<Account user={user}/>}</section>;
}
