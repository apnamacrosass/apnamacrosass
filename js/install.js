// Install page: the real install window where the browser offers one, clear steps everywhere else.
(function () {
  const $ = id => document.getElementById(id), URL_ = 'https://apnamacrosass.github.io/apnamacrosass/install.html';
  const HI = {
    sfl: "🔒 क्या यह मेरे फ़ोन के लिए सुरक्षित है? जवाब देखें", sfh: "क्या यह मेरे फ़ोन के लिए सुरक्षित है?", sfp: "सिर्फ़ हमारी बात न मानें। देखें कि ऐप क्या कर सकता है, और खुद जाँच कैसे करें।", n0: "यह क्या नहीं कर सकता", n1: "यह आपके मैसेज, कॉल लिस्ट या कॉन्टैक्ट नहीं पढ़ सकता।", n2: "यह अपने आप आपकी फ़ोटो नहीं खोल सकता। केवल वही फ़ाइल दिखती है जो आप चुनते हैं।", n3: "यह आपके दूसरे ऐप, जैसे बैंक ऐप, न खोल सकता है न बदल सकता है।", n4: "कारण: यह यही वेबसाइट है, बस एक निशान के साथ। यह आपके ब्राउज़र के अंदर, उसी की सुरक्षा में चलता है।", w0: "यह क्या माँगता है", w1: "इस्तेमाल के लिए नाम, फ़ोन नंबर, ईमेल या पासवर्ड नहीं चाहिए।", w2: "लोकेशन तभी, जब आप Safety पेज या मैप पर लोकेशन का बटन दबाएँ। फ़ोन पहले आपसे पूछता है, आप मना कर सकते हैं।", w3: "OTP, PIN, कार्ड नंबर या बैंक पासवर्ड कभी नहीं। कोई हमारे नाम से माँगे तो वह धोखा है।", w4: "कोई विज्ञापन नहीं, कोई ट्रैकिंग नहीं। HumindHub पर जो पोस्ट करते हैं वह सबको दिखता है, और मैप पर ऑनलाइन जाने से आपका गेम वाला नाम दिखता है।", c0: "खुद जाँचें", c1: "पहले बिना इंस्टॉल किए वेबसाइट चलाएँ। ऐप बिल्कुल वही है।", c2: "देखें कि पता https://apnamacrosass.github.io से शुरू होता है।", c3: "दो स्वतंत्र जाँच सेवाओं से हमारा पता जाँचें:", c4: "भरोसा नहीं? इंस्टॉल न करें। वेबसाइट उसके बिना भी पूरी चलती है।", cg: "Google पर जाँचें", cv: "VirusTotal पर जाँचें", sq: "कोई सवाल? लिखें", pp: "पूरी प्राइवेसी पॉलिसी पढ़ें",
    kick: 'मुफ़्त ऐप, Play Store के बिना', h1: 'ApNamaCroSasS को अपने फ़ोन में लगाएँ', lead: 'यह सीधे इसी वेबसाइट से इंस्टॉल होता है, किसी भी देश में। कोई फ़ाइल डाउनलोड नहीं, कोई साइन-अप नहीं।',
    inapp: 'यह पेज किसी दूसरे ऐप के अंदर खुला है, वहाँ इंस्टॉल नहीं होता। पहले इसे Chrome में खोलें।', chrome: 'Chrome में खोलें', go: '⬇ ऐप इंस्टॉल करें', how: 'नीचे अपने फ़ोन के कदम देखें। एक मिनट से कम लगेगा।',
    sth: 'आपके फ़ोन या कंप्यूटर के लिए कदम', a1: 'यह पेज Chrome में खोलें।', a2: 'ऊपर दाईं ओर ⋮ दबाएँ।', a3: '"Add to Home screen" या "Install app" दबाएँ।', a4: 'Install दबाएँ। फ़ोन पर AMS का निशान आ जाएगा।', an: 'Samsung Internet में: ☰ दबाएँ, फिर "Add page to", फिर "Home screen"।',
    i1: 'यह पेज Safari में खोलें।', i2: 'Share बटन दबाएँ (चौकोर, ऊपर की ओर तीर)।', i3: 'नीचे जाएँ और "Add to Home Screen" दबाएँ।', i4: 'Add दबाएँ।',
    m1: 'यह पेज Safari में खोलें।', m2: 'सबसे ऊपर के मेनू में File दबाएँ, फिर "Add to Dock"।', m3: 'Add दबाएँ। Dock में AMS का निशान आ जाएगा।', mn: 'Safari के लिए macOS Sonoma या नया चाहिए। Chrome में पते वाली पट्टी के दाएँ सिरे पर इंस्टॉल का निशान दबाएँ।',
    p1: 'यह पेज Chrome या Edge में खोलें।', p2: 'पते वाली पट्टी के दाएँ सिरे पर इंस्टॉल का निशान दबाएँ।', p3: 'Install दबाएँ।',
    shh: 'दूसरों को भेजें', shp: 'यह लिंक भेजें, या उन्हें कैमरे से कोड स्कैन करने दें।', wa: 'WhatsApp पर भेजें', copy: 'लिंक कॉपी करें', more: 'दूसरे तरीके से भेजें',
    knh: 'ज़रूरी बातें', k1: 'जो पेज आप एक बार खोल चुके हैं, वे बिना इंटरनेट भी चलते हैं। वीडियो, नक्शे, रेडियो और HumindHub को इंटरनेट चाहिए।', k2: 'वेबसाइट बदलने पर यह अपने आप अपडेट होता है।', k3: 'हटाने के लिए निशान को दबाकर रखें, फिर Uninstall या Remove चुनें।', k4: 'केवल इसी पते से इंस्टॉल करें। हम कोई APK फ़ाइल नहीं देते, इसलिए हमारे नाम की APK हमारी नहीं है।',
    done: '✅ ऐप लग गया। फ़ोन की स्क्रीन पर AMS का निशान देखें।', open: '✅ आप अभी ऐप में ही हैं।', no: 'इंस्टॉल नहीं हुआ। आप दोबारा कोशिश कर सकते हैं।', copied: 'लिंक कॉपी हो गया।', nocopy: 'कॉपी नहीं हुआ। ऊपर का लिंक दबाकर रखें।', msg: 'ApNamaCroSasS मुफ़्त ऐप, Play Store के बिना इंस्टॉल करें: '
  };
  const EN = { done: '✅ Installed. Look for the AMS icon on your screen.', open: '✅ You are already using the app.', no: 'Not installed. You can try again.', copied: 'Link copied.', nocopy: 'Could not copy. Press and hold the link above.', msg: 'Install the free ApNamaCroSasS app, no Play Store needed: ' };
  document.querySelectorAll('[data-t]').forEach(e => { EN[e.dataset.t] = e.textContent; });
  let lang = 'en', ask = null, state = '';
  const T = k => (lang === 'hi' ? HI : EN)[k];
  function paint() {
    document.querySelectorAll('[data-t]').forEach(e => { e.textContent = T(e.dataset.t); });
    $('main').lang = lang;
    document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
    $('inWa').href = 'https://wa.me/?text=' + encodeURIComponent(T('msg') + URL_);
    $('inDone').hidden = !state; if (state) $('inDone').textContent = T(state);
    $('inGo').hidden = !ask || !!state; $('inHow').hidden = !!ask || !!state || inside; $('inApp').hidden = !inside || !!state;
  }
  const ua = navigator.userAgent, android = /Android/i.test(ua), ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  // Instagram, Facebook and similar apps open links in their own small browser, which cannot install.
  const inside = /Instagram|FBAN|FBAV|Messenger|Snapchat|LinkedInApp|; wv\)/i.test(ua);
  if (inside && ios) { EN.inapp = 'You opened this inside another app, where installing does not work. Press the menu there and choose "Open in browser" or "Open in Safari".'; HI.inapp = 'यह पेज किसी दूसरे ऐप के अंदर खुला है, वहाँ इंस्टॉल नहीं होता। वहाँ के मेनू में "Open in browser" या "Open in Safari" चुनें।'; $('inChrome').hidden = true; }
  if (inside && android) $('inChrome').href = 'intent://' + location.host + location.pathname + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(URL_) + ';end';
  const mine = $(document.documentElement.dataset.device); mine.parentNode.prepend(mine); // the head of the page has found out the device; css/install.css already shows this card first
  // The card for this device is marked, unless a link asked for another one (install.html#mac).
  function mark() { const h = $(location.hash.slice(1)), c = h && h.matches('.ingrid article') ? h : mine; document.querySelectorAll('.ingrid article').forEach(a => a.classList.toggle('mine', a === c)); if (c === h) c.scrollIntoView({ block: 'center' }); }
  addEventListener('hashchange', mark); mark();
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) state = 'open';
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; paint(); });
  addEventListener('appinstalled', () => { state = 'done'; ask = null; $('inMsg').textContent = ''; paint(); });
  $('inGo').onclick = async () => {
    if (!ask) return; const p = ask; ask = null;
    p.prompt(); const r = await p.userChoice;
    $('inMsg').textContent = r.outcome === 'accepted' ? '' : T('no'); paint();
  };
  document.querySelectorAll('[data-lang]').forEach(b => { b.onclick = () => { lang = b.dataset.lang; $('inMsg').textContent = ''; paint(); }; });
  $('inCopy').onclick = async () => { let ok = true; try { await navigator.clipboard.writeText(URL_); } catch (e) { ok = false; } const b = $('inCopy'); b.textContent = T(ok ? 'copied' : 'nocopy'); setTimeout(() => { b.textContent = T('copy'); }, 2500); };
  if (navigator.share) { $('inShare').hidden = false; $('inShare').onclick = () => navigator.share({ title: 'ApNamaCroSasS', text: T('msg'), url: URL_ }).catch(() => {}); }
  if (/^hi/i.test(navigator.language || '')) lang = 'hi';
  paint();
})();
