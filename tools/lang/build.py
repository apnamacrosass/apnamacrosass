#!/usr/bin/env python3
"""Makes data/lang/*.json for english.html and japanese.html from the lesson texts in this folder (en-*.txt, ja-*.txt).

  python3 tools/lang/build.py            writes the files; a part that is still missing is left out and reported
  python3 tools/lang/build.py --words    also prints every Roman Hindi word once: read the list, put corrections into SPELLED or LOANS below
  python3 tools/lang/build.py --quiz     also prints every gap question with its wrong answers, to read through

What it adds to the texts: Hinglish (Hindi in Roman letters) from the Devanagari, romaji from the readings in [ ],
the syllables that a learner types, and wrong answers for the quiz that do not fit the sentence.
"""
import json, pathlib, re, sys, unicodedata

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parent.parent / 'data/lang'
ONE_FILE = 150_000  # bytes; above that every unit gets a file of its own

# ====================================================== Hindi in Roman letters, the way young people write it

CONSONANT = dict(zip('ॼ क ख ग घ ङ च छ ज झ ञ ट ठ ड ढ ण त थ द ध न प फ ब भ म य र ल ळ व श ष स ह'.split(),
                     'gy k kh g gh n ch chh j jh n t th d dh n t th d dh n p ph b bh m y r l l v sh sh s h'.split()))
WITH_DOT = {'क': 'q', 'ख': 'kh', 'ग': 'g', 'ज': 'z', 'झ': 'zh', 'ड': 'd', 'ढ': 'dh', 'फ': 'f', 'य': 'y'}
VOWEL = dict(zip('अ आ इ ई उ ऊ ऋ ए ऐ ओ औ ऑ ऍ'.split(), 'a A i I u U ri e ai o au o e'.split()))  # capitals: long vowels, spelled later
SIGN = dict(zip('ा ि ी ु ू ृ े ै ो ौ ॉ ॅ'.split(), 'A i I u U ri e ai o au o e'.split()))
DOT, STOP, NASAL = '\u093c', '\u094d', 'ंँ'

# Words that people spell differently from the rules. A word stands for its forms too: पूछ also gives poocho, poochna, poochiye.
SPELLED = dict(x.split() for x in '''
यह yeh/वह woh/वो woh/ये ye/वे ve/मैं main/में mein/नहीं nahi/हम hum/हमें humein/हमको humko/हमने humne/हमसे humse/हमने humne/हमीं humin/हूँ hoon/हूं hoon/हाँ haan/हां haan/माँ maa/मां maa/क्यों kyun/क्यूँ kyun
क्योंकि kyunki/दोनों dono/तो toh/इस iss/उस uss/चाय chai/छह chhe/छः chhe/छे chhe/गाँव gaon/गांव gaon/गाँवों gaonon/पाँव paon/मुँह munh/मुंह munh/कुछ kuch/पूछ pooch/पहन pehen/पहना pehna/पहनी pehni/पहने pehne/बहन behen/बहनें behnein
बहनों behno/ठहर thehr/चाह chah/चाहे chahe/चाहिए chahiye/चाहिये chahiye/शहर shehar/ज़हर zehar/महँगा mehnga/महँगी mehngi/महँगे mehnge/महंगा mehnga/महंगी mehngi/महंगे mehnge/आवाज़ aawaaz/आवाज़ें aawaazein/जवाब jawaab/सवाल sawaal
सवार sawaar/सवारी sawari/हवा hawa/हवाई hawai/दवा dawa/दवाई dawai/दवाइयाँ dawaiyan/दवाएँ dawayein/वापस wapas/वापसी wapsi/बाहर bahar/साहब sahab/ज़रूर zaroor/ज़रूरत zaroorat/ज़रूरी zaroori/ज़रूरतें zarooratein/दूर dur/दूरी duri
दीदी didi/बीवी biwi/दादी dadi/नानी nani/चाची chachi/मामी mami/भाभी bhabhi/नाना nana/माता mata/मौसी mausi/चावल chawal/कई kai/भाई bhai/भाइयों bhaiyon/कोई koi/रुपये rupaye/रुपए rupaye/रुपया rupaya/रुपयों rupayon/ख़त्म khatam/खत्म khatam/हुक्म hukum
उम्र umar/गर्म garam/नर्म naram/शर्म sharam/क़िस्म kism/किस्म kism/जन्म janam/थीं thi/कीजिए kijiye/कीजिये kijiye/कीजिएगा kijiyega/दीजिए dijiye/दीजिये dijiye/दीजिएगा dijiyega/लीजिए lijiye/लीजिये lijiye/लीजिएगा lijiyega/पीजिए pijiye/हुआ hua/हुए hue
हुई hui/हुईं hui/बाद baad/जनवरी January/फ़रवरी February/मार्च March/अप्रैल April/मई May/जून June/जुलाई July/अगस्त August/सितंबर September/अक्टूबर October/अक्तूबर October/नवंबर November/दिसंबर December
सोमवार Somvaar/मंगलवार Mangalvaar/बुधवार Budhvaar/गुरुवार Guruvaar/शुक्रवार Shukravaar/शनिवार Shanivaar/रविवार Ravivaar/इतवार Itvaar/वाक्य vaakya/वर्ष varsh/वर्मा Verma/वीर veer/वक्त waqt/वक़्त waqt/वज़न wazan/वजन wazan/क़ीमत keemat/क़ानून kanoon
क़रीब kareeb/क़दम kadam/क़लम kalam/क़िताब kitaab/क़र्ज़ karz/सही sahi/कभी kabhi/अभी abhi/सभी sabhi/तभी tabhi/जभी jabhi/स्त्री stri/कल kal/परसों parson/नरसों narson/ज़िम्मेदारी zimmedari/ज़िम्मेदार zimmedaar/ईमानदारी imaandari/ईमानदार imaandaar
तबीयत tabiyat/तबियत tabiyat/मेहरबानी meharbani/कृपया kripya/कृपा kripa/स्वास्थ्य swasthya/स्वागत swagat/स्वाद swaad/खाना khana/खाने khane/खाता khata/खाते khate/खाती khati/दफ़्तर daftar/नमस्ते namaste/नमस्कार namaskar/धन्यवाद dhanyavaad/शाबाश shabash/जी ji/पाँचवाँ paanchva/पाँचवीं paanchvi/जहाँ jahan/कहानी kahani/पानी paani
सरकार sarkar/सरकारी sarkari/बारे baare/चाकू chaaku/नाख़ून naakhoon/सेवा seva/परिवार parivaar/व्यवहार vyavhaar/त्योहार tyohaar/दिवाली Diwali/दीवाली Diwali/होली Holi/ईद Eid/गुप्ता Gupta/खान Khan/ख़ान Khan/मेहनत mehnat/तनख़्वाह tankhwah/तनख्वाह tankhwah
पढ़ाई padhai/लिखाई likhai/सफ़ाई safai/सफाई safai/लड़ाई ladai/मिठाई mithai/चढ़ाई chadhai/ऊँचाई oonchai/गहराई gehrai/सिलाई silai/कमाई kamai/कढ़ाई kadhai/गहरा gehra/गहरी gehri/गहरे gehre/ठहरा thehra/ठहरी thehri/ठहरे thehre/लहर lehar/नहर nehar
उससे usse/इससे isse/इन्होंने inhone/उन्होंने unhone/इन्हें inhein/उन्हें unhein/तुम्हें tumhein/जिन्हें jinhein/किन्हें kinhein/तुम्हारा tumhara/तुम्हारी tumhari/तुम्हारे tumhare/मुश्किल mushkil/बिल्कुल bilkul/बिलकुल bilkul/दुबारा dobara/दोबारा dobara
ग़लत galat/ग़लती galti/ग़लतियाँ galtiyan/ग़ुस्सा gussa/ख़ुश khush/ख़ुशी khushi/ख़राब kharaab/ख़बर khabar/ख़ुद khud/ख़ास khaas/ख़ाली khaali/ख़रीद khareed/खरीद khareed/ख़र्च kharch/ख़त khat/ख़तरा khatra/ख़तरनाक khatarnaak/आख़िर aakhir/आख़िरी aakhiri
जनाब janab/बेवकूफ़ bewakoof/मज़बूत mazboot/मौक़ा mauka/मौका mauka/ताक़त taakat/ताकत taakat/लायक़ laayak/लायक laayak/इज़्ज़त izzat/हफ़्ता hafta/हफ़्ते hafte/हफ़्तों hafton/हफ्ता hafta/हफ्ते hafte/आना aana/आने aane/आनी aani/आता aata/आते aate/आती aati
महसूस mehsoos/बहुत bahut/पहुँच pahunch/पहुंच pahunch/पहुँचा pahuncha/जैकब Jacob/इतिहास itihaas/समाचार samachar/विदेश videsh/विदेशी videshi/विमान vimaan/विचार vichaar/विश्वास vishwas/विषय vishay/व्यक्ति vyakti/व्यायाम vyayaam/वरना warna/वहम vaham
दरअसल darasal/फिर phir/फल phal/फूल phool/फूलों phoolon/फँस phans/फट phat/फेंक phenk/फैल phail/फिसल phisal/फुर्सत fursat/फ़ुर्सत fursat/सफ़र safar/सफर safar/सफल safal/सफलता safalta/काफी kaafi/माफ maaf/माफी maafi/माफ़ी maafi/बर्फ barf/साफ saaf/सिर्फ sirf/तरफ taraf
शिकायत shikayat/हैरान hairaan/परेशान pareshan/परेशानी pareshani/पसंद pasand/सुंदर sundar/दौरान dauraan/साइन sign/दाल daal/बोनस bonus/सास saas/ससुर sasur/राय raay/पड़ोसी padosi/पड़ोसन padosan/जगहें jagahein/बजह wajah/वजह wajah/जगहों jagahon
अनुभव anubhav/सुझाव sujhaav/बदलाव badlaav/चुनाव chunaav/बर्ताव bartaav/नाव naav/भाव bhaav/घाव ghaav/नव nav/ध्यान dhyaan/ज्ञान gyaan/विज्ञान vigyaan/आज्ञा aagya/कक्षा kaksha/परीक्षा pariksha/शिक्षा shiksha/शिक्षक shikshak/रक्षा raksha/सुरक्षा suraksha/सुरक्षित surakshit
संख्या sankhya/मुख्य mukhya/मित्र mitra/यात्रा yatra/यात्री yatri/मात्रा matra/रात्रि ratri/पुत्र putra/क्षमा kshama/लक्ष्य lakshya/प्रश्न prashn/उत्तर uttar/दक्षिण dakshin/पूर्व purv/पश्चिम pashchim/नियम niyam/समय samay/विनम्र vinamra/शायद shayad/साल saal/सालों saalon
कपड़ा kapda/कपड़े kapde/कपड़ों kapdon/क़तार qataar/कतार qataar/मकान makaan/घंटा ghanta/घंटे ghante/घंटों ghanton/मिनटों minton/सड़क sadak/सड़कें sadkein/इमारत imaarat/नाराज़ naaraaz/नाराज naaraaz/नाम naam/नामों naamon/बाल baal/हाल haal/आमने-सामने aamne-saamne
आइए aaiye/आइये aaiye/जाइए jaiye/जाइये jaiye/लाइए laiye/खाइए khaiye/बुलाइए bulaiye/आओ aao/आऊँ aaun/आऊँगा aaunga/आऊँगी aaungi/आएँ aayein/आएँगे aayenge/आएगा aayega/आएगी aayegi/जाएँ jaayein/जाएँगे jayenge/हों hon/होंगे honge/होंगी hongi/होऊँगा hounga
दें dein/दे de/दो do/दूँ doon/दूँगा doonga/दूँगी doongi/देंगे denge/लें lein/लूँ loon/लूँगा loonga/लूँगी loongi/लेंगे lenge/करूँ karun/करूँगा karunga/करूँगी karungi/बैठूँ baithun/सकूँ sakun/सकूँगा sakunga/सकूँगी sakungi/मिलूँगा milunga/मिलूँगी milungi
गईं gayi/कीं ki/होतीं hoti/आईं aayi/बेहतर behtar/समोसा samosa/समोसे samose/टंकी tanki/गर्मी garmi/गर्मियाँ garmiyan/गर्मियों garmiyon/इसी isi/उसी usi/उसे usey/इसे isey/किसे kise/जिसे jise/उसने usne/इसने isne/किसने kisne/जिसने jisne
ज़िंदगी zindagi/जन्मदिन janamdin/मज़दूर mazdoor/मज़दूरी mazdoori/सब्र sabr/टहल tehel/वाले wale/वाली wali/वाला wala/वालों walon/वैसे waise/वैसा waisa/वैसी waisi/प्रिय priya/बारहवीं barahvi/दसवीं dasvi/पाना paana/ताला taala/ताले taale/जापानी Japani/नाना nana/शहद shehad/सेहत sehat
'''.replace('\n', '/').split('/') if x.strip())

# English words inside the Hindi, and names. Their Hindi plural (-ें, -ों) becomes an English -s.
LOANS = dict(x.rsplit(' ', 1) for x in '''
हेलो hello/हैलो hello/बाय bye/गुड good/मॉर्निंग morning/ईवनिंग evening/इवनिंग evening/नाइट night/आफ्टरनून afternoon/आफ़्टरनून afternoon/स्पेलिंग spelling/सरनेम surname/इलेक्ट्रीशियन electrician/इलेक्ट्रिशियन electrician/लेट late/कुक cook/स्कूल school/स्कूली school/ऑफ़िस office/ऑफिस office
इंटरव्यू interview/स्टेशन station/बैग bag/अकाउंटेंट accountant/अकाउंट account/टॉयलेट toilet/ट्रेन train/फ़ोन phone/फोन phone/नंबर number/नम्बर number/टिकट ticket/पेन pen/शिफ़्ट shift/शिफ्ट shift/बैंक bank/क्लास class/फ़्री free/फ्री free/प्लीज़ please/प्लीज please/सॉरी sorry
थैंक thank/थैंक्यू thank-you/यू you/मैडम madam/मैम ma'am/सर sir/सीट seat/मोबाइल mobile/इंग्लिश English/अंग्रेज़ी angrezi/हिंदी Hindi/हिन्दी Hindi/रेलवे railway/कॉलेज college/ट्रक truck/न्यूज़ news/मीट meat/सिगरेट cigarette/टीवी TV/एयरपोर्ट airport/फ़ोटो photo/फोटो photo/लाइसेंस licence
चार्जर charger/चार्ज charge/डॉक्यूमेंट document/कोर्स course/मशीन machine/कैमरा camera/कैमरे camera/लाइन line/ट्रैक्टर tractor/ऑनलाइन online/ऑफ़लाइन offline/पेमेंट payment/मेन main/मार्केट market/सिग्नल signal/पोस्ट post/ऑटो auto/प्लेटफ़ॉर्म platform/प्लेटफॉर्म platform/सिटी city/हॉस्पिटल hospital
मीटर meter/गेट gate/रेट rate/शर्ट shirt/साइज़ size/साइज size/रेस्टोरेंट restaurant/रेस्तराँ restaurant/टेबल table/मेन्यू menu/मेनू menu/ऑर्डर order/बिल bill/होटल hotel/बुकिंग booking/बुक book/पासपोर्ट passport/वाई Wi/फ़ाई Fi/फाई Fi/पासवर्ड password/एसी AC/चेक check/आउट out/इन in/डॉक्टर doctor
एलर्जी allergy/कार्ड card/स्कैन scan/कोड code/पिन PIN/क्लिनिक clinic/पार्सल parcel/किलो kilo/ट्रैकिंग tracking/टीचर teacher/स्टूडेंट student/मैनेजर manager/बॉस boss/जॉब job/सैलरी salary/टीम team/मीटिंग meeting/प्रोजेक्ट project/रिपोर्ट report/ईमेल email/ई-मेल email/मेल mail/मैसेज message/मेसेज message
लिंक link/फ़ाइल file/फाइल file/फ़ोल्डर folder/फ़ॉर्म form/फॉर्म form/साइन sign/ट्रेनिंग training/ट्रेनर trainer/कंपनी company/कम्पनी company/कंपनियाँ companies/कंपनियों companies/फ़ैक्ट्री factory/फैक्ट्री factory/फ़ैक्टरी factory/वर्कशॉप workshop/वर्कर worker/सुपरवाइज़र supervisor/हेलमेट helmet/ग्लव्स gloves/सेफ़्टी safety
कंप्यूटर computer/कम्प्यूटर computer/लैपटॉप laptop/इंटरनेट internet/वेबसाइट website/ऐप app/एप app/स्क्रीन screen/बटन button/बैटरी battery/कीबोर्ड keyboard/माउस mouse/प्रिंटर printer/प्रिंट print/डाउनलोड download/अपलोड upload/अपडेट update/इंस्टॉल install/सॉफ़्टवेयर software/डेटा data/नेटवर्क network/वीडियो video/ऑडियो audio
कॉल call/कॉलेज college/मिस्ड missed/रिचार्ज recharge/सिम SIM/मिनट minute/सेकंड second/घड़ी ghadi/कॉफ़ी coffee/कॉफी coffee/जूस juice/सूप soup/केक cake/बिस्किट biscuit/चॉकलेट chocolate/पिज़्ज़ा pizza/बर्गर burger/सैंडविच sandwich/प्लेट plate/कप cup/ग्लास glass/गिलास glass/बोतल bottle/किचन kitchen/फ्रिज fridge/फ़्रिज fridge/ओवन oven
टैक्सी taxi/कार car/बाइक bike/साइकिल cycle/स्कूटर scooter/मेट्रो metro/फ़्लाइट flight/फ्लाइट flight/वीज़ा visa/वीजा visa/एजेंट agent/एंबेसी embassy/एम्बेसी embassy/इमिग्रेशन immigration/टर्मिनल terminal/कस्टम customs/लगेज luggage/बोर्डिंग boarding/पास paas/ड्राइवर driver/ड्राइव drive/ड्राइविंग driving/पार्किंग parking/पार्क park/पेट्रोल petrol/टायर tyre/ब्रेक brake/हॉर्न horn
नर्स nurse/एंबुलेंस ambulance/एम्बुलेंस ambulance/टेस्ट test/रिज़ल्ट result/ऑपरेशन operation/इंजेक्शन injection/टैबलेट tablet/ब्लड blood/प्रेशर pressure/शुगर sugar/पुलिस police/फ़ायर fire/इमरजेंसी emergency/लिफ़्ट lift/लिफ्ट lift/फ़्लोर floor/फ्लोर floor/रूम room/बाथरूम bathroom/बेड bed/चाबी chaabi/लाइट light/फ़ैन fan/फैन fan
प्लंबर plumber/वेल्डर welder/मैकेनिक mechanic/इंजीनियर engineer/इंजीनियरिंग engineering/टेक्नीशियन technician/ऑपरेटर operator/गार्ड guard/क्लर्क clerk/सेल्समैन salesman/मार्केटिंग marketing/डिज़ाइन design/डिज़ाइनर designer/प्रोग्रामर programmer/डेवलपर developer/बिज़नेस business/बिजनेस business/कस्टमर customer/क्लाइंट client/सर्विस service
सीवी CV/रिज़्यूमे resume/रेज़्यूमे resume/स्किल skill/सर्टिफ़िकेट certificate/सर्टिफिकेट certificate/डिग्री degree/डिप्लोमा diploma/यूनिवर्सिटी university/एग्ज़ाम exam/नोट्स notes/नोट note/होमवर्क homework/लेक्चर lecture/प्रोफ़ेसर professor/लाइब्रेरी library/पेपर paper/पेंसिल pencil/नोटबुक notebook/ओवरटाइम overtime/नोटिस notice/कॉन्ट्रैक्ट contract
एटीएम ATM/यूपीआई UPI/ओटीपी OTP/लोन loan/इंश्योरेंस insurance/टैक्स tax/कैश cash/डेबिट debit/क्रेडिट credit/रिफ़ंड refund/डिस्काउंट discount/सेल sale/ऑफ़र offer/पैक pack/पैकेट packet/मॉल mall/शॉपिंग shopping/जींस jeans/टी-शर्ट T-shirt/जैकेट jacket/ड्रेस dress/सूट suit/यूनिफ़ॉर्म uniform/शूज़ shoes
क्रिकेट cricket/फ़ुटबॉल football/फुटबॉल football/मैच match/गेम game/फ़िल्म film/फिल्म film/मूवी movie/म्यूज़िक music/पार्टी party/बर्थडे birthday/गिफ़्ट gift/हैप्पी happy/वीकेंड weekend/टूर tour/ट्रिप trip/प्लान plan/मम्मी mummy/पापा papa/अंकल uncle/आंटी aunty/बेबी baby/कज़न cousin/रिलैक्स relax/टेंशन tension
गैस gas/पाइप pipe/टूल tool/मोटर motor/वायर wire/स्विच switch/प्लग plug/पंप pump/बॉक्स box/ट्रॉली trolley/क्रेन crane/सिलेंडर cylinder/केबल cable/बोल्ट bolt/नट nut/ड्रिल drill/हैमर hammer/पेंट paint/सीमेंट cement/प्लास्टिक plastic/मेटल metal/रोबोट robot/सोलर solar/पावर power/करंट current/वोल्टेज voltage/हीटर heater/कूलर cooler
रिसेप्शन reception/मैसेजिंग messaging/ग्रुप group/स्टाफ़ staff/स्टाफ staff/चैट chat/व्हाट्सऐप WhatsApp/वॉट्सऐप WhatsApp/व्हाट्सएप WhatsApp/फ़ेसबुक Facebook/गूगल Google/यूट्यूब YouTube/स्टोर store/स्टॉप stop/स्टैंड stand/स्टूल stool/स्लिप slip/स्पीड speed/स्टार्ट start/एरिया area/ब्लॉक block/ब्रिज bridge/टोकन token/काउंटर counter/ब्रांच branch
नॉर्मल normal/स्पेशल special/परफ़ेक्ट perfect/सिंपल simple/ओके okay/ठीक theek/वेलकम welcome/सीनियर senior/जूनियर junior/पार्ट part/फ़ुल full/फुल full/टाइम time/टाइमिंग timing/शेड्यूल schedule/कैलेंडर calendar/डेडलाइन deadline/कैंसिल cancel/कन्फ़र्म confirm/फ़िक्स fix/पार्टनर partner/मेंबर member/सपोर्ट support/हेल्प help/हेल्पर helper
प्रॉब्लम problem/आइडिया idea/फ़ीडबैक feedback/प्रमोशन promotion/लीव leave/हाफ़ half/डबल double/सिंगल single/ब्रेकफ़ास्ट breakfast/लंच lunch/डिनर dinner/टिफ़िन tiffin/वेज veg/नॉन non/पनीर paneer/मैगी Maggi/सब्ज़ी sabzi/वर्ब verb/नाउन noun/टेंस tense/ग्रामर grammar/सेंटेंस sentence/वर्ड word/प्रैक्टिस practice
फ़ीस fees/फीस fees/फ़्रेंड friend/फ़ैमिली family/स्वेटर sweater/बाल्टी baalti/टब tub/साबुन saabun/शैंपू shampoo/टॉवल towel/टॉर्च torch/स्टेप step/लेवल level/ज़ोन zone/क्वालिटी quality/मशीनरी machinery/वेयरहाउस warehouse/डिलीवरी delivery/डिलिवरी delivery/गोदाम godaam/स्टॉक stock/ट्रॉफ़ी trophy/मिस्टर Mr/मिसेज़ Mrs/मिस Miss
पूजा Pooja/जोसेफ़ Joseph/सुनीता Sunita/अनीता Anita/यादव Yadav/दीपक Deepak/राजू Raju/रवि Ravi/बिहार Bihar/राँची Ranchi/पटना Patna/मीरा Meera/राजस्थान Rajasthan/कविता Kavita/नेपाल Nepal/नासिक Nashik/फ़रहान Farhan/दुबई Dubai/जापान Japan/राकेश Rakesh/लक्ष्मी Lakshmi/अमित Amit/जयपुर Jaipur/कानपुर Kanpur/नेहा Neha/रमेश Ramesh/केरल Kerala
दिल्ली Delhi/शिमला Shimla/जर्मनी Germany/भारत Bharat/इंडिया India/मुंबई Mumbai/कोलकाता Kolkata/चेन्नई Chennai/बेंगलुरु Bengaluru/बैंगलोर Bangalore/हैदराबाद Hyderabad/पुणे Pune/लखनऊ Lucknow/आगरा Agra/गोवा Goa/पंजाब Punjab/गुजरात Gujarat/सूरत Surat/इंदौर Indore/भोपाल Bhopal/वाराणसी Varanasi/बनारस Banaras/नागपुर Nagpur/चंडीगढ़ Chandigarh/गुड़गाँव Gurgaon/नोएडा Noida/महाराष्ट्र Maharashtra/कश्मीर Kashmir
कनाडा Canada/अमेरिका America/अमरीका America/इंग्लैंड England/लंदन London/यूके UK/ब्रिटेन Britain/ऑस्ट्रेलिया Australia/सिडनी Sydney/सिंगापुर Singapore/न्यूज़ीलैंड New-Zealand/इटली Italy/फ़्रांस France/स्पेन Spain/रूस Russia/चीन China/सऊदी Saudi/अरब Arab/क़तर Qatar/कतर Qatar/ओमान Oman/कुवैत Kuwait/आयरलैंड Ireland/पोलैंड Poland/यूरोप Europe/टोक्यो Tokyo/बर्लिन Berlin/टोरंटो Toronto/पेरिस Paris
राहुल Rahul/रोहित Rohit/सुनील Sunil/अनिल Anil/विकास Vikas/संजय Sanjay/अजय Ajay/विजय Vijay/मोहन Mohan/सोहन Sohan/राम Ram/श्याम Shyam/सीता Sita/गीता Geeta/रीना Reena/टीना Tina/प्रिया Priya/अंजलि Anjali/नीलम Neelam/किरण Kiran/सलमा Salma/आयशा Ayesha/इमरान Imran/अली Ali/अहमद Ahmed/फ़ातिमा Fatima/मारिया Maria/जॉन John/पीटर Peter/डेविड David/शर्मा Sharma/सिंह Singh/कुमार Kumar/पटेल Patel/मिश्रा Mishra/मनोज Manoj/सुरेश Suresh/महेश Mahesh/गणेश Ganesh/आरती Aarti/रेखा Rekha/नेहरू Nehru/गांधी Gandhi/गाँधी Gandhi/ज़ोया Zoya/सना Sana/अर्जुन Arjun/करण Karan/आदित्य Aditya/निशा Nisha/ऋतु Ritu/रितु Ritu
अप्लाई apply/अटैच attach/बल्ब bulb/ड्यूटी duty/एग्ज़िट exit/एक्सीडेंट accident/एनर्जी energy/फ़ेल fail/ग्रेजुएशन graduation/हॉल hall/कंस्ट्रक्शन construction/कॉमर्स commerce/कॉपी copy/मीना Meena/ओसाका Osaka/पर्स purse/पेनिसिलिन penicillin/प्रोबेशन probation/रेडियो radio
रोड road/साइट site/शेयर share/सिनेमा cinema/सेफ़ safe/जर्मन German/रिस्क risk/स्ट्रीट street/अपॉइंटमेंट appointment/बेकरी bakery/डिपॉज़िट deposit/फ़्लैट flat/फ़्रीज़र freezer/हीटिंग heating/किलोमीटर kilometre/कुमारी Kumari/लेटर letter/लिस्ट list/लीटर litre/मैथ्स maths/नर्वस nervous/पैकिंग packing/पीरियड period/प्लेन plane/पॉइंट point/सब्जेक्ट subject/सिस्टम system/ट्रैफ़िक traffic/वर्क work
'''.replace('\n', '/').split('/') if x.strip())
LOANS = {k: v.replace('New-', 'New ').replace('thank-', 'thank ') for k, v in LOANS.items()}

# Endings that may follow a word of the two lists
ENDING = dict(x.split() for x in '''ा a/े e/ी i/ो o/ों on/ें ein/ूँ un/ियाँ iyan/ियों iyon/िए iye/िये iye/िएगा iyega/ना na/ने ne/नी ni/ता ta/ते te/ती ti/तीं ti/कर kar/ूँगा unga/ूँगी ungi/ेगा ega/ेगी egi/ेंगे enge/ेंगी engi/ोगे oge/ोगी ogi/ाना ana/ाने ane/ाया aya/ाई ai/ाए aye/ाओ ao/ाता ata/ाते ate/ाती ati/वाना wana'''.split('/'))
PLURAL = {'ें', 'ों', 'एँ', 'ओं', 'ज़'}


def letters(word):
    """A Devanagari word as [consonant, vowel, nasal]; vowel '*' is the unwritten a, '' is none."""
    out, i = [], 0; word = word.replace('ज्ञ', 'ॼ')
    while i < len(word):
        ch = word[i]; i += 1
        if ch in VOWEL:
            out.append(['', VOWEL[ch], ''])
        elif ch in CONSONANT:
            dot = word[i:i + 1] == DOT; i += dot
            con = WITH_DOT.get(ch, CONSONANT[ch]) if dot else CONSONANT[ch]
            nxt = word[i:i + 1]
            if nxt == STOP: vowel = ''; i += 1
            elif nxt in SIGN and nxt: vowel = SIGN[nxt]; i += 1
            else: vowel = '*'
            out.append([con, vowel, ''])
        elif ch in NASAL and out: out[-1][2] = 'n'
        elif ch == 'ः' and out: out[-1][2] = 'h'
    return out


def silent(p):
    """Takes out the unwritten a where Hindi does not say it: samajhnA, not samajhanA."""
    n = len(p)
    if n > 1 and p[-1][1] == '*' and not p[-1][2]:
        cluster = p[-2][1] == ''
        p[-1][1] = 'a' if cluster and p[-1][0] in ('y', 'r', 'v') else ''
    for i in range(n - 2, 0, -1):
        if p[i][1] == '*' and not p[i][2] and p[i][0] and p[i - 1][1] and p[i + 1][1]:
            p[i][1] = ''; p[i].append('silent')
    for x in p:
        if x[1] == '*': x[1] = 'a'
    return p


def by_rule(word):
    p = silent(letters(word)); say = [i for i, x in enumerate(p) if x[1]]; many = len(say); out = ''
    for i, part in enumerate(p):
        con, vowel, nasal = part[:3]
        nth = say.index(i) if i in say else -1
        after = p[i + 1] if i + 1 < len(p) else None
        hiatus = after and not after[0]                      # a vowel follows directly
        before_silent = after is not None and len(after) > 3 # डालना daalna, निकालना nikaalna, but रास्ता rasta
        closed = bool(nasal) or (after is not None and after[0] and not after[1])
        last = nth == many - 1
        following = p[say[nth + 1]][1] if 0 <= nth < many - 1 else ''
        # व: w before a and o at the start and after a consonant, v elsewhere
        if con == 'v' and (vowel in ('a', 'A', 'o', 'au') if i == 0 else p[i - 1][1] == '' and p[i - 1][0] not in ('t', '') and vowel in ('A', 'a')): con = 'w'
        if vowel == 'A':
            if i == 0 and not con: v = 'aa'
            elif last: v = 'a' if after is None and (many > 1 or not nasal) else 'aa'
            elif hiatus: v = 'aa' if after[1] == 'e' and many == 2 else 'a'
            elif before_silent: v = 'aa'
            elif nth > 0: v = 'a'
            else: v = 'aa' if following not in ('A',) or (many == 2 and after[0] in ('t', 'n') and after[1] == 'A') else 'a'
        elif vowel == 'I': v = 'i' if after is None or hiatus else 'ee' if nth == 0 or last else 'i'
        elif vowel == 'U': v = 'u' if after is None or hiatus else 'oo' if nth == 0 or last else 'u'
        elif vowel == 'a' and i + 1 < len(p) and after[0] == 'h' and not after[1] and not after[2] and nth == 0: v = 'e'  # kehna, rehta, pehle
        else: v = vowel
        if not con and i and p[i - 1][1]:                    # two vowels meet: liye, aaye, gayi
            before = p[i - 1][1]
            if vowel == 'e' and before in ('i', 'I', 'A', 'a'): con = 'y'
            elif vowel == 'I' and before == 'a': con = 'y'
            elif vowel == 'I' and before == 'A' and i == 1 and not p[0][0]: con = 'y'
        out += con + v
        if nasal == 'h': out += 'h'
        elif nasal:
            out += 'in' if vowel == 'e' and after is None else 'm' if after and after[0][:1] in ('p', 'b', 'm') else 'n'
    return re.sub('chchh', 'chh', re.sub('chch(?!h)', 'cch', out))


def forms(word, table):
    """The longest beginning of the word that the table knows, with an ending that Hindi puts behind it."""
    if word in table: return table[word], ''
    for cut in range(len(word) - 1, 1, -1):
        if word[:cut] in table and word[cut:] in ENDING and not (table[word[:cut]][0].isupper() and word[cut:] not in PLURAL): return table[word[:cut]], word[cut:]
    return None


BAS = set('देख इतना इतनी इतने यही यह अभी कर करो कीजिए थोड़ा थोड़ी थोड़े एक ऐसे वही अब मैं आप और वही दो पूछ पाँच आ'.split())  # after these बस means "only", not a bus
used = {}  # Roman word → (Devanagari, how it was found): for --words


def roman_word(word, after='', english=()):
    word = unicodedata.normalize('NFC', word)
    if word == 'बस': out, how = ('bas' if after in BAS else 'bus'), 'context'
    elif (hit := forms(word, SPELLED)): out, how = hit[0] + ENDING.get(hit[1], ''), 'list'
    elif (hit := forms(word, LOANS)): out, how = hit[0] + ('s' if hit[1] in PLURAL else ENDING.get(hit[1], '')), 'list'
    else:
        out, how = by_rule(word), 'rule'
        twin = same_sound(out, english)
        if twin: out, how = twin, 'English word of the pair'
    used.setdefault(out, (word, how))
    return out


def bones(s):
    """Only the consonants of a word, so that hotal and hotel, tikat and tickets look alike."""
    s = s.lower().replace('ph', 'f').replace('sh', 's').replace('ch', 'k').replace('ck', 'k').replace('q', 'k').replace('x', 'ks').replace('z', 's').replace('w', 'v').replace('th', 't').replace('dh', 'd').replace('c', 'k')
    return re.sub(r'(.)\1+', r'\1', re.sub(r"[aeiouyh']", '', s))


def same_sound(out, english):
    """A Hindi word that is really an English word of the same sentence (or a name in it) takes the English spelling."""
    b = bones(out)
    if len(b) < 3: return None
    for e in english:
        if len(e) > 3 and e[0].lower() == out[0].lower():
            if bones(e) == b: return e
            if e.endswith('s') and bones(e[:-1]) == b: return e[:-1]
    return None


def roman(text, english=''):
    """A Hindi sentence in Roman letters. English parts stay as they are."""
    words = re.findall(r"[A-Za-z][A-Za-z']+", english)
    # words that start with a capital only because the sentence starts there
    words = [w if i or w in ('I',) else w.lower() if not re.search(rf'[a-z,] {re.escape(w)}\b', english) else w for i, w in enumerate(words)]
    parts = re.split(r'([\u0900-\u0963\u0970-\u097f]+)', unicodedata.normalize('NFC', text)); out = ''
    for i, part in enumerate(parts):
        if i % 2: out += roman_word(part, parts[i + 2] if i + 2 < len(parts) and parts[i + 1] == ' ' else '', words)
        else: out += part.replace('।', '.').replace('॥', '.')
    out = re.sub(r'\s+([.,?!])', r'\1', out)
    return re.sub(r'(^|[.?!]\s+)(["“]?)([a-z])', lambda m: m[1] + m[2] + m[3].upper(), out)


def mark_english(text):
    """Puts { } around the English inside a Hindi explanation, so that the page can show it differently."""
    out = re.sub(r"[A-Za-z][A-Za-z0-9'’]*(?:(?:[ ,.!?…-]|\.\.\.)+[A-Za-z][A-Za-z0-9'’]*)*[.!?](?=\s|$|\")|[A-Za-z][A-Za-z0-9'’]*(?:[ ,.!?…-]+[A-Za-z][A-Za-z0-9'’]*)*", lambda m: '{' + m[0] + '}', text)
    return out


# ====================================================== Japanese readings in Roman letters

ROWS = '''あ a い i う u え e お o か ka き ki く ku け ke こ ko さ sa し shi す su せ se そ so た ta ち chi つ tsu て te と to な na に ni ぬ nu ね ne の no
は ha ひ hi ふ fu へ he ほ ho ま ma み mi む mu め me も mo や ya ゆ yu よ yo ら ra り ri る ru れ re ろ ro わ wa を o ん n が ga ぎ gi ぐ gu げ ge ご go ざ za じ ji ず zu ぜ ze ぞ zo
だ da ぢ ji づ zu で de ど do ば ba び bi ぶ bu べ be ぼ bo ぱ pa ぴ pi ぷ pu ぺ pe ぽ po ゔ vu ゐ i ゑ e
きゃ kya きゅ kyu きょ kyo しゃ sha しゅ shu しょ sho ちゃ cha ちゅ chu ちょ cho にゃ nya にゅ nyu にょ nyo ひゃ hya ひゅ hyu ひょ hyo みゃ mya みゅ myu みょ myo りゃ rya りゅ ryu りょ ryo
ぎゃ gya ぎゅ gyu ぎょ gyo じゃ ja じゅ ju じょ jo ぢゃ ja ぢゅ ju ぢょ jo びゃ bya びゅ byu びょ byo ぴゃ pya ぴゅ pyu ぴょ pyo ふぁ fa ふぃ fi ふぇ fe ふぉ fo ふゅ fyu てぃ ti でぃ di でゅ dyu てゅ tyu とぅ tu どぅ du
うぃ wi うぇ we うぉ wo しぇ she じぇ je ちぇ che つぁ tsa つぃ tsi つぇ tse つぉ tso ゔぁ va ゔぃ vi ゔぇ ve ゔぉ vo いぇ ye くぁ kwa くぃ kwi くぇ kwe くぉ kwo ぐぁ gwa ぁ a ぃ i ぅ u ぇ e ぉ o ゃ ya ゅ yu ょ yo'''.split()
KANA = dict(zip(ROWS[::2], ROWS[1::2]))
MACRON = dict(zip('aiueo', 'āīūēō'))
PARTICLE = {'は': 'wa', 'へ': 'e', 'を': 'o'}
# は inside these words is the small word は; or two vowels belong to two different parts of the word
WHOLE = {'こんにちは': 'konnichiwa', 'こんばんは': 'konbanwa', 'では': 'dewa', 'それでは': 'soredewa', 'または': 'matawa', 'あるいは': 'aruiwa', 'には': 'niwa', 'とは': 'towa',
         'みずうみ': 'mizuumi', 'ばあい': 'baai', 'おもう': 'omou', 'さそう': 'sasou', 'ひろう': 'hirou', 'すう': 'suu', 'ぬう': 'nuu', 'くう': 'kuu', 'じょおう': 'joō', 'ぐあい': 'guai'}
NAMES = '日本 東京 大阪 京都 名古屋 北海道 沖縄 横浜 神戸 福岡 広島 奈良 新宿 渋谷 上野 成田 羽田 富士 田中 山田 鈴木 佐藤 高橋 渡辺 伊藤 小林 中村 加藤 山本 中国 韓国 インド アメリカ タイ ネパール ベトナム フィリピン インドネシア ミャンマー スリランカ バングラデシュ カナダ ドイツ フランス イギリス オーストラリア デリー ムンバイ ヒンディー ラビ アニタ アミット プリヤ スニタ ラフル アニル シャルマ ケララ プネー'.split()
KANJI = r'[\u3400-\u9fff々〆ヶ]'
PIECE = re.compile(rf'({KANJI}+)\[([^\]]+)\]|([^\[\]]+?)(?={KANJI}+\[|$)')
MARKS = {'。': '.', '、': ',', '？': '?', '！': '!', '「': '“', '」': '”', '『': '“', '』': '”', '（': '(', '）': ')', '～': '~', '・': ' '}
EDGE = '。、？！「」『』（）…・～?!.,()"'


def hira(s): return ''.join(chr(ord(c) - 0x60) if 'ァ' <= c <= 'ヶ' else c for c in s)


def split_units(kana):
    """がっこう → が っこ う : what is typed and heard as one beat. A small っ goes with the next letter, a small ゃ with the one before."""
    h, out, i = hira(kana), [], 0
    while i < len(h):
        j = i + 1
        while h[i:j].endswith('っ') and j < len(h): j += 1
        while j < len(h) and h[j] in 'ゃゅょぁぃぅぇぉ': j += 1
        out.append(kana[i:j]); i = j
    return out


def unit_sound(unit):
    h = hira(unit); double = h.startswith('っ'); h = h.lstrip('っ')
    if not h: return ''
    s = KANA.get(h) or (KANA.get(h[0], h[0]) + ''.join(KANA.get(c, c) for c in h[1:]))
    if double: s = ('t' if s.startswith('ch') else s[0]) + s
    return s


def pieces(token): return [(m[1] or m[3], m[2] or m[3]) for m in PIECE.finditer(token)]


def kana_of(token): return ''.join(r for _, r in pieces(token))


def hepburn(token):
    """Romaji of one word. The reading of a kanji and the letters behind it are read separately: 思[おも]う = omo + u."""
    core = token.strip(EDGE)
    if '・' in core: return '\u00a0'.join(hepburn(x) for x in core.split('・'))  # a fixed space: one Japanese word stays one word
    if core in PARTICLE: return PARTICLE[core]
    kana = kana_of(core)
    if core in WHOLE or kana in WHOLE and '[' not in core or kana in ('みずうみ', 'ばあい', 'ぐあい'): out = WHOLE[kana]
    else:
        out = ''
        for _, part in pieces(core):
            s = ''
            loan = bool(re.search('[ァ-ヶ]', part))
            for unit in split_units(part):
                h = hira(unit); sound = unit_sound(unit)
                if h == 'ー': s = s[:-1] + MACRON.get(s[-1], s[-1]) if s else out and '' ; continue
                if not loan and s and (h == 'う' and s[-1] in 'ou' or h == 'お' and s[-1] == 'o' or h == 'あ' and s[-1] == 'a' or h == 'え' and s[-1] == 'e'):
                    s = s[:-1] + MACRON[s[-1]]; continue
                if (s or out).endswith('N') and sound[:1] in 'aiueoy': s += "'"
                s += 'N' if h == 'ん' else sound
            out += s
        out = out.replace('N', 'n')
        name = next((n for n in NAMES if re.match(re.escape(n) + '(?![ァ-ヶー])', re.sub(r'\[[^\]]*\]', '', core))), None)  # タイ is a name, タイムカード is not
        if name: out = re.sub(r'(?<=[a-zāīūēō])san$', '-san', out[0].upper() + out[1:])
        elif core.endswith('さん') and pieces(core)[0][0] not in ('お', 'さん', 'みなさん') and re.search('[ァ-ヶ]', core): out = re.sub('san$', '-san', out)
    return out


def romaji(text):
    """A whole sentence with capital letter and full stop."""
    out = []
    for token in text.replace('*', '').split():
        pre = re.match(rf'[{re.escape(EDGE)}]*', token)[0]; post = re.search(rf'[{re.escape(EDGE)}]*$', token)[0] if token.strip(EDGE) else ''
        sound = hepburn(token) if token.strip(EDGE) else ''
        out.append(''.join(MARKS.get(c, c) for c in pre) + sound + ''.join(MARKS.get(c, c) for c in post))
    s = re.sub(r'\bka\.', 'ka?', ' '.join(out).replace(' …', ' …'))
    return re.sub(r'(^|[.?!]\s+)([“]?)([a-zāīūēō])', lambda m: m[1] + m[2] + m[3].upper(), s)


def typed(token):
    """The keys for one word, beats separated by dots: がっこう = ga.kko.u, コーヒー = ko.-.hi.-"""
    core = token.strip(EDGE)
    if core in PARTICLE: return PARTICLE[core]
    kana = kana_of(core); units = split_units(kana); out = []
    for i, u in enumerate(units):
        h = hira(u); s = '-' if h == 'ー' else unit_sound(u)
        if h == 'ん' and i + 1 < len(units) and unit_sound(units[i + 1])[:1] in tuple('aiueoy'): s = 'nn'
        out.append(s or '~')
    out = ['~' if x == '・' else x for x in out]  # filled in by itself
    if kana in ('こんにちは', 'こんばんは', 'では', 'それでは', 'または', 'あるいは', 'には', 'とは'): out[-1] = 'wa'
    return '.'.join(out)


# Words that device voices often read in another way: the voice gets the kana
SAY_KANA = set('明日 今日 昨日 一日 二日 十日 二十日 何 家 上手 下手 今朝 大人 一人 二人 七時 四時 九時 十分 日本 辛い 空いて 外 後 方 間 市場 人気 生 角 他 私'.split())


def for_voice(text):
    out = ''
    for token in text.replace('*', '').split():
        plain = re.sub(r'\[[^\]]*\]', '', token).strip(EDGE)
        out += kana_of(token) if plain in SAY_KANA else re.sub(r'\[[^\]]*\]', '', token)
    return out


# ====================================================== wrong answers for "fill the gap"

IRREGULAR = dict(x.split() for x in 'went go/came come/saw see/got get/bought buy/took take/gave give/made make/said say/told tell/ate eat/drank drink/slept sleep/left leave/lost lose/found find/met meet/paid pay/sent send/spoke speak/wrote write/ran run/broke break/forgot forget/felt feel/kept keep/knew know/thought think/taught teach/stood stand/sat sit/began begin/brought bring/sold sell/drove drive/fell fall/heard hear/understood understand/woke wake/won win/wore wear/became become/chose choose/did do'.split('/'))
SAME_AS_PAST = set('come run cut put hit cost become hurt let set shut read'.split())
SHORT = {"i'm": 'i am', "you're": 'you are', "he's": 'he is', "she's": 'she is', "it's": 'it is', "we're": 'we are', "they're": 'they are', "there's": 'there is', "what's": 'what is', "where's": 'where is', "who's": 'who is', "how's": 'how is', "that's": 'that is',
         "i'd": 'i would', "i'll": 'i will', "we'll": 'we will', "you'll": 'you will', "he'll": 'he will', "she'll": 'she will', "they'll": 'they will', "it'll": 'it will', "i've": 'i have', "we've": 'we have', "you've": 'you have', "they've": 'they have', "can't": 'can not', 'cannot': 'can not', "won't": 'will not', "let's": 'let us'}
SWAP = {'am': 'is are', 'is': 'are am', 'are': 'is am', 'was': 'were are', 'were': 'was is', "isn't": "aren't don't", "aren't": "isn't doesn't", "wasn't": "weren't don't", "weren't": "wasn't doesn't",
        "i'm": 'I/is I/are', "you're": 'you/is you/am', "he's": 'he/are he/am', "she's": 'she/are she/am', "it's": 'it/are it/am', "we're": 'we/is we/am', "they're": 'they/is they/am', "there's": 'there/are there/am', "that's": 'that/are that/am',
        "what's": 'what/are what/am', "where's": 'where/are where/am', "who's": 'who/are who/am', "how's": 'how/are how/am', "i'll": "I'm I've", "we'll": "we're we've", "you'll": "you're you've", "they'll": "they're they've", "he'll": "he's he/are", "she'll": "she's she/are",
        "i'd": "I'm I've", "won't": "isn't aren't", 'do': 'does is', 'does': 'do is', 'did': 'was is', "don't": "doesn't isn't", "doesn't": "don't isn't", "didn't": "wasn't isn't", 'have': 'has having', 'has': 'have having', "haven't": "hasn't isn't", "hasn't": "haven't isn't",
        'my': 'me I', 'your': 'you yours', 'his': 'he him', 'her': 'she hers', 'our': 'us we', 'their': 'they them', 'had': 'has having', 'used': 'use using', 'already': 'yet ago', 'yet': 'just ago', 'just': 'yet ago', 'mine': 'my me', 'i': 'me my', 'he': 'him his', 'she': 'her hers', 'we': 'us our', 'they': 'them their', 'me': 'I my', 'him': 'he his', 'us': 'we our', 'them': 'they their',
        'this': 'these those', 'that': 'those these', 'these': 'this that', 'those': 'that this', 'a': 'an are', 'an': 'a are', 'much': 'many', 'many': 'much', 'than': 'then from', 'from': 'to for', 'to': 'at of', 'with': 'of at', 'about': 'at since', 'of': 'at to', 'since': 'for from'}
MODAL = {'can', 'could', 'will', 'would', 'should', 'must', 'may', 'might', "can't", "couldn't", "shouldn't", "mustn't"}
NUMBER = r'(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|half|quarter|noon|midnight)'
WEEKDAY = r'(?:mon|tues|wednes|thurs|fri|satur|sun)days?'
IN_TIME = r'(?:january|february|march|april|may|june|july|august|september|october|november|december|spring|summer|autumn|winter|the (?:morning|evening|afternoon)|\d{4})'
ALIKE = [["i'd like", 'can i have', 'could i have', 'can we have', "i'll have", 'may i have', 'i want', 'i need', 'can i get', "i'll take"], ['hi', 'hello', 'good morning', 'good evening'], ['goodbye', 'bye', 'see you', 'good night'], ['excuse me', 'sorry', "i'm sorry", 'pardon'],
         ['could you', 'can you', 'would you', 'will you'], ['can i', 'may i', 'could i'], ['must', 'have to', 'has to', 'need to', 'should'], ['big', 'large'], ['start', 'begin'], ['in', 'on', 'at', 'to', 'by'], ['who', 'whose'], ['do you have', 'is there', 'have you got'], ['please stop', 'stop'], ['will', 'going to', "i'm going to"], ['some', 'any', 'a', 'the'], ['much', 'a lot of', 'many', 'lots of']]


def full(phrase): return ' '.join(SHORT.get(w, w) for w in phrase.lower().split()).replace("n't", ' not')


def verb_forms(base):
    s = base + ('es' if re.search(r'(?:s|sh|ch|x|o)$', base) else 's'); s = re.sub(r'([^aeiou])ys$', r'\1ies', s)
    ing = base[:-2] + 'ying' if base.endswith('ie') else base[:-1] + 'ing' if re.search(r'[^aeio]e$', base) else base + base[-1] + 'ing' if re.fullmatch(r'[^aeiou]*[aeiou][bdgmnpt]', base) else base + 'ing'
    return s, ing


def base_of(w):
    if w.endswith('ies'): return w[:-3] + 'y'
    if re.search(r'(?:ss|sh|ch|x|o)es$', w): return w[:-2]
    return w[:-1]


def wrong_forms(before, phrase, after):
    """Up to two versions of the marked words that are plainly wrong English in this place."""
    words, out = phrase.split(), []
    nxt = re.sub(r'[^\w\' ]', '', after.lower()).strip()
    prev = re.sub(r"[^\w']", '', before.split()[-1].lower()) if before.split() else ''
    for i, w in enumerate(words):
        low = w.lower().strip(',.?!'); rest = ' '.join(words[i + 1:]).lower() + (' ' if words[i + 1:] else '') + nxt; swaps = []
        if low in ('in', 'on', 'at') or low == 'for':
            if low == 'at' and re.match(NUMBER + r'\b|night', rest) or low == 'on' and re.match(WEEKDAY + r'\b', rest) or low == 'in' and re.match(IN_TIME + r'\b', rest): swaps = [x for x in ('in', 'on', 'at') if x != low]
            elif low == 'for' and re.match(NUMBER + r'\b|a long|many|years|hours', rest) and re.search(r"\b(?:have|has|been|'ve)\b", before): swaps = ['since', 'from']
            else: swaps = ['of', 'at'] if low == 'for' and 'looking' not in phrase else ['of', 'to']
        elif low == 'that' and not re.match(r'(?:is|was)\b', rest) and (i or not before): continue          # "said that he", "repeat that": those would not be wrong
        elif low in ('some', 'any'):                         # any in a plain statement, many with something you cannot count, much with a plural
            thing = rest.split()[0] if rest.split() else ''; plural = thing.endswith('s') and thing != 'news'
            swaps = ['any', 'much' if plural else 'many'] if low == 'some' else ['a', 'much'] if plural else ['many', 'these']
        elif low == 'the': swaps = ['a' if rest[:1] in 'aeiou' else 'an', 'at']
        elif low in MODAL: verb = re.sub(r'^(?:i|you|he|she|it|we|they|not)\s+', '', rest).split(' ')[0]; swaps = (["isn't", "aren't"] if low.endswith("n't") else ['is', 'are' if verb in SAME_AS_PAST else 'has'])
        elif low in SWAP: swaps = SWAP[low].split()
        elif len(words) <= 2 and i == 0 and low.isalpha() and before:
            plural = prev in ('i', 'you', 'we', 'they') or prev.endswith('s') and prev not in ('is', 'was', 'this', 'his'); be = prev in ('am', 'is', 'are', "i'm", "he's", "she's", "it's", "we're", "they're", "you're", 'was', 'were')
            if be: swaps = []
            elif re.search(r"\b(?:let me|(?:can|could|shall|should|will|would) (?:i|you|we)|help you|to|please|don't|didn't|doesn't) $", before.lower()) and low not in SWAP: swaps = list(verb_forms(low))
            elif low in IRREGULAR: s, ing = verb_forms(IRREGULAR[low]); swaps = [ing, s if plural else IRREGULAR[low]]
            elif low.endswith('ed') and len(low) > 4 and prev: swaps = []
            elif plural and prev in ('i', 'you', 'we', 'they') and not low.endswith(('ly', 'ing')) and low not in ('not', 'just', 'also', 'always', 'never', 'often', 'usually', 'sometimes', 'both', 'all', 'really', 'still', 'already'): swaps = list(verb_forms(low))
            elif prev and low.endswith('s') and not low.endswith('ss') and before.split()[-1][0].isalpha() and len(before.split()) <= 3 and prev not in ('the', 'a', 'an', 'my', 'your', 'his', 'her', 'our', 'their', 'to', 'of', 'in', 'is', 'are') and nxt: b = base_of(low); swaps = [b, verb_forms(b)[1]]
        for s in swaps:
            s = s.replace('/', ' '); s = s[0].upper() + s[1:] if w[0].isupper() and s[0].islower() and not (w == 'I' and (i or before)) else s
            made = ' '.join(words[:i] + [s] + words[i + 1:])
            if full(made) != full(phrase) and made not in out: out.append(made)
        if len(out) >= 2: break
    return out[:2]


def gaps_en(rows):
    """[sentence, wrong, wrong] for the sentences of a lesson where two wrong answers are certain, best ones first."""
    marks = [re.split(r'\*', r[0]) for r in rows]; found = []
    def group(p): return {i for i, g in enumerate(ALIKE) for x in g if (full(p) + ' ').startswith(full(x) + ' ')}
    for n, (before, phrase, after) in enumerate(marks):
        own = wrong_forms(before, phrase, after); grammar = len(own)
        for b, other, a in sorted(marks, key=lambda m: abs(len(m[1]) - len(phrase))):
            if len(own) >= 2: break
            same = set(full(other).split()) & set(full(phrase).split())
            if (not b) == (not before) and full(other) != full(phrase) and not same and not group(other) & group(phrase) and other not in own: own.append(other)
        if len(own) >= 2: found.append((-grammar, n, own[:2]))
    return [[n, *own] for _, n, own in sorted(found)]


def orderable_en(row):
    """Sentences whose words can be put together in only one natural way: no part that could just as well stand somewhere else."""
    text = row[0].replace('*', ''); words = text.split(); low = text.lower()
    movable = r'\b(?:today|tonight|now|tomorrow|yesterday|please|again|soon|here|there now|every|last|next|this (?:morning|evening|week|month|year)|ago|always|often|usually|sometimes|really|also|too|just|still|already|yet|and|or|because|if|when|while|name is|(?:mon|tues|wednes|thurs|fri|satur|sun)days?)\b'
    places = len(re.findall(r'\b(?:in|on|at|to|from|with|for|by|near|after|before|under|behind|about|since|of)\b', low))
    return 4 <= len(words) <= 9 and places <= 1 and not re.search(movable, low) and not re.search(r'[.?!,] \w', low)


OTHER_PARTICLE = {'は': 'を に', 'が': 'を に', 'を': 'に が', 'に': 'を で', 'へ': 'を で', 'で': 'に が', 'と': 'を は', 'も': 'を に', 'の': 'を に', 'から': 'まで を', 'まで': 'から を', 'か': 'は を', 'や': 'に は', 'より': 'を まで'}
ENDS = [('ませんでした', 'ました ます'), ('ましょう', 'ました ません'), ('ません', 'ます ました'), ('ました', 'ます ません'), ('ます', 'ません ました')]


def far(word): return re.match(r'(?:そ|あ|あそ)(?:れ|の|こ|ちら)', word)  # それ and あれ are both "that"


def gaps_ja(rows):
    found = []; marks = [re.split(r'\*', r[0]) for r in rows]; every = [w for m in marks for w in set(m[1].split())]
    tail = {w for w in every if every.count(w) > len(marks) / 2}  # ください in every sentence of a lesson: only the word before it is the question
    for n, (before, phrase, after) in enumerate(marks):
        words, own = phrase.split(), []; wish = re.search(r'たい|ほしい|でき|わか|好|嫌|上手|下手', after + phrase)
        for i, w in enumerate(words):
            core = w.strip(EDGE)
            if core in OTHER_PARTICLE:
                for s in ('に で' if core in ('が', 'を') and wish else OTHER_PARTICLE[core]).split(): own.append(' '.join(words[:i] + [w.replace(core, s)] + words[i + 1:]))
            elif (hit := next((e for e in ENDS if core.endswith(e[0])), None)):
                invite = hit[0] == 'ません' and (words[i + 1:] or after.split())[:1] and (words[i + 1:] or after.split())[0].startswith('か')
                asks = hit[0] == 'ます' and re.match(r' ?か', ' '.join(words[i + 1:]) or after)
                for s in ('ました ませんでした' if invite or asks else hit[1]).split(): own.append(' '.join(words[:i] + [w[:w.rindex(hit[0])] + s + w[w.rindex(hit[0]) + len(hit[0]):]] + words[i + 1:]))
            if len(own) >= 2: break
        sure = len(own)
        for b, other, a in sorted(marks, key=lambda m: abs(len(m[1]) - len(phrase))):
            if len(own) >= 2: break
            if other not in own and other != phrase and not (set(other.split()) & set(phrase.split())) - tail and not (far(other) and far(phrase)): own.append(other)
        if len(own) >= 2: found.append((-min(sure, 2), n, own[:2]))
    return [[n, *([w, romaji(w).rstrip('?.')[0].lower() + romaji(w)[1:]] for w in own)] for _, n, own in sorted(found)]


FREE = set('今日 明日 昨日 毎日 毎朝 毎晩 今晩 今朝 先週 来週 今週 先月 来月 今月 去年 今年 来年 今 いつも 時々 よく もう まだ いつ また たぶん すぐ 今度 夏 冬 週末'.split())
JOIN = {'の', 'と', 'や'}


def order_ja(row):
    """Groups of words for "put the words in order": [number of words, may stand anywhere before the end]. None if the sentence does not suit."""
    words = row[0].replace('*', '').split(); plain = [re.sub(r'\[[^\]]*\]', '', w).strip(EDGE) for w in words]
    if not 4 <= len(words) <= 11 or re.search(r'[。、？！].', ''.join(words)): return None
    end = len(words) - 1
    if plain[end] in ('か', 'ね', 'よ'): end -= 1
    if plain[end] in ('ありません', 'ください') and end > 1: pass
    groups, size = [], 0
    for i in range(end):
        size += 1; w = plain[i]
        if w in JOIN or i + 1 < end and plain[i + 1] in OTHER_PARTICLE: continue
        if w in OTHER_PARTICLE or w in FREE: groups.append([size, 1]); size = 0
        elif i == end - 1: groups.append([size, 0]); size = 0
    if size: groups.append([size, 0])
    groups.append([len(words) - end, 0])
    return groups if len(groups) >= 3 else None


# ====================================================== reading the texts, writing the data

def read(lang):
    """All units with their lessons, in the order of the files."""
    units = []; files = sorted(HERE.glob(f'{lang}-*.txt'), key=lambda p: int(re.search(r'\d+', p.stem)[0]))
    for p in files:
        lesson = None
        for n, line in enumerate(p.read_text(encoding='utf-8').splitlines(), 1):
            line = line.strip()
            if not line: continue
            if line.startswith('# '): units.append({'title': [x.strip() for x in line[2:].split('|')], 'lessons': []}); lesson = None
            elif line.startswith('## ') and units: lesson = {'title': [x.strip() for x in line[3:].split('|')], 'note': '', 'rows': [], 'wrong': None, 'kana': None, 'at': f'{p.name}:{n}'}; units[-1]['lessons'].append(lesson)
            elif lesson is None: sys.exit(f'{p.name}:{n}: text before the first lesson')
            elif line.startswith('! '): lesson['note'] = line[2:].strip()
            elif line.startswith('@ '): lesson['kana'] = [r.split() for r in line[2:].split('/')]
            elif line.count('|') != 1: sys.exit(f'{p.name}:{n}: needs one |')
            elif line.startswith('x '): lesson['wrong'] = [x.strip() for x in line[2:].split('|')]
            else: lesson['rows'].append([x.strip() for x in line.split('|')])
    # a lesson that is still being written is left out, so that the pages never show half of one
    for u in units:
        for l in [l for l in u['lessons'] if len(l['rows']) != 8 or not l['note'] or not (l['wrong'] or l['kana']) or any(r[0].count('*') != 2 for r in l['rows'])]:
            print(f"left out, not complete: {l['at']} {l['title'][0]}"); u['lessons'].remove(l)
    return [u for u in units if u['lessons']], [p.name for p in files]


def curly(text): return re.sub(r'"([^"]*)"', '“\\1”', text)


def lesson_en(l):
    t, h = l['title']; rows = [[en, hi, roman(hi, en.replace('*', ''))] for en, hi in l['rows']]
    note = mark_english(l['note'])
    return {'n': [curly(note), curly(roman_note(note))], 's': rows, 'x': l['wrong'], 'g': gaps_en(rows)[:3], 'o': [i for i, r in enumerate(rows) if orderable_en(r)]}


def roman_note(note):
    """The explanation in Roman letters; what is in { } is English and stays."""
    parts = re.split(r'(\{[^}]*\})', note); hindi = [p for p in parts if not p.startswith('{')]
    text = roman('\u0001'.join(hindi)); done = iter(text.split('\u0001')); out = ''.join(p if p.startswith('{') else next(done) for p in parts)
    # a sentence that begins after an English one also starts with a capital letter
    out = re.sub(r'((?:^|[.?!]\}?)\s+)(["“]?)([a-z])', lambda m: m[1] + m[2] + m[3].upper(), out)
    # "... ke liye {What is the rate?} nahi kehte": here the Hindi sentence goes on
    return re.sub(r'(ke liye \{[^{}]*\?\} )([A-Z])', lambda m: m[1] + m[2].lower(), out)


def lesson_ja(l):
    rows = []
    for text, meaning in l['rows']:
        keys = ' '.join(typed(t) for t in text.replace('*', '').split() if t.strip(EDGE)); voice = for_voice(text); plain = re.sub(r'\[[^\]]*\]|[* ]', '', text)
        rows.append([text, romaji(text), keys, meaning] + ([voice] if voice != plain else []))
    out = {'n': curly(l['note']), 's': rows}
    if l['kana']: out['k'] = [[[c, '-' if c == 'ー' else unit_sound(c)] for c in row] for row in l['kana']]
    if l['wrong']: out['x'] = [[w, romaji(w)] for w in l['wrong']]
    if not l['kana']: out['g'] = gaps_ja(rows)[:3]; out['o'] = [[i, g] for i, r in enumerate(rows) if (g := order_ja(r))]
    return out


def build(lang):
    units, files = read(lang); index = {'lang': lang, 'count': sum(len(u['lessons']) for u in units), 'units': []}; bodies = []
    for u in units:
        def head(title):
            t, other = title; return [t, other, romaji(other) if lang == 'ja' else roman(other, t)]
        index['units'].append({'t': head(u['title']), 'l': [head(l['title']) + ([1] if l['kana'] else []) for l in u['lessons']]})
        bodies.append([(lesson_ja if lang == 'ja' else lesson_en)(l) for l in u['lessons']])
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob(f'{lang}*.json'): old.unlink()
    def write(name, data): text = json.dumps(data, ensure_ascii=False, separators=(',', ':')); (OUT / name).write_text(text, encoding='utf-8'); return len(text.encode())
    whole = json.dumps([index, bodies], ensure_ascii=False, separators=(',', ':')).encode()
    if len(whole) <= ONE_FILE:
        for u, b in zip(index['units'], bodies): u['s'] = b
        sizes = [write(f'{lang}.json', index)]
    else: sizes = [write(f'{lang}.json', index)] + [write(f'{lang}-{i}.json', b) for i, b in enumerate(bodies, 1)]
    print(f"{lang}: {', '.join(files) or 'no texts'}: {len(units)} units, {index['count']} lessons, {len(sizes)} files, {sum(sizes) / 1024:.0f} KB, largest {max(sizes) / 1024:.0f} KB" + ('' if index['count'] == 100 else f"   ({100 - index['count']} lessons still missing)"))
    return bodies


def main():
    en, ja = build('en'), build('ja')
    if '--words' in sys.argv:
        for how in ('rule', 'English word of the pair', 'context', 'list'):
            print(f'\n--- {how}'); print('  '.join(f'{r} {d}' for r, (d, h) in sorted(used.items(), key=lambda x: x[0].lower()) if h == how))
    if '--quiz' in sys.argv:
        for name, bodies in (('en', en), ('ja', ja)):
            n = 0
            for unit in bodies:
                for l in unit:
                    n += 1
                    for i, a, b in l.get('g', []):
                        s = l['s'][i]; strip = lambda x: re.sub(r'\[[^\]]*\]', '', x if isinstance(x, str) else x[0]); print(f"{name} {n}.{i + 1}  {strip(s[0])}   x {strip(a)}   x {strip(b)}")


if __name__ == '__main__':
    main()
