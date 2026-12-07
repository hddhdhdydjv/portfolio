const preference = 'portfolio-typing-sound';
const button = document.createElement('button');
button.type = 'button';
button.className = 'story-sound';
let enabled = false;
try { enabled = localStorage.getItem(preference) === 'on'; } catch {}
let audio, noise, volume;

function reflect() {
  button.textContent = enabled ? 'Sound on' : 'Sound off';
  button.setAttribute('aria-pressed', String(enabled));
  button.setAttribute('aria-label', 'Typing sound');
}
reflect();
document.body.append(button);

function unlock() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio || !enabled) return;
  if (!audio) {
    audio = new Audio();
    volume = audio.createGain();
    volume.gain.value = 1;
    volume.connect(audio.destination);
    noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * 0.032), audio.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  if (audio.state !== 'running') return audio.resume().catch(() => {});
}
button.addEventListener('click', () => {
  enabled = !enabled;
  try { localStorage.setItem(preference, enabled ? 'on' : 'off'); } catch {}
  reflect();
  const ready = unlock();
  if (volume) volume.gain.value = enabled ? 1 : 0;
  Promise.resolve(ready).then(() => playKey('a'));
});
document.addEventListener('pointerdown', unlock, { passive: true });
document.addEventListener('keydown', unlock);

export function playKey(character) {
  if (!enabled || audio?.state !== 'running' || !character || document.hidden) return;
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const envelope = audio.createGain();
  const now = audio.currentTime;
  source.buffer = noise;
  const selection = character === 'SelectAll';
  const deletion = character === 'Backspace';
  source.playbackRate.value = selection ? 1.32 : deletion ? 0.67
    : character === ' ' ? 0.84 : 0.93 + Math.random() * 0.16;
  filter.type = 'bandpass';
  filter.frequency.value = selection ? 1280 : deletion ? 680 : 900 + Math.random() * 300;
  filter.Q.value = 0.7;
  envelope.gain.setValueAtTime(selection ? 0.026 : deletion ? 0.045 : character === ' ' ? 0.028 : 0.048, now);
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
  source.connect(filter).connect(envelope).connect(volume);
  source.start();
  source.stop(now + 0.04);
  source.onended = () => { source.disconnect(); filter.disconnect(); envelope.disconnect(); };
}
