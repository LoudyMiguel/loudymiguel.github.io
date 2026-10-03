import {initializeApp} from 'firebase/app';
import {getAuth, signInAnonymously} from 'firebase/auth';
import {initializeAppCheck, ReCaptchaEnterpriseProvider} from 'firebase/app-check';
import {getFunctions, httpsCallable} from 'firebase/functions';
import {getFirestore, collection, query, orderBy, limit, onSnapshot} from 'firebase/firestore';
import {firebaseConfig} from './config.js';
let instance;
export async function connect() {
  if (!instance) instance = (async () => {
    const app = initializeApp(firebaseConfig);
    initializeAppCheck(app,{provider:new ReCaptchaEnterpriseProvider(import.meta.env.VITE_RECAPTCHA_SITE_KEY),isTokenAutoRefreshEnabled:true});
    const auth = getAuth(app);
    await auth.authStateReady();
    if (!auth.currentUser) await signInAnonymously(auth);
    return {db:getFirestore(app),fn:getFunctions(app,import.meta.env.VITE_FUNCTIONS_REGION || 'asia-southeast1')};
  })().catch(error=>{instance=undefined;throw error;});
  return instance;
}
export async function send(kind, data) {const {fn}=await connect();return httpsCallable(fn,kind==='chat'?'postMessage':'sendContact')(data);}
export async function subscribe(onMessages,onError) {const {db}=await connect();return onSnapshot(query(collection(db,'messages'),orderBy('createdAt','desc'),limit(50)),s=>onMessages(s.docs.map(d=>({id:d.id,...d.data()})).reverse()),onError);}
