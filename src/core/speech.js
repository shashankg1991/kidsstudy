// Text-to-speech through the browser's built-in voices (Web Speech API).
// Quality depends on the device: Edge and Chrome on Windows usually have good English and French voices.

let voices = [];
function loadVoices() {
  if ('speechSynthesis' in window) voices = speechSynthesis.getVoices();
}
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  speechSynthesis.onvoiceschanged = loadVoices;
}

export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

// Best voice for a language: exact match (fr-CA), then same language (fr-*), preferring natural/online voices.
function voiceFor(lang) {
  if (!voices.length) loadVoices();
  const base = lang.split('-')[0];
  const score = (v) => (v.lang === lang ? 4 : 0) + (v.lang.split(/[-_]/)[0] === base ? 2 : 0) + (/natural|online|neural/i.test(v.name) ? 1 : 0);
  const ranked = voices.filter((v) => v.lang && v.lang.split(/[-_]/)[0] === base).sort((a, b) => score(b) - score(a));
  return ranked[0] || null;
}

// True when a voice for the language exists, or when the voice list hasn't loaded yet (so no false warning).
export function hasVoice(lang) {
  if (!voices.length) loadVoices();
  return !voices.length || !!voiceFor(lang);
}

export function speak(text, lang, rate) {
  if (!canSpeak() || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang || 'en-CA';
  const v = voiceFor(u.lang);
  if (v) u.voice = v;
  u.rate = rate || 0.9;
  speechSynthesis.speak(u);
}

// Says several parts with short pauses, e.g. a sound, then its keyword.
export function speakSequence(parts, lang, rate) {
  if (!canSpeak()) return;
  speechSynthesis.cancel();
  parts.filter(Boolean).forEach((p) => {
    const u = new SpeechSynthesisUtterance(p);
    u.lang = lang || 'en-CA';
    const v = voiceFor(u.lang);
    if (v) u.voice = v;
    u.rate = rate || 0.85;
    speechSynthesis.speak(u);
  });
}

export function stopSpeaking() {
  if (canSpeak()) speechSynthesis.cancel();
}
