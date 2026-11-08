import {query} from '../database.mjs';
import {digest} from '../auth/core.mjs';
export const ownerKey='bhz_owner_session';
export async function isOwner(token){
 if(!token)return false;
 return (await query('SELECT 1 FROM owner_sessions WHERE token_hash=$1 AND expires_at>now()',[digest(token)])).length>0;
}