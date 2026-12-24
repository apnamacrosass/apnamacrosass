// Words for the offline assistant: which language a question is in, and one common form for each word,
// so that "naukri kaise milegi", "नौकरी कैसे मिलेगी" and "how do I find a job" look for the same thing.
// Everything runs on the device. No network, no storage.

const SYN = `download: dawnlod dawnlode downlode donlod daunload downlod dawnload daunlod downlaod downloading डाउनलोड
install: instal installation instol installed इंस्टॉल इंस्टाल इन्स्टॉल
app: application apps ऐप एप ऍप
phone: mobile fone smartphone मोबाइल फोन
android: एंड्रॉयड एंड्राइड
iphone: ios ipad आईफोन
computer: pc laptop desktop कंप्यूटर लैपटॉप
account: acount akaunt accaunt khata signup register registration अकाउंट खाता
login: signin लॉगिन
password: passwrd pasword paasword पासवर्ड
forgot: forget forgotten bhul bhool bhula भूल
video: vidio vedio videos reel reels clip वीडियो विडियो रील
photo: foto pic pics picture pictures image images tasveer tasvir फोटो तस्वीर
story: stories स्टोरी
song: songs gana gaana music geet गाना गीत संगीत
post: posting upload dalna dalu daalna daal daalu dal dale पोस्ट डालना डाल डालें अपलोड
delete: remove hatana hatao hata hatau hatana mitana mita mitao erase हटाना हटाओ हटाएं हटा मिटाना मिटा डिलीट
steal: churana chura chori churaya churaye stolen stole theft uthaya utha uthana copied चोरी चुरा उठा
copy: कॉपी
report: shikayat complaint रिपोर्ट शिकायत
record: recording recorder रिकॉर्ड
follow: followers following फॉलो
free: muft mufat phri फ्री मुफ्त
money: paisa paise paisey rupee rupees rupay rupaye rupya rs kharcha fees fee charge cost पैसा पैसे रुपये रुपया खर्च फीस
price: prices daam keemat kimat kimmat bhav rate दाम कीमत भाव रेट
earn: earning earnings kama kamane kamaane kamana kamai kamau kamaye kamaun kamaya income कमाना कमाई कमाऊं कमाएं
job: jobs naukri nokri naukari noukri vacancy career careers rozgar rojgar employment नौकरी रोजगार
company: companies kampani कंपनी
work: kaam kam chalta chalega chalti chalegi chale works working काम चलता चलेगा चलेगी चलती
student: students vidyarthi chhatra छात्र विद्यार्थी
learn: learning sikhna sikhni sikhne seekhna seekhni seekhne sikhe seekhe sikho seekho sikhu seekhu sikhao sikha study padhai padhna padhe padho padhu education सीखना सीखें सीखो सिखाओ पढाई पढना पढें
course: courses कोर्स
quiz: exam exams pariksha क्विज परीक्षा
question: questions sawal sawaal prashn सवाल प्रश्न
answer: answers jawab jawaab uttar जवाब उत्तर
game: games khel gaming khelna khelne khele khelu गेम खेल खेलना खेलें
robot: robots robo robotics रोबोट
planet: planets grah graha ग्रह
mercury: budh बुध
venus: shukra shukr शुक्र
earth: prithvi dharti पृथ्वी धरती
moon: chand chaand chandrama चांद चंद्रमा
mars: mangal मंगल
jupiter: brihaspati बृहस्पति
saturn: shani शनि
uranus: अरुण
neptune: वरुण
sun: suraj sooraj surya सूरज सूर्य
space: antariksh अंतरिक्ष
country: countries desh mulk देश
capital: rajdhani राजधानी
currency: mudra मुद्रा
language: languages bhasha bhasa speak speaks spoken bolna bolte bole भाषा बोलते बोली
map: naksha maps नक्शा
city: cities shahar sheher shehar shahr शहर
world: duniya दुनिया
radio: रेडियो
safety: suraksha surksha surakshit safe secure सुरक्षा सुरक्षित
women: aurato auraton mahilayen ladies lady female औरतों महिलाएं woman mahila mahilao mahilaon aurat ladki ladkiyon girl girls महिला महिलाओं औरत लडकी
danger: khatra khatre khatara खतरा खतरे
emergency: apatkal इमरजेंसी आपातकाल
police: pulis पुलिस
ambulance: एम्बुलेंस
number: numbers nambar नंबर
shopping: shop shops kharidna kharide kharidu kharidari dukan dukaan buy purchase खरीदना खरीदारी दुकान शॉपिंग
cheap: sasta saste sasti cheaper cheapest सस्ता सस्ते
compare: comparison tulna तुलना
grocery: groceries kirana rashan ration किराना राशन
sheet: sheets excel spreadsheet xlsx xls एक्सेल शीट
word: docx वर्ड
document: documents docs दस्तावेज
resume: cv biodata रिज्यूमे बायोडाटा
invoice: invoices bill बिल
letter: letters patra chitthi पत्र चिट्ठी
template: templates namuna टेम्पलेट नमूना
email: emails mail gmail outlook ईमेल मेल
send: bhejna bheje bhejo bhej bheju sending भेजना भेजो भेज भेजें
write: likhna likhe likho likhu writing लिखना लिखें
code: coding program programming programme कोड कोडिंग प्रोग्रामिंग
edit: editing editor trim एडिट
news: khabar khabre samachar खबर खबरें समाचार
electricity: bijli electric बिजली
solar: saur सौर
wind: hawa pavan हवा
water: pani paani पानी
heat: garmi गर्मी
cooling: cool thanda ठंडा
battery: batteries baitri बैटरी
chip: chips semiconductor चिप
contact: sampark संपर्क
help: madad sahayata support मदद सहायता सपोर्ट
problem: problems dikkat pareshani samasya issue bug error kharab समस्या दिक्कत परेशानी खराब
website: site web वेबसाइट साइट
use: istemal istemaal upyog using fayda faida fayde labh benefit benefits advantage advantages इस्तेमाल उपयोग फायदा फायदे लाभ
create: banana banaye banae banao banau banaun banate banta banti make making build building बनाना बनाएं बनाओ बनाऊं बनता
made: banaya banayi built created developed बनाया बनाई
name: naam nam username नाम
abuse: gali gaali abusing abusive गाली
generate: generator generated generating
teach: teaching tuition tution tutor coaching padhana पढाना
leave: chutti छुट्टी
server: servers सर्वर
satellite: सैटेलाइट
voice: awaz aawaz avaz आवाज
open: kholna khole kholu khulta khul खोलना खुलता खोलें
background: theme colour color rang रंग थीम
internet: net wifi नेट इंटरनेट
offline: ऑफलाइन
child: children kids bachche bachcha bacche baccha बच्चे बच्चा
age: umar umr उम्र
owner: malik founder ceo मालिक
location: lokeshan jagah लोकेशन जगह
live: लाइव
time: samay samaya waqt समय
private: privacy niji प्राइवेसी निजी गोपनीयता
data: डेटा डाटा
friend: friends dost dosto doston दोस्त
model: models मॉडल
design: designs डिजाइन
play store: playstore
assistant: chatbot bot असिस्टेंट
ai: एआई
start: shuru shuruaat shuruwat begin beginning शुरू शुरुआत
gps: जीपीएस
gpu: gpus जीपीयू
cpu: cpus सीपीयू
llm: llms एलएलएम
ups: यूपीएस
dns: डीएनएस
pdf: पीडीएफ
fraud: scam scams dhokha thagi thag धोखा ठगी
karate: कराटे
judo: जूडो
defence: defense defend bachav bachaav बचाव
without: bina bagair बिना बगैर
need: needed required necessary jaruri jaroori zaroori zaruri जरूरी
car: cars gaadi gadi gaari vehicle vehicles गाडी
home: ghar house homes घर
human: insaan insan humans इंसान इन्सान
hire: hire hiring kiraya rent किराया
difference: differences fark farak antar versus vs differ फर्क अंतर
hacked: hack hacker hacking हैक
someone: somebody anyone kisi kisine koi किसी किसीने कोई
india: bharat hindustan भारत हिंदुस्तान हिन्दुस्तान
america: usa amrika अमेरिका
drive: driving chalana चलाना
watch: dekhna dekhe dekho dekhu dikhao dikha show देखना दिखाओ
meaning: matlab mean means मतलब
size: bada badi bade big biggest large largest small smallest chota chhota choti बडा बडी बडे छोटा
hot: hottest garam garm गर्म
print: printer printers printing प्रिंट
add: lagana lagaye lagao lagau lagaun jodna jodo जोडना लगाएं लगाना
sum: hisab hisaab calculate calculator calculation total हिसाब
play: बजाओ bajao
gravity: gurutvakarshan गुरुत्वाकर्षण
far: dur door distance दूर दूरी
who: kaun kon kisne kisney kiska kiski कौन किसने किसका
long: lamba lambi lambe length lambai longer लंबा लंबी लंबाई
day: din dino दिन
month: mahina mahine maheena mahine months महीना महीने
year: saal sal varsh years साल वर्ष
slow: slowly dheere dheema dhima धीमा धीमी धीरे
increase: badhana badhane badhaye badhao badhau बढाना बढाएं
alone: akele akeli akela अकेले अकेली अकेला
night: raat raatko रात
walk: walking paidal ghumna पैदल
how: tarika tareeka tariqa kaise kese kaisey kaisa kaisi कैसे कैसा
what: kya kia क्या explain describe define elaborate samjhao samjhaiye samjha samjhaye samjhana samjhaao batao bataiye bataye समझाओ समझाइए समझाएं बताओ बताइए
where: kahan kaha kidhar kahaan कहां किधर
when: kab कब
why: kyon kyu kyun kyo क्यों
many: kitna kitne kitni much कितना कितने कितनी
not: nahi nahin nhi nai dont doesnt cant cannot wont नहीं
you: aap tum tu tumhara aapka aapki aapke tera your आप तुम आपका आपकी
hello: hi hey hii helo namaste namaskar salaam salam नमस्ते नमस्कार हेलो हाय
thanks: thank thankyou thnx dhanyavad dhanyawad shukriya धन्यवाद शुक्रिया
bye: goodbye alvida tata अलविदा`;

// words that carry no topic
const STOP = new Set(('a an the is are am was were be been being do does did done i me my mine we our us it its this that these those to of in on at for from with by and or but so if as can could will would shall should may might have has had there here then than please pls plz tell say give get got want just between very more most really actually while they them their he she his her any anything something everything nothing thing things anyone also some all into out up about let like go now sir bhai bro ji yaar dear ok okay ' +
  'hai hain ho hota hoti hote hu hun hoon tha thi the ka ki ke ko se mein mai main me par pe aur ya bhi toh to hi na kar karo karna karne karta karte karti kare karu kru krna kro karke raha rahe rahi rha rhe sakta sakte sakti skta skte chahiye chaiye chahie do dena de dijiye dijiyega batao bataiye bata btao batana bataye wala wale wali vala ek kuch kuchh ne di diya de h k jata jati jate jana jaye jao baithe saath sath jaisa jaise jaisi jese konsa kaunsa sabse sab sabhi yahan yaha yahin wahan waha ab abhi jo jab tab gaya gayi gaye gya hoga hogi honge yeh ye woh wo vah is us isme isme usme iska iski iske uska uski uske mujhe mujhko mujhe mera meri mere hum hame hamara apna apni apne lagta lagte lagega milega milegi mile milta milti rakhna liye lie wahi agar kyunki ' +
  'है हैं हो होता होती होते हूं था थी थे का की के को से में मैं पर और या भी तो ही ना न कर करो करना करने करता करते करती करें करूं रहा रहे रही सकता सकते सकती चाहिए दो देना दीजिए दें बताओ बताइए बताएं बता वाला वाले वाली एक कुछ ने दी दिया सब सभी यहां वहां अब अभी जो जब तब गया गई गए होगा होगी यह ये वह वो इस उस इसमें उसमें इसका इसकी इसके उसका उसकी मुझे मुझको मेरा मेरी मेरे हम हमें हमारा अपना अपनी अपने मिलेगा मिलेगी मिले लिए अगर').split(' '));
// question words: they help to tell two questions apart, but never carry the topic
export const ASK = new Set(['who', 'how', 'what', 'where', 'when', 'why', 'many', 'which', 'not', 'you', 'need', 'someone', 'without', 'meaning', 'watch', 'difference']);

export const plain = s => String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u093c\u200b-\u200d]/g, '').replace(/\u0901/g, '\u0902').replace(/[’'`]/g, '');
export const split = s => plain(s).match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
// a light English stem: the same cut on both sides is all that matters
const stem = w => { if (!/^[a-z]{4,}$/.test(w)) return w; const r = w.replace(/ies?$/, 'y').replace(/([^su])s$/, '$1'); const m = /^(.{3,})(?:ing|ed)$/.exec(r); return m ? (m[1].length < 4 && !/(.)\1$/.test(m[1]) && !/[aeiou].*[^aeiou]$/.test(m[1]) ? r : m[1].replace(/([^aeioulsfz])\1$/, '$1')) : r; };
const FORM = new Map(), SOUND = new Map();
// "seekhna", "sikhna" and "sikhnaa" sound the same
const sound = w => w.replace(/aa+/g, 'a').replace(/ee+|ii+/g, 'i').replace(/oo+|uu+/g, 'u').replace(/ph/g, 'f').replace(/w/g, 'v').replace(/z/g, 'j').replace(/(.)\1+/g, '$1').replace(/y$/, 'i').replace(/n$|h$/, '');
for (const line of SYN.split('\n')) {
  const [head, rest] = line.split(': '), to = stem(plain(head).split(' ')[0]);
  for (const w of [head, ...rest.split(' ')]) { const p = plain(w); FORM.set(p, to); if (/^[a-z]{4,}$/.test(p) && !SOUND.has(sound(p))) SOUND.set(sound(p), to); }
}
const CONS = { क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'f', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h', ळ: 'l' };
const VOW = { अ: 'a', आ: 'a', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ऋ: 'ri', ए: 'e', ऐ: 'ai', ऑ: 'o', ऍ: 'e', ओ: 'o', औ: 'au', 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ॉ': 'o', 'ॅ': 'e', 'ो': 'o', 'ौ': 'au', 'ं': 'n', 'ः': '' };
export function latin(w) {
  let o = ''; const c = [...w];
  c.forEach((x, i) => { if (CONS[x]) { o += CONS[x]; const n = c[i + 1]; if (n && (CONS[n] || n === 'ं')) o += 'a'; } else o += VOW[x] ?? (x === '\u094d' ? '' : x); });
  return o;
}
// the bare consonants: "painal" and "panel" are both "pnl"
export const bones = w => w.replace(/ph/g, 'f').replace(/ck|q|c(?!h)/g, 'k').replace(/w/g, 'v').replace(/[jz]/g, 'g').replace(/x/g, 'ks').replace(/sh/g, 's').replace(/th/g, 't').replace(/dh/g, 'd').replace(/[aeiouy]/g, '').replace(/(.)\1+/g, '$1');
export const isStop = w => STOP.has(w);
export const known = w => FORM.has(w);
export const one = w => FORM.get(w) ?? FORM.get(stem(w)) ?? stem(w);
export const bySound = w => (/^[a-z]{4,}$/.test(w) ? SOUND.get(sound(w)) : undefined);
// the words of a text in their common form, without the empty ones
export const words = s => { const all = split(s), l = all.filter(w => !STOP.has(w)); return (l.length ? l : all).map(one); };

// 'hi' for Devanagari, 'hg' for Hindi in English letters, 'en' for the rest
const WEAK = new Set(['par', 'se', 'ho', 'the', 'to']), HG = new Set('hai hain kya kaise kese kahan kidhar kyon kyu kyun kab kaun kitna kitne kitni mujhe mera meri mere aap aapka aapki tum karna karo kare karu krna kro sakta sakte sakti chahiye chaiye batao bataiye btao nahi nahin nhi yeh ye woh wo ka ki ke ko mein aur bhi toh hota hoti raha rahe rahi wala wale wali naukri paisa paise kaam sikhna seekhna banana banao dikhao dikha khel khelna madad koi kuch accha acha haan bhai hoon hun gaya gayi liye yahan namaste shukriya dhanyavad kisne konsa kaunsa sabse jaisa jaise jaisi lagaye lagana lagao gaana gana hisab hisaab sasta saste sasti kharidna kharide dukan ghar baithe gaadi gadi ladka ladki ladke ladkiyon chahta chahti chahte seekho sikho sikhao padhai padhna sunna suno dekhna dekho dekhe bolo bolna likhna likho likhe bhejna bheje bhejo kholna kholo khole band chalu chalta chalti chalega chalana banaye banaun banau banate banta banti milega milegi milta kamana kamaye kamau kama surakshit surksha shahar sheher desh duniya rajdhani jaruri zaroori dost dosto doston bachche bachcha insaan aadmi aurat mahila suraj chand prithvi mangal grah bijli paani garmi hawa bhasha naksha samay kitab madat shikayat hatana hatao mitana bhul bhool gaye karne karte karta karti karke karun karwana dijiye kijiye batana samjhao samjha samjhe hoga hogi hoge honge konsi kaunsi kaunse kisi kiska kiski kiske humko mujhko tumhara tera'.split(' '));
export function langOf(s) {
  const t = plain(s); if ((t.match(/[\u0900-\u097f]/g) ?? []).length > (t.match(/[a-z]/g) ?? []).length) return 'hi';
  const w = split(s), n = w.filter(x => HG.has(x)).length; return n && (n + w.filter(x => WEAK.has(x)).length > 1 || w.length <= 8) ? 'hg' : 'en';
}
// can the two words be the same with one or two typing mistakes?
export function near(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return false; let p = Array.from({ length: b.length + 1 }, (_, i) => i), pp = null;
  for (let i = 1; i <= a.length; i++) {
    const c = [i]; let low = i;
    for (let j = 1; j <= b.length; j++) { let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : a.length < 6 ? 2 : 1)); if (pp && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, pp[j - 2] + 1); c[j] = v; if (v < low) low = v; }
    if (low > max) return false; pp = p; p = c;
  }
  return p[b.length] <= max;
}
