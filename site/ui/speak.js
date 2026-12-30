// Reading aloud with the device's own voices.
// Only voices that run on the device are used: some browsers also list voices that send the text to a server,
// and what a sheet says must not leave the phone because someone pressed "Listen".

/** Which voice to prefer, best first. Cantonese is last for Chinese: the sheet is written for Mandarin and Taiwanese readers. */
const WANTED = {
  en: ["en-us", "en"], ko: ["ko"], es: ["es-us", "es-mx", "es-419", "es"], zh: ["zh-tw", "cmn-hant", "cmn-tw", "zh-cn", "cmn", "zh"], vi: ["vi"], ru: ["ru"],
};

const synth = () => /** @type {SpeechSynthesis | undefined} */ (globalThis.speechSynthesis);

/**
 * The best voice of this device for a language. Pure, so it can be tested without a browser.
 * @param {ReadonlyArray<{ lang: string, localService: boolean, default?: boolean }>} voices @param {string} lang
 */
export function pickVoice(voices, lang) {
  const local = voices.filter((v) => v.localService);
  for (const want of WANTED[/** @type {keyof typeof WANTED} */ (lang)] || [lang]) {
    const same = local.filter((v) => { const l = v.lang.toLowerCase().replaceAll("_", "-"); return l === want || l.startsWith(`${want}-`); });
    if (same.length) return same.find((v) => v.default) || same[0];
  }
  return null;
}

/** Can this device read this language aloud without the network? @param {string} lang */
export function canSpeak(lang) {
  return Boolean(synth() && pickVoice(synth()?.getVoices() || [], lang));
}

/** Browsers load their voices late. Calls back now and whenever the list changes. @param {() => void} listener */
export function onVoices(listener) {
  synth()?.addEventListener?.("voiceschanged", listener);
  listener();
}

/** Ends what is being read now. @type {() => void} */ let hush = () => {};
/** What is being read now. Chrome forgets a piece that nobody holds, and then never says that it has ended. @type {SpeechSynthesisUtterance[]} */ let held = [];

/**
 * Read texts aloud, one after another. Must start inside a tap. A new call stops the one before it.
 * @param {string[]} texts @param {string} lang
 * @returns {{ stop(): void, done: Promise<void> }}
 */
export function speak(texts, lang) {
  hush();
  const voices = synth();
  const voice = voices && /** @type {SpeechSynthesisVoice | null} */ (pickVoice(voices.getVoices(), lang));
  if (!voices || !voice) return { stop() {}, done: Promise.resolve() };
  voices.cancel();
  /** @type {() => void} */ let finish = () => {};
  /** @type {Promise<void>} */ const done = new Promise((resolve) => { finish = resolve; });
  const over = () => { if (hush === stop) { hush = () => {}; held = []; } finish(); };
  const stop = () => { if (hush === stop) voices.cancel(); over(); }; // an old one does not silence the new one
  const parts = texts.filter(Boolean).map((text) => {
    const part = new SpeechSynthesisUtterance(text);
    part.voice = voice;
    part.lang = voice.lang;
    part.rate = 0.95;
    part.onerror = over;
    return part;
  });
  if (!parts.length) return { stop, done: Promise.resolve() };
  parts[parts.length - 1].onend = over;
  hush = stop;
  held = parts;
  for (const part of parts) voices.speak(part);
  return { stop, done };
}
