// Reads text aloud with the voices of the whole site (js/say.js): the voice of the device, and for English a small one that comes with the site.
type Voice = { read(text: string, how: { lang: string }): Promise<'end' | 'stop' | 'lost'>; hush(): void };
export const PAUSE = 'apnama-videos:pause';
// Loaded with the page and not at the press: phones let a page speak only right after a touch.
const site: Promise<Voice> | null = typeof window === 'undefined' ? null : import(/* turbopackIgnore: true */ /* webpackIgnore: true */ `${location.href.split('/videos/')[0]}/js/say.js`);
site?.catch(() => {});

export function stopSpeaking() { site?.then(v => v.hush(), () => {}); }

/** Resolves to 'done' when finished or stopped, and 'novoice' when nothing here can speak this language. */
export async function speak(text: string, lang: string): Promise<'done' | 'novoice'> {
  stopSpeaking();
  dispatchEvent(new Event(PAUSE)); // two voices at once cannot be understood
  try { return site && (await (await site).read(text, { lang })) !== 'lost' ? 'done' : 'novoice'; } catch { return 'novoice'; }
}
