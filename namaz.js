// Namaz akışı: Hanefî mezhebine göre vakit, rekât ve okuma sıralaması.
export const VAKITLER = [
  { id: 'sabah', ad: { tr: 'Sabah', en: 'Fajr' }, saat: 'sabah', b: [['sunnet', 2, 'm'], ['farz', 2]] },
  { id: 'ogle', ad: { tr: 'Öğle', en: 'Dhuhr' }, saat: 'ogle', b: [['ilksunnet', 4, 'm'], ['farz', 4], ['sonsunnet', 2, 'm']] },
  { id: 'ikindi', ad: { tr: 'İkindi', en: 'Asr' }, saat: 'ikindi', b: [['sunnet', 4, 'g'], ['farz', 4]] },
  { id: 'aksam', ad: { tr: 'Akşam', en: 'Maghrib' }, saat: 'aksam', b: [['farz', 3], ['sunnet', 2, 'm']] },
  { id: 'yatsi', ad: { tr: 'Yatsı', en: 'Isha' }, saat: 'yatsi', b: [['ilksunnet', 4, 'g'], ['farz', 4], ['sonsunnet', 2, 'm']] },
  { id: 'vitir', ad: { tr: 'Vitir', en: 'Witr' }, saat: 'yatsi', b: [['vacip', 3]] },
  { id: 'serbest', ad: { tr: 'Serbest', en: 'Practice' }, saat: 'kusluk', b: [['nafile', 2, 'g'], ['nafile4', 4, 'g']] },
];
export const BOLUM = { farz: { tr: 'Farz', en: 'Fard' }, sunnet: { tr: 'Sünnet', en: 'Sunnah' }, ilksunnet: { tr: 'İlk sünnet', en: 'First sunnah' }, sonsunnet: { tr: 'Son sünnet', en: 'Last sunnah' }, vacip: { tr: 'Vacip', en: 'Wajib' }, nafile: { tr: '2 rekât nafile', en: '2-rakat nafl' }, nafile4: { tr: '4 rekât nafile', en: '4-rakat nafl' } };
export function niyetMetni(v, b) {
  const T = { sabah: 'sabah', ogle: 'öğle', ikindi: 'ikindi', aksam: 'akşam', yatsi: 'yatsı' }, E = { sabah: 'Fajr', ogle: 'Dhuhr', ikindi: 'Asr', aksam: 'Maghrib', yatsi: 'Isha' }, k = { farz: ['farzını', 'the fard'], sunnet: ['sünnetini', 'the sunnah'], ilksunnet: ['ilk sünnetini', 'the first sunnah'], sonsunnet: ['son sünnetini', 'the last sunnah'] }[b];
  if (v === 'vitir') return { tr: 'Niyet ettim Allah rızası için bugünkü vitir namazını kılmaya.', en: 'I intend to pray today’s Witr prayer for the sake of Allah.' };
  if (v === 'serbest') return { tr: 'Niyet ettim Allah rızası için nafile namaz kılmaya.', en: 'I intend to pray a voluntary prayer for the sake of Allah.' };
  return { tr: `Niyet ettim Allah rızası için bugünkü ${T[v]} namazının ${k[0]} kılmaya.`, en: `I intend to pray ${k[1]} of today’s ${E[v]} prayer for the sake of Allah.` };
}

// id -> başlık, yapılacak (k: kadın farkı), komut, poz
const f = (tr, en, k) => ({ tr, en, ...(k ? { ktr: k[0], ken: k[1] } : {}) });
export const ADIM = {
  niyet: { ad: f('Niyet', 'Intention'), poz: 'niyet', yap: f('Kıbleye dön, ayaklarının arasını yaklaşık dört parmak aç ve hangi namazı kılacağına kalbinle niyet et.', 'Face the qibla with your feet about four fingers apart, and intend in your heart which prayer you will pray.') },
  tekbir: { ad: f('İftitah tekbiri', 'Opening takbir'), poz: 'tekbir', komut: 'tekbir', oku: ['tekbir'], yap: f('Ellerini, avuç içleri kıbleye bakacak şekilde başparmaklar kulak memesi hizasına gelene kadar kaldır ve “Allâhü ekber” de.', 'Raise your hands, palms towards the qibla, until the thumbs are level with the earlobes, and say “Allahu akbar”.', ['Ellerini, parmak uçları omuz hizasında ve avuç içleri kıbleye bakacak şekilde göğüs hizasına kaldır ve “Allâhü ekber” de.', 'Raise your hands to chest level, fingertips at the shoulders and palms towards the qibla, and say “Allahu akbar”.']) },
  kiyam: { ad: f('Kıyam', 'Standing'), poz: 'kiyam', komut: 'kiyam', yap: f('Sağ elini sol elinin üzerine koy, başparmak ve serçe parmağınla bileğini kavra ve göbeğinin altında bağla. Secde yerine bak.', 'Place your right hand over the left, clasp the wrist with thumb and little finger, and fold them below the navel. Look at the place of prostration.', ['Sağ elini sol elinin üzerine, kavramadan, göğsünün üstüne koy. Secde yerine bak.', 'Place your right hand over the left on your chest, without clasping the wrist. Look at the place of prostration.']) },
  subhaneke: { ad: f('Sübhaneke', 'Subhanaka'), poz: 'kiyam', oku: ['subhaneke'], yap: f('Ayakta, ellerin bağlıyken Sübhaneke’yi içinden oku.', 'Standing with folded hands, recite Subhanaka quietly.') },
  euzu: { ad: f('Eûzü ve Besmele', 'Ta’awwudh and Basmala'), poz: 'kiyam', oku: ['euzu'], yap: f('Eûzü ve Besmele’yi içinden oku.', 'Say the ta’awwudh and basmala quietly.') },
  besmele: { ad: f('Besmele', 'Basmala'), poz: 'kiyam', oku: ['besmele'], yap: f('Yeni rekâta Besmele ile başla.', 'Begin the new rakat with the basmala.') },
  fatiha: { ad: f('Fâtiha', 'Al-Fatiha'), poz: 'kiyam', oku: ['s1', 'amin'], yap: f('Fâtiha suresini oku, bitince içinden “Âmin” de.', 'Recite Al-Fatiha, then say “Amin” quietly.') },
  zamm: { ad: f('Zamm-ı sure', 'Additional surah'), poz: 'kiyam', yap: f('Fâtiha’nın ardından kısa bir sure ya da en az üç kısa ayet oku.', 'After Al-Fatiha recite a short surah or at least three short verses.') },
  kunuttekbir: { ad: f('Kunut tekbiri', 'Qunut takbir'), poz: 'tekbir', komut: 'tekbir', oku: ['tekbir'], yap: f('Rükûya gitmeden ellerini kulak hizasına kaldır, tekbir al.', 'Before bowing, raise your hands to ear level and say the takbir.', ['Rükûya gitmeden ellerini göğüs hizasına kaldır, tekbir al.', 'Before bowing, raise your hands to chest level and say the takbir.']) },
  kunut: { ad: f('Kunut duaları', 'Qunut prayers'), poz: 'kiyam', komut: 'kiyam', oku: ['kunut1', 'kunut2'], yap: f('Ellerini yeniden bağla ve kunut dualarını oku. Bilmeyen “Rabbenâ âtinâ” duasını okuyabilir.', 'Fold your hands again and recite the qunut prayers. If you do not know them, you may recite “Rabbana atina”.') },
  ruku: { ad: f('Rükû', 'Bowing'), poz: 'ruku', komut: 'ruku', oku: ['tekbir'], yap: f('Tekbirle eğil. Sırtını ve başını düz bir çizgide tut, dizlerini parmakların açık şekilde kavra, ayaklarının üzerine bak.', 'Bow with a takbir. Keep back and head in one level line, hold your knees with spread fingers and look at your feet.', ['Tekbirle eğil. Erkekler kadar değil, sırtın biraz meyilli kalacak kadar eğil. Ellerini parmakların bitişik şekilde dizlerine koy, dizlerini hafif bük.', 'Bow with a takbir, less deeply than men, back slightly inclined. Rest your hands on your knees with fingers together and knees slightly bent.']) },
  rukut: { ad: f('Rükû tesbihi', 'Bowing tasbih'), poz: 'ruku', oku: ['rukut'], yap: f('Rükûda sakinleş ve tesbihi en az üç kez söyle.', 'Settle in the bow and say the tasbih at least three times.') },
  kavme: { ad: f('Doğrulma', 'Rising'), poz: 'kavme', komut: 'dogrul', oku: ['semi'], yap: f('“Semiallâhü limen hamideh” diyerek doğrul, ellerini yanlarına sal ve “Rabbenâ lekel hamd” de.', 'Rise saying “Sami’allahu liman hamidah”, let your arms hang at your sides and say “Rabbana lakal hamd”.') },
  secde: { ad: f('Secde', 'Prostration'), poz: 'secde', komut: 'secde', oku: ['tekbir'], yap: f('Tekbirle önce dizlerini, sonra ellerini, sonra alnını ve burnunu yere koy. Dirseklerini yanlarından ve yerden uzak tut, ayak parmakların kıbleye baksın.', 'With a takbir, place knees, then hands, then forehead and nose on the ground. Keep your elbows away from your sides and off the floor, toes towards the qibla.', ['Tekbirle önce dizlerini, sonra ellerini, sonra alnını ve burnunu yere koy. Kollarını vücuduna yakın tut, ayak parmakların kıbleye baksın.', 'With a takbir, place knees, then hands, then forehead and nose on the ground. Keep your arms close to your body, toes towards the qibla.']) },
  secdet: { ad: f('Secde tesbihi', 'Prostration tasbih'), poz: 'secde', oku: ['secdet'], yap: f('Secdede sakinleş ve tesbihi en az üç kez söyle.', 'Settle in prostration and say the tasbih at least three times.') },
  celse: { ad: f('İki secde arası oturuş', 'Sitting between prostrations'), poz: 'otur', komut: 'otur', oku: ['tekbir'], yap: f('Tekbirle doğrul. Sol ayağını yatırıp üzerine otur, sağ ayağını dik tut. Ellerini uyluklarına koy, “Sübhânallah” diyecek kadar bekle.', 'Sit up with a takbir. Sit on your left foot laid flat, keep the right foot upright. Rest your hands on your thighs and pause as long as saying “Subhanallah”.', ['Tekbirle doğrul. İki ayağını sağ tarafına çıkarıp otur. Ellerini uyluklarına koy, “Sübhânallah” diyecek kadar bekle.', 'Sit up with a takbir, both feet out to the right side. Rest your hands on your thighs and pause as long as saying “Subhanallah”.']) },
  secde2: { ad: f('İkinci secde', 'Second prostration'), poz: 'secde', komut: 'secde2', oku: ['tekbir', 'secdet'], yap: f('Tekbirle ikinci secdeye git ve tesbihi en az üç kez söyle.', 'Go into the second prostration with a takbir and say the tasbih at least three times.') },
  kalk: { ad: f('Sonraki rekâta kalkış', 'Rising to the next rakat'), poz: 'kiyam', komut: 'kalk', oku: ['tekbir'], yap: f('Tekbirle ayağa kalk ve ellerini yeniden bağla.', 'Stand up with a takbir and fold your hands again.') },
  ilkotur: { ad: f('İlk oturuş', 'First sitting'), poz: 'otur', komut: 'otur', oku: ['tekbir'], yap: f('Tekbirle doğrul ve otur. Sol ayağının üzerine otur, sağ ayağını dik tut, kucağına bak.', 'Sit up with a takbir on your left foot, right foot upright, looking at your lap.', ['Tekbirle doğrul ve iki ayağını sağa çıkararak otur, kucağına bak.', 'Sit up with a takbir with both feet out to the right, looking at your lap.']) },
  sonotur: { ad: f('Son oturuş', 'Final sitting'), poz: 'otur', komut: 'otur', oku: ['tekbir'], yap: f('Tekbirle doğrul ve son oturuşa geç. Sol ayağının üzerine otur, sağ ayağını dik tut, kucağına bak.', 'Sit up with a takbir for the final sitting, on your left foot with the right foot upright, looking at your lap.', ['Tekbirle doğrul ve son oturuşa geç. İki ayağını sağa çıkararak otur, kucağına bak.', 'Sit up with a takbir for the final sitting, both feet out to the right, looking at your lap.']) },
  tahiyyat: { ad: f('Ettehiyyâtü', 'At-Tahiyyat'), poz: 'otur', oku: ['tahiyyat'], yap: f('Ettehiyyâtü’yü oku. “Lâ ilâhe” derken sağ işaret parmağını kaldırıp “illallâh” derken indirmek sünnet sayılmıştır.', 'Recite At-Tahiyyat. Raising the right index finger at “la ilaha” and lowering it at “illallah” is regarded as sunnah.') },
  salbar: { ad: f('Allâhümme Salli ve Bârik', 'Allahumma Salli and Barik'), poz: 'otur', oku: ['salli', 'barik'], yap: f('Oturuşunu bozmadan Salli ve Bârik dualarını oku.', 'Remain seated and recite Salli and Barik.') },
  rabbena: { ad: f('Rabbenâ duaları', 'Rabbana prayers'), poz: 'otur', oku: ['rabbena1', 'rabbena2'], yap: f('Rabbenâ dualarını oku.', 'Recite the Rabbana prayers.') },
  selamsag: { ad: f('Sağa selam', 'Salam to the right'), poz: 'selamSag', komut: 'selam', oku: ['selam'], yap: f('Başını sağa çevir, omzuna bak ve selam ver.', 'Turn your head to the right, look at your shoulder and give the salam.') },
  selamsol: { ad: f('Sola selam', 'Salam to the left'), poz: 'selamSol', komut: 'selam', oku: ['selam'], yap: f('Başını sola çevir, omzuna bak ve selam ver.', 'Turn your head to the left, look at your shoulder and give the salam.') },
};
export const KOMUT = [['tekbir', 'Tekbir al', 'Say takbir'], ['kiyam', 'Kıyamda dur', 'Stand, fold hands'], ['ruku', 'Rükûya git', 'Bow'], ['dogrul', 'Doğrul', 'Rise'], ['secde', 'Secdeye git', 'Prostrate'], ['otur', 'Otur', 'Sit'], ['secde2', 'İkinci secdeye git', 'Second prostration'], ['kalk', 'Sonraki rekâta geç', 'Next rakat'], ['selam', 'Selam ver', 'Give salam']];
const ZS = ['s108', 's112', 's113', 's114'];

// tur: farz | vacip | sunnet...; mu: 'm' müekked, 'g' gayr-i müekked/nafile
export function namazKur(rekat, tur, mu, sadeceBir) {
  const L = [], ek = (id, r, x = {}) => L.push({ id, r, ...ADIM[id], ...x }); const farz = tur === 'farz', vitir = tur === 'vacip';
  for (let r = 1; r <= rekat; r++) {
    const yeni = r === 1 || (r === 3 && mu === 'g' && rekat === 4);
    if (r === 1) { ek('niyet', 1); ek('tekbir', 1); ek('kiyam', 1); }
    if (yeni) { ek('subhaneke', r); ek('euzu', r); } else ek('besmele', r);
    ek('fatiha', r); if (!farz || r <= 2) ek('zamm', r, { oku: [ZS[r - 1]] });
    if (vitir && r === 3) { ek('kunuttekbir', r); ek('kunut', r); }
    ek('ruku', r); ek('rukut', r); ek('kavme', r); ek('secde', r); ek('secdet', r); ek('celse', r); ek('secde2', r);
    if (sadeceBir) break;
    if (r === rekat) { ek('sonotur', r); ek('tahiyyat', r); ek('salbar', r); ek('rabbena', r); ek('selamsag', r); ek('selamsol', r); }
    else { if (r === 2) { ek('ilkotur', r); ek('tahiyyat', r); if (mu === 'g') ek('salbar', r); } ek('kalk', r + 1); }
  }
  return L;
}
export const HAZIRLIK = [
  { ad: f('Abdest ve gusül', 'Ablution'), m: f('Namazdan önce abdest alınır; gusül gerekiyorsa önce gusledilir. Su yoksa ya da kullanılamıyorsa teyemmüm yapılır. İlmihalde bunun adı hadesten taharettir.', 'Ablution is performed before prayer; if a full bath is required, it comes first. If water is missing or cannot be used, dry ablution is made. This is purification from ritual impurity.') },
  { ad: f('Beden, giysi ve yer temizliği', 'Clean body, clothes and place'), m: f('Bedende, giyside ve namaz kılınacak yerde namaza engel pislik bulunmamalıdır. Seccade temiz bir yüzey sağlar, şart değildir.', 'Body, clothes and the place of prayer must be free of impurity. A prayer rug provides a clean surface but is not itself required.') },
  { ad: f('Örtünme', 'Covering'), m: f('Erkekte göbek ile diz kapağının altı, kadında yüz, eller ve ayaklar dışında bütün beden örtülür. Giysi ten rengini göstermemelidir.', 'Men cover from the navel to below the knee; women cover the whole body except face, hands and feet. Clothing should not reveal the skin.', ['Yüz, eller ve ayaklar dışında bütün beden ve saçlar örtülür. Giysi ten rengini göstermemelidir.', 'The whole body and hair are covered except face, hands and feet. Clothing should not reveal the skin.']) },
  { ad: f('Kıbleye dönme', 'Facing the qibla'), m: f('Mekke’deki Kâbe yönüne dönülür. Camide mihrap bu yönü gösterir. Mescid-i Haram’da doğrudan Kâbe’nin kendisine dönülür. Karakterin şu an kıbleye dönük.', 'Turn towards the Kaaba in Mecca. In a mosque the mihrab shows this direction. In the Masjid al-Haram you face the Kaaba itself. Your character is facing the qibla now.') },
  { ad: f('Vakit', 'Time'), m: f('Her farz namaz kendi vakti içinde kılınır. Vakitleri Diyanet takviminden ya da ezandan takip edebilirsin.', 'Each obligatory prayer is prayed within its own time. Follow the official timetable or the call to prayer.') },
  { ad: f('Kamet', 'Iqama'), m: f('Tek başına kılan erkeğin de vaktin farzından önce kamet getirmesi sünnettir. Sünnet, vitir ve nafile namazlarda kamet getirilmez.', 'It is sunnah for a man, even praying alone, to say the iqama before the fard of each time. It is not said for sunnah, witr or voluntary prayers.', ['Kadınların kamet getirmesi gerekmez.', 'Women do not need to say the iqama.']) },
  { ad: f('Niyet', 'Intention'), m: f('Niyet kalpledir: hangi namazı kılacağını bilmektir. Dil ile söylemek güzel görülmüştür, şart değildir.', 'Intention is in the heart: knowing which prayer you are about to pray. Saying it aloud is considered good but is not required.') },
];
