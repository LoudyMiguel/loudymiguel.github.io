import {initializeApp} from 'firebase-admin/app';
import {getFirestore,Timestamp} from 'firebase-admin/firestore';
import {onCall,HttpsError} from 'firebase-functions/v2/https';
import {defineSecret} from 'firebase-functions/params';
import {createHmac,createHash} from 'node:crypto';
import {validatePayload,normalize,checkLimit,emailParameters} from './moderation.js';
initializeApp();const db=getFirestore();
const abuseSalt=defineSecret('ABUSE_HASH_SALT');
const emailKey=defineSecret('EMAILJS_PRIVATE_KEY');
const options={region:'asia-southeast1',enforceAppCheck:true,maxInstances:3,timeoutSeconds:30,secrets:[abuseSalt]};
function checked(request,kind){
  if(!request.auth)throw new HttpsError('unauthenticated','Please reconnect and try again.');
  try{return validatePayload(request.data,kind);}catch(e){throw new HttpsError('invalid-argument',e.message);}
}
async function reserve(request,data,kind,write){
  const now=Date.now(),uid=request.auth.uid;
  // Store a keyed hash, never raw IP addresses. IP buckets reduce anonymous account resets.
  const ip=createHmac('sha256',abuseSalt.value()).update(request.rawRequest.ip||'unknown').digest('hex');
  const digest=createHash('sha256').update(normalize(data.message)).digest('hex');
  const refs=[db.doc(`limits/${kind}-user-${uid}`),db.doc(`limits/${kind}-ip-${ip}`)];
  const duplicate=db.doc(`duplicates/${kind}-${kind==='chat'?'room':uid}-${digest}`);
  const ban=db.doc(`bans/${uid}`);
  await db.runTransaction(async tx=>{
    const [userState,ipState,dup,blocked]=await tx.getAll(...refs,duplicate,ban);
    if(blocked.exists)throw new HttpsError('permission-denied','Posting is unavailable for this account.');
    if(dup.exists&&dup.data().expiresAt.toMillis()>now)throw new HttpsError('already-exists','This message was already sent recently. Please add something new.');
    let times;try{times=[checkLimit(userState.data(),now,kind),checkLimit(ipState.data(),now,kind)];}catch(e){throw new HttpsError('resource-exhausted',e.message);}
    const expiresAt=Timestamp.fromMillis(now+86400000);
    refs.forEach((ref,i)=>tx.set(ref,{times:times[i],expiresAt}));
    tx.set(duplicate,{expiresAt:Timestamp.fromMillis(now+3600000)});
    if(write)write(tx,Timestamp.fromMillis(now));
  });
  return duplicate;
}
export const postMessage=onCall(options,async request=>{
  const data=checked(request,'chat');const message=db.collection('messages').doc();
  await reserve(request,data,'chat',(tx,createdAt)=>{
    // Public collection contains only public content, no UID, email or network identifiers.
    tx.set(message,{name:data.name,message:data.message,createdAt});
    tx.set(db.doc(`messageOwners/${message.id}`),{uid:request.auth.uid});
  });
  return {ok:true};
});
export const sendContact=onCall({...options,secrets:[abuseSalt,emailKey]},async request=>{
  const data=checked(request,'contact');const duplicate=await reserve(request,data,'contact');
  try{
    const response=await fetch('https://api.emailjs.com/api/v1.0/email/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({service_id:'service_twi2jbn',template_id:'template_d8ygoam',user_id:'G7r2weAS0iPNn8nvj',accessToken:emailKey.value(),template_params:emailParameters(data)}),signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw new Error('Email delivery failed');
  }catch{await duplicate.delete();throw new HttpsError('unavailable','Unable to deliver your message. Please email me directly.');}
  return {ok:true};
});
