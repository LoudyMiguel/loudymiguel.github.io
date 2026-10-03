// Styles are linked in index.html so they block first paint (no unstyled flash).
import './motion.js';
import {configured} from './config.js';
import {playSound,setSoundEnabled,showToast} from './feedback.js';
import {validatePayload,checkLimit,emailParameters} from '../functions/moderation.js';
const $ = s=>document.querySelector(s);
const storage={get(k,f){try{return JSON.parse(localStorage.getItem(k))??f;}catch{return f;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch{}}};
let dark=storage.get('loudy-theme',matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')==='dark';
function setTheme(){document.documentElement.dataset.theme=dark?'dark':'light';$('#theme-toggle').setAttribute('aria-pressed',String(dark));$('#theme-toggle').setAttribute('aria-label',`Switch to ${dark?'light':'dark'} mode`);document.querySelectorAll('meta[name="theme-color"]').forEach(m=>m.content=dark?'#111326':'#f1f2f6');}
setTheme();$('#theme-toggle').addEventListener('click',()=>{dark=!dark;setTheme();storage.set('loudy-theme',dark?'dark':'light');showToast(`${dark?'Dark':'Light'} mode enabled.`);});
let sound=storage.get('loudy-sound',false);
function soundLabel(){$('#sound-toggle').setAttribute('aria-pressed',String(sound));$('#sound-toggle').setAttribute('aria-label',`${sound?'Disable':'Enable'} interface sounds`);$('.sound-label').textContent=`Sound ${sound?'on':'off'}`;}
soundLabel();setSoundEnabled(sound);$('#sound-toggle').addEventListener('click',()=>{sound=!sound;storage.set('loudy-sound',sound);soundLabel();setSoundEnabled(sound);showToast(`Interface sounds ${sound?'enabled':'muted'}.`);});
document.addEventListener('click',e=>{if(e.target.closest('button:not(:disabled),a'))playSound();});
$('.menu-toggle').addEventListener('click',()=>{const open=$('#navigation').classList.toggle('open');$('.menu-toggle').setAttribute('aria-expanded',String(open));});
$('#navigation').addEventListener('click',e=>{if(e.target.closest('a')){$('#navigation').classList.remove('open');$('.menu-toggle').setAttribute('aria-expanded','false');$('#navigation .active')?.classList.remove('active');e.target.classList.add('active');}});
$('#year').textContent=new Date().getFullYear();
// Keep the existing header in flow; reveal it on upward scroll without layout shifts.
const header=$('.header');let previousY=window.scrollY,scrollFrame=0,direction=0,distance=0;
function updateHeader(){
  const y=Math.max(0,window.scrollY),delta=y-previousY,nextDirection=Math.sign(delta);
  header.classList.toggle('is-scrolled',y>40);
  if(nextDirection!==direction){distance=0;direction=nextDirection;}
  distance+=Math.abs(delta);
  if(y<100||header.querySelector(':focus-visible')||$('#navigation').classList.contains('open'))header.classList.remove('is-hidden');
  else if(distance>10){header.classList.toggle('is-hidden',direction>0);distance=0;}
  previousY=y;scrollFrame=0;
}
addEventListener('scroll',()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(updateHeader);},{passive:true});
header.addEventListener('focusin',()=>header.classList.remove('is-hidden'));
const dialog=$('#performance-dialog');$('#performance-open').addEventListener('click',()=>dialog.showModal());$('.dialog-close').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
const readyAt=Date.now();let backend;
function getBackend(){return backend??=import('./firebase.js');}
function showStatus(kind,text){$(`#${kind}-status`).textContent=text;}
function publicError(error){if(error?.code?.startsWith('functions/')){if(['functions/invalid-argument','functions/resource-exhausted','functions/already-exists'].includes(error.code))return error.message;return 'Unable to send right now. Please try again later.';}return error instanceof Error&&error.name==='ValidationError'?error.message:'Unable to send right now. Please try again, or email me directly.';}
for(const kind of ['contact','chat']){
  $(`#${kind}-form`).addEventListener('submit',async e=>{
    e.preventDefault();const form=e.currentTarget,button=form.querySelector('button[type=submit]');if(button.disabled)return;
    const raw=Object.fromEntries(new FormData(form));let data,times;
    try{data=validatePayload(raw,kind);if(Date.now()-readyAt<3000)throw new Error('Please take a moment before sending.');times=checkLimit(storage.get(`loudy-${kind}-limit`,{}),Date.now(),kind);if(storage.get(`loudy-${kind}-last`,'')===data.message.toLowerCase().replace(/\s+/g,' ').trim())throw new Error('You have already sent this message.');}catch(error){showStatus(kind,error.message);return;}
    button.disabled=true;const label=button.textContent;button.textContent='Sending…';showStatus(kind,'');storage.set(`loudy-${kind}-limit`,{times});
    try{
      if(configured){const api=await getBackend();await api.send(kind,data);}
      else if(kind==='contact'){
        const response=await fetch('https://api.emailjs.com/api/v1.0/email/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({service_id:'service_twi2jbn',template_id:'template_d8ygoam',user_id:'G7r2weAS0iPNn8nvj',template_params:emailParameters(data)}),signal:AbortSignal.timeout(20000)});
        if(!response.ok)throw new Error('Delivery failed');
      }else throw new Error('Community unavailable');
      storage.set(`loudy-${kind}-last`,data.message.toLowerCase().replace(/\s+/g,' ').trim());
      if(kind==='chat')form.elements.message.value='';else form.reset();
      const confirmation=kind==='chat'?'Your message is posted.':'Message sent. Thanks for sharing your idea.';
      showStatus(kind,confirmation);showToast(confirmation);playSound(true);
    }catch(error){showStatus(kind,publicError(error));}finally{button.disabled=kind==='chat'&&!configured;button.textContent=label;}
  });
}
function renderMessages(messages){const box=$('#messages'),atBottom=box.scrollHeight-box.scrollTop-box.clientHeight<80;box.replaceChildren();if(!messages.length){const p=document.createElement('p');p.textContent='Be the first to start a conversation.';box.append(p);return;}for(const m of messages){const article=document.createElement('article');article.className='message';const header=document.createElement('header'),name=document.createElement('strong'),time=document.createElement('time'),p=document.createElement('p');name.textContent=m.name;const date=m.createdAt?.toDate?.();time.textContent=date?date.toLocaleString(undefined,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}):'Just now';if(date)time.dateTime=date.toISOString();p.textContent=m.message;header.append(name,time);article.append(header,p);box.append(article);}if(atBottom)box.scrollTop=box.scrollHeight;}
if(configured){let unsubscribe;const observer=new IntersectionObserver(async entries=>{if(!entries.some(e=>e.isIntersecting))return;observer.disconnect();$('#chat-connection').textContent='Connecting…';try{const api=await getBackend();unsubscribe=await api.subscribe(messages=>{renderMessages(messages);$('#chat-connection').textContent='Connected';$('#chat-form button').disabled=false;},()=>{$('#chat-connection').textContent='Connection interrupted';$('#chat-form button').disabled=true;showStatus('chat','The room is temporarily unavailable. Refresh to reconnect.');});}catch{$('#chat-connection').textContent='Unavailable';showStatus('chat','The room is temporarily unavailable. Please try again later.');}},{rootMargin:'300px'});observer.observe($('#community'));addEventListener('pagehide',()=>unsubscribe?.());}
