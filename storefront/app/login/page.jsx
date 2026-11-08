import {AuthScreen} from '../../lib/auth/screens';
export const metadata={title:'Sign in',robots:{index:false}};
export default function Page({searchParams}){return <AuthScreen page="login" searchParams={searchParams}/>}
