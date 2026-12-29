// OTOMATİK KOPYA: engine/ingredients.mjs. Elle düzenleme; `npm run sync-engine` ile yenile.
/**
 * Malzeme sözlüğü: tariflerdeki her malzemenin emojisi, market reyonu ve eşleşme grubu.
 *
 * Dolap eşleştirmesi alt metin aramasıyla değil bu sözlükle yapılır; böylece "biber"
 * yazan kullanıcıya "pul biber", "mısır" yazana "mısır unu" varmış gibi davranılmaz.
 */

export const AISLES = Object.freeze([
  { key: 'sebze', label: 'Sebze ve meyve', emoji: '🥬' },
  { key: 'et', label: 'Et, tavuk, balık', emoji: '🥩' },
  { key: 'sut', label: 'Süt ve kahvaltılık', emoji: '🧀' },
  { key: 'bakliyat', label: 'Bakliyat, makarna, un', emoji: '🌾' },
  { key: 'firin', label: 'Fırın ve yufka', emoji: '🥖' },
  { key: 'temel', label: 'Yağ, salça, baharat', emoji: '🫙' },
  { key: 'diger', label: 'Diğer', emoji: '🧺' },
]);

// ad | emoji | grup (boşsa kendisi) | ek yazılışlar
const TABLE = {
  sebze: `
soğan|🧅||kuru soğan,onion
kırmızı soğan|🧅|soğan
domates|🍅||tomato,çeri domates
patates|🥔||potato
havuç|🥕||carrot
limon|🍋||lemon
limon suyu|🍋|limon
sarımsak|🧄||garlic
sivri biber|🫑|biber|yeşil biber,çarliston biber,biber
dolmalık biber|🫑|biber
acı biber|🌶️|biber
maydanoz|🌿
dereotu|🌿
nane|🌿||taze nane,kuru nane
fesleğen|🌿
kabak|🥒||sakız kabağı
bal kabağı|🍠||balkabağı
salatalık|🥒||hıyar
marul|🥬||kıvırcık,göbek marul,lettuce
roka|🥬||arugula
semizotu|🥬
ıspanak|🥬
pazı|🥬
lahana|🥬||beyaz lahana
kırmızı lahana|🥬
patlıcan|🍆||eggplant
mantar|🍄||mushroom
brokoli|🥦
karnabahar|🥦
pırasa|🥬
kereviz|🥬
kereviz sapı|🥬
bamya|🫛
enginar|🥬
taze fasulye|🫛||yeşil fasulye
bezelye|🫛
mısır|🌽||konserve mısır
avokado|🥑||avocado
muz|🍌
elma|🍎||apple
çilek|🍓
portakal|🍊
ayva|🍐
vişne|🍒
zencefil|🫚`,
  et: `
kıyma|🥩||dana kıyma,köftelik kıyma
dana kuşbaşı|🥩|kırmızı et|kuşbaşı,dana eti
dana bonfile|🥩|kırmızı et|bonfile
kuzu incik|🍖|kırmızı et
tavuk göğsü|🍗|tavuk|tavuk,tavuk eti,tavuk bonfile
tavuk but|🍗|tavuk|but
tavuk kanat|🍗|tavuk|kanat
tavuk pirzola|🍗|tavuk
hindi göğsü|🍗||hindi
somon fileto|🐟|somon|somon
levrek|🐟
çipura|🐟
hamsi|🐟
alabalık|🐟
sardalya|🐟
karides|🦐
ton balığı|🐟||ton`,
  sut: `
yumurta|🥚||yumurtalar,egg
yumurta sarısı|🥚|yumurta
süt|🥛||milk
yoğurt|🥣||yogurt
süzme yoğurt|🥣|yoğurt
beyaz peynir|🧀|peynir|peynir
kaşar peyniri|🧀|peynir|kaşar
tereyağı|🧈
krema|🥛
zeytin|🫒
bal|🍯`,
  bakliyat: `
kırmızı mercimek|🫘
yeşil mercimek|🫘||mercimek
kuru nohut|🫘|nohut
haşlanmış nohut|🫘|nohut|nohut
kuru fasulye|🫘|kuru fasulye
haşlanmış kuru fasulye|🫘|kuru fasulye
haşlanmış barbunya|🫘||barbunya
haşlanmış börülce|🫘||börülce
pirinç|🍚
haşlanmış pirinç|🍚|pirinç
bulgur|🌾|pilavlık bulgur
pilavlık bulgur|🌾|pilavlık bulgur
ince bulgur|🌾
makarna|🍝|makarna|pasta
spagetti|🍝|makarna|spaghetti
penne|🍝|makarna
lazanya yaprağı|🍝||lazanya
erişte|🍝
noodle|🍜
şehriye|🍝
arpa şehriye|🍝
kuskus|🌾
tarhana|🥣
un|🌾
mısır unu|🌽
pirinç unu|🍚
irmik|🌾
nişasta|🌾
galeta unu|🍞
yulaf ezmesi|🌾||yulaf
ceviz|🌰
çam fıstığı|🌰
kuş üzümü|🍇
kuru incir|🫐||incir
hurma|🌴`,
  firin: `
ekmek|🍞
hamburger ekmeği|🍔
yufka|🫓
lavaş|🫓
tortilla|🫓
asma yaprağı|🍃||yaprak`,
  temel: `
zeytinyağı|🫒
sıvı yağ|🌻||ayçiçek yağı
salça|🥫||domates salçası,biber salçası
tuz|🧂
su|💧
sıcak su|💧|su
şeker|🍚||toz şeker
pudra şekeri|🍚
kekik|🌿
tarçın|🤎
pul biber|🌶️
karabiber|⚫
kimyon|🤎
köri|🟡
karanfil|🟤
vanilya|🤍
kakao|🍫
kabartma tozu|⚪
maya|⚪
nar ekşisi|🫙
soya sosu|🫙
salep|🥛
tahin|🫙`,
};

/** Alışverişte "muhtemelen evde vardır" diye ayrı gösterilenler. */
const STAPLES = new Set(['zeytinyağı', 'sıvı yağ', 'salça', 'şeker', 'un', 'kekik', 'pul biber', 'karabiber', 'kimyon', 'tarçın', 'nane', 'kabartma tozu', 'vanilya', 'nişasta']);
/** Hiç listelenmeyenler. */
const HIDDEN = new Set(['su', 'sıcak su', 'tuz']);

const folded = new Map();

export function foldText(value) {
  const text = String(value ?? '');
  // Menü motoru aynı kısa adları binlerce kez karşılaştırır; telefonda hissedilmesin diye saklanır.
  const known = folded.get(text);
  if (known !== undefined) return known;
  const result = text
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= 48) {
    if (folded.size > 3000) folded.clear();
    folded.set(text, result);
  }
  return result;
}

export const INGREDIENTS = Object.freeze(
  Object.entries(TABLE).flatMap(([aisle, rows]) =>
    rows.trim().split('\n').map((row) => {
      const [name, emoji, group, aliases] = row.split('|');
      return Object.freeze({ name, emoji, aisle, group: group || name, aliases: aliases ? aliases.split(',') : [], staple: STAPLES.has(name), hidden: HIDDEN.has(name) });
    }),
  ),
);

const byName = new Map(INGREDIENTS.map((item) => [foldText(item.name), item]));
const byAlias = new Map(INGREDIENTS.flatMap((item) => item.aliases.map((alias) => [foldText(alias), item])));

/** Yazılan adı sözlükteki malzemeye bağlar: tam ad → ek yazılış → çoğul eki atılmış hali. */
export function findIngredient(value) {
  const key = foldText(value);
  if (!key) return null;
  const direct = byName.get(key) ?? byAlias.get(key);
  if (direct) return direct;
  const singular = key.replace(/(lar|ler)$/, '');
  return singular === key ? null : byName.get(singular) ?? byAlias.get(singular) ?? null;
}

/** İki malzeme adı mutfakta birbirinin yerine geçer mi? (kaşar ↔ peynir evet, mısır ↔ mısır unu hayır) */
export function sameIngredient(a, b) {
  const first = findIngredient(a);
  const second = findIngredient(b);
  if (first && second) return first.group === second.group;
  return foldText(a) === foldText(b);
}

/** "yoğurdum", "ekmeği", "domatesler": sık ekler ve ünsüz yumuşaması tanınır. */
const SUFFIX = '(?:lar|ler)?(?:yi|yu|i|u|im|um|m|imiz|umuz|miz|muz)?';
function inflected(key) {
  const soft = { k: 'g', t: 'd', p: 'b' }[key.slice(-1)];
  return new RegExp(` (?:${key}${SUFFIX}${soft && key.length > 3 ? `|${key.slice(0, -1)}${soft}(?:i|u|im|um|imiz|umuz)` : ''}) `);
}
const longestFirst = [...byName, ...byAlias].sort((a, b) => b[0].length - a[0].length).map(([key, item]) => [inflected(key), item]);

/** Serbest cümlenin içinde geçen malzemeyi bulur; en uzun ad kazanır, kelime sınırına bakar. */
export function detectIngredient(text) {
  const words = ` ${foldText(text).replace(/[^a-z0-9]+/g, ' ').trim()} `;
  return longestFirst.find(([pattern]) => pattern.test(words))?.[1] ?? null;
}
