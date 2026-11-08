import {AuthScreen} from '../../lib/auth/screens';
export const metadata={title:'My account',robots:{index:false}};
export default function Page({searchParams}){return <AuthScreen page="account" searchParams={searchParams}/>}
