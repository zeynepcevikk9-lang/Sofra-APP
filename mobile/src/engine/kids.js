// OTOMATİK KOPYA: engine/kids.mjs. Elle düzenleme; `npm run sync-engine` ile yenile.
/**
 * Çocuk tabağı notları. Genel mutfak bilgisidir, tıbbi tavsiye değildir.
 * Dayanak: CDC'nin boğulma riski taşıyan besinler listesi (bütün tane, sert çiğ sebze ve meyve, kuruyemiş,
 * iri et ve peynir parçası, kemik ve kılçık) ve iki yaş altında eklenmiş şekerden kaçınma, tuzu az tutma önerisi.
 */
import { parseAmount } from './amounts.js';
import { foldText } from './ingredients.js';

const NUTS = [[/^ceviz/, 'cevizi', 'ceviz'], [/^cam fistigi/, 'çam fıstığını', 'çam fıstığı'], [/^findik/, 'fındığı', 'fındık'], [/^badem/, 'bademi', 'badem'], [/fistik|fistigi|kaju|kestane/, 'kuruyemişi', 'kuruyemiş']];
/** Tuzun hamura, harca ya da suya karıştığı yemekler: pay sonradan ayrılamaz. */
const SALT_INSIDE = /kofte|borek|gozleme|pide|lahmacun|pogaca|manti|krep|pilav|dolma|sarma|ekmek|hamburger|pankek|makarna|eriste|penne|spagetti|lazanya|mucver/;
const BEANS = [[/nohut/, 'Nohutları'], [/fasulye$/, 'Fasulyeleri'], [/barbunya/, 'Barbunyaları'], [/borulce/, 'Börülceleri'], [/^bezelye/, 'Bezelyeleri']];
const BONY_FISH = /levrek|cipura|hamsi|alabalik|sardalya|palamut|istavrit|uskumru|lufer|mezgit/;
const upper = (text) => text.charAt(0).toLocaleUpperCase('tr-TR') + text.slice(1);

export function kidNotes(recipe, age) {
  const names = recipe.ingredients.map(([, name]) => foldText(name));
  const steps = recipe.instructions.map(foldText);
  const title = foldText(recipe.title);
  const baby = age === '12-23ay';
  const big = age === '4+';
  const has = (pattern) => names.some((name) => pattern.test(name));
  const says = (pattern) => steps.some((step) => pattern.test(step));
  /** Zorunlu blender adımı varsa taneler ve sert parçalar zaten ezilmiştir. */
  const smooth = steps.some((step) => /blender/.test(step) && !/istersen/.test(step));
  const raw = (recipe.role === 'salata' || recipe.role === 'kahvalti' || recipe.role === 'tatli') && !says(/firin|tencere|pisir|sote/);
  const notes = [];
  const add = (weight, kind, text) => notes.push({ weight, kind, text, choke: weight >= 50 && (kind === 'doku' || kind === 'verme' || /kılçık|kemi|üzüm|çekirde/.test(text)) });

  if (has(BONY_FISH)) add(100, 'ayir', big ? 'Balığın kılçığını ayıkla, öyle ver.' : 'Balığı küçük küçük didikle, kılçık kalmadığını parmağınla yoklayarak kontrol et.');
  else if (has(/somon/)) add(90, 'ayir', big ? 'Somonda kalan ince kılçıklara bak.' : 'Somonu küçük parçalara ayır, arada kalan ince kılçıklara parmağınla bak.');
  if (has(/kanat|incik|tavuk but|pirzola/)) add(96, 'ayir', big ? 'Eti kemiğinden ayırıp ver.' : 'Eti kemiğinden ayır ve küçük küçük didikle; kemikli parçayı eline verme.');

  const nut = names.map((name) => NUTS.find(([pattern]) => pattern.test(name))).find(Boolean);
  if (nut) add(94, big ? 'dikkat' : 'verme', big ? `${upper(nut[1])} ince kır, iri parça bırakma.` : `${upper(nut[1])} bütün ya da iri parça halinde verme; çocuğun payına ${nut[2]} koyma.`);
  if (has(/^kus uzumu|^kuru uzum/) && !big) add(88, 'ayir', 'Kuş üzümlerini çocuğun tabağından ayıkla.');
  if (has(/^misir$/) && !smooth && !big) add(86, 'doku', baby ? 'Mısır tanelerini bütün verme; ez ya da çocuğun payına hiç koyma.' : 'Mısır tanelerini çatalla ez, bütün bütün verme.');
  if (has(/^zeytin$/)) add(92, 'ayir', big ? 'Zeytinin çekirdeğini çıkar.' : 'Zeytinin çekirdeğini çıkar, kalanını küçücük doğra.');
  const bean = smooth ? null : names.map((name) => (/^taze /.test(name) ? null : BEANS.find(([pattern]) => pattern.test(name)))).find(Boolean);
  if (bean && !big) add(80, 'doku', `${bean[1]} çatalla ez, bütün tane halinde verme.`);

  if (raw && !smooth && !big) {
    if (has(/^havuc$/)) add(84, 'doku', 'Çiğ havuç serttir; ince rendele, parça ya da halka halinde verme.');
    if (has(/^elma$/)) add(84, 'doku', 'Çiğ elma serttir; kabuğunu soyup rendele ya da incecik dilimle.');
    if (has(/^salatalik$/)) add(70, 'doku', 'Salatalığı soyup incecik doğra, yuvarlak halka verme.');
    if (has(/lahana/)) add(72, baby ? 'verme' : 'doku', baby ? 'Çiğ lahana sert ve liflidir; çocuğun payına koyma.' : 'Çiğ lahanayı çok ince kıy.');
    if (has(/^marul$|^roka$/)) add(50, 'doku', 'Yeşil yaprakları incecik kıy.');
  }
  if (has(/^cilek$/) && !smooth && !big) add(78, 'doku', 'Çilekleri küçük doğra, bütün verme.');
  if (has(/^visne$|^kiraz$/)) add(90, 'ayir', big ? 'Vişnelerde çekirdek kalmadığına bak.' : 'Vişnelerde çekirdek kalmadığına bak, meyveleri ezerek ver.');
  if (has(/^hurma$|incir$/) && !big) add(76, 'doku', 'Bu tatlı yapışkandır; küçük parçalara böl, üst üste ağzına almasın.');

  if (!big) {
    if (/kofte/.test(title) && has(/kiyma|tavuk/)) add(81, 'doku', 'Köfteyi yuvarlak bırakma; küçük parçalara bölüp çatalla ez.');
    else if (has(/^dana|^kuzu/)) add(82, 'doku', 'Eti lif lif didikle; iri ya da sert et parçası verme.');
    else if (has(/tavuk gogsu|hindi/) && !smooth) add(81, 'doku', `${has(/hindi/) ? 'Hindiyi' : 'Tavuğu'} iri parça bırakma, küçük küçük didikle.`);
    if (has(/karides/)) add(80, 'doku', 'Karidesi küçücük doğra, bütün verme.');
    if (has(/peynir/) && (recipe.role === 'salata' || recipe.id === 'recipe_kahvalti_tabagi')) add(68, 'doku', 'Peyniri iri küp halinde verme, ufala.');
  }

  if (has(/aci biber|pul biber/)) add(big ? 60 : 87, 'ayir', 'Acıyı eklemeden önce çocuğun payını ayır.');
  else if (has(/^kori$/)) add(big ? 40 : 66, 'ayir', 'Köri acı gelebilir; çocuğun payını köriyi eklemeden ayır.');

  if (baby) {
    const sweet = recipe.ingredients.filter(([, name]) => /^(toz |pudra )?(seker|sekeri)$|^bal$/.test(foldText(name)));
    const pinch = sweet.length > 0 && sweet.every(([quantity]) => /kaşığı/.test(parseAmount(quantity)?.unit ?? ''));
    if (recipe.role === 'tatli' || recipe.role === 'icecek') {
      if (sweet.length) add(98, 'verme', recipe.role === 'icecek' ? 'İçinde eklenmiş şeker ya da bal var; iki yaşından önce verme. Yerine su yeter.' : 'İçinde eklenmiş şeker ya da bal var; iki yaşından önce verme. Yerine yumuşak, sade meyve hazırla.');
    } else if (sweet.length) add(83, 'ayir', pinch && has(/^bal$/) ? 'Çocuğun payına bal koyma.' : 'Çocuk için de pişiriyorsan şekeri hiç koyma.');
    if (has(/soya sosu/)) add(85, 'ayir', 'Soya sosu çok tuzludur; çocuğun payını sos eklemeden ayır.');
    else if (has(/^tuz$/) || says(/(^|[^a-z])tuz/)) add(79, SALT_INSIDE.test(title) ? 'dikkat' : 'ayir', SALT_INSIDE.test(title) ? 'Tuzu çok az koy; büyükler sofrada ekler.' : 'Tuzunu eklemeden önce çocuğun payını ayır.');
  } else if (!big && has(/soya sosu/)) add(65, 'dikkat', 'Soya sosu çok tuzludur; çocuğun payına az koy.');

  if (!big && has(/^yumurta$/) && /yumurta|menemen|omlet|cilbir/.test(title)) add(71, 'dikkat', 'Çocuğun yumurtası akışkan kalmasın; sarısı da tam pişsin.');
  if (recipe.role === 'icecek' && /cay|salep/.test(title)) add(45, 'dikkat', 'İçecek iyice ılımadan verme.');
  if (baby && !smooth) {
    if (/spagetti|noodle|makarna|eriste/.test(names.join(' '))) add(40, 'doku', 'Makarnayı yumuşak pişir, kısa kısa kes.');
    else if (has(/^(patates|havuc|kabak|karnabahar|kereviz|enginar)$/) && !raw) add(40, 'doku', 'Sebzeleri iyice yumuşat, çatalla ez.');
  }

  notes.sort((a, b) => b.weight - a.weight);
  // Gözetim notu yalnız gerçekten parça, tane ya da kılçık riski olan yemekte eklenir.
  const watched = !big && !smooth && notes.some((note) => note.choke);
  const top = notes.slice(0, big ? 2 : watched ? 3 : 4);
  // Şekerli tatlı zaten verilmeyecekse geri kalan hazırlık notları kafa karıştırır.
  if (baby && top[0]?.weight === 98) return [{ kind: top[0].kind, text: top[0].text }];
  if (watched) top.push({ kind: 'dikkat', text: 'Yemeğini dik oturarak yesin, sen de yanından ayrılma.' });
  return top.map(({ kind, text }) => ({ kind, text }));
}
