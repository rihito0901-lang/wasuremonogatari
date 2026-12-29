// ゲームのデータ定義（属性・スキル・特性・職業・モンスター・道具・装備）
export const ELEM = { h: '火', w: '水', s: '風', p: '草', d: '闇', '-': '無' };
// 火→草→闇→風→水→火 の順に強い
const BEATS = { h: 'p', p: 'd', d: 's', s: 'w', w: 'h' };
export const elemMul = (a, t) => a === '-' || t === '-' ? 1 : BEATS[a] === t ? 1.5 : BEATS[t] === a ? 0.67 : 1;
export const STATS = { hp: 'HP', mp: 'MP', atk: 'こうげき', def: 'ぼうぎょ', mag: 'まりょく', spd: 'すばやさ' };
export const STATUS = { slp: 'ねむり', psn: 'どく', par: 'まひ', sil: 'ちんもく' };

const BASE = { hp: [25, 5], mp: [8, 2.2], atk: [7, 2], def: [5.5, 1.7], mag: [6, 1.9], spd: [6.5, 1.5] };
export const statAt = (k, lv, pct) => Math.max(1, Math.floor((BASE[k][0] + BASE[k][1] * lv) * pct / 100));
export const needExp = lv => Math.floor(10 + 5.2 * Math.pow(lv, 1.55));
export const needJexp = jl => Math.floor(3 + jl * 1.5);
export const MAX_LV = 60, MAX_JLV = 15;

// id|名前|MP|対象|種類|威力|属性|追加効果
// 対象 e1=敵1体 ea=敵全体 er=敵ランダム a1=味方1人 aa=味方全体 self=自分
const SK = `
slash|なぎはらい|4|ea|phys|0.75|-|
cross|十文字ぎり|5|e1|phys|1.7|-|
helm|かぶとわり|4|e1|phys|1.2|-|def-1:100
focus|きあいだめ|3|self|buff|0|-|atk+2
gouha|ごうはざん|12|e1|phys|2.7|-|
combo|れんだ|4|e1|phys|0.6|-|hits3
quake|じならし|6|ea|phys|0.8|-|spd-1:40
chi|しんこきゅう|3|self|heal|1.1|-|
hundred|ひゃくれつ拳|13|er|phys|0.62|-|hits7
poka|ポカポカ|3|e1|mag|1.3|h|
atsu|アツアツ|8|ea|mag|1.1|h|
gutsu|グツグツ|16|ea|mag|1.8|h|
shito|シトシト|3|e1|mag|1.3|w|
zaa|ザアザア|8|ea|mag|1.1|w|
kin|ヒュンヒュン|3|e1|mag|1.3|s|
jan|ビュウビュウ|8|ea|mag|1.1|s|
finale|グランドフィナーレ|15|ea|mag|1.8|s|
pera|ザワザワ|3|e1|mag|1.3|p|
basa|ワッサワサ|8|ea|mag|1.1|p|
moya|モヤモヤ|3|e1|mag|1.3|d|
zoku|ゾクゾク|8|ea|mag|1.1|d|
nade|ナデナデ|3|a1|heal|1.4|-|
gyu|ギュッ|8|a1|heal|3.2|-|
yoshi|ヨシヨシ|10|aa|heal|1.2|-|
muku|ムクムク|14|a1|revive|0.5|-|
sukkiri|スッキリ|3|a1|cure|0|-|
ikeike|イケイケ|6|aa|buff|0|-|atk+1
kachi|カチカチ|6|aa|buff|0|-|def+1
kibi|キビキビ|6|aa|buff|0|-|spd+1
pikan|ピカーン|6|aa|buff|0|-|mag+1
uto|ウトウト|5|ea|status|0|-|slp:45
biri|ビリビリ|4|e1|mag|0.8|s|par:55
chiku|チクチク|3|e1|phys|0.9|-|psn:75
eeto|シーッ！|5|ea|status|0|-|sil:50
steal|ぬすむ|2|e1|steal|0.7|-|
sneak|ふいうち|4|e1|phys|1.35|-|pri
dash|はやあし|3|self|buff|0|-|spd+2
cheer|がんばれコール|4|a1|buff|0|-|atk+1 def+1
allout|いっせいのせ|9|er|phys|0.6|-|hits5
bond|きずなのわ|12|aa|heal|0.9|-|atk+1
coin|こぜにシャワー|5|ea|phys|0.85|-|
scan|みさだめ|1|e1|scan|0|-|
hsword|ねっけつ剣|6|e1|phys|1.8|h|
wsword|しずく剣|6|e1|phys|1.8|w|
ssword|つむじ剣|6|e1|phys|1.8|s|
magic5|ごしき剣|15|er|phys|0.75|h|hits5 rainbow
guardall|みんなの盾|8|aa|buff|0|-|def+2
light|ひかりの剣|9|e1|phys|2|-|drain30
prayer|おもいやり|14|aa|heal|1.8|-|cure
nui|かげぬい|6|e1|phys|1.4|d|par:45
clone|かげぶんしん|6|self|buff|0|-|atk+1 spd+2
yami|やみうち|13|e1|phys|2.6|d|pri
recall|めいそう|0|self|mp|0.25|-|
dance|うずまきの舞|7|ea|phys|0.95|-|spd-1:40
hdance|ほのおの舞|12|ea|phys|1.35|h|
snatch|よこどり|4|e1|phys|1.3|-|drain50
jackpot|おおもうけ斬り|13|e1|phys|2.4|-|crit30
roar|おおごうれい|14|er|phys|0.68|-|hits7
acid|とけるくすり|7|ea|mag|0.8|w|def-1:70
bomb|ばくはつフラスコ|12|ea|mag|1.6|h|
elixir|ひみつのくすり|14|aa|heal|1.5|-|mag+1
namesword|星のつるぎ|20|e1|phys|3.6|-|
memory|いのりの光|20|aa|heal|2.6|-|cure atk+1
stoptime|じかんよとまれ|14|ea|status|0|-|par:60
rewind|ときもどし|16|a1|revive|1|-|
comet|ながれぼし|18|er|mag|0.95|-|hits6
forget|星のまたたき|10|self|heal|4|-|cure
blank|ブラックホール|16|e1|mag|3|d|sil:60
depart|旅団とつげき|18|ea|phys|1.9|-|
timetable|旅団の号令|8|aa|buff|0|-|spd+2 atk+1
warmkick|ひのこキック|2|e1|phys|1.3|h|
ring|はばたき|3|ea|mag|0.75|s|
splash|バシャッ|2|e1|mag|1.15|w|
crust|カチンとかまえる|3|self|buff|0|-|def+2
rub|かじりつく|2|e1|phys|1.2|p|atk-1:35
drainbat|血をすう|3|e1|mag|0.8|d|drain60
peck|つつく|2|e1|phys|1.2|s|
bone|ホネなげ|4|e1|phys|1.5|-|
tongue|ベロのムチ|4|e1|phys|1.2|w|spd-1:60
stone|石つぶて|3|e1|phys|1.25|-|
beep|キィーンというこえ|4|e1|mag|1.2|s|sil:40
wrap|ねばねば糸|3|e1|phys|1|d|spd-1:80
silence|ぶきみな目|4|ea|status|0|d|sil:45
sunburn|てりつける光|5|e1|mag|1.6|h|
snooze|うとうと花粉|4|ea|status|0|-|slp:50
later|どっしりアタック|3|e1|phys|1|-|spd-2:60
tea|あさつゆ|5|aa|heal|0.8|w|
jingle|ツメをたてる|2|e1|phys|1.3|d|crit20
ribbon|ツルしばり|5|e1|phys|1.2|p|par:35
bite|ガブリ|4|e1|phys|1.6|p|
ink|あやしいきり|6|ea|mag|0.95|d|atk-1:30
typo|ハリをとばす|5|e1|mag|1.5|p|def-1:40
hum|あわぶくの歌|6|ea|mag|1|w|slp:15
noodle|もえる息|6|e1|mag|1.8|h|
notify|はやての羽|5|e1|mag|1.6|s|pri
shadow|かげのツメ|5|e1|phys|1.6|d|spd-1:50
stitch|ペロペロなめる|7|a1|heal|2.2|-|
swing|しっぽ大回転|6|ea|phys|0.9|s|
punch|大ぶりパンチ|5|e1|phys|1.8|p|
reflect|おそろしい影|7|ea|mag|1.15|d|
drop|もえる体当たり|8|e1|phys|2.1|h|
msg999|カエルの大合唱|8|ea|mag|0.9|w|
rusu|ゲロゲロこもり歌|6|ea|status|0|w|slp:35
tsuzuku|じこしゅうふく|6|self|heal|1.6|-|
chapter|がれきの雨|9|ea|mag|1.05|-|
inspect|黒騎士の一閃|8|e1|phys|1.7|-|par:30
lastcall|あらしの剣|10|ea|mag|1.15|s|spd-1:40
eatname|星をくらう|8|e1|mag|1.6|d|sil:50
nobody|終わりの闇|10|ea|mag|1.2|d|
flower|星のひかり|6|aa|heal|1.3|-|cure
minus|王者のさけび|5|e1|mag|1.7|-|atk-1:50 mag-1:50
godmemo|星空のうねり|12|ea|mag|1.5|p|
erase|大のみこみ|12|e1|mag|2.2|p|
trash|大あばれ|8|ea|phys|1.1|-|
pile|いばらの波|9|ea|mag|1.1|p|
sweep|大なみ|9|ea|phys|1.15|w|spd-1:40
`;
export const SKILLS = {};
for (const line of SK.trim().split('\n')) {
  const [id, n, mp, t, k, p, e, x] = line.split('|');
  const s = { id, n, mp: +mp, t, k, p: +p, e, hits: 1, st: [], buff: [] };
  for (const w of (x || '').split(' ').filter(Boolean)) {
    let m;
    if ((m = w.match(/^hits(\d)/))) s.hits = +m[1];
    else if ((m = w.match(/^drain(\d+)/))) s.drain = +m[1] / 100;
    else if ((m = w.match(/^crit(\d+)/))) s.crit = +m[1];
    else if ((m = w.match(/^(slp|psn|par|sil):(\d+)/))) s.st.push([m[1], +m[2]]);
    else if ((m = w.match(/^(atk|def|mag|spd)([+-]\d)(?::(\d+))?/))) s.buff.push([m[1], +m[2], +(m[3] || 100)]);
    else s[w] = true; // pri cure rainbow
  }
  SKILLS[id] = s;
}
const TGT = { e1: '敵1体', ea: '敵全体', er: '敵ランダム', a1: '味方1人', aa: '味方全体', self: '自分' };
export function skillDesc(s) {
  const o = [];
  const to = TGT[s.t];
  if (s.k === 'phys' || s.k === 'mag') o.push(`${to}に${s.e !== '-' ? ELEM[s.e] + '属性の' : ''}${s.k === 'phys' ? '物理' : '魔法'}攻撃${s.hits > 1 ? s.hits + '回' : ''}（威力${Math.round(s.p * 100)}）`);
  if (s.k === 'heal') o.push(`${to}のHPを${s.p >= 2.5 ? 'とても大きく' : s.p >= 1.5 ? '大きく' : ''}回復`);
  if (s.k === 'revive') o.push(`たおれた味方をHP${s.p * 100}%で復活`);
  if (s.k === 'cure') o.push(`${to}の状態異常を治す`);
  if (s.k === 'steal') o.push('攻撃しながら道具をぬすむ');
  if (s.k === 'scan') o.push('敵のHP・弱点・落とす物を見ぬく');
  if (s.k === 'mp') o.push(`自分のMPを${s.p * 100}%回復`);
  if (s.st.length) o.push(s.st.map(([a, c]) => `${c}%で${STATUS[a]}`).join('、') + (s.k === 'status' ? `（${to}）` : ''));
  if (s.buff.length) o.push((s.k === 'buff' ? to + 'の' : '') + s.buff.map(([a, v, c]) => `${STATS[a]}${v > 0 ? 'アップ' : 'ダウン'}${Math.abs(v) > 1 ? '大' : ''}${c < 100 ? `(${c}%)` : ''}`).join('・'));
  if (s.drain) o.push('与えたダメージでHP回復');
  if (s.cure && s.k !== 'cure') o.push('状態異常も治す');
  if (s.pri) o.push('先に動ける');
  if (s.crit) o.push('かいしんが出やすい');
  if (s.rainbow) o.push('属性は毎回かわる');
  return o.join('。');
}

export const TRAITS = {
  crit: ['するどい目', 'かいしんの確率+10%'], eva: ['ひらり', '8%で攻撃をよける'],
  regen: ['じわじわ回復', '毎ターンHPが5%回復'], mpregen: ['ひらめき', '毎ターンMPが4%回復'],
  counter: ['しかえし', '物理攻撃をうけると25%で反撃'], guts: ['ふんばり', '戦闘中1回だけHP1でたえる'],
  first: ['せっかち', '最初のターンは必ず先に動く'], tame: ['まもの好き', 'たおした魔物が 仲間になりやすい'],
  gold: ['ちょきん上手', '手に入るお金+30%'], exp: ['まなび上手', '経験値+15%'],
  drop: ['ひろいもの上手', '道具を拾う確率2倍'], autodef: ['かまえ', '戦闘開始時ぼうぎょアップ'],
  autoatk: ['やるき', '戦闘開始時こうげきアップ'], uph: ['火のこころ', '火属性の威力+20%'],
  upw: ['水のこころ', '水属性の威力+20%'], ups: ['風のこころ', '風属性の威力+20%'],
  upp: ['草のこころ', '草属性の威力+20%'], upd: ['闇のこころ', '闇属性の威力+20%'],
  healup: ['やさしい手', '回復量+25%'], tough: ['じょうぶな体', '状態異常になりにくい'],
  twice: ['すばやい手', '15%でもう一度動く'], pinch: ['どたんば力', 'HP3割以下で攻撃と魔法+40%'],
  leech: ['いのちすい', '敵をたおすとHP15%回復'], save: ['せつやく', '消費MP25%カット'],
  mwall: ['魔法のころも', '魔法ダメージ-15%'], pwall: ['ぶあつい皮', '物理ダメージ-12%'],
  leader: ['リーダー', '連れている魔物の攻撃・防御・魔力+15%'], quiet: ['ぬきあし', '敵に出会いにくい'],
  sense: ['さがしもの名人', 'かくされた物がキラッと光って見える'], metal: ['ピカピカ', 'ほとんどのダメージが1になる'],
};

// 職業: mul=能力%, tree=8ノード  s:スキル p:能力% t:特性
// 形: 0 → 1,2 → 3,4 → 5,6 → 7（7は5か6のどちらか）
const J = (n, c, hat, mul, d, br, tree, req) => ({ n, c, hat, mul, d, br, tree: tree.split(' '), req });
export const JOBS = {
  sword: J('剣士', 'r', 'band', [112, 80, 118, 108, 80, 100], '剣で戦う基本の前衛。', ['たちすじ', 'まもり'], 's:slash s:cross p:def+5 p:atk+5 s:helm t:crit s:focus s:gouha'),
  fist: J('格闘家', 'o', 'band', [120, 60, 112, 95, 70, 120], '手数と体力で押す。', ['れんげき', 'からだ'], 's:combo p:atk+5 p:hp+6 s:quake s:chi t:counter t:guts s:hundred'),
  mage: J('魔術師', 'p', 'wiz', [82, 140, 72, 82, 128, 100], 'オノマトペの呪文を使う。', ['あつい', 'つめたい'], 's:poka s:atsu s:shito p:mag+5 s:zaa t:uph t:save s:gutsu'),
  heal: J('癒し手', 'w', 'band', [95, 135, 78, 98, 118, 92], '回復のスペシャリスト。', ['いやし', 'まもり'], 's:nade s:yoshi s:sukkiri p:mp+8 s:kachi t:healup p:def+5 s:muku'),
  thief: J('盗賊', 'g', 'band', [92, 85, 102, 88, 88, 132], '素早さと盗みが得意。', ['てくせ', 'しのび'], 's:sneak s:steal s:chiku t:drop p:spd+6 t:sense t:eva s:snatch'),
  tamer: J('魔物使い', 'i', 'cap', [102, 105, 95, 95, 102, 100], 'モンスターと心を通わせる。', ['よぶ', 'つなぐ'], 's:cheer t:tame p:hp+5 s:allout s:nade p:spd+4 t:leader s:bond'),
  music: J('音楽家', 'm', 'cap', [90, 120, 80, 90, 115, 112], '音で味方を助け敵をねむらせる。', ['おうえん', 'かなでる'], 's:kin s:ikeike s:uto s:kibi s:jan p:mp+6 t:ups s:finale'),
  picker: J('商人', 't', 'cap', [105, 90, 105, 102, 88, 98], 'お金と目利きの商売人。', ['もうけ', 'めきき'], 's:coin t:gold s:scan p:atk+4 t:sense t:drop t:exp s:jackpot'),
  mswd: J('魔法剣士', 'b', 'band', [108, 115, 120, 102, 118, 105], '剣に属性をまとわせる。', ['ほのお', 'しずく'], 's:hsword p:atk+6 s:wsword s:ssword p:mag+6 t:autoatk t:save s:magic5', { sword: 7, mage: 7 }),
  pala: J('聖騎士', 'y', 'helm', [128, 105, 112, 130, 105, 82], 'みんなを守る盾。', ['ひかり', 'たて'], 's:guardall s:light p:def+8 s:gyu t:pwall p:hp+8 t:mwall s:prayer', { sword: 7, heal: 7 }),
  ninja: J('忍者', 'n', 'hood', [98, 95, 122, 88, 100, 142], '影にひそむ早わざ使い。', ['かげ', 'はやさ'], 's:nui p:atk+6 s:clone t:upd t:eva t:first t:twice s:yami', { thief: 7, fist: 7 }),
  sage: J('賢者', 'c', 'wiz', [92, 160, 72, 92, 142, 105], '攻撃も回復もこなす。', ['ちえ', 'なさけ'], 's:recall s:kin s:gyu s:basa p:mag+8 s:zoku t:mpregen s:comet', { mage: 7, heal: 7 }),
  dancer: J('舞闘家', 'm', 'band', [112, 105, 120, 92, 95, 132], '踊りながら戦う。', ['なつの舞', 'かぜの舞'], 's:dance p:atk+6 p:spd+8 t:counter s:kibi t:uph t:eva s:hdance', { fist: 7, music: 7 }),
  kaitou: J('怪盗', 'q', 'top', [102, 100, 118, 92, 105, 135], '華麗に盗み、華麗に去る。', ['いただき', 'よこく'], 's:snatch s:steal s:eeto p:atk+6 t:quiet t:crit t:leech s:jackpot', { thief: 7, picker: 7 }),
  doctor: J('魔物博士', 'i', 'glass', [112, 118, 98, 105, 115, 108], '魔物の力を引き出す研究者。', ['ごうれい', 'けんきゅう'], 's:cheer s:roar t:tame p:hp+8 s:scan t:leader t:exp s:bond', { tamer: 7, music: 7 }),
  alche: J('錬金術師', 'y', 'glass', [102, 130, 88, 98, 132, 98], '薬とフラスコの達人。', ['やくひん', 'ばくはつ'], 's:acid s:elixir s:bomb t:healup p:mag+6 p:mp+8 t:drop s:gutsu', { mage: 7, picker: 7 }),
  hero: J('勇者', 'r', 'crown', [132, 125, 132, 122, 122, 118], '星に選ばれし者。', ['ゆうき', 'きぼう'], 's:light p:atk+8 p:hp+8 t:pinch s:prayer t:guts t:regen s:namesword', { mswd: 8, pala: 8 }),
  chrono: J('時空師', 'l', 'wiz', [105, 150, 108, 105, 142, 145], '時間のすきまを歩く。', ['とめる', 'もどす'], 's:stoptime p:spd+8 s:rewind t:first t:mpregen t:twice p:mag+8 s:comet', { sage: 8, ninja: 8 }),
  lost: J('星の子', 'h', 'ghost', [115, 115, 115, 115, 130, 115], '夜空から来た、ふしぎな力の持ち主。', ['またたき', 'よぞら'], 's:forget s:moya p:mag+8 s:zoku t:eva t:upd t:tough s:blank', { secret: '雲の上の庭で、星の石にふれる' }),
  station: J('旅団長', 'n', 'helm', [125, 125, 125, 125, 115, 125], '星くずの旅団をひきいる者。', ['すすめ', 'まもれ'], 's:timetable p:atk+8 s:guardall t:autoatk t:autodef t:regen t:exp s:depart', { secret: '3つの頼みごとを、かなえる' }),
};

// モンスター: [名前, 属性, [hp,mp,atk,def,mag,spd], 特性, 覚える技, 図鑑文, レア度(よびやすさ%), 落とす物]
const M = (n, e, b, tr, sk, d, tame, drop) => ({ n, e, b, tr, sk, d, tame, drop });
export const MONS = {
  poyon: M('ポヨン', 'w', [108, 85, 88, 100, 85, 78], 'regen', [[1, 'splash'], [5, 'nade'], [14, 'zaa'], [22, 'yoshi'], [32, 'sweep']], '頭に ふたばを はやしたスライム。晴れた日は ひなたぼっこで ふくらむ。', 70, 'candy'),
  piyo: M('ヒヨッピ', 's', [78, 80, 90, 72, 85, 122], 'eva', [[1, 'peck'], [8, 'kin'], [15, 'notify'], [24, 'kibi'], [32, 'finale']], '好奇心いっぱいの ヒヨコ。大きくなったら ドラゴンになると 信じている。', 70, 'candy'),
  chuta: M('チュータロ', '-', [88, 80, 98, 82, 78, 112], 'drop', [[1, 'rub'], [6, 'jingle'], [14, 'steal'], [22, 'combo'], [30, 'snatch']], '食いしんぼうの ネズミ。ほっぺの中に 三日ぶんの おやつを かくしている。', 65, 'candy'),
  kinoko: M('カサキノコ', 'p', [105, 90, 80, 105, 95, 65], 'counter', [[1, 'pera'], [8, 'snooze'], [14, 'chiku'], [20, 'basa'], [29, 'pile']], '雨の次の日に ぞろぞろ歩きだす キノコ。食べると 笑いが 止まらなくなる。', 60, 'herb'),
  buzz: M('ハチブン', 's', [82, 85, 105, 78, 80, 125], 'first', [[1, 'chiku'], [7, 'peck'], [15, 'sneak'], [24, 'combo'], [33, 'hundred']], '花のみつを あつめる 働きバチ。昼休みは きっかり 一時間とる。', 55, 'needle'),
  tsuno: M('ツノウサ', 'p', [100, 70, 110, 95, 70, 108], 'autoatk', [[1, 'rub'], [8, 'helm'], [16, 'dash'], [23, 'cross'], [32, 'gouha']], '小さなツノが 自慢の ウサギ。こわがりなのに、逃げる方向が いつも まえ。', 55, 'candy'),
  denden: M('デンデロ', 'w', [112, 95, 72, 125, 90, 48], 'pwall', [[1, 'shito'], [6, 'crust'], [14, 'kachi'], [22, 'zaa'], [30, 'prayer']], '家を せおって旅する カタツムリ。三年前に となり村を 出発した。', 60, 'herb'),
  koumori: M('パタコウモリ', 'd', [86, 100, 88, 78, 100, 118], 'eva', [[1, 'drainbat'], [7, 'beep'], [16, 'moya'], [25, 'zoku']], 'さかさまで 眠る コウモリ。起きるとき 毎朝 頭を ぶつけている。', 60, 'drink'),
  kumo: M('ヤツデグモ', 'd', [98, 80, 102, 92, 78, 105], 'counter', [[1, 'wrap'], [9, 'chiku'], [17, 'nui'], [26, 'shadow']], '目が多いので、かくれんぼの オニだけは だれにも 負けない。', 50, 'needle'),
  goro: M('イワゴツ', '-', [112, 60, 105, 135, 60, 50], 'pwall', [[1, 'stone'], [8, 'crust'], [16, 'quake'], [25, 'helm'], [33, 'gouha']], '百年に いちど 寝返りをうつ 岩の魔物。近ごろ 寝つきが 悪い。', 50, 'herb'),
  sasori: M('ハサミサソリ', 'h', [105, 85, 112, 108, 82, 90], 'crit', [[1, 'chiku'], [10, 'helm'], [18, 'hsword'], [27, 'hdance']], '砂にかくれて 獲物を待つ サソリ。待ちくたびれて よく寝ている。', 45, 'needle'),
  toge: M('サボテンボウ', 'p', [118, 95, 92, 112, 92, 58], 'counter', [[1, 'typo'], [10, 'pera'], [18, 'crust'], [26, 'pile']], 'だれとでも ハグしたい サボテン。まだ いちども 成功していない。', 45, 'herb'),
  hebi: M('トグロヘビ', 'd', [98, 90, 106, 85, 92, 110], 'leech', [[1, 'bite'], [9, 'silence'], [18, 'shadow'], [27, 'yami']], 'とぐろを巻くのが 上手な ヘビ。ほどきかたは 毎回 わすれる。', 45, 'medicine'),
  hineko: M('ヒノネコ', 'h', [92, 110, 98, 82, 115, 118], 'uph', [[1, 'poka'], [6, 'warmkick'], [16, 'atsu'], [25, 'bomb'], [34, 'gutsu']], 'しっぽに 火がともる ネコ。冬の夜は どの家でも 大かんげいされる。', 40, 'drink'),
  condor: M('サバクワシ', 's', [95, 90, 115, 85, 88, 128], 'crit', [[1, 'peck'], [10, 'notify'], [18, 'swing'], [28, 'ssword']], '砂漠の空を おさめる ワシ。高い所から 宝箱の 場所を ぜんぶ見ている。', 40, 'coinbag'),
  iwagame: M('イワガメ', 'w', [128, 95, 88, 135, 90, 45], 'autodef', [[1, 'later'], [9, 'tea'], [18, 'guardall'], [26, 'zaa'], [33, 'prayer']], 'こうらに 苔が はえるほど 長生きの カメ。むかしの勇者を 見たことがある。', 38, 'herb'),
  goosto: M('ふわりオバケ', 'd', [92, 125, 75, 85, 120, 105], 'mwall', [[1, 'moya'], [13, 'uto'], [19, 'zoku'], [28, 'blank']], 'おどかすのが 大好きな オバケ。じぶんの かげに いちばん おどろく。', 38, 'drink'),
  mimikku: M('ガブリ箱', '-', [118, 80, 125, 112, 80, 82], 'gold', [[1, 'bite'], [13, 'coin'], [21, 'combo'], [30, 'jackpot']], '宝箱に化けた 魔物。ほんものの 宝を なかで 大事に あたためている。', 30, 'coinbag'),
  gargo: M('ガーゴイル', 's', [108, 100, 112, 115, 100, 100], 'mwall', [[1, 'ring'], [13, 'kin'], [21, 'jan'], [30, 'comet']], '塔を まもる 石の番人。鳩に とまられても、まゆひとつ うごかさない。', 35, 'needle'),
  hitodama: M('ヒトダマ', 'h', [85, 135, 65, 80, 132, 112], 'mpregen', [[1, 'poka'], [14, 'eeto'], [20, 'atsu'], [29, 'gutsu']], 'ゆらゆら 青い ほのお。道に迷った 旅人を、そっと 出口まで 送る。', 35, 'drink'),
  ookami: M('ヨルオオカミ', 'd', [108, 85, 128, 92, 82, 128], 'autoatk', [[1, 'shadow'], [19, 'combo'], [26, 'nui'], [34, 'yami']], '月夜の森の 狩人。とおぼえの 練習は、だれもいない 場所で している。', 30, 'needle'),
  fukuro: M('ヨフカシフクロウ', 's', [102, 125, 85, 95, 126, 102], 'save', [[1, 'notify'], [19, 'uto'], [25, 'jan'], [34, 'finale']], '森いちばんの ものしり。朝に 弱いので、授業は 夜にしか ひらかない。', 30, 'drink'),
  treant: M('オバケの木', 'p', [138, 100, 100, 128, 100, 45], 'regen', [[1, 'ribbon'], [19, 'basa'], [25, 'kachi'], [33, 'pile']], '根っこで 歩く 古い木。枝に 巣を作られると、うごけなくなる やさしい性格。', 30, 'herb'),
  yousei: M('ハナヨウセイ', 'w', [92, 145, 70, 85, 125, 125], 'healup', [[1, 'hum'], [18, 'gyu'], [24, 'flower'], [32, 'prayer']], '花の みつと いたずらが 好きな 妖精。ねむった人の かみを むすぶ。', 28, 'pudding'),
  kuma: M('アバレグマ', 'h', [142, 65, 130, 108, 70, 78], 'guts', [[1, 'punch'], [20, 'stitch'], [27, 'quake'], [35, 'gouha']], '力じまんの 大グマ。おなかが いっぱいのときは、とても 話がわかる。', 25, 'pudding'),
  gaikotsu: M('ガイコツ兵', 'd', [105, 85, 130, 100, 85, 112], 'guts', [[1, 'bone'], [25, 'slash'], [30, 'cross'], [38, 'yami']], '魔王城の 見張り。カルシウムの 話になると、とたんに 早口になる。', 25, 'needle'),
  yoroi: M('さまようカブト', '-', [118, 75, 125, 140, 75, 68], 'pwall', [[1, 'helm'], [25, 'guardall'], [31, 'cross'], [38, 'gouha']], 'なかみの ない ヨロイ。主人の 帰りを 待って、毎晩 じぶんを みがく。', 25, 'needle'),
  kodora: M('チビドラゴン', 'h', [125, 110, 125, 112, 122, 95], 'uph', [[1, 'noodle'], [26, 'swing'], [32, 'hdance'], [40, 'gutsu']], 'ほのおの 息が 自慢の 子ども竜。くしゃみのほうが 強い。', 20, 'pudding'),
  akuma: M('コアクマ', 'd', [102, 135, 92, 92, 132, 112], 'twice', [[1, 'reflect'], [26, 'eeto'], [32, 'zoku'], [38, 'nobody']], 'いたずらの 計画書を まいにち 書く 小悪魔。だいたい 三日で あきる。', 22, 'drink'),
  pikari: M('ピカリトカゲ', '-', [18, 120, 80, 400, 90, 220], 'metal', [[1, 'jingle'], [15, 'dash'], [25, 'coin'], [35, 'comet']], '全身が 金色の めずらしい トカゲ。見つかると 全力で 逃げる。', 8, 'coinbag'),
  yuniko: M('ユニコーン', 'w', [120, 140, 100, 110, 132, 122], 'healup', [[1, 'light'], [30, 'prayer'], [36, 'comet'], [42, 'memory']], '雲の上を かける 一角の馬。心の すんだ人の 前にだけ すがたを見せる。', 15, 'pudding'),
  griffon: M('グリフォン', 's', [125, 110, 140, 105, 105, 140], 'twice', [[1, 'minus'], [30, 'ssword'], [36, 'hundred'], [44, 'finale']], 'ワシの つばさと ライオンの 体を もつ 空の王者。ほめられると 弱い。', 12, 'ticket'),
  hoshinoko: M('ホシノコ', 's', [120, 145, 95, 115, 140, 115], 'regen', [[1, 'flower'], [20, 'jan'], [30, 'prayer'], [40, 'memory']], '夜空から 落ちてきた 星の子ども。ねがいごとを 聞くのが だいすき。', 0, 'pudding'),
  // ボス
  gamadanna: M('ガマダンナ', 'w', [620, 300, 105, 100, 105, 85], 'mwall', [[1, 'msg999'], [1, 'tongue'], [1, 'rusu'], [1, 'splash']], '洞くつの 主を なのる 大ガエル。星のかけらを アメ玉と まちがえて のみこんだ。', 0, 'ribbon1'),
  goldom: M('守護巨人ゴルドム', 's', [780, 400, 110, 108, 112, 95], 'mpregen', [[1, 'chapter'], [1, 'stone'], [1, 'tsuzuku'], [1, 'quake'], [1, 'jan']], '賢者の塔を まもる 岩の巨人。主が いなくなった あとも、命令を まもり続けた。', 0, 'pudding'),
  valdo: M('黒騎士ヴァルド', 'd', [860, 400, 122, 112, 112, 112], 'counter', [[1, 'inspect'], [1, 'lastcall'], [1, 'shadow'], [1, 'nui']], '魔王に つかえる 黒い騎士。かつては 王国一と うたわれた 騎士団長だった。', 0, 'pudding'),
  maou: M('魔王ゾルガ', 'd', [1150, 900, 122, 115, 125, 112], 'tough', [[1, 'eatname'], [1, 'nobody'], [1, 'zoku'], [1, 'silence'], [1, 'shadow']], '世界を 夜に とざそうとする 魔王。ときどき、夜明けの方角を 見ている。', 0, 'pudding'),
  kujira: M('星くいクジラ', 'w', [1550, 999, 124, 116, 124, 125], 'twice', [[1, 'godmemo'], [1, 'erase'], [1, 'stoptime'], [1, 'comet'], [1, 'tsuzuku']], '夜空を およぎ、星を たべて生きる 大クジラ。千年ぶりに 目をさました。', 0, 'pudding'),
  kachou: M('火炎鳥ホムラ', 'h', [900, 500, 110, 110, 105, 80], 'uph', [[1, 'trash'], [1, 'drop'], [1, 'ring'], [1, 'focus']], '火山から 飛んできた 火の鳥。通ったあとの 雪は、一晩で 花畑に かわる。', 0, 'pudding'),
  oodako: M('オオダコ大王', 'w', [950, 700, 100, 105, 118, 95], 'mpregen', [[1, 'sweep'], [1, 'later'], [1, 'ink'], [1, 'snooze'], [1, 'zaa']], '海の底の 大王。足が 8本あるので、いちどに 8人と ケンカできる。', 0, 'pudding'),
  yukikyojin: M('雪山の巨人', 'w', [1050, 700, 118, 115, 115, 110], 'regen', [[1, 'sweep'], [1, 'zaa'], [1, 'cross'], [1, 'punch'], [1, 'kachi']], '雪の おく深くに 住む 巨人。大きな雪だるまを 作るのが 毎年の 楽しみ。', 0, 'pudding'),
};
export const BOSSES = ['gamadanna', 'goldom', 'valdo', 'maou', 'kujira', 'kachou', 'oodako', 'yukikyojin'];
export const RAIDS = [
  { sp: 'kachou', lv: 11, min: 1, rew: 'sodaicharm' },
  { sp: 'oodako', lv: 22, min: 1, rew: 'tsumicharm' },
  { sp: 'yukikyojin', lv: 32, min: 1, rew: 'broomcharm' },
];
for (const k in MONS) MONS[k].id = k;
export const DEX = Object.keys(MONS);

// 道具: u=使い方
export const ITEMS = {
  candy: { n: 'はちみつアメ', d: '味方1人のHPを40回復', u: ['hp', 40], p: 12 },
  herb: { n: 'やくそうパック', d: '味方1人のHPを120回復', u: ['hp', 120], p: 45 },
  pudding: { n: 'まんたんプリン', d: '味方1人のHPを全回復', u: ['hp', 9999], p: 220 },
  drink: { n: 'ほしぶどうジュース', d: '味方1人のMPを25回復', u: ['mp', 25], p: 40 },
  medicine: { n: 'めざめの葉', d: '味方1人の状態異常を治す', u: ['cure'], p: 20 },
  whistle: { n: 'いのちの鈴', d: 'たおれた味方をHP半分で復活', u: ['rev', 0.5], p: 130 },
  needle: { n: 'しびれバリ', d: '敵1体に60%でまひ', u: ['st', 'par', 60], p: 50 },
  tag: { n: 'まものクッキー', d: '戦闘中に なげると、その魔物が 仲間になりやすい', u: ['tame', 2], p: 40 },
  goldtag: { n: 'きんのクッキー', d: '戦闘中に なげると、とても 仲間になりやすい', u: ['tame', 4], p: 400 },
  coinbag: { n: '金貨のふくろ', d: '売ると200G', p: 400 },
  ticket: { n: 'かえりのつばさ', d: 'ダンジョンから町へもどる', u: ['exit'], p: 60 },
  letter: { n: 'とどかなかった手紙', d: 'あて名は「サラーム　モルガさま」', key: 1 },
  pass: { n: '月のしずく', d: '魔王城の 闇の壁を はらう', key: 1 },
  nametag: { n: '星の石', d: 'ほのかに 光って あたたかい', key: 1 },
};
export const EQUIP = {
  twig: { n: 'いい感じの枝', s: 'w', b: { atk: 3 }, p: 20 }, ruler: { n: 'どうの剣', s: 'w', b: { atk: 7 }, p: 90 },
  brella: { n: 'はがねの剣', s: 'w', b: { atk: 12, def: 2 }, p: 260 }, wand: { n: '見習いの杖', s: 'w', b: { atk: 5, mag: 12, mp: 8 }, p: 280 },
  bat: { n: '大ぶりのオノ', s: 'w', b: { atk: 21 }, p: 700 }, fpen: { n: '月光の杖', s: 'w', b: { atk: 9, mag: 22, mp: 15 }, p: 760 },
  clockh: { n: '銀のつるぎ', s: 'w', b: { atk: 32, spd: 6 }, p: 1900 }, baton: { n: '精霊の杖', s: 'w', b: { atk: 14, mag: 34, mp: 25 }, p: 1950 },
  punchr: { n: '竜牙の大剣', s: 'w', b: { atk: 44, spd: 4 }, p: 4200 }, moonp: { n: '賢者の杖', s: 'w', b: { atk: 20, mag: 46, mp: 40 }, p: 4300 },
  namep: { n: '星影のつるぎ', s: 'w', b: { atk: 60, mag: 60, mp: 30 }, tr: 'crit', p: 9999 },
  apron: { n: 'ぬののふく', s: 'a', b: { def: 3 }, p: 25 }, raincoat: { n: 'かわのよろい', s: 'a', b: { def: 7, hp: 5 }, p: 110 },
  hanten: { n: 'くさりかたびら', s: 'a', b: { def: 13, hp: 15 }, p: 380 }, jersey: { n: '旅団のマント', s: 'a', b: { def: 21, spd: 5 }, p: 950 },
  futon: { n: 'はがねのよろい', s: 'a', b: { def: 32, hp: 30, spd: -4 }, p: 2300 }, uniform: { n: '竜のうろこよろい', s: 'a', b: { def: 42, hp: 25, mag: 8 }, p: 4800 },
  star: { n: '星空のローブ', s: 'a', b: { def: 55, hp: 50, mp: 40 }, tr: 'regen', p: 9999 },
  button: { n: '木のおまもり', s: 'c', b: { hp: 15 }, p: 150 }, band: { n: '旅人のゆびわ', s: 'c', b: { def: 4, spd: 4 }, p: 200 },
  ribbon1: { n: 'カエルの宝玉', s: 'c', b: { mag: 8 }, tr: 'upw', p: 500 }, mitten: { n: '闘士のこて', s: 'c', b: { atk: 8 }, tr: 'counter', p: 600 },
  pair: { n: 'ヒヨコの羽かざり', s: 'c', b: { spd: 12, hp: 20 }, tr: 'first', p: 900 }, bell: { n: '賢者のベル', s: 'c', b: { mp: 25 }, tr: 'save', p: 900 },
  glass: { n: '見やぶりのメガネ', s: 'c', b: { atk: 6, mag: 6 }, tr: 'crit', p: 1500 }, sodaicharm: { n: '火の鳥の羽', s: 'c', b: { hp: 40, def: 8 }, tr: 'uph', p: 1500 },
  tsumicharm: { n: '大王のしんじゅ', s: 'c', b: { mp: 40, mag: 14 }, tr: 'mpregen', p: 2500 }, broomcharm: { n: '雪の結晶', s: 'c', b: { hp: 60, atk: 14, mag: 14 }, tr: 'regen', p: 5000 },
  crown: { n: '魔物王のかんむり', s: 'c', b: { atk: 15, def: 15, mag: 15, spd: 15 }, tr: 'exp', p: 9999 },
};
export const SLOT = { w: 'ぶき', a: 'ふく', c: 'おまもり' };
export const itemName = id => (ITEMS[id] || EQUIP[id]).n;

export const SECRETS = {
  wall1: ['しげみの向こう', '草原の東のはしに、通れる しげみがある'], letter: ['とどかなかった手紙', '草原の池のほとりを、よくしらべよう'],
  socks: ['おかえり、ヒヨッピ', 'ヒノデ村のおばあさんに ヒヨッピを見せる'], vend: ['10回目のねがい', '村の井戸は、あきらめないこと'],
  shiny: ['色ちがいの魔物', 'ごくまれに、色あいの ちがう魔物が あらわれる'], pikari: ['金色のしっぽ', 'にげ足のはやい 金のトカゲを、たおすか 仲間にする'],
  shelf: ['動かない本棚', '賢者の塔の本棚に、奥へ行けるものがある'], blank: ['雲の上の庭', '月夜の森で、道のない方へ歩く'],
  lost: ['星の石', '雲の上の庭の いちばん奥'], master: ['新しい旅団長', '3つの頼みごとを かなえて、村長に話す'],
  konami: ['むかしのおまじない', 'タイトル画面で、上上下下左右左右（スワイプでも）'], memo: ['星をたべるもの', '物語のあと、雲の上の庭に あらわれる'],
  piano: ['星の子守歌', '森の竪琴を、正しい順番で ならす'], friend: ['勇者の名前', '最後の戦いで、たおさずに 名前をよぶ'],
};
