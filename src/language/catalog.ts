// Language tags for HTML and search are independent of provider target IDs.
// India includes the Eighth Schedule plus additional translation targets.
// Outside India use country-level languages, not every translation target.
const indian = `en|English|English
hi|Hindi|हिन्दी|हिंदी
bn|Bengali|বাংলা|Bangla
as|Assamese|অসমীয়া|Axomiya
awa|Awadhi|अवधी
bho|Bhojpuri|भोजपुरी
brx|Bodo|बड़ो|Boro
doi|Dogri|डोगरी
gu|Gujarati|ગુજરાતી
kn|Kannada|ಕನ್ನಡ
ks|Kashmiri|کٲشُر|कॉशुर Koshur
kha|Khasi|Ka Ktien Khasi
trp|Kokborok|Kokborok|ককবরক Tripuri
kok|Konkani|कोंकणी|ಕೊಂಕಣಿ Gomantaki
mai|Maithili|मैथिली
ml|Malayalam|മലയാളം
mni|Manipuri|ꯃꯤꯇꯩꯂꯣꯟ|Meitei Meiteilon মণিপুরী
mr|Marathi|मराठी
mwr|Marwari|मारवाड़ी|Marwadi
lus|Mizo|Mizo ṭawng|Lushai
ne|Nepali|नेपाली
new|Newari|नेपाल भाषा|Nepal Bhasa
or|Odia|ଓଡ଼ିଆ|Oriya
pa|Punjabi|ਪੰਜਾਬੀ|Gurmukhi Panjabi
sa|Sanskrit|संस्कृतम्|संस्कृत
sat|Santali|ᱥᱟᱱᱛᱟᱲᱤ|Santhali Ol Chiki सन्ताली
sd|Sindhi|سنڌي|सिन्धी
ta|Tamil|தமிழ்
te|Telugu|తెలుగు
bo|Tibetan|བོད་ཡིག
tcy|Tulu|ತುಳು
ur|Urdu|اردو`
const international = `af|Afrikaans|Afrikaans
sq|Albanian|Shqip
am|Amharic|አማርኛ
ar|Arabic|العربية
hy|Armenian|Հայերեն
ay|Aymara|Aymar aru
az|Azerbaijani|Azərbaycan dili|Azeri
bm|Bambara|Bamanankan
be|Belarusian|Беларуская
bs|Bosnian|Bosanski
bg|Bulgarian|Български
my|Burmese|မြန်မာဘာသာ|Myanmar
ca|Catalan|Català
ny|Chichewa|Chichewa|Nyanja
zh-CN|Chinese · Simplified|简体中文|Mandarin 汉语 Zhongwen
zh-TW|Chinese · Traditional|繁體中文|Mandarin 漢語 Zhongwen
hr|Croatian|Hrvatski
cs|Czech|Čeština
da|Danish|Dansk
prs|Dari|دری|Afghan Persian
dv|Dhivehi|ދިވެހި|Divehi Maldivian
nl|Dutch|Nederlands
dz|Dzongkha|རྫོང་ཁ|Bhutanese
et|Estonian|Eesti
fj|Fijian|Na Vosa Vakaviti
fil|Filipino|Filipino|Tagalog
fi|Finnish|Suomi
fr|French|Français
ka|Georgian|ქართული
de|German|Deutsch
el|Greek|Ελληνικά
gn|Guarani|Avañe’ẽ
ht|Haitian Creole|Kreyòl ayisyen
he|Hebrew|עברית
hu|Hungarian|Magyar
is|Icelandic|Íslenska
id|Indonesian|Bahasa Indonesia
ga|Irish|Gaeilge
it|Italian|Italiano
ja|Japanese|日本語|Nihongo
kk|Kazakh|Қазақ тілі
km|Khmer|ខ្មែរ|Cambodian
rw|Kinyarwanda|Ikinyarwanda
rn|Kirundi|Ikirundi|Rundi
ko|Korean|한국어|조선말
ckb|Kurdish · Sorani|کوردیی سۆرانی|Central Kurdish
ky|Kyrgyz|Кыргызча
lo|Lao|ລາວ
lv|Latvian|Latviešu
lt|Lithuanian|Lietuvių
lb|Luxembourgish|Lëtzebuergesch
mk|Macedonian|Македонски
mg|Malagasy|Malagasy
ms|Malay|Bahasa Melayu
mt|Maltese|Malti
mi|Māori|Te reo Māori
mh|Marshallese|Kajin M̧ajeļ
mn|Mongolian|Монгол
ndc|Ndau|ChiNdau
nr|Ndebele · South|IsiNdebele
no|Norwegian|Norsk|Bokmål
ps|Pashto|پښتو
fa|Persian|فارسی|Farsi
pl|Polish|Polski
pt|Portuguese|Português
qu|Quechua|Runasimi
ro|Romanian|Română
ru|Russian|Русский
sm|Samoan|Gagana Samoa
sg|Sango|Sängö
nso|Sepedi|Sesotho sa Leboa|Northern Sotho
sr|Serbian|Српски|Srpski
st|Sesotho|Sesotho|Southern Sotho
crs|Seychellois Creole|Kreol Seselwa
sn|Shona|ChiShona
si|Sinhala|සිංහල
sk|Slovak|Slovenčina
sl|Slovenian|Slovenščina
so|Somali|Soomaali
es|Spanish|Español|Castellano
sw|Swahili|Kiswahili
ss|Swati|SiSwati|Swazi
sv|Swedish|Svenska
tg|Tajik|Тоҷикӣ
ber|Tamazight|ⵜⴰⵎⴰⵣⵉⵖⵜ|Amazigh Berber
tet|Tetum|Tetun
th|Thai|ไทย
tpi|Tok Pisin|Tok Pisin
to|Tongan|Lea faka-Tonga
ts|Tsonga|XiTsonga
tn|Tswana|Setswana
tr|Turkish|Türkçe
tk|Turkmen|Türkmençe
uk|Ukrainian|Українська
uz|Uzbek|O‘zbekcha
ve|Venda|Tshivenḓa
vi|Vietnamese|Tiếng Việt
xh|Xhosa|IsiXhosa
zu|Zulu|IsiZulu`
const rightToLeft = new Set(['ks', 'sd', 'ur', 'ar', 'ckb', 'fa', 'ps', 'prs', 'he', 'dv'])
const targetIDs: Record<string, string> = { mni: 'mni-Mtei', fil: 'tl', prs: 'fa-AF', ber: 'ber-Tfng' }
function group(rows: string, region: 'india' | 'world') {
  return rows.split('\n').map((row) => {
    const [code, english, native, aliases = ''] = row.split('|')
    return {
      code,
      english,
      native,
      aliases,
      region,
      rtl: rightToLeft.has(code),
      target: targetIDs[code] ?? code,
    }
  })
}
export const languages = [...group(indian, 'india'), ...group(international, 'world')]
export type Language = (typeof languages)[number]
export const lookup = (code: string | null) => languages.find((l) => l.code === code) ?? languages[0]
export const complete = (code: string) => ['en', 'hi', 'bn'].includes(code)
export const basics = (code: string) => ['brx', 'ks'].includes(code)
