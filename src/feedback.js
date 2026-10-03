let audio;
let enabled = false;
let generation = 0;
const voices = new Set();

export function setSoundEnabled(value) {
  enabled = value;
  generation++;
  if (!enabled) for (const voice of voices) voice.stop();
}

export async function playSound(success = false) {
  if (!enabled) return;
  const ticket = generation;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') await audio.resume();
    if (!enabled || ticket !== generation) return;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const now = audio.currentTime;
    const duration = success ? .045 : .03;
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(success ? 740 : 620, now);
    oscillator.frequency.exponentialRampToValueAtTime(success ? 980 : 460, now + duration);
    gain.gain.setValueAtTime(.001, now);
    gain.gain.linearRampToValueAtTime(.025, now + .003);
    gain.gain.exponentialRampToValueAtTime(.001, now + duration);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    voices.add(oscillator);
    oscillator.onended = () => {
      voices.delete(oscillator);
      oscillator.disconnect();
      gain.disconnect();
    };
    oscillator.start(now);
    oscillator.stop(now + duration);
  } catch { /* Visual feedback remains available when audio is unsupported. */ }
}

const region = document.createElement('div');
region.className = 'toast-region';
region.setAttribute('aria-label', 'Notifications');
document.body.append(region);

export function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  const icon = document.createElement('span');
  icon.className = 'toast-icon';
  icon.textContent = '✓';
  icon.setAttribute('aria-hidden', 'true');
  const text = document.createElement('span');
  text.setAttribute('role', 'status');
  text.setAttribute('aria-atomic', 'true');
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'toast-close';
  close.setAttribute('aria-label', 'Dismiss notification');
  close.textContent = '×';
  toast.append(icon, text, close);
  region.append(toast);
  requestAnimationFrame(() => { text.textContent = message; toast.classList.add('is-visible'); });
  let timer;
  function dismiss() {
    clearTimeout(timer);
    toast.classList.remove('is-visible');
    setTimeout(() => toast.remove(), 250);
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(dismiss, 4500); }
  close.addEventListener('click', dismiss);
  toast.addEventListener('mouseenter', () => clearTimeout(timer));
  toast.addEventListener('mouseleave', schedule);
  toast.addEventListener('focusin', () => clearTimeout(timer));
  toast.addEventListener('focusout', schedule);
  schedule();
}
