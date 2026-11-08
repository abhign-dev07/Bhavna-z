import {AuthScreen} from '../../lib/auth/screens';
export const metadata={title:'Register',robots:{index:false}};
export default function Page({searchParams}){return <AuthScreen page="register" searchParams={searchParams}/>}
