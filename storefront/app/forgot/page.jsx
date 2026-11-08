import {AuthScreen} from '../../lib/auth/screens';
export const metadata={title:'Forgot password',robots:{index:false}};
export default function Page({searchParams}){return <AuthScreen page="forgot" searchParams={searchParams}/>}
