import {AuthScreen} from '../../lib/auth/screens';
export const metadata={title:'Verify contact',robots:{index:false}};
export default function Page({searchParams}){return <AuthScreen page="verify" searchParams={searchParams}/>}
