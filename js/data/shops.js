// Shops of the world. name | search address, {q} is the product | kinds | countries (codes, or * for all).
// Kinds: a everything, g groceries, m medicine, e phones and electronics, f clothes and beauty, h home, b wholesale, c price comparison.
const D = `Google Shopping|https://www.google.com/search?tbm=shop&gl={cc}&q={q}|c a g m e f h|*
Amazon|https://www.amazon.in/s?k={q}|a g e f h|IN
Flipkart|https://www.flipkart.com/search?q={q}|a g e f h|IN
JioMart|https://www.jiomart.com/search?q={q}|g h f|IN
BigBasket|https://www.bigbasket.com/ps/?q={q}|g|IN
Blinkit|https://blinkit.com/s/?q={q}|g m|IN
Meesho|https://www.meesho.com/search?q={q}|f h a|IN
Myntra|https://www.myntra.com/{q-}|f|IN
Nykaa|https://www.nykaa.com/search/result/?q={q}|f|IN
Snapdeal|https://www.snapdeal.com/search?keyword={q}|a f h|IN
Croma|https://www.croma.com/searchB?q={q}%3Arelevance|e h|IN
Tata 1mg|https://www.1mg.com/search/all?name={q}|m|IN
PharmEasy|https://pharmeasy.in/search/all?name={q}|m|IN
IndiaMART|https://dir.indiamart.com/search.mp?ss={q}|b|IN
Amazon|https://www.amazon.com/s?k={q}|a g e f h m|US
Walmart|https://www.walmart.com/search?q={q}|a g m e f h|US
Target|https://www.target.com/s?searchTerm={q}|a g f h|US
Best Buy|https://www.bestbuy.com/site/searchpage.jsp?st={q}|e|US
Kroger|https://www.kroger.com/search?query={q}|g|US
Instacart|https://www.instacart.com/store/s?k={q}|g|US
CVS|https://www.cvs.com/search?searchTerm={q}|m|US
eBay|https://www.ebay.com/sch/i.html?_nkw={q}|a e f h|US
Amazon|https://www.amazon.ca/s?k={q}|a g e f h|CA
Walmart|https://www.walmart.ca/search?q={q}|a g m e f h|CA
Best Buy|https://www.bestbuy.ca/en-ca/search?search={q}|e|CA
eBay|https://www.ebay.ca/sch/i.html?_nkw={q}|a e f h|CA
Amazon|https://www.amazon.com.mx/s?k={q}|a g e f h|MX
Mercado Libre|https://listado.mercadolibre.com.mx/{q-}|a g e f h|MX
Walmart|https://www.walmart.com.mx/search?q={q}|a g e h|MX
Amazon|https://www.amazon.com.br/s?k={q}|a g e f h|BR
Mercado Livre|https://lista.mercadolivre.com.br/{q-}|a g e f h|BR
Magalu|https://www.magazineluiza.com.br/busca/{q}/|a e h|BR
Mercado Libre|https://listado.mercadolibre.com.ar/{q-}|a g e f h|AR
Mercado Libre|https://listado.mercadolibre.com.co/{q-}|a g e f h|CO
Mercado Libre|https://listado.mercadolibre.cl/{q-}|a g e f h|CL
Falabella|https://www.falabella.com/falabella-cl/search?Ntt={q}|a e f h|CL
Mercado Libre|https://listado.mercadolibre.com.pe/{q-}|a g e f h|PE
Mercado Libre|https://listado.mercadolibre.com.uy/{q-}|a g e f h|UY
Mercado Libre|https://listado.mercadolibre.com.ec/{q-}|a g e f h|EC
Mercado Libre|https://listado.mercadolibre.com.ve/{q-}|a g e f h|VE
Amazon|https://www.amazon.co.uk/s?k={q}|a g e f h|GB
Tesco|https://www.tesco.com/groceries/en-GB/search?query={q}|g|GB
Sainsbury's|https://www.sainsburys.co.uk/gol-ui/SearchResults/{q}|g|GB
Argos|https://www.argos.co.uk/search/{q-}/|a e h|GB
Currys|https://www.currys.co.uk/search?q={q}|e|GB
Boots|https://www.boots.com/sitesearch?searchTerm={q}|m f|GB
PriceRunner|https://www.pricerunner.com/results?q={q}|c e h|GB
eBay|https://www.ebay.co.uk/sch/i.html?_nkw={q}|a e f h|GB
Amazon|https://www.amazon.ie/s?k={q}|a e f h|IE
eBay|https://www.ebay.ie/sch/i.html?_nkw={q}|a e f h|IE
Amazon|https://www.amazon.de/s?k={q}|a g e f h|DE AT
OTTO|https://www.otto.de/suche/{q}/|a e f h|DE
idealo|https://www.idealo.de/preisvergleich/MainSearchProductCategory.html?q={q}|c e h f|DE
eBay|https://www.ebay.de/sch/i.html?_nkw={q}|a e f h|DE
Geizhals|https://geizhals.at/?fs={q}|c e|AT
eBay|https://www.ebay.at/sch/i.html?_nkw={q}|a e f h|AT
Galaxus|https://www.galaxus.ch/en/search?q={q}|a e h|CH
Digitec|https://www.digitec.ch/en/search?q={q}|e|CH
Migros|https://www.migros.ch/en/search?query={q}|g|CH
eBay|https://www.ebay.ch/sch/i.html?_nkw={q}|a e f h|CH
Amazon|https://www.amazon.fr/s?k={q}|a g e f h|FR
Carrefour|https://www.carrefour.fr/s?q={q}|g h|FR
Cdiscount|https://www.cdiscount.com/search/10/{q}.html|a e h|FR
eBay|https://www.ebay.fr/sch/i.html?_nkw={q}|a e f h|FR
Amazon|https://www.amazon.it/s?k={q}|a g e f h|IT
Trovaprezzi|https://www.trovaprezzi.it/categoria.aspx?libera={q}|c e h|IT
eBay|https://www.ebay.it/sch/i.html?_nkw={q}|a e f h|IT
Amazon|https://www.amazon.es/s?k={q}|a g e f h|ES
Carrefour|https://www.carrefour.es/?q={q}|g h e|ES
eBay|https://www.ebay.es/sch/i.html?_nkw={q}|a e f h|ES
Worten|https://www.worten.pt/search?query={q}|e h a|PT
KuantoKusta|https://www.kuantokusta.pt/search?q={q}|c e|PT
Amazon|https://www.amazon.nl/s?k={q}|a e f h|NL
bol|https://www.bol.com/nl/nl/s/?searchtext={q}|a e f h|NL BE
Albert Heijn|https://www.ah.nl/zoeken?query={q}|g|NL
Tweakers Pricewatch|https://tweakers.net/zoeken/?keyword={q}|c e|NL
Amazon|https://www.amazon.com.be/s?k={q}|a e f h|BE
Amazon|https://www.amazon.se/s?k={q}|a e f h|SE
Prisjakt|https://www.prisjakt.nu/search?search={q}|c e h|SE
ICA|https://handla.ica.se/sok?q={q}|g|SE
Prisjakt|https://www.prisjakt.no/search?search={q}|c e h|NO
PriceRunner|https://www.pricerunner.dk/results?q={q}|c e h|DK
Verkkokauppa|https://www.verkkokauppa.com/fi/search?query={q}|e h|FI
Hintaopas|https://hintaopas.fi/search?search={q}|c e|FI
Amazon|https://www.amazon.pl/s?k={q}|a e f h|PL
Allegro|https://allegro.pl/listing?string={q}|a g e f h|PL
Ceneo|https://www.ceneo.pl/;szukaj-{q}|c e h|PL
Alza|https://www.alza.cz/search.htm?exps={q}|a e h|CZ
Alza|https://www.alza.sk/search.htm?exps={q}|a e h|SK
eMAG|https://www.emag.ro/search/{q}|a e h|RO
eMAG|https://www.emag.bg/search/{q}|a e h|BG
eMAG|https://www.emag.hu/search/{q}|a e h|HU
Skroutz|https://www.skroutz.gr/search?keyphrase={q}|c a e f h|GR CY
Rozetka|https://rozetka.com.ua/ua/search/?text={q}|a g e h|UA
Ozon|https://www.ozon.ru/search/?text={q}|a g e f h|RU BY
Wildberries|https://www.wildberries.ru/catalog/0/search.aspx?search={q}|a f h|RU BY
Kaspi|https://kaspi.kz/shop/search/?text={q}|a e h|KZ
Amazon|https://www.amazon.com.tr/s?k={q}|a e f h|TR
Trendyol|https://www.trendyol.com/sr?q={q}|a g e f h|TR
Hepsiburada|https://www.hepsiburada.com/ara?q={q}|a g e h|TR
Amazon|https://www.amazon.ae/s?k={q}|a g e f h|AE
noon|https://www.noon.com/uae-en/search/?q={q}|a g e f h|AE
Carrefour|https://www.carrefouruae.com/mafuae/en/search?keyword={q}|g e h|AE
Amazon|https://www.amazon.sa/s?k={q}|a g e f h|SA
noon|https://www.noon.com/saudi-en/search/?q={q}|a g e f h|SA
Amazon|https://www.amazon.eg/s?k={q}|a g e f h|EG
noon|https://www.noon.com/egypt-en/search/?q={q}|a g e f h|EG
Jumia|https://www.jumia.com.eg/catalog/?q={q}|a g e f h|EG
KSP|https://ksp.co.il/web/cat/?search={q}|e h|IL
Digikala|https://www.digikala.com/search/?q={q}|a g e f h|IR
Ubuy|https://www.ubuy.com.kw/en/search/?q={q}|a e f h|KW
Ubuy|https://www.ubuy.qa/en/search/?q={q}|a e f h|QA
Daraz|https://www.daraz.pk/catalog/?q={q}|a g e f h|PK
Daraz|https://www.daraz.com.bd/catalog/?q={q}|a g e f h|BD
Chaldal|https://chaldal.com/search/{q}|g|BD
Daraz|https://www.daraz.lk/catalog/?q={q}|a g e f h|LK
Daraz|https://www.daraz.com.np/catalog/?q={q}|a g e f h|NP
Amazon|https://www.amazon.co.jp/s?k={q}|a g e f h|JP
Rakuten|https://search.rakuten.co.jp/search/mall/{q}/|a g e f h|JP
Kakaku|https://search.kakaku.com/{q}/|c e h|JP
Coupang|https://www.coupang.com/np/search?q={q}|a g e f h|KR
Danawa|https://search.danawa.com/dsearch.php?query={q}|c e h|KR
JD|https://search.jd.com/Search?keyword={q}|a g e h|CN
Taobao|https://s.taobao.com/search?q={q}|a f h|CN
1688|https://s.1688.com/selloffer/offer_search.htm?keywords={q}|b|CN
HKTVmall|https://www.hktvmall.com/hktv/en/search_a?keyword={q}|a g h|HK
Price|https://www.price.com.hk/search.php?q={q}|c e|HK
momo|https://www.momoshop.com.tw/search/searchShop.jsp?keyword={q}|a e h|TW
Shopee|https://shopee.tw/search?keyword={q}|a g e f h|TW
Amazon|https://www.amazon.sg/s?k={q}|a g e f h|SG
Shopee|https://shopee.sg/search?keyword={q}|a g e f h|SG
Lazada|https://www.lazada.sg/catalog/?q={q}|a g e f h|SG
FairPrice|https://www.fairprice.com.sg/search?query={q}|g|SG
Shopee|https://shopee.com.my/search?keyword={q}|a g e f h|MY
Lazada|https://www.lazada.com.my/catalog/?q={q}|a g e f h|MY
Shopee|https://shopee.co.id/search?keyword={q}|a g e f h|ID
Tokopedia|https://www.tokopedia.com/search?q={q}|a g e f h|ID
Lazada|https://www.lazada.co.id/catalog/?q={q}|a e f h|ID
Shopee|https://shopee.co.th/search?keyword={q}|a g e f h|TH
Lazada|https://www.lazada.co.th/catalog/?q={q}|a g e f h|TH
Shopee|https://shopee.vn/search?keyword={q}|a g e f h|VN
Tiki|https://tiki.vn/search?q={q}|a g e h|VN
Lazada|https://www.lazada.vn/catalog/?q={q}|a e f h|VN
Shopee|https://shopee.ph/search?keyword={q}|a g e f h|PH
Lazada|https://www.lazada.com.ph/catalog/?q={q}|a g e f h|PH
Amazon|https://www.amazon.com.au/s?k={q}|a g e f h|AU
Woolworths|https://www.woolworths.com.au/shop/search/products?searchTerm={q}|g|AU
Coles|https://www.coles.com.au/search/products?q={q}|g|AU
Chemist Warehouse|https://www.chemistwarehouse.com.au/search?searchtext={q}|m|AU
StaticICE|https://www.staticice.com.au/cgi-bin/search.cgi?q={q}|c e|AU
eBay|https://www.ebay.com.au/sch/i.html?_nkw={q}|a e f h|AU
Trade Me|https://www.trademe.co.nz/a/search?search_string={q}|a e f h|NZ
PriceSpy|https://pricespy.co.nz/search?search={q}|c e h|NZ
Woolworths|https://www.woolworths.co.nz/shop/searchproducts?search={q}|g|NZ
Amazon|https://www.amazon.co.za/s?k={q}|a e f h|ZA
Takealot|https://www.takealot.com/all?qsearch={q}|a g e f h|ZA
Checkers|https://www.checkers.co.za/search/all?q={q}|g|ZA
PriceCheck|https://www.pricecheck.co.za/search?search={q}|c e|ZA
Jumia|https://www.jumia.com.ng/catalog/?q={q}|a g e f h|NG
Konga|https://www.konga.com/search?search={q}|a e h|NG
Jumia|https://www.jumia.co.ke/catalog/?q={q}|a g e f h|KE
Jumia|https://www.jumia.com.gh/catalog/?q={q}|a g e f h|GH
Jumia|https://www.jumia.ma/catalog/?q={q}|a g e f h|MA
Jumia|https://www.jumia.ug/catalog/?q={q}|a g e f h|UG
Jumia|https://www.jumia.ci/catalog/?q={q}|a g e f h|CI
Jumia|https://www.jumia.sn/catalog/?q={q}|a g e f h|SN
AliExpress|https://www.aliexpress.com/w/wholesale-{q-}.html|a e f h|* -IN
eBay (world)|https://www.ebay.com/sch/i.html?_nkw={q}|a e f h|* -US -CA -GB -IE -DE -AT -CH -FR -IT -ES -AU -IN
Alibaba|https://www.alibaba.com/trade/search?SearchText={q}|b|*`;
export const SHOPS = D.split('\n').map(l => { const [name, url, kinds, where] = l.split('|'), w = where.split(' '); return { name, url, kinds: kinds.split(' '), in: c => w[0] === '*' ? !w.includes('-' + c) : w.includes(c), world: w[0] === '*' }; });
export const KINDS = [['', '🛍 Everything'], ['g', '🥦 Groceries'], ['m', '💊 Medicine'], ['e', '📱 Phones and electronics'], ['f', '👕 Clothes and beauty'], ['h', '🏠 Home'], ['c', '⚖️ Price comparison'], ['b', '📦 Wholesale']];
export const link = (s, q, cc) => s.url.replace('{cc}', cc.toLowerCase()).replace('{q-}', encodeURIComponent(q.trim().toLowerCase().replace(/\s+/g, '-'))).replace('{q}', encodeURIComponent(q.trim()));
export const domain = s => new URL(s.url.replace(/\{.*/, '')).hostname.replace(/^(www|search|listado|lista|dir|s|shop)\./, '');
// Things most kitchens need: a start for the grocery list. No prices, because prices change by shop and day.
export const BASKET = [['Grains', ['Rice', 'Wheat flour (atta)', 'Bread', 'Oats', 'Pasta', 'Semolina (suji)', 'Poha']], ['Pulses', ['Lentils (dal)', 'Chickpeas', 'Kidney beans (rajma)', 'Gram flour (besan)']], ['Vegetables', ['Potatoes', 'Onions', 'Tomatoes', 'Garlic', 'Ginger', 'Green chillies', 'Carrots', 'Spinach', 'Cauliflower']], ['Fruit', ['Bananas', 'Apples', 'Oranges', 'Lemons']], ['Milk and protein', ['Milk', 'Curd (dahi)', 'Paneer', 'Eggs', 'Chicken', 'Fish', 'Butter', 'Ghee']], ['Kitchen', ['Cooking oil', 'Salt', 'Sugar', 'Tea', 'Coffee', 'Turmeric', 'Chilli powder', 'Cumin']], ['Home and care', ['Soap', 'Shampoo', 'Toothpaste', 'Sanitary pads', 'Washing powder', 'Dishwash', 'Toilet paper']]];
