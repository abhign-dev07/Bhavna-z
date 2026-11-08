import {AuthScreen} from '../../lib/auth/screens';
export const metadata={title:'Phone sign-in',robots:{index:false}};
export default function Page({searchParams}){return <AuthScreen page="phone" searchParams={searchParams}/>}
