import { offlineNavigation } from './offline-navigation'
// Immediate copy, also available offline while longer online text is unavailable.
// The same words are used in the fixed header, section headings, trail and hero actions.
const columns = [
  'Home',
  'About me',
  'Work',
  'Achievement',
  'Services',
  'Beyond Code',
  'Contact',
  'Résumé',
  'Language',
  'Explore my work',
  'Let’s connect',
]
const lines = `as|মুখ্য পৃষ্ঠা|মোৰ বিষয়ে|কাম|সাফল্য|সেৱা|কোডৰ বাহিৰত|যোগাযোগ|জীৱনপঞ্জী|ভাষা|মোৰ কাম চাওক|যোগাযোগ কৰক
awa|मुखपन्ना|मोरे बारे मा|काम|उपलब्धि|सेवा|कोड से परे|संपर्क|परिचय पत्र|भाषा|मोर काम देखीं|संपर्क करीं
bho|मुखपन्ना|हमरा बारे में|काम|उपलब्धि|सेवा|कोड से आगे|संपर्क|बायोडाटा|भाषा|हमार काम देखीं|संपर्क करीं
brx|गाहाय बिलाइ|आंनि सोमोन्दै|खामानि|जाफुंसारनाय|सेवा|कडनि बायजोआव|जगाजग|जिउ खारि|राव|आंनि खामानि नाय|जगाजग खालाम
doi|मुक्ख पन्ना|मेरे बारे च|कम्म|उपलब्धियां|सेवां|कोड थमां परे|राफ़्ता|जीवन परिचय|भाशा|मेरा कम्म दिक्खो|राफ़्ता करो
gu|મુખ્ય પૃષ્ઠ|મારા વિશે|કામ|સિદ્ધિઓ|સેવાઓ|કોડની બહાર|સંપર્ક|જીવનવૃત્તાંત|ભાષા|મારું કામ જુઓ|સંપર્ક કરો
kn|ಮುಖಪುಟ|ನನ್ನ ಬಗ್ಗೆ|ಕೆಲಸ|ಸಾಧನೆಗಳು|ಸೇವೆಗಳು|ಕೋಡ್‌ನ ಆಚೆ|ಸಂಪರ್ಕ|ಪರಿಚಯ ಪತ್ರ|ಭಾಷೆ|ನನ್ನ ಕೆಲಸ ನೋಡಿ|ಸಂಪರ್ಕಿಸಿ
ks|گَرٕ|میٛانۍ مُتعلِق|کٲم|کامیٲبی|خدمات|کوڈ نِش اَپٲر|رابطہٕ|سی وی|زَبان|میٛون کٲم وُچھِو|رابطہٕ کٔرِو
kha|La ïing|Shaphang jong nga|Kam|Jingjop|Ki jingshakri|Shabar ka code|Kren|CV|Ktien|Peit ïa ka kam jong nga|Ïakren
trp|Nok|Angni bisingo|Kam|Saphal|Seba|Code ni bairo|Joga jog|CV|Kok|Angni kam nwi|Joga jog khalai
kok|मुखेल पान|म्हजे विशीं|काम|यश|सेवा|कोडा भायर|संपर्क|परिचय पत्र|भास|म्हजें काम पळयात|संपर्क करात
mai|मुखपृष्ठ|हमर परिचय|काज|उपलब्धि|सेवा|कोड सँ आगाँ|सम्पर्क|जीवनवृत्त|भाषा|हमर काज देखू|सम्पर्क करू
ml|മുഖം|എന്നെക്കുറിച്ച്|പ്രവർത്തനങ്ങൾ|നേട്ടങ്ങൾ|സേവനങ്ങൾ|കോഡിനപ്പുറം|ബന്ധപ്പെടുക|റെസ്യൂമെ|ഭാഷ|എന്റെ പ്രവൃത്തികൾ കാണുക|ബന്ധപ്പെടാം
mni|ꯌꯨꯝ|ꯑꯩꯒꯤ ꯃꯔꯝꯗ|ꯊꯕꯛ|ꯃꯥꯏꯄꯥꯛꯄ|ꯁꯔꯚꯤꯁ|ꯀꯣꯗꯀꯤ ꯃꯄꯥꯟꯗ|ꯄꯥꯎ ꯐꯥꯎ|CV|ꯂꯣꯟ|ꯑꯩꯒꯤ ꯊꯕꯛ ꯌꯦꯡꯕꯤꯌꯨ|ꯄꯥꯎ ꯐꯥꯎꯕꯤꯌꯨ
mr|मुखपृष्ठ|माझ्याबद्दल|काम|यश|सेवा|कोडच्या पलीकडे|संपर्क|परिचयपत्र|भाषा|माझे काम पाहा|संपर्क साधा
mwr|मुखपन्नो|म्हारे बारे में|काम|प्राप्ति|सेवावां|कोड सूं आगै|संपर्क|जीवणी|भासा|म्हारो काम देखो|संपर्क करो
lus|In|Ka chanchin|Hna|Hlawhtlinna|Rawngbawlna|Code piah lam|Biak pawhna|CV|Ṭawng|Ka hna en rawh|Min be rawh
ne|गृहपृष्ठ|मेरो बारेमा|काम|उपलब्धि|सेवाहरू|कोडभन्दा पर|सम्पर्क|व्यक्तिवृत्त|भाषा|मेरो काम हेर्नुहोस्|सम्पर्क गर्नुहोस्
new|छेँ|जिगु बारे|ज्या|सफलता|सेवा|कोड पाखे|सम्पर्क|जीवन विवरण|भाय्|जिगु ज्या स्वयादिसँ|सम्पर्क यानादिसँ
or|ମୂଳ ପୃଷ୍ଠା|ମୋ ବିଷୟରେ|କାମ|ସଫଳତା|ସେବା|କୋଡ୍ ବାହାରେ|ଯୋଗାଯୋଗ|ଜୀବନବୃତ୍ତ|ଭାଷା|ମୋ କାମ ଦେଖନ୍ତୁ|ଯୋଗାଯୋଗ କରନ୍ତୁ
pa|ਮੁੱਖ ਪੰਨਾ|ਮੇਰੇ ਬਾਰੇ|ਕੰਮ|ਪ੍ਰਾਪਤੀਆਂ|ਸੇਵਾਵਾਂ|ਕੋਡ ਤੋਂ ਪਰੇ|ਸੰਪਰਕ|ਰੈਜ਼ਿਊਮੇ|ਭਾਸ਼ਾ|ਮੇਰਾ ਕੰਮ ਦੇਖੋ|ਸੰਪਰਕ ਕਰੋ
sa|मुखपृष्ठम्|मम विषये|कार्यम्|उपलब्धयः|सेवाः|कूटलेखनात् परम्|सम्पर्कः|जीवनवृत्तम्|भाषा|मम कार्यं पश्यतु|सम्पर्कं करोतु
sat|ᱚᱲᱟᱜ|ᱤᱧᱟᱜ ᱵᱟᱵᱚᱛ|ᱠᱟᱹᱢᱤ|ᱡᱤᱛᱠᱟᱹᱨ|ᱥᱮᱵᱟ|ᱠᱳᱰ ᱵᱟᱦᱨᱮ|ᱡᱚᱯᱚᱲᱟᱣ|CV|ᱯᱟᱹᱨᱥᱤ|ᱤᱧᱟᱜ ᱠᱟᱹᱢᱤ ᱧᱮᱞ ᱢᱮ|ᱡᱚᱯᱚᱲᱟᱣ ᱢᱮ
sd|مک صفحو|منهنجي باري ۾|ڪم|ڪاميابيون|خدمتون|ڪوڊ کان ٻاهر|رابطو|سوانح|ٻولي|منهنجو ڪم ڏسو|رابطو ڪريو
ta|முகப்பு|என்னைப் பற்றி|பணி|சாதனைகள்|சேவைகள்|நிரலுக்கு அப்பால்|தொடர்பு|சுயவிவரம்|மொழி|என் பணியைப் பாருங்கள்|தொடர்பு கொள்ளுங்கள்
te|ముఖపుట|నా గురించి|పని|విజయాలు|సేవలు|కోడ్ దాటి|సంప్రదించండి|రెజ్యూమే|భాష|నా పని చూడండి|సంప్రదించండి
bo|མདུན་ངོས།|ངའི་སྐོར།|ལས་ཀ|གྲུབ་འབྲས།|ཞབས་ཞུ།|ཀོཌ་ལས་འདས་པ།|འབྲེལ་བ།|ལོ་རྒྱུས།|སྐད་ཡིག|ངའི་ལས་ཀ་ལ་གཟིགས།|འབྲེལ་བ་གནང་།
tcy|ಇಲ್ಲ್|ಎನ್ನ ಬಗ್ಗೆ|ಬೇಲೆ|ಸಾಧನೆ|ಸೇವೆ|ಕೋಡ್‌ದ ಪಿದಯಿ|ಸಂಪರ್ಕ|ಪರಿಚಯ|ಬಾಸೆ|ಎನ್ನ ಬೇಲೆ ತೂಲೆ|ಸಂಪರ್ಕ ಮಲ್ಪುಲೆ
ur|صفحۂ اول|میرے بارے میں|کام|کامیابیاں|خدمات|کوڈ سے آگے|رابطہ|سی وی|زبان|میرا کام دیکھیں|رابطہ کریں
ar|الرئيسية|نبذة عني|أعمالي|الإنجازات|الخدمات|ما وراء البرمجة|تواصل|السيرة الذاتية|اللغة|استكشف أعمالي|تواصل معي
de|Start|Über mich|Projekte|Erfolge|Leistungen|Abseits des Codes|Kontakt|Lebenslauf|Sprache|Projekte ansehen|Kontakt aufnehmen
es|Inicio|Sobre mí|Proyectos|Logros|Servicios|Más allá del código|Contacto|Currículum|Idioma|Ver mis proyectos|Hablemos
fr|Accueil|À propos|Projets|Réalisations|Services|Au-delà du code|Contact|CV|Langue|Voir mes projets|Me contacter
it|Home|Chi sono|Progetti|Risultati|Servizi|Oltre il codice|Contatti|Curriculum|Lingua|I miei progetti|Contattami
pt|Início|Sobre mim|Projetos|Conquistas|Serviços|Além do código|Contato|Currículo|Idioma|Ver projetos|Fale comigo
ru|Главная|Обо мне|Работы|Достижения|Услуги|Помимо кода|Контакты|Резюме|Язык|Мои работы|Связаться
ja|ホーム|自己紹介|制作実績|受賞・資格|サービス|コードの外で|連絡先|履歴書|言語|制作実績を見る|お問い合わせ
ko|홈|소개|프로젝트|성과|서비스|코딩 밖의 삶|연락처|이력서|언어|프로젝트 보기|연락하기
zh-CN|首页|关于我|作品|成就|服务|编程之外|联系|简历|语言|查看作品|联系我
zh-TW|首頁|關於我|作品|成就|服務|程式之外|聯絡|履歷|語言|查看作品|聯絡我
he|בית|עליי|עבודות|הישגים|שירותים|מעבר לקוד|יצירת קשר|קורות חיים|שפה|לעבודות שלי|צרו קשר
fa|خانه|دربارهٔ من|کارها|دستاوردها|خدمات|فراتر از کد|تماس|رزومه|زبان|مشاهده آثار|تماس با من
tr|Ana sayfa|Hakkımda|Projeler|Başarılar|Hizmetler|Kodun ötesi|İletişim|Özgeçmiş|Dil|Projelerimi gör|İletişime geç
id|Beranda|Tentang saya|Karya|Prestasi|Layanan|Di luar kode|Kontak|CV|Bahasa|Lihat karya|Hubungi saya
nl|Start|Over mij|Werk|Prestaties|Diensten|Buiten de code|Contact|Cv|Taal|Bekijk mijn werk|Neem contact op`
const labels = new Map(
  lines.split('\n').map((s) => {
    const [key, ...values] = s.split('|')
    return [key, values]
  }),
)
export function essential(code: string, includeShortLabels = true) {
  const values =
    labels.get(code) ?? (includeShortLabels ? offlineNavigation.get(code) : undefined) ?? []
  const base = new Map(values.map((s, i) => [columns[i], s]))
  if (includeShortLabels && values.length) {
    for (const [key, i] of [
      ['Selected work', 2],
      ['Let’s talk', 6],
      ['View résumé', 7],
      ['How I can help', 4],
      ['Explore the valley', 5],
    ] as const)
      base.set(key, values[i])
  }
  return base
}
