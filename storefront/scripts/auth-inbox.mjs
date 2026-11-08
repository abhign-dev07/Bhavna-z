import {readFile} from 'node:fs/promises';
import {recentMessages} from '../lib/auth/delivery.mjs';
process.env.NODE_ENV ??= 'development';
const messages=await Promise.all((await recentMessages()).map(async file=>JSON.parse(await readFile(file,'utf8'))));
messages.sort((a,b)=>a.issued.localeCompare(b.issued));
for(const m of messages)console.log(m.issued,m.purpose,m.target,m.code);
if(!messages.length)console.log('No recent local verification messages.');
