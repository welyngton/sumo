// Efeitos sonoros sintetizados com WebAudio (sem arquivos externos).
let ctx = null, master = null, crowdGain = null, muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    startCrowd();
  } catch (e) { ctx = null; }
}

export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }
export function isMuted() { return muted; }

function noiseBuffer(sec = 1) {
  const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
let NB = null;

function noise(dur, type, freq, q, vol, attack = 0.002) {
  if (!NB) NB = noiseBuffer(2);
  const t = ctx.currentTime;
  const src = ctx.createBufferSource(); src.buffer = NB;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t, Math.random()); src.stop(t + dur + 0.05);
}

function tone(f0, f1, dur, type, vol, delay = 0) {
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}

const SFX = {
  slap: () => { noise(0.09, 'bandpass', 2200 + Math.random() * 600, 0.9, 0.7); tone(300, 120, 0.05, 'triangle', 0.15); },
  slapBig: () => { noise(0.16, 'bandpass', 1600, 0.7, 0.9); tone(180, 60, 0.12, 'sine', 0.4); },
  thud: () => { tone(120, 45, 0.18, 'sine', 0.8); noise(0.12, 'lowpass', 600, 0.7, 0.4); },
  thudBig: () => { tone(90, 32, 0.32, 'sine', 1); noise(0.25, 'lowpass', 500, 0.7, 0.6); },
  cloth: () => { noise(0.16, 'bandpass', 900, 1.2, 0.5, 0.02); },
  fall: () => { tone(70, 28, 0.55, 'sine', 1); noise(0.5, 'lowpass', 350, 0.6, 0.8, 0.01); },
  stomp: () => { tone(80, 35, 0.3, 'sine', 0.9); noise(0.2, 'lowpass', 400, 0.8, 0.5); },
  whoosh: () => { noise(0.2, 'bandpass', 700, 0.6, 0.3, 0.06); },
  hyoshigi: () => { tone(1900, 1700, 0.06, 'square', 0.25); tone(2600, 2400, 0.04, 'triangle', 0.3); },
  taiko: () => { tone(70, 45, 0.5, 'sine', 0.9); noise(0.08, 'lowpass', 900, 0.6, 0.3); },
  select: () => { tone(880, 880, 0.06, 'square', 0.12); },
  confirm: () => { tone(660, 660, 0.07, 'square', 0.15); tone(990, 990, 0.12, 'square', 0.15, 0.07); },
  salt: () => { noise(0.35, 'highpass', 4000, 0.5, 0.25, 0.03); },
  kiai: () => { tone(220, 880, 0.3, 'sawtooth', 0.25); noise(0.4, 'bandpass', 1200, 0.5, 0.3, 0.05); },
  boo: () => { tone(160, 120, 0.8, 'sawtooth', 0.12); tone(150, 110, 0.8, 'sawtooth', 0.1, 0.05); },
};

export function sfx(name) {
  if (!ctx || muted) return;
  try { SFX[name] && SFX[name](); } catch (e) { /* ignora */ }
}

// Burburinho da plateia em loop; cheer() aumenta o volume por um momento.
function startCrowd() {
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer(3); src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.4;
  crowdGain = ctx.createGain(); crowdGain.gain.value = 0.04;
  src.connect(f); f.connect(crowdGain); crowdGain.connect(master); src.start();
}

export function cheer(level = 1, dur = 1.5) {
  if (!ctx || !crowdGain) return;
  const t = ctx.currentTime;
  crowdGain.gain.cancelScheduledValues(t);
  crowdGain.gain.setValueAtTime(crowdGain.gain.value, t);
  crowdGain.gain.linearRampToValueAtTime(0.04 + 0.22 * level, t + 0.12);
  crowdGain.gain.linearRampToValueAtTime(0.04, t + dur);
}

// Voz do gyōji em japonês, se o navegador tiver uma voz ja-JP.
let voice = null, voiceOn = true;
export function setVoice(on) { voiceOn = on; }
export function say(kana, rate = 1.1) {
  if (!voiceOn || muted || !window.speechSynthesis) return;
  try {
    if (!voice) voice = speechSynthesis.getVoices().find(v => v.lang && v.lang.startsWith('ja')) || null;
    if (!voice) return;
    const u = new SpeechSynthesisUtterance(kana);
    u.voice = voice; u.lang = 'ja-JP'; u.rate = rate; u.pitch = 0.8; u.volume = 0.9;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch (e) { /* ignora */ }
}
