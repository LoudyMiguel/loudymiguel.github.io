// Shared by browser and server. Server validation remains authoritative.
export function normalize(value) {
  return String(value ?? '').normalize('NFKC').replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}
const banned = /\b(skibidi|gyatt|gyat|sigma boy|ohio rizz|bombardiro crocodilo|tralalero tralala)\b/i;
export function spamReason(value, publicPost = false) {
  const text = normalize(value);
  if (banned.test(text)) return 'Please keep the conversation useful and free of meme spam.';
  if (/(.)\1{7,}/u.test(text) || /\b(\w+)(?:\s+\1){3,}\b/i.test(text)) return 'Please remove repeated characters or words.';
  const words = text.split(' ');
  if (words.length > 12 && new Set(words).size / words.length < .25) return 'Please avoid repetitive messages.';
  if (publicPost && (/(https?:|www\.|[\w-]+\.(com|org|net|io|app|dev)\b)/i.test(value) || /[^\s@]+@[^\s@]+\.[^\s@]+/.test(value) || /(?:\+?\d[\s().-]*){9,}/.test(value))) return 'Keep links and contact details out of public messages.';
  return '';
}
export function validatePayload(data, kind) {
  if (!data || typeof data !== 'object') throw new Error('Please complete the form.');
  const limits = kind === 'chat' ? {name:[2,40],message:[10,500]} : {name:[2,80],email:[5,120],subject:[2,120],message:[10,2000]};
  const clean = {};
  for (const [key,[min,max]] of Object.entries(limits)) {
    if (typeof data[key] !== 'string') throw new Error(`Please enter your ${key}.`);
    const value = data[key].trim();
    if (value.length < min || value.length > max) throw new Error(`${key[0].toUpperCase()+key.slice(1)} must be ${min}–${max} characters.`);
    if (key !== 'message' && /[\r\n]/.test(value)) throw new Error('Please use a single line for each field.');
    const reason = key === 'email' ? '' : spamReason(value, kind === 'chat');
    if (reason) throw new Error(reason);
    clean[key] = value;
  }
  if (kind !== 'chat' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email)) throw new Error('Please enter a valid email address.');
  if (data.company_url) throw new Error('Your message could not be submitted.');
  return clean;
}
export function checkLimit(state, now, kind) {
  const cooldown = kind === 'chat' ? 60000 : 45000;
  const max = kind === 'chat' ? 20 : 5;
  const times = (state?.times ?? []).filter(t => typeof t === 'number' && now-t < 3600000);
  if (times.length && now-times.at(-1) < cooldown) throw new Error(`Please wait ${Math.ceil((cooldown-(now-times.at(-1)))/1000)} seconds before sending again.`);
  if (times.length >= max) throw new Error('Hourly message limit reached. Please try again later.');
  return [...times,now];
}
export function emailParameters(data) {
  return {name:data.name,from_name:data.name,sender_name:data.name,reply_to:data.email,email:data.email,from_email:data.email,subject:data.subject,message:`From: ${data.name}\nEmail: ${data.email}\n\n${data.message}`};
}
