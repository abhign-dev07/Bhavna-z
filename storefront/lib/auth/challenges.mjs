import {randomInt} from 'node:crypto';
import {query,transaction} from '../database.mjs';
import {digest,randomToken,requireValue,startSession} from './core.mjs';
import {deliver} from './delivery.mjs';

function challengeProof(token,code){return digest(process.env.NODE_ENV+':'+token+':'+code)}

export async function issue({purpose,target,id=null,payload={},send=true},origin) {
  const token=randomToken();
  const code=String(randomInt(1000000)).padStart(6,'0');
  await query("INSERT INTO auth_challenges(token_hash,purpose,target,customer_id,payload,proof,expires_at) VALUES($1,$2,$3,$4,$5,$6,now()+interval '10 minutes')",
    [digest(token),purpose,target,id,payload,send?challengeProof(token,code):'disabled']);
  if(send){
    try{await deliver({purpose,target,code},origin)}
    catch(error){await query('DELETE FROM auth_challenges WHERE token_hash=$1',[digest(token)]);throw error}
  }
  return token;
}
export async function redeem({token,code,current,previous,passwordHash}){
  requireValue(token && /^\d{6}$/.test(code),'Enter the six-digit verification code.');
  const outcome=await transaction(async db=>{
    const {rows:[c]}=await db.query('SELECT * FROM auth_challenges WHERE token_hash=$1 AND expires_at>now() AND attempts<5 FOR UPDATE',[digest(token)]);
    if(!c)return null;
    if(c.proof!==challengeProof(token,code)){
      await db.query('UPDATE auth_challenges SET attempts=attempts+1 WHERE token_hash=$1',[digest(token)]);
      return null;
    }
    await db.query('DELETE FROM auth_challenges WHERE token_hash=$1',[digest(token)]);
    let id=c.customer_id;
    let method='password';
    switch(c.purpose){
      case 'register':{
        const {rows:[created]}=await db.query('INSERT INTO customers(name,email,password_hash) VALUES($1,$2,$3) ON CONFLICT(email) DO NOTHING RETURNING id',[c.payload.name,c.target,c.payload.hash]);
        if(!created)return null;
        id=created.id;break;
      }
      case 'phone':{
        const {rows:[customer]}=await db.query('INSERT INTO customers(phone) VALUES($1) ON CONFLICT(phone) DO UPDATE SET phone=excluded.phone RETURNING id',[c.target]);
        id=customer.id;method='phone';break;
      }
      case 'reset':{
        if(!id||!passwordHash)return null;
        const updated=await db.query('UPDATE customers SET password_hash=$1 WHERE id=$2 AND email=$3 RETURNING id',[passwordHash,id,c.target]);
        if(!updated.rowCount)return null;
        await db.query('DELETE FROM customer_sessions WHERE customer_id=$1',[id]);
        await db.query("DELETE FROM auth_challenges WHERE customer_id=$1 AND purpose='reset'",[id]);
        return {page:'/login',message:'Password updated. Sign in with your new password.'};
      }
      case 'change-email':
      case 'change-phone':{
        requireValue(current?.id===id,'Sign in to verify a contact change.');
        const column=c.purpose==='change-email'?'email':'phone';
        await db.query('UPDATE customers SET '+column+'=$1 WHERE id=$2',[c.target,id]);
        await db.query('DELETE FROM auth_challenges WHERE customer_id=$1 AND purpose=$2',[id,c.purpose]);
        await db.query('DELETE FROM customer_sessions WHERE customer_id=$1 AND token_hash<>$2',[id,digest(previous)]);
        return {page:'/account',message:'Contact details updated.'};
      }
      default:return null;
    }
    return {page:'/account',session:await startSession(db,id,method,previous)};
  });
  requireValue(outcome,'The code is incorrect, expired or already used.');
  return outcome;
}

