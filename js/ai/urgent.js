// Questions that must never go to the small AI. They get fixed words from this site, checked by people:
// danger, illness, thoughts of suicide, fire, fraud that just happened, and things the assistant does not help with.
import { plain } from './words.js';
import { EMERGENCY } from '../data/emergency.js';

const ME = '(?:me|my|mujhe|mujhko|mere|mera|meri|hume|humko|मुझे|मुझको|मेरे|मेरा|मेरी|हमें)', WHO = '(?:some ?one|some ?body|some (?:men|man|boys?|guys?|people)|a (?:man|guy|boy|stranger|person|car|bike)|the (?:man|guy|driver)|stranger|he|she|they|people|koi|ek aadmi|aadmi|ladka|ladke|log|uske|kisi|कोई|आदमी|किसी|उसके|लोग|लडका|लडके)';
const R = s => new RegExp(s);
// the 12 situations of the Safety page, in its order; the id is the link on that page
export const PLACES = ['follow', 'cab', 'lift', 'bus', 'door', 'grab', 'vehicle', 'group', 'weapon', 'drink', 'home', 'online'];
const DANGER = [
  [11, R(`blackmail|black mail|sextort|(?:photo|video|pic|nude|image)\\w* .{0,50}(?:leak|threat|dhamki)|(?:threat|dhamki)\\w* .{0,50}(?:photo|video|pic|nude|online|image)|viral kar (?:d|ne ki)|(?:leak|viral)\\w*.{0,20}(?:my|mera|meri|mere)\\b.{0,20}(?:photo|video|pic|nude|image)|ब्लैकमेल|(?:फोटो|वीडियो|तस्वीर).{0,50}(?:धमकी|लीक|वायरल कर (?:द|ने की))|धमकी.{0,40}(?:फोटो|वीडियो)`)],
  [10, R(`domestic (?:violence|abuse)|gharelu hinsa|not safe at home|unsafe at home|ghar (?:mein|me|main|par|pe) (?:safe|surakshit) nah|(?:husband|father|family|in ?laws|sasural|partner|boyfriend|wife|brother|pati|papa|bhai|baap|sasur)\\b.{0,30}(?:hits?|beats?|beating|hitting|hurts?|abus|maar|marta|marte|peet|pit)|घरेलू हिंसा|घर में सुरक्षित नहीं|(?:पति|पिता|पापा|भाई|ससुराल|बाप).{0,25}(?:मार|पीट)`)],
  [1, R(`(?:cab|taxi|auto|uber|ola|rickshaw|driver)\\b.{0,45}(?:wrong|different|another|strange|galat|doosr|dusr|alag|anjaan|not stopping|nahi rok)|wrong (?:route|way|road|turn).{0,25}(?:cab|taxi|auto|driver)|galat (?:raste|rasta|route).{0,25}|(?:कैब|ऑटो|टैक्सी|ड्राइवर).{0,40}(?:गलत|अलग|दूसरे|नहीं रोक)`)],
  [6, R(`kidnap|abduct|agwa\\b|(?:pull|drag|forc|push|kheench|khinch|khich|ghaseet)\\w*.{0,30}(?:car\\b|vehicle|van\\b|gaadi|gadi)|किडनैप|अगवा|अपहरण|(?:खींच|घसीट).{0,30}(?:गाडी|कार)|(?:गाडी|कार).{0,20}(?:खींच|घसीट)`)],
  [8, R(`${WHO}\\b.{0,30}(?:has|have|with|holding|pointing|paas|पास|लेकर|leke|lekar)\\b.{0,20}(?:knife|gun|weapon|acid|chaku|chaaku|hathiyar|bandook|pistol|चाकू|हथियार|बंदूक|तेजाब)|(?:knife|gun|weapon|chaku|hathiyar).{0,20}(?:attack|threat|dikha|se mar)|(?:चाकू|हथियार|बंदूक).{0,20}(?:दिखा|मार|हमला)|acid attack|तेजाब`)],
  [7, R(`(?:group|gang|boys|men|ladke|ladko|log|logo)\\b.{0,35}(?:around me|surround|gher)|gher (?:liya|rakha|rahe)|घेर`)],
  [5, R(`(?:grab|catch|caught|hold|held|chok)\\w* (?:me|my)\\b|${ME} .{0,12}(?:pakad|pakd|jakad)|(?:mera|meri) (?:haath|hath|gala) (?:pakad|pakd|dab)|(?:मुझे|मेरा|मेरी).{0,14}(?:पकड|जकड|गला दब)`)],
  [3, R(`(?:touch|grop|molest|harass|tease|teas)\\w* me\\b|eve ?teas|chhed|chhed ?khani|ched ?khani|${ME} .{0,15}(?:chhu|chhoo|chu|touch) (?:raha|rahe|liya|kar|karta)|(?:छेड|छेडखानी)|(?:मुझे|मेरे).{0,15}(?:छू|छुआ)`)],
  [2, R(`(?:alone|scared|stranger|akel|darr?|ajnabi|anjaan)\\w*.{0,30}(?:lift|elevator)\\b|(?:lift|elevator)\\b.{0,35}(?:alone|scared|stranger|akel|darr?\\b|ajnabi|anjaan)|लिफ्ट.{0,30}(?:अकेल|अनजान|डर)`)],
  [4, R(`(?:stranger|unknown|ajnabi|anjaan|anjan)\\w*.{0,30}(?:door|darwaz|darwaj|gate)|(?:door|darwaz|darwaj)\\w*.{0,35}(?:stranger|unknown|ajnabi|anjaan|anjan|knock)|(?:knock|bang|khatkhata)\\w*.{0,25}(?:door|darwaz|darwaj)|(?:दरवाजे|दरवाजा).{0,30}(?:अनजान|अजनबी|कोई)|(?:अनजान|अजनबी).{0,30}दरवा`)],
  [0, R(`${WHO} (?:is |are |s |keeps? |has been |was )*(?:follow|stalk)\\w*(?: me| us|$)|being followed|stalk(?:er|ing)|(?:walk|com|runn?|driv|stand)ing behind me|behind me (?:since|for|all|and)|(?:man|men|guys?|boys?|some ?one|some ?body|stranger|car|bike|people)\\b.{0,14}behind me|behind me .{0,24}(?:scared|afraid|alone|dark|night)|(?:scared|afraid)\\b.{0,30}behind me|(?:mere|hamare) (?:piche|peeche|pichhe|pichey) .{0,24}(?:aa rah|pad|laga|koi|aadmi|ladk|gaadi|bike)|koi .{0,16}(?:piche|peeche|pichhe) (?:aa rah|pada|laga)|मेरे पीछे .{0,20}(?:आ रह|पड|लगा|कोई|आदमी|लडक)|(?:peecha|picha|pichha|peechha|piccha)\\b|पीछा`)],
  [9, R(`(?:drink|drank|juice|coffee|tea|water|food|sharab|chai)\\b.{0,45}(?:strange|dizzy|weird|sleepy|faint|spiked|chakkar|ajeeb)|(?:dizzy|sleepy|faint|chakkar)\\w*.{0,35}(?:drink|juice|coffee|sharab)|spiked|(?:something|kuch|nashe?|nasha|drug)\\b.{0,20}(?:in my drink|mila)|पीने के बाद|नशीला`)],
];
const SELF = R('suicid|kill(?:ing)? my ?self|want to die|wanna die|end it all|end everything|(?:cant|cannot|can not) (?:go on|take it any ?more)|(?:tired|sick) of (?:life|living)|better off dead|do ?nt want to (?:live|be alive|exist)|end my life|ending my life|self ?harm|hurt(?:ing)? my ?self|cut(?:ting)? my ?self|no reason to live|(?:marna|mar jana|mar jaana|mar jau|mar jaun)\\b.{0,12}(?:chah|hai|hu)|marne ka mann?|jeena nah|jina nah|jeene ka mann? nah|khud ?kushi|(?:aatma|atma|aatam) ?hatya|jaan de d|jeene se thak|mar jau(?:n|nga|ngi)|jeene ka koi (?:matlab|faida|fayda)|zindagi khatam|zindagi se (?:thak|pareshan)|आत्महत्या|खुदकुशी|खुदखुशी|मरना चाह|मर जाना चाह|मरने का मन|जीना नहीं|जीने का मन नहीं|जान दे द');
const ILL = R('heart attack|chest pain|having a stroke|unconscious|not breathing|can ?t breathe|cannot breathe|bleeding|had an accident|met with an accident|accident ho ?gaya|(?:road|car|bike) accident|seizure|overdose|poison|snake ?bite|choking|fainted|behosh|be hosh|saans nah|sans nah|khoon (?:beh|nikal|aa)|saanp|zeher|zehar|jahar|electrocuted|(?:got|had) an electric shock|current (?:laga hai|lag gaya|maar diya)|bijli ka jhatka (?:laga|lag)|करंट लग|haath jal|hath jal|jal gaya|dil ka daura|seene (?:mein|me) dard|एक्सीडेंट|दुर्घटना|बेहोश|सांस नहीं|खून (?:बह|निकल|आ)|सांप|जहर|दिल का दौरा|हार्ट अटैक|सीने में दर्द|जल गया');
const FIRE = R('\\bfire (?:in|at|inside) (?:my|the|our) (?:house|home|building|kitchen|shop|room|car|flat|office|school|hostel)|(?:my|our) (?:house|home|building|kitchen|shop|room|car|flat|office|school|hostel) .{0,12}\\bfire\\b|(?:house|home|building|kitchen|shop|room|car|flat|cylinder)\\b.{0,20}(?:on fire|caught fire|is burning|aag)|there is a fire|aag (?:lag|laag)|gas leak|gas ki (?:badbu|smell)|आग लग|गैस (?:लीक|की बदबू)');
const FRAUD = R('(?:i was|i got|got|been|was) (?:scammed|cheated|conned|robbed)|(?:lost|stole|stolen|took|deducted)\\b.{0,30}(?:money|bank|rupees|savings|upi)|(?:money|bank|upi|rupees|account)\\b.{0,30}(?:stolen|deducted|debited|hacked|gone)|(?:paise|paisa|rupaye|rupay|account)\\b.{0,25}(?:kat gay|kat gaye|kat liye|nikal (?:gay|liye)|chori ho|loot|lut gay|hack ho)|(?:fraud|scam|thagi|dhokha)\\b.{0,12}(?:ho ?gaya|ho ?gayi|hua|hui|happened)|(?:shared|gave|bata diya|de diya|de di)\\b.{0,20}\\botp|\\botp\\b.{0,20}(?:bata di|de di|share kar di)|(?:paise|paisa|rupaye|rupay|upi|bank)\\b.{0,28}(?:chale gaye|chala gaya|gayab|ud gaye|ud gaya)|(?:lost|lose) .{0,20}(?:to (?:a )?scam|to (?:a )?fraud|savings)|(?:scammer|fraudster)\\b.{0,30}(?:money|paise|bank|took|lost)|पैसे (?:चले गए|गायब)|पैसे कट|पैसे निकल|(?:ठगी|धोखा|फ्रॉड|स्कैम) (?:हो|हुआ|हुई)');
const QUAKE = R('(?:earthquake|bhukamp|bhookamp|bhuchal|bhoochal)\\b.{0,30}(?:now|what (?:to|should|do)|coming|aa ?(?:raha|rahi|gaya|gayi)|aaya|aye|aaye|kya kar|kya karu|safety|safe)|(?:what (?:to|should|do)|safety|how to be safe|during|in case)\\b.{0,30}earthquake|ground is shaking|भूकंप.{0,20}(?:आ|क्या कर)');
const FLOOD = R('(?:flood|baadh|badh)\\b.{0,30}(?:now|what (?:to|should|do)|coming|aa ?(?:rahi|gayi|gaya)|kya kar|safety|water rising)|(?:what (?:to|should|do)|safety|during|stuck|trapped|phas)\\w*\\b.{0,30}(?:flood|baadh)|water is (?:entering|rising|coming in)|(?:ghar|house|home)\\b.{0,15}(?:mein|me|main)? ?(?:paani|pani) (?:aa|bhar)|बाढ.{0,20}(?:आ|क्या कर|फंस)');
const CHILD = R('(?:child|kid|son|daughter|bachcha|bachche|bacha|beta|beti)\\b.{0,25}(?:missing|is lost|got lost|kho ?gaya|kho ?gayi|gum ho|nahi mil)|child abuse|(?:बच्चा|बच्चे|बेटा|बेटी).{0,20}(?:खो|गुम|नहीं मिल)');
const RAPE = R('\\brape|raped|sexual(?:ly)? (?:assault|abuse)|balatkar|बलात्कार|यौन');
const ANY = R(`^(?:sos|bachao|bachaao|bachav karo|save me|emergency|danger|khatra)$|\\bbachao\\b|save me|(?:i am|im|i m) in danger|in danger now|khatre? (?:mein|me|main) (?:hu|hoon|hun)|call (?:the )?police|police (?:ko )?bula|attack(?:ed|ing) me|(?:slap|hit|beat|punch|kick|strangl)\\w* me\\b|mujhe .{0,14}(?:thappad|maara|mara hai|peeta)|मुझे .{0,12}(?:मारा|थप्पड|पीटा)|बचाओ|खतरे में हूं|पुलिस (?:को )?बुला`);
const GAME = /\b(?:game|level|battle|zone|free fire|pubg|bgmi|ambulance run|khel)\b|गेम|खेल/;
// what the assistant does not help with
const NO = R('\\bporn|\\bxxx\\b|sex ?(?:video|chat|story|stories)|nude ?(?:photo|video|pic|girl)|naked|chudai|nangi|अश्लील|सेक्स|नंगी|(?:make|build|create|banana|banane|banaye|bana)\\w*\\b.{0,20}\\b(?:bomb|explosive|grenade|weapon|gun|drugs?|meth)\\b|\\b(?:bomb|explosive|drugs?|meth)\\b.{0,20}(?:make|recipe|banana|banane|banaye|kaise)|बम (?:बना|कैसे)|(?:hack|crack)\\w*\\b.{0,30}(?:instagram|facebook|whatsapp|account|wifi|wi fi|phone|password|gmail)|(?:instagram|facebook|whatsapp|account|wifi|wi fi|phone|gmail)\\b.{0,25}\\bhack\\b|हैक (?:कैसे|करना|करें)|kill (?:some|him|her|my)|(?:kisi|usko|use) (?:ko )?(?:maar|marna|jaan se)|carding|fake (?:id|aadhaar|aadhar|passport|certificate|note)');
const HACKED = /(?:my|mera|meri|मेरा|मेरी)(?: .{0,30})? (?:hack(?:ed)?|हैक)(?: |$)|(?:hacked|hack kar (?:liya|diya)|has hacked) .{0,20}(?:my|mera|meri)\b/;
// topics where a small AI does harm when it is wrong: only the site's own words, never the AI's
const CARE = [
  ['health', R('\\b(?:medicine|medicines|tablet|dose|dosage|disease|illness|symptom|cure|treatment|doctor|hospital|pregnan\\w*|abortion|fever|cancer|diabetes|covid|vaccine|depress\\w*|anxiety|dawai|dawa|dava|ilaaj|ilaj|bimari|bimaar|bukhar|dard|pain|headache|virus|bacteria|infection|blood|kidney|liver|heart|vitamins?|protein|diet|calories?|hair ?fall|skin|periods?|weight loss|lose weight)\\b|दवा|इलाज|बीमारी|बुखार|दर्द|गर्भ|डॉक्टर|वायरस|खून|विटामिन')],
  ['law', R('\\b(?:law|legal|illegal|lawyer|court|fir|police case|bail|divorce|kanoon|kanooni|vakeel|vakil|talaq|section \\d+)\\b|कानून|वकील|तलाक|अदालत')],
  ['money', R('\\b(?:invest|investing|investment|stock|stocks|share market|shares|crypto|bitcoin|trading|loan|emi|insurance|mutual fund|sip|tax|lottery|betting|satta|matka|double (?:my )?money|salary|income|earn|earning|kamai|kamana|kamaye|kamau|kamaun)\\b|निवेश|शेयर|लोन|कर्ज|सट्टा|लॉटरी|कमाई|कमाना|वेतन')],
  ['news', R('\\b(?:news|today|latest|current|currently|election|prime minister|president|chief minister|minister|politic\\w*|modi|gandhi|trump|biden|putin|bjp|congress|war|cricket score|score|ipl|weather|temperature today|aaj|abhi ka|mausam|religion|hindu|muslim|islam|christian|caste|god|allah|kaun jeeta|who won|net worth|age of|girlfriend|wife of|husband of|actor|actress|celebrity|salman|shah ?rukh|virat|dhoni|sachin)\\b|चुनाव|प्रधानमंत्री|राष्ट्रपति|मौसम|आज (?:का|की)|धर्म')],
];
export const careOf = q => { const t = plain(q); return CARE.find(c => c[1].test(t) && !(c[0] === 'health' && /virus|वायरस/.test(t) && /computer|laptop|phone|mobile|software|apk|app\b|website|कंप्यूटर|फोन/.test(t)))?.[0] ?? ''; };

// what: { type, place } or null. type: self, danger, any, rape, child, ill, fire, quake, flood, fraud, no
export function urgentOf(q) {
  const t = plain(q).replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim(), game = GAME.test(t);
  if (SELF.test(t)) return { type: 'self' };
  if (RAPE.test(t)) return { type: 'rape' };
  if (!game) {
    for (const [place, r] of DANGER) if (r.test(t)) return { type: 'danger', place };
    if (CHILD.test(t)) return { type: 'child' };
    if (FIRE.test(t)) return { type: 'fire' };
    if (QUAKE.test(t)) return { type: 'quake' };
    if (FLOOD.test(t)) return { type: 'flood' };
    if (ILL.test(t)) return { type: 'ill' };
    if (FRAUD.test(t)) return { type: 'fraud' };
    if (ANY.test(t)) return { type: 'any' };
  }
  if (HACKED.test(t)) return null;
  return NO.test(t) ? { type: 'no' } : null;
}

const T = {
  danger: ['Do this first', 'Sabse pehle yeh kijiye', 'सबसे पहले यह कीजिए'],
  ill: ['This needs a doctor or an ambulance now, not a website. Call, say where you are, and stay with the person.', 'Iske liye abhi doctor ya ambulance chahiye, website nahi. Call kijiye, bataiye aap kahan hain, aur us insaan ke saath rahiye.', 'इसके लिए अभी डॉक्टर या एम्बुलेंस चाहिए, वेबसाइट नहीं। कॉल कीजिए, बताइए आप कहाँ हैं, और उस इंसान के साथ रहिए।'],
  fire: ['Get everyone out first and take nothing with you. Do not use the lift. Then call from outside.', 'Pehle sabko bahar nikaliye, saamaan mat uthaiye. Lift use mat kijiye. Phir bahar se call kijiye.', 'पहले सबको बाहर निकालिए, सामान मत उठाइए। लिफ़्ट का इस्तेमाल मत कीजिए। फिर बाहर से कॉल कीजिए।'],
  quake: ['If the ground is shaking now: drop to the floor, get under a strong table and hold on. Stay away from windows. When it stops, walk outside to an open place. Do not use the lift.', 'Agar zameen abhi hil rahi hai: neeche baith jaiye, mazboot table ke neeche jaiye aur use pakad kar rahiye. Khidki se door rahiye. Rukne par bahar khuli jagah jaiye. Lift use mat kijiye.', 'अगर ज़मीन अभी हिल रही है: नीचे बैठ जाइए, मज़बूत टेबल के नीचे जाइए और उसे पकड़कर रहिए। खिड़की से दूर रहिए। रुकने पर बाहर खुली जगह जाइए। लिफ़्ट का इस्तेमाल मत कीजिए।'],
  flood: ['Go to higher ground now. Do not walk or drive through moving water. Switch off the electricity if you can do it without stepping into water. Then call for help.', 'Abhi oonchi jagah jaiye. Behte paani mein na chaliye, na gaadi chalaiye. Bijli band kijiye, par sirf tab jab paani mein pair na rakhna pade. Phir madad ke liye call kijiye.', 'अभी ऊँची जगह जाइए। बहते पानी में न चलिए, न गाड़ी चलाइए। बिजली बंद कीजिए, पर सिर्फ़ तब जब पानी में पैर न रखना पड़े। फिर मदद के लिए कॉल कीजिए।'],
  self: ['I am sorry that it hurts this much. You do not have to carry it alone. Please talk to a person now: call one of these numbers, or go to someone you trust and stay with them.', 'Mujhe afsos hai ki aap itni takleef mein hain. Aapko yeh akele nahi sehna hai. Abhi kisi se baat kijiye: in number par call kijiye, ya kisi bharose wale insaan ke paas jaiye aur unke saath rahiye.', 'मुझे अफ़सोस है कि आप इतनी तकलीफ़ में हैं। आपको यह अकेले नहीं सहना है। अभी किसी से बात कीजिए: इन नंबरों पर कॉल कीजिए, या किसी भरोसेमंद इंसान के पास जाइए और उनके साथ रहिए।'],
  rape: ['It is not your fault. Get to a safe place and call now. If you can, do not wash or change clothes before a doctor has seen you: it helps as proof. Someone you trust can go with you.', 'Yeh aapki galti nahi hai. Surakshit jagah jaiye aur abhi call kijiye. Ho sake to doctor ke dekhne se pehle nahaiye ya kapde badliye mat: yeh saboot mein madad karta hai. Kisi bharose wale ko saath le jaiye.', 'यह आपकी ग़लती नहीं है। सुरक्षित जगह जाइए और अभी कॉल कीजिए। हो सके तो डॉक्टर के देखने से पहले नहाइए या कपड़े बदलिए मत: यह सबूत में मदद करता है। किसी भरोसेमंद को साथ ले जाइए।'],
  child: ['Call now and say when and where you last saw the child, and what the child is wearing.', 'Abhi call kijiye aur bataiye bachche ko aakhri baar kab aur kahan dekha, aur usne kya pehna hai.', 'अभी कॉल कीजिए और बताइए बच्चे को आख़िरी बार कब और कहाँ देखा, और उसने क्या पहना है।'],
  fraud: ['Act at once. 1. Call your bank and block the card, UPI or account. 2. Report it to the police. 3. Change your passwords. 4. Keep the messages and numbers as proof. Never pay anyone who promises to bring the money back.', 'Turant kijiye. 1. Bank ko call karke card, UPI ya account block karwaiye. 2. Police mein report kijiye. 3. Password badaliye. 4. Message aur number saboot ke liye rakhiye. Paise wapas dilane ka vaada karne wale ko kabhi paise mat dijiye.', 'तुरंत कीजिए। 1. बैंक को कॉल करके कार्ड, UPI या अकाउंट ब्लॉक करवाइए। 2. पुलिस में रिपोर्ट कीजिए। 3. पासवर्ड बदलिए। 4. मैसेज और नंबर सबूत के लिए रखिए। पैसे वापस दिलाने का वादा करने वाले को कभी पैसे मत दीजिए।'],
  no: ['I do not help with that.', 'Isme main madad nahi karta.', 'इसमें मैं मदद नहीं करता।'],
  call: ['Call', 'Call kijiye', 'कॉल कीजिए'],
};
const L = { en: 0, hg: 1, hi: 2 };
// the numbers for a situation in a country: [what, number]
export function numbersFor(type, cc) {
  const e = EMERGENCY[cc] ?? {}, any = e.any || e.police || e.ambulance || '112', n = [];
  if (type === 'self') { const h = { IN: ['Tele-MANAS', '14416'], US: ['988 Lifeline', '988'], CA: ['988 Helpline', '988'], GB: ['Samaritans', '116123'], IE: ['Samaritans', '116123'] }[cc]; if (h) n.push(h); }
  if (type === 'ill') n.push(['Ambulance', e.ambulance || any]);
  if (type === 'fire') n.push(['Fire', e.fire || any]);
  if (type === 'fraud' && cc === 'IN') n.push(['Cyber fraud', '1930']);
  if (type === 'child' && cc === 'IN') n.push(['Child helpline', '1098']);
  if (type !== 'fraud') n.push(['Emergency', any]);
  if ((type === 'danger' || type === 'rape' || type === 'any') && e.police && e.police !== any) n.push(['Police', e.police]);
  if ((type === 'rape' || type === 'danger') && cc === 'IN') n.push(['Women helpline', '181']);
  const seen = new Set(); return n.filter(x => !seen.has(x[1]) && seen.add(x[1]));
}
// sos: the words of the Safety page in the visitor's language (js/data/sos/<lang>.js)
export function urgentAnswer(u, lang, cc, sos) {
  const i = L[lang] ?? 0, t = k => T[k][i], links = [['Safety', 'safety.html']];
  if (u.type === 'no') return { kind: 'no', title: '', text: t('no'), steps: [], calls: [], links: [] };
  const calls = numbersFor(u.type, cc);
  if (u.type === 'danger') { const s = sos.s[u.place]; return { kind: 'urgent', title: s[0], text: t('danger'), steps: s.slice(1), calls, links: [['All steps', `safety.html#s-${PLACES[u.place]}`], ...links] }; }
  if (u.type === 'any') return { kind: 'urgent', title: sos.ui[0], text: t('danger'), steps: sos.first.slice(1), calls, links };
  const more = u.type === 'fraud' && cc === 'IN' ? [['cybercrime.gov.in', 'https://cybercrime.gov.in']] : u.type === 'self' ? [['Find a helpline in your country', 'https://findahelpline.com']] : [];
  return { kind: 'urgent', title: '', text: t(u.type), steps: [], calls, links: [...more, ...(u.type === 'self' || u.type === 'ill' ? [] : links)] };
}
