"use strict";

// ----------------------------------------------------------------------------
// AYARLAR
// ----------------------------------------------------------------------------
const ROWS = "ABCDEFGHIJ";
const MATERIALS = ["N", "S", "Fe", "Cu"];
// Nötr malzemenin ekranda görünen adı (Ayarlar: bakır ya da alüminyum). Oyun mantığı hep "Cu" kullanır.
const matLabel = (sym) => (sym === "Cu" ? "Cu/Al" : sym);
const MAX_PLAYERS = 8;
// Kare sayısı hep 4'ün katıdır (her malzemeden eşit sayıda): 1x4 = 4, 2x4 = 8, ... 10x4 = 40

// KART 0'a göre puanlama
// Tekli: doğru taş +20, yanlış taş -5, her hamle (araç koymak) -10, taş koymak hamle sayılmaz, hepsi doğruysa +10 bonus.
const L1_CORRECT = 20, L1_WRONG = -5, L1_MOVE = -10, L1_BONUS = 10;
// Çoklu: doğru +10, yanlış -10
const L2_CORRECT = 10, L2_WRONG = -10;
// Tekli: 10 seviye; seviye n tahtası n×4 olur (4, 8, ... 40 kare). Her seviyede üç oyun vardır:
// araç çifti N–S, N–Fe ya da S–Fe. Tam puan = kare x 20 + 10 bonus.
const TEKLI_CIFTLER = [["N", "S"], ["N", "Fe"], ["S", "Fe"]];
const TEKLI_SEVIYE_SAYISI = 10;
const tekliSeviye = (sev, pair) => ({ rows: sev, cols: 4, tools: TEKLI_CIFTLER[pair || 0].slice() });
const tamPuan = (s) => s.rows * s.cols * L1_CORRECT + L1_BONUS;
// Çoklu seviyeler (tahta hep 4x4): 1 = N ve S; 2 = Demir + kurayla N ya da S; 3 = N, S ve Demir
const COKLU_ARACLAR = {
  1: () => ["N", "S"],
  2: () => ["Fe", Math.random() < 0.5 ? "N" : "S"],
  3: () => ["N", "S", "Fe"],
};
const MAX_LOCAL_PLAYERS = 4;
const PASS_ROUNDS_FOR_FORCED = 2;  // art arda bu kadar tam tur pas -> Zorunlu Tespit Turu
const BLUFF_CAUGHT = 10;           // blöfü yakalayan +10, blöf yapan -10
const BLUFF_FALSE_ALARM = -10;     // haksız itiraz

const PLAYER_STYLES = [
  { name: "Yeşil", color: "#2e9e4f", mark: "●" },
  { name: "Turuncu", color: "#e07b00", mark: "▲" },
  { name: "Mor", color: "#8e44ad", mark: "■" },
  { name: "Turkuaz", color: "#0f9b8e", mark: "◆" },
  { name: "Sarı", color: "#d6a000", mark: "★" },
  { name: "Pembe", color: "#d6457f", mark: "✚" },
  { name: "Kahverengi", color: "#8d5a2b", mark: "⬟" },
  { name: "Limon", color: "#7cb518", mark: "✖" },
];

// Supabase (skor tablosu). Publishable anahtar tarayıcıda açık durması için üretilmiştir;
// tabloya erişimi veritabanındaki RLS kuralları sınırlar.
const SUPABASE_URL = "https://hprkdnuuipqxnazonpvh.supabase.co";
const SUPABASE_KEY = "sb_publishable_zVnmiFTsKag_FphlK5anxg_e7ugmZwi";

const TOOL_NAMES = { Fe: "Demir aracı", N: "N aracı", S: "S aracı" };
const TOOLS = ["Fe", "N", "S"];
// Hangi araçların kullanılacağı seviyeye göre belirlenir. Çevrimiçi oyunda her zaman Demir + N.
const toolsOf = (g) => (g && g.tools) || ["Fe", "N"];

const PULL = "cekme", PUSH = "itme", NONE = "yok";
const REACTIONS = [PULL, PUSH, NONE];
const REACTION_TEXT = {
  [PULL]: "⬇ ÇEKTİ: araç kareye çekildi",
  [PUSH]: "⬆ İTTİ: araç havada kaldı",
  [NONE]: "• TEPKİ YOK: araç serbest duruyor",
};
const REACTION_SHORT = { [PULL]: "çeker", [PUSH]: "iter", [NONE]: "yok" };
const REACTION_BUBBLE = { [PULL]: "⬇ ÇEKME", [PUSH]: "⬆ İTME", [NONE]: "• TEPKİ YOK" };

const REDUCED_MOTION = window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
// Ayarlar'dan animasyon kapatılabilir (settings.js sonradan yüklenir, çağrı anında bakılır)
const animAcik = () => !(typeof Ayarlar !== "undefined" && Ayarlar.get().anim === false);
const sleep = (ms) => new Promise((r) => setTimeout(r, REDUCED_MOTION ? Math.min(ms, 150) : ms));

// ----------------------------------------------------------------------------
// OYUN MANTIĞI
// ----------------------------------------------------------------------------
function react(tool, material) {
  if (tool === "Fe") {
    return (material === "N" || material === "S") ? PULL : NONE;
  }
  if (tool === "N") {
    if (material === "N") return PUSH;
    if (material === "S" || material === "Fe") return PULL;
    return NONE;
  }
  if (tool === "S") {
    if (material === "S") return PUSH;
    if (material === "N" || material === "Fe") return PULL;
    return NONE;
  }
  throw new Error("unknown tool " + tool);
}

// Kare sayısı 4'ün katıysa her malzemeden eşit sayıda; değilse (yalnızca çevrimiçi 5x5, 7x7) kalan Cu'ya eklenir.
function compositionFor(size) { return compositionForCells(size * size); }
function compositionForCells(total) {
  const base = Math.floor(total / 4);
  return { N: base, S: base, Fe: base, Cu: total - 3 * base };
}

function newBoard(comp) {
  const cells = [];
  for (const [m, n] of Object.entries(comp)) {
    for (let i = 0; i < n; i++) cells.push(m);
  }
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return cells;
}

class Game {
  constructor(level, playerNames, opts = {}) {
    this.level = level;           // 1 = Tekli, 2 = Çoklu
    this.sev = opts.sev || 1;     // seviye (1-10)
    this.deneme = !!opts.deneme;  // deneme oyunu: geçmişe, skora ve ilerlemeye yazılmaz
    if (level === 1) {
      this.pair = opts.pair || 0;   // araç çifti: 0 = N–S, 1 = N–Fe, 2 = S–Fe
      const t = tekliSeviye(this.sev, this.pair);
      [this.rows, this.cols] = [t.rows, t.cols];
      this.tools = t.tools.slice();
    } else {
      // Çoklu: tahta rows×4 (2–10 satır), araçlar menüden seçilir (yoksa eski seviye ayarı)
      [this.rows, this.cols] = [opts.rows || 4, 4];
      this.tools = opts.tools ? opts.tools.slice() : COKLU_ARACLAR[this.sev]();
    }
    this.size = this.cols; // cellName() için sütun sayısı
    this.comp = compositionForCells(this.rows * this.cols);
    this.board = newBoard(this.comp);
    this.players = playerNames;
    this.zorluk = opts.zorluk || "orta"; // yapay zekâ: kolay | orta | zor
    this.mac = opts.mac || null; // Seviyeli Maç bilgisi (yoksa serbest oyun)
    this.ai = opts.ai ? playerNames.length - 1 : -1; // yapay zekâ son oyuncudur
    this.bluff = !!opts.bluff && level === 2;
    this.expert = false;
    this.flags = new Map(); // cell -> {player, sym}
    this.tests = new Map(); // cell -> [{player, tool, real, result, exposed, confirmed}]
    this.bonus = new Array(playerNames.length).fill(0); // blöf itirazı puanları
    this.correct = level === 1 ? L1_CORRECT : L2_CORRECT;
    this.wrong = level === 1 ? L1_WRONG : L2_WRONG;
    this.current = 0;
    this.phase = "play"; // play | challenge | reveal | announce | ai | over
    this.testedThisTurn = false;
    this.flaggedThisTurn = false;
    this.passStreak = 0;
    this.forced = false;
    this.claim = null;   // son açıklanan test (sıradaki oyuncu itiraz edebilir)
    this.pending = null; // açıklaması bekleyen test
    this.testCount = 0;
    this.justPlaced = null;
    this.over = false;
  }

  get cellCount() { return this.rows * this.cols; }

  record(cell, player, tool, real, said) {
    if (!this.tests.has(cell)) this.tests.set(cell, []);
    this.kayitNo = (this.kayitNo || 0) + 1;
    // Orta zorlukta yapay zekâ her üç testten yaklaşık birini unutur
    const entry = { player, tool, real, result: said, exposed: false, confirmed: false, no: this.kayitNo, unut: Math.random() < 0.35 };
    this.tests.get(cell).push(entry);
    return entry;
  }

  stonesUsed(player, sym) {
    let n = 0;
    for (const f of this.flags.values()) if (f.player === player && f.sym === sym) n++;
    return n;
  }

  stonesLeft(player, sym) {
    return this.comp[sym] - this.stonesUsed(player, sym);
  }

  allFlagged() {
    return this.flags.size === this.cellCount;
  }

  scores() {
    const s = this.bonus.slice();
    for (const [cell, { player, sym }] of this.flags.entries()) {
      s[player] += this.board[cell] === sym ? this.correct : this.wrong;
    }
    if (this.level === 1) {
      s[0] += L1_MOVE * this.testCount;
      if (this.flags.size === this.cellCount && [...this.flags].every(([c, f]) => this.board[c] === f.sym)) s[0] += L1_BONUS;
    }
    return s;
  }
}

function cellName(i, size) {
  // Sütun harfi (A B C D üstte) + satır numarası (1 2 3 yanda): örn. B3
  return `${ROWS[i % size]}${Math.floor(i / size) + 1}`;
}

// ----------------------------------------------------------------------------
// YAPAY ZEKÂ: çıkarım
// ----------------------------------------------------------------------------
// perspective >= 0: o oyuncunun kendi testlerinin gerçek sonucu bilinir, diğerlerinin
// açıklaması geçerli sayılır. perspective = -1: yalnızca herkese açıklanan sonuçlar.
// exclude: bir test kaydı sayılmaz (itiraz kararı için).
const AI_KACIRMA = { kolay: 0.5, orta: 0.25, zor: 0 };

// Yapay zekâ bu testi hatırlıyor mu? Zor: hepsini; Orta: çoğunu; Kolay: yalnızca son üçünü.
function aiHatirlar(game, t) {
  if (game.zorluk === "zor") return true;
  if (game.zorluk === "kolay") return game.kayitNo - t.no < 3;
  return !t.unut || game.kayitNo - t.no < 2;
}

const oyunSonu = (game) => game.cellCount - game.flags.size <= 3;

function possibleSets(game, perspective, exclude = null, tam = false) {
  const yz = perspective >= 0 && perspective === game.ai;
  const n = game.cellCount;
  const build = (useOthers) => {
    const sets = [];
    for (let i = 0; i < n; i++) {
      const entries = (game.tests.get(i) || []).filter((t) => !yz || tam || aiHatirlar(game, t));
      sets.push(new Set(MATERIALS.filter((m) => entries.every((t) => {
        if (t === exclude) return true;
        const own = perspective >= 0 && t.player === perspective;
        if (!own && !useOthers) return true;
        return react(t.tool, m) === (own ? t.real : t.result);
      }))));
    }
    return sets;
  };
  const propagate = (sets) => {
    // Kalan taş sayısından eleme yapmak yalnızca "zor" yapay zekâda
    if (yz && game.zorluk !== "zor") return sets;
    let changed = true, guard = 0;
    while (changed && guard++ < 40) {
      changed = false;
      for (const m of MATERIALS) {
        const need = game.comp[m];
        const cand = [], sure = [];
        sets.forEach((s, i) => {
          if (s.has(m)) { cand.push(i); if (s.size === 1) sure.push(i); }
        });
        if (cand.length === need) {
          for (const i of cand) if (sets[i].size > 1) { sets[i] = new Set([m]); changed = true; }
        }
        if (sure.length === need) {
          sets.forEach((s, i) => {
            if (!sure.includes(i) && s.has(m)) { s.delete(m); changed = true; }
          });
        }
      }
    }
    return sets;
  };
  let sets = build(true);
  if (sets.some((s) => s.size === 0)) sets = build(false); // çelişki: başkalarının sözüne güvenme
  // Oyun sonu: az kare kaldıysa her zorlukta tahtadaki taşlar sayılır ("geriye yalnızca Fe kaldı")
  if (yz && oyunSonu(game)) {
    const kalan = Object.assign({}, game.comp);
    for (const { sym } of game.flags.values()) kalan[sym]--;
    sets.forEach((s, i) => {
      if (game.flags.has(i)) return;
      const uyan = [...s].filter((m) => kalan[m] > 0);
      if (uyan.length) sets[i] = new Set(uyan); // yanlış konmuş taş sayımı bozarsa notlara güvenilir
    });
  }
  const propagated = propagate(sets.map((s) => new Set(s)));
  return propagated.some((s) => s.size === 0) ? sets : propagated;
}

function expectedRemaining(set, tool) {
  const groups = new Map();
  for (const m of set) {
    const r = react(tool, m);
    groups.set(r, (groups.get(r) || 0) + 1);
  }
  let e = 0;
  for (const c of groups.values()) e += (c * c) / set.size;
  return e;
}

function aiChooseTest(game, p) {
  const sets = possibleSets(game, p);
  // elde kesin bir taş yoksa önce bu turda taş koydurabilecek test seçilir;
  // varsa o taş zaten konacağı için test en çok bilgi veren yere yapılır
  const needStone = !aiChooseFlag(game, p, false);
  const options = [];
  const gorunen = possibleSets(game, p, null, true);
  for (let i = 0; i < game.cellCount; i++) {
    // Notlardan ne olduğu zaten belli olan kare boşuna test edilmez
    if (game.flags.has(i) || gorunen[i].size === 1) continue;
    // Karede yazan testi tekrarlamaz (blöfte başkasının sözünü kendi deneyebilir)
    const used = new Set((game.tests.get(i) || []).filter((t) => !game.bluff || t.player === p).map((t) => t.tool));
    for (const tool of toolsOf(game)) {
      if (used.has(tool)) continue;
      const gain = sets[i].size - expectedRemaining(sets[i], tool);
      // Yeni bir şey öğretmeyecek test seçilmez
      if (expectedRemaining(gorunen[i], tool) >= gorunen[i].size - 0.01) continue;
      // testten sonra karenin kesinleşip taş konabilme olasılığı
      let now = 0;
      if (needStone) {
        const seen = [...sets[i]].map((m) => react(tool, m));
        now = [...sets[i]].filter((m, k) => game.stonesLeft(p, m) > 0 &&
          seen.indexOf(seen[k]) === seen.lastIndexOf(seen[k])).length / sets[i].size;
      }
      options.push({ cell: i, tool, now, gain: gain + Math.random() * 0.01 });
    }
  }
  // Kolay her zaman, Orta çoğunlukla en iyi testi aramak yerine rastgele dener
  if (options.length && (game.zorluk === "kolay" || (game.zorluk === "orta" && Math.random() < 0.8))) {
    return options[Math.floor(Math.random() * options.length)];
  }
  options.sort((a, b) => b.now - a.now || b.gain - a.gain);
  if (options.length) return options[0];
  // Öğrenilecek bir şey kalmadıysa (test yine de zorunlu): tercihen yapılmamış bir test
  const free = [];
  for (let i = 0; i < game.cellCount; i++) {
    if (game.flags.has(i)) continue;
    for (const tool of toolsOf(game)) free.push({ cell: i, tool, yeni: !(game.tests.get(i) || []).some((t) => t.tool === tool) });
  }
  if (!free.length) return null;
  const yeni = free.filter((x) => x.yeni), havuz = yeni.length ? yeni : free;
  return havuz[Math.floor(Math.random() * havuz.length)];
}

function aiChooseFlag(game, p, forced) {
  // Zorunlu turda tahmin, karelerde yazan notlarla çelişmesin
  const sets = possibleSets(game, p, null, forced);
  const sure = [];
  for (let i = 0; i < game.cellCount; i++) {
    if (!game.flags.has(i) && sets[i].size === 1) sure.push(i);
  }
  const usable = (cell, sym) => game.stonesLeft(p, sym) > 0;
  for (const cell of shuffled(sure)) {
    const sym = [...sets[cell]][0];
    if (usable(cell, sym)) return { cell, sym };
  }
  if (!forced) return null;
  // zorunlu tespit: en az belirsiz kareye en olası malzemeyi koy
  const open = [];
  for (let i = 0; i < game.cellCount; i++) if (!game.flags.has(i)) open.push(i);
  open.sort((a, b) => sets[a].size - sets[b].size);
  for (const cell of open) {
    const choices = [...sets[cell]].filter((m) => usable(cell, m));
    // kalan taşı çok olan malzeme daha olası
    const havuz = choices.flatMap((m) => Array(game.stonesLeft(p, m)).fill(m));
    if (havuz.length) return { cell, sym: havuz[Math.floor(Math.random() * havuz.length)] };
  }
  const cell = open[0];
  const sym = MATERIALS.find((m) => usable(cell, m));
  return { cell, sym };
}

function shuffled(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Yapay zekâ blöf kararı: duruma göre blöf yapar ya da yapmaz.
function aiDecideAnnouncement(game, p, cell, tool, real) {
  const ownSets = possibleSets(game, p);
  // herkesin bildiğine tutarlı yalanlar, kolay yakalanmaz
  const pub = possibleSets(game, -1);
  const lies = REACTIONS.filter((r) => r !== real &&
    [...pub[cell]].some((m) => react(tool, m) === r));
  if (!lies.length) return real;
  const aiKnowsCell = ownSets[cell].size === 1;
  const s = game.scores();
  const others = s.filter((_, i) => i !== p);
  const behind = others.length && Math.max(...others) > s[p];
  let prob = 0.15;
  if (aiKnowsCell) prob += 0.3; // yanlış bilgiyle rakibi yanlış bayrağa yönlendirebilir
  if (behind) prob += 0.1;
  return Math.random() < prob ? lies[Math.floor(Math.random() * lies.length)] : real;
}

// Yapay zekâ itiraz kararı
function aiShouldChallenge(game, p, claim) {
  const sets = possibleSets(game, p, claim.entry);
  const cell = claim.cell;
  const consistent = [...sets[cell]].some((m) => react(claim.tool, m) === claim.said);
  if (!consistent) return true; // kesin blöf
  // Karede ne olduğunu biliyorsa ve söz buna uyuyorsa söz doğrudur: itiraz etmez
  if (possibleSets(game, p, claim.entry, true)[cell].size === 1) return false;
  return Math.random() < 0.1;
}

// ----------------------------------------------------------------------------
// ARAYÜZ
// ----------------------------------------------------------------------------
const menuScreen = document.getElementById("menu-screen");
const gameScreen = document.getElementById("game-screen");
const cardsScreen = document.getElementById("cards-screen");
const nameInputsDiv = document.getElementById("name-inputs");
const boardGrid = document.getElementById("board-grid");
const lblTitle = document.getElementById("lbl-title");
const lblTurn = document.getElementById("lbl-turn");
const lblInfo = document.getElementById("lbl-info");
const lblMsg = document.getElementById("lbl-msg");
const lblScore = document.getElementById("lbl-score");
const stoneTray = document.getElementById("stone-tray");
const toolTray = document.getElementById("tool-tray");
const actionPanel = document.getElementById("action-panel");
const chkHistory = document.getElementById("chk-history");
const modalOverlay = document.getElementById("modal-overlay");
const modalTitle = document.getElementById("modal-title");
const modalBody = document.getElementById("modal-body");

let game = null;
let cellEls = [];
let startTime = 0;
let finalTime = null;
let timerHandle = null;
let sel = null;      // seçili öğe: {kind: "stone"|"tool", value}
let busy = false;    // animasyon sürerken girdi kapalı
let traySig = "";

function showModal(title, body) {
  document.querySelectorAll("#modal-overlay .kutla-serit").forEach((e) => e.remove());
  modalTitle.textContent = title;
  modalBody.textContent = body;
  modalOverlay.style.display = "flex";
}
document.getElementById("modal-close").addEventListener("click", () => {
  modalOverlay.style.display = "none";
});

function supaFetch(path, options = {}) {
  return fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: SUPABASE_KEY,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
}

// Skorlar ayrıca bu cihazda da saklanır: internet ya da sunucu yoksa tablo yine bu cihazdaki oyuncuları gösterir.
const YEREL_SKOR = "mh_skorlar_yerel";
function yerelSkorKaydet(name, puan, sure) {
  try {
    const a = JSON.parse(localStorage.getItem(YEREL_SKOR) || "[]");
    a.push({ oyuncu: name, puan, sure_sn: Math.round(sure * 10) / 10 });
    localStorage.setItem(YEREL_SKOR, JSON.stringify(a.slice(-3000)));
  } catch (e) { /* yoksay */ }
}
async function saveScore(name, puan, dogru, sure) {
  yerelSkorKaydet(name, puan, sure);
  try {
    const res = await supaFetch("skorlar", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ oyuncu: name.replace(/^(.*?)( ·\d+(NS|NF|SF))?$/, (_, ad, ek) => skorKimlik(ad) + (ek || "")), puan, dogru, sure_sn: Math.round(sure * 10) / 10 }),
    });
    return res.ok;
  } catch (e) {
    return false;
  }
}

// Skor tablosu: her seviye ve araç çifti için ayrı. Oyuncu adının sonuna " ·4SF" gibi bir etiket eklenir.
// Ad cihazda kalır: sunucuya yalnızca ilk üç harf ve tam adı ele vermeyen iki haneli bir işaret gider
// (ör. "Ahm~3f"). Aynı ad her cihazda aynı işareti verir. v5.35–5.37'de kullanılan kodlar olduğu gibi kalır.
const kodDuzelt = (a) => String(a || "").toLocaleUpperCase("tr").replace(/[\s.\-_]/g, "");
const kodMu = (a) => /^[A-ZÇĞİÖŞÜ]{1,2}\d{2,3}$/.test(kodDuzelt(a));
const adDuzelt = (a) => String(a || "").replace(/[~·]/g, "").replace(/\s+/g, " ").trim().slice(0, 20);
const GENEL_AD = /^(.{1,3})~([0-9a-f]{2})$/;
function skorKimlik(a) {
  const t = String(a || "").trim();
  if (!t || GENEL_AD.test(t) || /^(Oyun|Oyuncu) \d+$/.test(t)) return t;
  if (kodMu(t)) return kodDuzelt(t);
  const tam = adDuzelt(t).toLocaleLowerCase("tr");
  let h = 2166136261;
  for (const c of tam) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  const bas = Array.from(tam.split(" ")[0]).slice(0, 3);
  if (!bas.length) return "";
  return bas[0].toLocaleUpperCase("tr") + bas.slice(1).join("") + "~" + ((h >>> 0) % 256).toString(16).padStart(2, "0");
}
// Tablodaki görünüş: ayırt etmeye yetecek kadar harf (A•••, Ah•••, Ahm•••); üç harfi aynı olanlara sıra numarası
function tabloAdlari(kimlikler) {
  const G = kimlikler.map((k) => GENEL_AD.exec(k)), sonuc = new Map();
  const harf = G.filter(Boolean).map((m) => m[1].toLocaleLowerCase("tr"));
  kimlikler.forEach((k, i) => {
    const m = G[i];
    if (!m) { sonuc.set(k, k); return; }
    const ben = m[1].toLocaleLowerCase("tr"), uz = Array.from(m[1]);
    let n = 1;
    while (n < uz.length && harf.some((x) => x !== ben && x.startsWith(ben.slice(0, n)))) n++;
    const es = kimlikler.filter((_, j) => G[j] && G[j][1].toLocaleLowerCase("tr") === ben).sort();
    sonuc.set(k, uz.slice(0, es.length > 1 ? 3 : n).join("") + "•••" + (es.length > 1 ? ` ${es.indexOf(k) + 1}` : ""));
  });
  return sonuc;
}
const SKOR_CIFT = ["NS", "NF", "SF"];
const SKOR_CIFT_AD = ["N–S", "N–Fe", "S–Fe"];
const skorEtiket = (sev, pair) => ` ·${sev}${SKOR_CIFT[pair || 0]}`;
let skorSec = { sev: 1, pair: 2 };
let skorGor = 0; // 0 = seviye toplamı (3 oyunun toplamı), 1..3 = tek oyun (N–S, N–Fe, S–Fe)
let skorUzakHata = "";
async function skorUzak(sev, pair) {
  const tag = skorEtiket(sev, pair).trim();
  const eski = sev === 4 && pair === 2; // etiketsiz eski kayıtlar 4×4 S–Fe oyunundandı
  const filtre = eski
    ? "or=(" + encodeURIComponent(`oyuncu.like.*${tag},oyuncu.not.like.*·*`) + ")"
    : "oyuncu=like." + encodeURIComponent("*" + tag);
  let uzak = [];
  try {
    const res = await supaFetch(`skorlar?select=oyuncu,puan,sure_sn&${filtre}&order=puan.desc,sure_sn.asc&limit=1000`);
    if (!res.ok) throw new Error(res.status);
    uzak = await res.json();
  } catch (e) {
    skorUzakHata = (e && e.message) || "bağlantı yok";
  }
  return uzak;
}
function yerelListe(sev, pair) {
  const tag = skorEtiket(sev, pair).trim();
  // Bu cihazdaki kayıtlar: (1) oyun sonunda saklananlar, (2) ilerleme kaydındaki eski puanlar (süre bilinmez)
  const yerel = [];
  try {
    JSON.parse(localStorage.getItem(YEREL_SKOR) || "[]").forEach((r) => { if (String(r.oyuncu).endsWith(tag)) yerel.push(r); });
    const idx = (sev - 1) * 3 + pair;
    const T = JSON.parse(localStorage.getItem("mh_seri2") || "{}");
    Object.keys(T).forEach((k) => { const o = T[k]; if (o && Array.isArray(o.p) && typeof o.p[idx] === "number") yerel.push({ oyuncu: `${o.ad || k} ${tag}`, puan: o.p[idx], sure_sn: null }); });
  } catch (e) { /* yoksay */ }
  return yerel;
}
// Tüm seviyeler: 30 oyunun (10 seviye × 3 çift) kayıtlarını tek seferde çek; dizinin k. elemanı = k. oyun
async function skorHepsiCek() {
  let uzak = [];
  try {
    const res = await supaFetch("skorlar?select=oyuncu,puan,sure_sn&order=puan.desc&limit=5000");
    if (!res.ok) throw new Error(res.status);
    uzak = await res.json();
  } catch (e) {
    skorUzakHata = (e && e.message) || "bağlantı yok";
  }
  const slot = Array.from({ length: TEKLI_SEVIYE_SAYISI * 3 }, () => []);
  const CIFT = { NS: 0, NF: 1, SF: 2 };
  const ekle = (r) => {
    const m = String(r.oyuncu).match(/^(.*?) ·(\d+)(NS|NF|SF)$/);
    let ad = r.oyuncu, sev = 4, pair = 2; // etiketsiz eski kayıtlar 4×4 S–Fe oyunundandı
    if (m) { ad = m[1]; sev = parseInt(m[2], 10); pair = CIFT[m[3]]; }
    if (sev < 1 || sev > TEKLI_SEVIYE_SAYISI) return;
    slot[(sev - 1) * 3 + pair].push({ oyuncu: ad, puan: r.puan, sure_sn: r.sure_sn });
  };
  uzak.forEach(ekle);
  try {
    JSON.parse(localStorage.getItem(YEREL_SKOR) || "[]").forEach(ekle);
    const T = JSON.parse(localStorage.getItem("mh_seri2") || "{}");
    Object.keys(T).forEach((k) => {
      const o = T[k];
      if (o && Array.isArray(o.p)) o.p.forEach((puan, idx) => { if (typeof puan === "number" && idx < slot.length) slot[idx].push({ oyuncu: o.ad || k, puan, sure_sn: null }); });
    });
  } catch (e) { /* yoksay */ }
  return slot;
}
// Oyuncu başına en iyi puanları birleştirir; genel toplam sıralaması döndürür
function skorListele(sonuc, toplamMi, tek) {
  const temiz = (n) => skorKimlik(String(n).replace(/ ·\d+(NS|NF|SF)$/, ""));
  const anahtar = (n) => temiz(n).toLocaleLowerCase("tr");
  const oy = new Map();
  const N = sonuc.length;
  sonuc.forEach((rows, k) => {
    (rows || []).forEach((r) => {
      const key = anahtar(r.oyuncu);
      if (!key) return;
      let o = oy.get(key);
      if (!o) { o = { ad: temiz(r.oyuncu), p: new Array(N).fill(null), t: new Array(N).fill(0) }; oy.set(key, o); }
      const puan = Number(r.puan), sure = r.sure_sn === null || r.sure_sn === undefined ? 1e9 : (Number(r.sure_sn) || 0);
      if (o.p[k] === null || puan > o.p[k] || (puan === o.p[k] && sure < o.t[k])) { o.p[k] = puan; o.t[k] = sure; }
    });
  });
  const liste = Array.from(oy.values()).map((o) => {
    if (toplamMi) return Object.assign(o, { puan: o.p.reduce((a, b) => a + (b || 0), 0), sure: o.t.reduce((a, b) => a + b, 0), oynanan: o.p.filter((x) => x !== null).length });
    return Object.assign(o, { puan: o.p[tek], sure: o.t[tek], oynanan: o.p[tek] === null ? 0 : 1 });
  }).filter((o) => o.oynanan > 0).sort((a, b) => b.puan - a.puan || a.sure - b.sure);
  return liste;
}
async function skorCek(sev, pair) {
  const uzak = await skorUzak(sev, pair);
  return uzak.concat(yerelListe(sev, pair));
}
async function showLeaderboard() {
  modalTitle.textContent = "🏆 Skor Tablosu";
  modalBody.textContent = "";
  const bar = document.createElement("div");
  bar.className = "board-pick-row";
  const mk = (opts, val, fn) => {
    const sl = document.createElement("select");
    opts.forEach(([v, t]) => { const o = document.createElement("option"); o.value = v; o.textContent = t; sl.appendChild(o); });
    sl.value = val;
    sl.addEventListener("change", fn);
    return sl;
  };
  const out = document.createElement("div");
  let sira = 0; // eski yanıtları yoksaymak için
  const yukle = async () => {
    const benim = ++sira;
    out.textContent = "Yükleniyor...";
    const iste = (k) => (skorGor === 0 || skorGor === k + 1)
      ? skorCek(skorSec.sev, k).catch(() => skorCek(skorSec.sev, k)) // bir kez daha dene
      : Promise.resolve([]);
    skorUzakHata = "";
    const uyari = () => {
      if (!skorUzakHata) return;
      const n = document.createElement("div");
      n.className = "sk-bos";
      n.textContent = `⚠️ Skor sunucusuna ulaşılamadı; yalnızca bu cihazda oynananlar gösteriliyor. (sunucu: ${SUPABASE_URL.replace("https://","").slice(0,8)}…, sayfa: ${location.protocol.replace(":","")}, hata: ${skorUzakHata})`;
      out.appendChild(n);
    };
    if (skorSec.sev === 0) { // Genel: tüm seviyeler
      let tum = [];
      try { tum = await skorHepsiCek(); } catch (e) { tum = Array.from({ length: TEKLI_SEVIYE_SAYISI * 3 }, () => []); }
      if (benim !== sira) return;
      skorCiz(out, tum);
      uyari();
      return;
    }
    const sonuc = await Promise.allSettled([0, 1, 2].map(iste));
    if (benim !== sira) return;
    const gelen = sonuc.filter((r) => r.status === "fulfilled");
    const hatali = sonuc.filter((r) => r.status === "rejected");
    if (!gelen.length) {
      const ne = hatali[0] && hatali[0].reason && hatali[0].reason.message ? hatali[0].reason.message : "";
      out.textContent = "";
      const m = document.createElement("div");
      m.className = "sk-bos";
      m.textContent = "Skor tablosuna ulaşılamadı. İnternet bağlantını kontrol et." +
        (/^\d+$/.test(ne) ? ` (sunucu yanıtı: ${ne})` : "") +
        "\n\nSayfa bir önizleme penceresinde ya da internet erişimi kapalı bir uygulamada açıldıysa skorlar yüklenmez; sayfayı doğrudan Chrome ya da Edge'de aç.";
      m.style.whiteSpace = "pre-line";
      const b = document.createElement("button");
      b.className = "big-btn"; b.textContent = "↻ Tekrar dene";
      b.addEventListener("click", yukle);
      out.append(m, b);
      return;
    }
    skorCiz(out, sonuc.map((r) => (r.status === "fulfilled" ? r.value : [])));
    uyari();
  };
  const sevOpts = [[0, "Genel (tüm seviyeler)"]].concat(Array.from({ length: TEKLI_SEVIYE_SAYISI }, (_, i) => [i + 1, `Seviye ${i + 1} (${i + 1}×4)`]));
  const gorSel = mk([[0, "Seviye toplamı"]].concat(SKOR_CIFT_AD.map((t, i) => [i + 1, t])), skorGor, (e) => { skorGor = parseInt(e.target.value, 10); yukle(); });
  const gorKilit = () => { gorSel.disabled = skorSec.sev === 0; gorSel.style.opacity = gorSel.disabled ? "0.45" : ""; };
  bar.append(
    mk(sevOpts, skorSec.sev, (e) => { skorSec.sev = parseInt(e.target.value, 10); gorKilit(); yukle(); }),
    gorSel);
  gorKilit();
  modalBody.append(bar, out);
  modalOverlay.style.display = "flex";
  yukle();
}
// Tüm oyuncuları puana göre 1., 2., 3. … diye dizer; senin puanını ve en iyi puanı üstte gösterir.
function skorCiz(out, sonuc) {
  const anahtar = (n) => skorKimlik(n).toLocaleLowerCase("tr");
  const genel = skorSec.sev === 0;
  const toplamMi = genel || skorGor === 0;
  const liste = skorListele(sonuc, toplamMi, skorGor - 1);
  out.textContent = "";
  let ben = "";
  try { ben = localStorage.getItem("oyuncuAdi") || ""; } catch (e) {}
  const benKey = anahtar(ben);
  const benIdx = benKey ? liste.findIndex((o) => anahtar(o.ad) === benKey) : -1;
  const adlar = tabloAdlari(liste.map((o) => o.ad));
  const tabloAdi = (a, i) => (i === benIdx ? `${ben} (sen)` : adlar.get(a));
  const ozet = document.createElement("div");
  ozet.className = "sk-ozet";
  const kutu = (baslik, buyuk, alt) => {
    const d = document.createElement("div");
    d.className = "sk-box";
    const h = document.createElement("div"); h.className = "sk-h"; h.textContent = baslik;
    const b = document.createElement("div"); b.className = "sk-b"; b.textContent = buyuk;
    const a = document.createElement("div"); a.className = "sk-a"; a.textContent = alt;
    d.append(h, b, a);
    return d;
  };
  ozet.append(
    kutu("Senin skorun", benIdx >= 0 ? `${liste[benIdx].puan}` : "–", benIdx >= 0 ? `${benIdx + 1}. sıradasın · ${ben}` : (ben ? `${ben} henüz oynamadı` : "Adını yazıp oyna")),
    kutu("En iyi skor", liste.length ? `${liste[0].puan}` : "–", liste.length ? tabloAdi(liste[0].ad, 0) : "henüz kimse oynamadı"));
  out.appendChild(ozet);
  if (!liste.length) {
    const bos = document.createElement("div"); bos.className = "sk-bos";
    bos.textContent = genel ? "Henüz kayıtlı skor yok. İlk skoru sen yap!" : "Bu seviye için henüz kayıtlı skor yok. İlk skoru sen yap!";
    out.appendChild(bos);
    return;
  }
  const kap = document.createElement("div"); kap.className = "sk-kap";
  const t = document.createElement("table"); t.className = "sk-table";
  const bas = document.createElement("tr");
  (genel ? ["#", "Oyuncu", "Genel toplam", "Oyun"] : toplamMi ? ["#", "Oyuncu", "Toplam", "N–S", "N–Fe", "S–Fe"] : ["#", "Oyuncu", "Puan", "Süre"]).forEach((x) => { const th = document.createElement("th"); th.textContent = x; bas.appendChild(th); });
  t.appendChild(bas);
  liste.forEach((o, i) => {
    const tr = document.createElement("tr");
    if (i === benIdx) tr.className = "sk-ben";
    const hucre = (x, cls) => { const td = document.createElement("td"); td.textContent = x; if (cls) td.className = cls; tr.appendChild(td); };
    hucre(`${i + 1}.`, "sk-n"); hucre(tabloAdi(o.ad, i), "sk-ad");
    hucre(String(o.puan), "sk-p");
    if (genel) hucre(`${o.oynanan}/${sonuc.length}`, "sk-k");
    else if (toplamMi) o.p.forEach((x) => hucre(x === null ? "–" : String(x), "sk-k"));
    else hucre(o.sure >= 1e8 ? "–" : `${o.sure.toFixed(1)} sn`, "sk-k");
    t.appendChild(tr);
  });
  kap.appendChild(t);
  out.appendChild(kap);
  const dip = document.createElement("div"); dip.className = "sk-bos";
  dip.textContent = genel ? "Genel toplam = 30 oyunun (10 seviye × 3 çift) en iyi puanlarının toplamı. Oynamadığın oyun 0 sayılır." : toplamMi ? "Toplam = üç oyunun en iyi puanlarının toplamı. Oynamadığın oyun 0 sayılır." : "Eşit puanda kısa süre üstte olur.";
  out.appendChild(dip);
}
async function showLeaderboardEski() {
  showModal("🏆 En İyi 10", "Yükleniyor...");
  try {
    const res = await supaFetch(
      "skorlar?select=oyuncu,puan,sure_sn&order=puan.desc,sure_sn.asc&limit=10");
    if (!res.ok) throw new Error(res.status);
    const rows = await res.json();
    const text = rows.length
      ? rows.map((r, i) => `${i + 1}. ${r.oyuncu} — ${r.puan} puan (${r.sure_sn.toFixed(1)} sn)`).join("\n")
      : "Henüz kayıtlı skor yok. İlk skoru sen yap!";
    showModal("🏆 En İyi 10", text);
  } catch (e) {
    showModal("🏆 En İyi 10", "Skor tablosuna ulaşılamadı. İnternet bağlantını kontrol et.");
  }
}
document.getElementById("btn-leaders").addEventListener("click", showLeaderboard);

// ---------------- Menü ----------------
function buildNameInputs() {
  nameInputsDiv.innerHTML = "";
  const n = parseInt(document.querySelector('input[name="pcount"]:checked').value, 10);
  for (let i = 0; i < n; i++) {
    const row = document.createElement("div");
    row.className = "name-input-row";
    const dot = document.createElement("span");
    dot.className = "dot";
    dot.textContent = PLAYER_STYLES[i].mark;
    dot.style.color = PLAYER_STYLES[i].color;
    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = 20;
    input.value = `Oyuncu ${i + 1}`;
    input.dataset.idx = i;
    row.appendChild(dot);
    row.appendChild(input);
    nameInputsDiv.appendChild(row);
  }
  const note = document.getElementById("board-note");
  const sv = coklu_sev();
  const ad = { 1: "N ve S araçları", 2: "Demir + kurayla N ya da S (oyun başında seçilir)", 3: "N, S ve Demir araçları" }[sv];
  note.textContent = `Çoklu Seviye ${sv}: ${ad}. Tahta hep 4×4.`;
}
const coklu_sev = () => parseInt(document.querySelector('input[name="csev"]:checked').value, 10);
document.querySelectorAll('input[name="csev"]').forEach((r) => r.addEventListener("change", buildNameInputs));
document.querySelectorAll('input[name="pcount"]').forEach((r) =>
  r.addEventListener("change", buildNameInputs)
);
buildNameInputs();

document.querySelectorAll(".btn-tekli").forEach((btn) =>
  btn.addEventListener("click", () => startGame(1, ["Oyuncu"], { sev: parseInt(btn.dataset.sev, 10) })));
document.getElementById("btn-level2").addEventListener("click", () => {
  const inputs = nameInputsDiv.querySelectorAll("input");
  const names = Array.from(inputs).map((inp, i) => inp.value.trim() || `Oyuncu ${i + 1}`);
  startGame(2, names, { sev: coklu_sev(), bluff: document.getElementById("chk-bluff").checked });
});
document.getElementById("btn-ai").addEventListener("click", () => {
  const me = localStorage.getItem("oyuncuAdi") || "Sen";
  startGame(2, [me, "Yapay Zekâ"], { sev: coklu_sev(), ai: true, bluff: document.getElementById("chk-bluff").checked });
});
document.getElementById("btn-menu").addEventListener("click", () => {
  if (game && game.remote) { remoteLeaveGame(); return; }
  mhConfirm("Oyundan çıkılsın mı?", () => {
    stopTimer();
    game = null; // sürmekte olan yapay zekâ turu durur
    busy = false;
    gameScreen.style.display = "none";
    menuScreen.style.display = "block";
  }, "Evet, oyundan çık");
});

// ---------------- Kartlar ----------------
function buildCards() {
  const grid = document.getElementById("card-grid");
  grid.innerHTML = "";
  CARDS.forEach((card) => {
    const b = document.createElement("button");
    b.className = "card-tile";
    b.textContent = card.title;
    b.style.setProperty("--cc", card.color);
    b.addEventListener("click", () => openCard(card));
    grid.appendChild(b);
  });
}
// **kalın** işaretini güvenli biçimde (innerHTML kullanmadan) kalın yazıya çevirir
function richText(el, str) {
  str.split("**").forEach((part, i) => {
    if (!part) return;
    if (i % 2) {
      const b = document.createElement("strong");
      b.textContent = part;
      el.appendChild(b);
    } else {
      el.appendChild(document.createTextNode(part));
    }
  });
}

function buildCardFace(face, color) {
  const box = document.createElement("div");
  box.className = "card-face";
  if (color) box.style.setProperty("--cc", color);
  const label = document.createElement("div");
  label.className = "card-label";
  label.textContent = face.label;
  const title = document.createElement("div");
  title.className = "card-title";
  title.textContent = face.title;
  box.append(label, title);
  if (face.sub) {
    const sub = document.createElement("div");
    sub.className = "card-sub";
    sub.textContent = face.sub;
    box.appendChild(sub);
  }
  face.sections.forEach((sec) => {
    const wrap = document.createElement("div");
    wrap.className = "card-sec";
    const h = document.createElement("div");
    h.className = "card-h";
    h.textContent = sec.h;
    wrap.appendChild(h);
    if (sec.p) {
      const p = document.createElement("p");
      richText(p, sec.p);
      wrap.appendChild(p);
    }
    if (sec.list) {
      const ul = document.createElement("ul");
      sec.list.forEach((t) => {
        const li = document.createElement("li");
        richText(li, t);
        ul.appendChild(li);
      });
      wrap.appendChild(ul);
    }
    box.appendChild(wrap);
  });
  return box;
}

function openCard(card) {
  modalTitle.textContent = card.title;
  modalBody.textContent = "";
  if (card.front && card.back) {
    const tabs = document.createElement("div");
    tabs.className = "card-tabs";
    const faces = [["Ön yüz", card.front], ["Arka yüz", card.back]];
    const holder = document.createElement("div");
    const show = (k) => {
      holder.innerHTML = "";
      holder.appendChild(buildCardFace(faces[k][1], card.color));
      Array.from(tabs.children).forEach((t, j) => t.classList.toggle("active", j === k));
    };
    faces.forEach(([name], k) => {
      const t = document.createElement("button");
      t.className = "card-tab";
      t.textContent = name;
      t.addEventListener("click", () => show(k));
      tabs.appendChild(t);
    });
    modalBody.append(tabs, holder);
    show(0);
  } else {
    if (card.image) {
      const img = document.createElement("img");
      img.src = card.image;
      img.alt = card.title;
      img.className = "card-img";
      modalBody.appendChild(img);
    }
    if (card.text) modalBody.appendChild(document.createTextNode(card.text));
    if (!card.image && !card.text) modalBody.textContent = "Bu kartın içeriği yakında eklenecek.";
  }
  modalOverlay.style.display = "flex";
}
buildCards();
document.getElementById("btn-cards").addEventListener("click", () => {
  menuScreen.style.display = "none";
  cardsScreen.style.display = "block";
});
document.getElementById("btn-cards-back").addEventListener("click", () => {
  cardsScreen.style.display = "none";
  menuScreen.style.display = "block";
});

// ---------------- Oyun başlangıcı ----------------
function startGame(level, names, opts = {}) {
  game = new Game(level, names, opts);
  animCells.clear();
  finalTime = null;
  startTime = Date.now();
  sel = null;
  busy = false;
  traySig = "";
  menuScreen.style.display = "none";
  gameScreen.style.display = "block";
  buildGameUI();
  stopTimer();
  if (level === 1) tick();
  if (level === 1 && !game.deneme && typeof Gecmis !== "undefined") Gecmis.basla(game);
  const araclar = game.tools.map((t) => TOOL_NAMES[t]).join(" + ");
  lblMsg.textContent = "";
  // Çoklu oyunda mesaj kutusu ve işlem alanı için yer baştan ayrılır: test sonrası paneller büyüyünce tahta küçülmesin
  gameScreen.classList.toggle("yer-ayir", level === 2);
  document.body.classList.toggle("madde-renk", level === 1);
  gameScreen.dataset.fitKey = String((window.__fitSeq = (window.__fitSeq || 0) + 1));
  gameScreen.classList.toggle("yer-bluf", level === 2 && !!game.bluff);
  setDesc(level === 1
    ? `Tekli · Seviye ${game.sev}: ${game.rows}×${game.cols} tahta, araçlar: ${araclar}.\nBir test aracını sürükleyip kareye bırak. Her test −${-L1_MOVE} puan.`
    : `Çoklu · ${game.rows}×${game.cols} tahta, araçlar: ${araclar}.\nSırayla oynayın. Bir test aracını sürükleyip kareye bırak.`);
  lblInfo.textContent = "";
  if (level === 1) { refresh(); updateActions(); }
  else {
    // Kura: ilk başlayacak oyuncu rastgele belirlenir
    const kura = opts.ilk === undefined;
    game.current = kura ? Math.floor(Math.random() * game.players.length) : opts.ilk;
    beginTurn();
    say(kura ? `🎲 Kura çekildi: ilk ${game.players[game.current]} başlıyor.` : `Bu turda ilk ${game.players[game.current]} başlıyor.`);
  }
}

function buildGameUI() {
  boardGrid.innerHTML = "";
  cellEls = [];
  const rows = game.rows, cols = game.cols;
  const n = Math.max(rows, cols);
  const px = n >= 7 ? 62 : n >= 5 ? 74 : 90;
  // 4×4'ten büyük tahtalarda (5×4 … 10×4) yön döner: harfler (A B C D) solda dikey, sayılar üstte yatay.
  const yatik = rows > cols;
  const dCols = yatik ? rows : cols; // ekranda sütun sayısı
  const dRows = yatik ? cols : rows; // ekranda satır sayısı
  boardGrid.style.setProperty("--n", dCols);
  boardGrid.style.setProperty("--r", dRows);
  boardGrid.style.setProperty("--cs-max", `${px}px`);
  const axis = (text, gr, gc) => {
    const a = document.createElement("div");
    a.className = "axis";
    a.textContent = text;
    a.style.gridRow = gr;
    a.style.gridColumn = gc;
    return a;
  };
  boardGrid.appendChild(axis("", 1, 1)); // sol üst köşe
  for (let k = 0; k < dCols; k++) boardGrid.appendChild(axis(yatik ? k + 1 : ROWS[k], 1, k + 2));
  for (let k = 0; k < dRows; k++) boardGrid.appendChild(axis(yatik ? ROWS[k] : k + 1, k + 2, 1));
  for (let i = 0; i < game.cellCount; i++) {
    const r = Math.floor(i / cols), col = i % cols; // r: tahta satırı (sayı), col: harf
    const c = document.createElement("div");
    c.className = "cell";
    c.dataset.i = i;
    c.style.gridRow = (yatik ? col : r) + 2;
    c.style.gridColumn = (yatik ? r : col) + 2;
    c.tabIndex = 0;
    c.setAttribute("role", "button");
    c.addEventListener("click", () => onCell(i));
    c.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onCell(i); }
    });
    boardGrid.appendChild(c);
    cellEls.push(c);
  }
}

// ---------------- Görsel öğeler ----------------
function playerStyle(p) { return PLAYER_STYLES[p % PLAYER_STYLES.length]; }

// Taşın rengi oyuncuyu gösterir; harf malzemeyi, köşedeki şekil renk körlüğü için ek işarettir.
function makeStone(sym, p) {
  const st = document.createElement("div");
  st.className = `stone stone-${sym}`;
  st.style.setProperty("--pc", playerStyle(p).color);
  const letter = document.createElement("span");
  letter.className = "stone-letter";
  letter.textContent = matLabel(sym);
  if (letter.textContent.length > 2) letter.classList.add("long");
  const mark = document.createElement("span");
  mark.className = "stone-mark";
  mark.textContent = playerStyle(p).mark;
  st.append(letter, mark);
  if (sym === "N" || sym === "S") {
    const alt = document.createElement("small");
    alt.className = "stone-sub";
    alt.textContent = "kutup";
    letter.after(alt);
  }
  return st;
}

function makePawn(tool) {
  const pawn = document.createElement("div");
  pawn.className = `pawn pawn-${tool}`;
  const fig = document.createElement("div");
  fig.className = "pawn-fig";
  const head = document.createElement("span");
  head.className = "p-head";
  const body = document.createElement("span");
  body.className = "p-body";
  const base = document.createElement("span");
  base.className = "p-base"; // altı kare: aracın kutbu; harf kutupla aynı renkli yüzde durur
  base.textContent = tool;
  if (tool === "N" || tool === "S") {
    const alt = document.createElement("small");
    alt.textContent = "kutup";
    base.appendChild(alt);
  }
  fig.append(head, body, base);
  pawn.appendChild(fig);
  return pawn;
}

// ---------------- Tepsi: sürükle-bırak ve seçme ----------------
function whyBlocked() {
  if (!game || game.over) return "Oyun bitti.";
  if (busy) return "Bir saniye...";
  if (game.remote && game.phase === "wait") return `Sıra ${game.players[game.current]} oyuncusunda.`;
  if (game.phase === "ai") return "Sıra yapay zekâda.";
  if (game.phase === "challenge") return "Önce itiraz et ya da kabul et.";
  if (game.phase === "reveal" || game.phase === "announce") return "Önce testin sonucunu açıkla.";
  return "";
}
function canAct() { return whyBlocked() === ""; }

// Tepsideki taşlar kimin? Yerelde sıradaki oyuncunun, çevrimiçi oyunda hep kendi taşların.
function trayPlayer() { return game.remote ? game.me : game.current; }

function toggleSelect(kind, value) {
  const why = whyBlocked();
  if (why) return say(why);
  if (sel && sel.kind === kind && sel.value === value) sel = null;
  else sel = { kind, value };
  renderTray();
  if (sel) say(kind === "tool"
    ? `${TOOL_NAMES[value]} seçildi. Şimdi bir kareye dokun.`
    : `${value} taşı seçildi. Şimdi bir kareye dokun.`);
}

function wireTrayItem(el, kind, value) {
  let start = null, ghost = null, dragging = false;
  const cleanup = () => {
    el.classList.remove("dragging");
    if (ghost) { ghost.remove(); ghost = null; }
    boardGrid.querySelectorAll(".hover").forEach((c) => c.classList.remove("hover"));
    start = null;
    dragging = false;
  };
  el.addEventListener("pointerdown", (e) => {
    if (!canAct()) { say(whyBlocked()); return; }
    start = { x: e.clientX, y: e.clientY };
    dragging = false;
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* yoksay */ }
    e.preventDefault();
  });
  el.addEventListener("pointermove", (e) => {
    if (!start) return;
    if (!dragging && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) {
      dragging = true;
      ghost = kind === "tool" ? makePawn(value) : makeStone(value, trayPlayer());
      ghost.classList.add("ghost");
      document.body.appendChild(ghost);
      el.classList.add("dragging");
    }
    if (dragging) {
      ghost.style.left = e.clientX + "px";
      ghost.style.top = e.clientY + "px";
      boardGrid.querySelectorAll(".hover").forEach((c) => c.classList.remove("hover"));
      const under = document.elementFromPoint(e.clientX, e.clientY);
      const cell = under && under.closest(".cell");
      if (cell) cell.classList.add("hover");
    }
  });
  el.addEventListener("pointerup", (e) => {
    if (!start) return;
    const wasDrag = dragging;
    let cellIdx = null;
    if (wasDrag) {
      const under = document.elementFromPoint(e.clientX, e.clientY);
      const cell = under && under.closest(".cell");
      if (cell) cellIdx = parseInt(cell.dataset.i, 10);
    }
    cleanup();
    if (wasDrag) { if (cellIdx !== null) useItem({ kind, value }, cellIdx); }
    else toggleSelect(kind, value);
  });
  el.addEventListener("pointercancel", cleanup);
}

function renderTray() {
  if (!game) return;
  const p = trayPlayer();
  const sig = [p, game.phase, game.level, sel && sel.kind + sel.value, busy ? 1 : 0,
    MATERIALS.map((m) => game.stonesLeft(p, m)).join(",")].join("|");
  if (sig === traySig) return;
  traySig = sig;
  stoneTray.innerHTML = "";
  toolTray.innerHTML = "";
  MATERIALS.forEach((sym) => {
    const wrap = document.createElement("div");
    wrap.className = "tray-item";
    if (sel && sel.kind === "stone" && sel.value === sym) wrap.classList.add("selected");
    const left = game.stonesLeft(p, sym);
    if (left <= 0) wrap.classList.add("empty");
    wrap.appendChild(makeStone(sym, p));
    const cnt = document.createElement("div");
    cnt.className = "tray-count";
    cnt.textContent = `×${left}`;
    wrap.appendChild(cnt);
    if (left > 0) wireTrayItem(wrap, "stone", sym);
    stoneTray.appendChild(wrap);
  });
  toolsOf(game).forEach((tool) => {
    const wrap = document.createElement("div");
    wrap.className = "tray-item tool-item";
    if (sel && sel.kind === "tool" && sel.value === tool) wrap.classList.add("selected");
    wrap.dataset.tool = tool;
    wrap.appendChild(makePawn(tool));
    const cnt = document.createElement("div");
    cnt.className = "tray-count";
    cnt.textContent = TOOL_NAMES[tool];
    wrap.appendChild(cnt);
    wireTrayItem(wrap, "tool", tool);
    toolTray.appendChild(wrap);
  });
}

// ---------------- Eylemler ----------------
function onCell(i) {
  if (!game || game.over) return;
  const here = game.flags.get(i);
  // Seviye 1: bırakılmış taşa dokunmak onu geri alır (başka bir taş seçiliyse yerine konur)
  if (canAct() && game.level === 1 && here && (!sel || sel.kind === "stone" && sel.value === here.sym)) {
    pickUpStone(i);
    return;
  }
  if (sel) { useItem(sel, i); return; }
  if (!canAct()) return say(whyBlocked());
  if (game.level === 2 && game.flags.has(i)) return say("Bu kare kilitli.");
  say("Önce bir test aracı ya da işaret taşı seç (veya sürükleyip bırak).");
}

function useItem(item, i) {
  if (item.kind === "tool") useTool(i, item.value);
  else placeStone(i, item.value);
}

function pickUpStone(i) {
  const { sym } = game.flags.get(i);
  game.flags.delete(i);
  gunlukYaz(game, "A", i, sym);
  sel = { kind: "stone", value: sym };
  Ses.play("tik");
  say(`${cellName(i, game.size)} karesindeki ${matLabel(sym)} taşı alındı. Başka bir kareye bırakabilirsin.`);
  refresh();
}

async function useTool(i, tool) {
  const why = whyBlocked();
  if (why) return say(why);
  if (game.remote) return remoteUseTool(i, tool);
  if (game.level === 2) {
    if (game.forced) return say("Zorunlu tespit turunda test yapılmaz; bir taş yerleştirmelisin.");
    if (game.flags.has(i)) return say("Bu kare kilitli, test gerekmez.");
    if (game.testedThisTurn) return say("Bu turda zaten test yaptın. Taş yerleştir veya turu bitir.");
  }
  const g = game;
  const real = react(tool, g.board[i]);
  // Yerel oyunlarda sonuç hemen işlenir, animasyon yalnızca görsel; beklemeden taş seçilip konabilir
  if (animCells.has(i)) return say("Bu karede test sürüyor, bir an bekle.");
  sel = null;
  finishTest(g, i, tool, real);
  animCells.add(i);
  animateTool(i, tool, g.bluff && g.ai < 0 ? null : real).then(() => animCells.delete(i));
}

// Test sonrası ortak adım (insan ve yapay zekâ için)
function finishTest(g, i, tool, real) {
  g.testedThisTurn = true;
  g.testCount++;
  gunlukYaz(g, "T", i, tool, real);
  const p = g.current;
  if (!g.bluff) {
    g.record(i, p, tool, real, real);
    const who = g.level === 2 ? `${g.players[p]} - ` : "";
    say(`${who}${cellName(i, g.size)} karesi, ${TOOL_NAMES[tool]}:\n${REACTION_TEXT[real]}`);
    refresh();
    if (g.level === 1) say(lblMsg.textContent + `\n(${g.testCount}. test: −${-L1_MOVE} puan)`);
    autoEndTurn();
    return;
  }
  g.pending = { cell: i, tool, real };
  if (g.ai === p) return; // yapay zekâ kendi açıklamasını kendi verir
  g.phase = g.ai >= 0 ? "announce" : "reveal";
  refresh();
  updateActions();
}

function announce(said) {
  if (game.remote) return remoteAnnounce(said);
  Ses.play("acikla");
  const g = game;
  const { cell, tool, real } = g.pending;
  const p = g.current;
  const entry = g.record(cell, p, tool, real, said);
  g.pending = null;
  g.announceStep = null;
  g.claim = { cell, tool, said, real, bluffed: said !== real, player: p, entry };
  g.phase = "play";
  say(`${g.players[p]} açıkladı: ${cellName(cell, g.size)} karesi, ${TOOL_NAMES[tool]}:\n${REACTION_TEXT[said]}`);
  refresh();
  updateActions();
  autoEndTurn();
}

function placeStone(i, sym) {
  const why = whyBlocked();
  if (why) return say(why);
  if (game.remote) return remotePlaceStone(i, sym);
  const g = game;
  const p = g.current;
  if (g.level === 2) {
    if (g.flaggedThisTurn) return say("Bu turda zaten taş koydun.");
    if (g.flags.has(i)) return say("Bu kare kilitli, taş konamaz.");
  } else if (g.flags.has(i) && g.flags.get(i).sym === sym) {
    return say("Bu karede zaten bu taş var.");
  }
  const replaced = g.level === 1 ? g.flags.get(i) : null;
  if (g.stonesLeft(p, sym) <= 0 && !(replaced && replaced.sym === sym)) {
    return say(`${matLabel(sym)} taşların bitti. Bir taşı geri almak için karesine dokun.`);
  }
  commitStone(g, i, sym);
  if (g.level === 2) sel = null;
  if (g.allFlagged()) { refresh(); finish(); return; }
  autoEndTurn();
}

// Oyun günlüğü (araştırma kaydı): yerel oyuncunun her adımı, oyunun başından geçen saniyeyle tutulur.
// T: test (araç, tepki) · K: taş koyma · A: taş alma. Bitince gecmis.js bu cihaza kaydeder.
function gunlukYaz(g, tur, i, ne, tepki) {
  if (g.remote || g.current !== 0) return;
  const adim = [Math.round((Date.now() - startTime) / 100) / 10, tur, cellName(i, g.size), ne];
  if (tepki !== undefined) adim.push(tepki);
  (g.gunluk = g.gunluk || []).push(adim);
}

function commitStone(g, i, sym) {
  gunlukYaz(g, "K", i, sym);
  g.flags.set(i, { player: g.current, sym });
  g.flaggedThisTurn = true;
  g.justPlaced = i;
  Ses.play("tas");
  say(`${cellName(i, g.size)} karesine ${matLabel(sym)} taşı bırakıldı.`);
  refresh();
  g.justPlaced = null;
}

function autoEndTurn() {
  const g = game;
  if (g.level !== 2 || g.over || g.ai === g.current) return;
  if (g.phase !== "play") return;
  if ((g.testedThisTurn || g.forced) && g.flaggedThisTurn) {
    busy = true;
    refresh();
    setTimeout(() => {
      if (g !== game) return;
      busy = false;
      endTurn();
    }, 750);
  } else {
    updateActions();
  }
}

function endTurn() {
  const g = game;
  if (g.over) return;
  if (!g.flaggedThisTurn) g.passStreak++;
  else g.passStreak = 0;
  if (!g.forced && g.passStreak >= PASS_ROUNDS_FOR_FORCED * g.players.length) {
    g.forced = true;
    Ses.play("zorunlu");
    showModal("Zorunlu Tespit Turu",
      "Herkes art arda iki tam tur pas geçti.\nŞimdi her oyuncu sırayla bir taş yerleştirmek zorunda; test yapılmaz.");
  }
  g.current = (g.current + 1) % g.players.length;
  g.testedThisTurn = false;
  g.flaggedThisTurn = false;
  sel = null;
  if (g.ai >= 0 && g.current !== g.ai && !g.over) Ses.play("sira"); // sıra sana döndü
  beginTurn();
}

function beginTurn() {
  const g = game;
  g.phase = "play";
  refresh();
  const claim = g.claim;
  g.claim = null; // itiraz hakkı yalnızca hemen sonraki oyuncuya aittir
  if (g.bluff && claim && claim.player !== g.current && !g.forced) {
    if (g.ai === g.current) {
      const doIt = aiShouldChallenge(g, g.current, claim);
      resolveChallenge(g.current, claim, doIt);
    } else {
      g.phase = "challenge";
      g.pendingClaim = claim;
      updateActions();
      return;
    }
  }
  startPlay();
}

function startPlay() {
  const g = game;
  g.phase = "play";
  refresh();
  updateActions();
  if (g.ai === g.current) aiTurn();
}

function resolveChallenge(challenger, claim, doChallenge) {
  const g = game;
  const tester = g.players[claim.player];
  const me = g.players[challenger];
  const where = `${cellName(claim.cell, g.size)} (${TOOL_NAMES[claim.tool]})`;
  if (!doChallenge) {
    claim.entry.confirmed = false;
    say(`${me} itiraz etmedi.`);
    return;
  }
  if (claim.bluffed) {
    Ses.play("alarm");
    g.bonus[claim.player] -= BLUFF_CAUGHT;
    g.bonus[challenger] += BLUFF_CAUGHT;
    claim.entry.result = claim.real;
    claim.entry.exposed = true;
    say(`🚨 ${me} itiraz etti: ${tester} ${where} testinde BLÖF yapmıştı!\n` +
      `Gerçek tepki: ${REACTION_TEXT[claim.real]}\n${me} +${BLUFF_CAUGHT}, ${tester} −${BLUFF_CAUGHT}.`);
  } else {
    Ses.play("buzz");
    g.bonus[challenger] += BLUFF_FALSE_ALARM;
    claim.entry.confirmed = true;
    say(`${me} itiraz etti ama ${tester} doğruyu söylüyordu (${where}).\n${me} ${BLUFF_FALSE_ALARM}.`);
  }
  refresh();
}

// ---------------- Eylem paneli ----------------
function panelText(text) {
  const d = document.createElement("div");
  d.className = "panel-text";
  d.textContent = text;
  return d;
}
function panelBtn(label, onClick, cls = "") {
  const b = document.createElement("button");
  b.className = "big-btn " + cls;
  b.textContent = label;
  b.addEventListener("click", onClick);
  return b;
}

function updateActions() {
  actionPanel.innerHTML = "";
  const g = game;
  if (!g || g.over) return;
  if (g.remote) {
    remoteBuildActions(actionPanel);
    afterActions(g);
    return;
  }
  const p = g.current;
  if (g.phase === "ai") {
    actionPanel.appendChild(panelText("🤖 Yapay zekâ düşünüyor…"));
  } else if (g.phase === "challenge") {
    const c = g.pendingClaim;
    actionPanel.appendChild(panelText(
      `${g.players[c.player]} ${cellName(c.cell, g.size)} karesini ${TOOL_NAMES[c.tool]} ile test etti ve ` +
      `"${REACTION_SHORT[c.said]}" dedi. Blöf yapıyor olabilir mi?`));
    actionPanel.appendChild(panelBtn("🚨 Blöf yapıyor! (itiraz et)", () => {
      g.pendingClaim = null;
      resolveChallenge(p, c, true);
      startPlay();
    }));
    actionPanel.appendChild(panelBtn("✅ Doğru söylüyor (kabul et)", () => {
      g.pendingClaim = null;
      resolveChallenge(p, c, false);
      startPlay();
    }, "alt-btn"));
  } else if (g.phase === "reveal") {
    actionPanel.appendChild(panelText(`🔒 Cihazı ${g.players[p]} oyuncuya ver. Diğerleri ekrana bakmasın!\nHazır olunca "Tepkiyi göster"e bas.`));
    actionPanel.appendChild(panelBtn("Tepkiyi göster", () => {
      g.phase = "announce";
      updateActions();
    }));
  } else if (g.phase === "announce") {
    const { cell, real } = g.pending;
    const where = `${cellName(cell, g.size)} karesinde`;
    if (g.announceStep === "lie") {
      actionPanel.appendChild(panelText(
        `Gerçek tepkiyi sen biliyorsun (${REACTION_SHORT[real]}).\nRakibine hangi tepkiyi söyleyeceksin?`));
      REACTIONS.filter((r) => r !== real).forEach((r) =>
        actionPanel.appendChild(panelBtn(`🤥 "${REACTION_TEXT[r]}" de`, () => announce(r))));
      actionPanel.appendChild(panelBtn("← Vazgeç", () => {
        g.announceStep = null;
        updateActions();
      }, "alt-btn"));
    } else {
      actionPanel.appendChild(panelText(
        `${where} GERÇEK tepki:\n${REACTION_TEXT[real]}\n\nRakibine ne söyleyeceksin?`));
      actionPanel.appendChild(panelBtn("✅ Blöf yapma (doğruyu söyle)", () => announce(real)));
      actionPanel.appendChild(panelBtn("🤥 Blöf yap", () => {
        g.announceStep = "lie";
        updateActions();
      }, "alt-btn"));
    }
  } else if (g.level === 2 && g.phase === "play" && g.ai !== p) {
    if (g.forced) {
      actionPanel.appendChild(panelText("Zorunlu tespit turu: bir taş yerleştirmelisin."));
    } else if (g.testedThisTurn && !g.flaggedThisTurn) {
      actionPanel.appendChild(panelBtn("Taş koymadan bitir (Pas)", endTurn, "alt-btn"));
    }
  }
  afterActions(g);
}

function afterActions(g) {
  renderTray();
  const needsAnswer = ["challenge", "reveal", "announce"].includes(g.phase);
  actionPanel.classList.toggle("attention", needsAnswer);
  if (needsAnswer && actionPanel.scrollIntoView) {
    actionPanel.scrollIntoView({ behavior: REDUCED_MOTION ? "auto" : "smooth", block: "nearest" });
  }
}

// ---------------- Yapay zekâ turu ----------------
function aiTasKarari(g, p, testEdilen) {
  if (testEdilen !== null && !g.forced) {
    // baktığı karedeki bütün notları okur
    const s = possibleSets(g, p, null, true)[testEdilen];
    const sym = s.size === 1 ? [...s][0] : null;
    if (sym && !g.flags.has(testEdilen) && g.stonesLeft(p, sym) > 0) return { cell: testEdilen, sym };
  }
  // Orta ve Kolay, eskiden öğrendiği taşı bazen fark etmez (zorunlu turda değil)
  // Son karelerde hiçbir zorlukta kaçırmaz
  return !g.forced && !oyunSonu(g) && Math.random() < AI_KACIRMA[g.zorluk] ? null : aiChooseFlag(g, p, g.forced);
}

async function aiTurn() {
  const g = game;
  const p = g.current;
  g.phase = "ai";
  refresh();
  updateActions();
  let testEdilen = null;
  await sleep(900);
  while (animCells.size && g === game) await sleep(150); // insanın başlattığı animasyon bitsin
  if (g !== game || g.over) return;

  if (!g.forced) {
    const t = aiChooseTest(g, p);
    if (t) {
      const real = react(t.tool, g.board[t.cell]);
      testEdilen = t.cell;
      busy = true;
      refresh();
      await animateTool(t.cell, t.tool, g.bluff ? null : real);
      if (g !== game) return;
      busy = false;
      g.testedThisTurn = true;
      g.testCount++;
      if (!g.bluff) {
        g.record(t.cell, p, t.tool, real, real);
        say(`${g.players[p]} - ${cellName(t.cell, g.size)} karesi, ${TOOL_NAMES[t.tool]}:\n${REACTION_TEXT[real]}`);
      } else {
        const said = aiDecideAnnouncement(g, p, t.cell, t.tool, real);
        const entry = g.record(t.cell, p, t.tool, real, said);
        g.claim = { cell: t.cell, tool: t.tool, said, real, bluffed: said !== real, player: p, entry };
        Ses.play("acikla");
        say(`${g.players[p]} açıkladı: ${cellName(t.cell, g.size)} karesi, ${TOOL_NAMES[t.tool]}:\n${REACTION_TEXT[said]}`);
      }
      refresh();
      await sleep(900);
      if (g !== game || g.over) return;
    }
  }

  const f = aiTasKarari(g, p, testEdilen);
  if (f) {
    commitStone(g, f.cell, f.sym);
    if (g.allFlagged()) { finish(); return; }
    await sleep(900);
    if (g !== game || g.over) return;
  }
  endTurn();
}

// ---------------- Animasyonlar ----------------
const REACTION_SUB = {
  [PULL]: "araç kareye çekildi",
  [PUSH]: "araç havada kaldı",
  [NONE]: "araç serbest duruyor",
};

// Piyon sayfa koordinatında (absolute) uçar, kareye varınca karenin içine yerleşir:
// ekran kayarsa kareyle birlikte kayar, kareden çıkmaz.
const animCells = new Set(); // animasyonu süren kareler (aynı kareye üst üste test yapılmaz)

function animateTool(cell, tool, result) {
  if (!animAcik()) return Promise.resolve();
  return new Promise((resolve) => {
    const cellEl = cellEls[cell];
    cellEl.classList.add("testing");
    const crect = cellEl.getBoundingClientRect();
    const srcEl = toolTray.querySelector(`[data-tool="${tool}"]`);
    const srect = srcEl ? srcEl.getBoundingClientRect() : crect;
    const sx = window.scrollX, sy = window.scrollY;
    const pawn = makePawn(tool);
    pawn.classList.add("flying");
    pawn.style.left = srect.left + sx + srect.width / 2 + "px";
    pawn.style.top = srect.top + sy + srect.height / 2 + "px";
    document.body.appendChild(pawn);
    Ses.play("ucus");
    pawn.getBoundingClientRect(); // geçişin başlaması için yeniden akış
    pawn.style.left = crect.left + sx + crect.width / 2 + "px";
    pawn.style.top = crect.top + sy + crect.height / 2 + "px";

    const FLY = REDUCED_MOTION ? 0 : 500;
    const REACT = REDUCED_MOTION ? 100 : 1500;
    const LEAVE = REDUCED_MOTION ? 0 : 300;
    setTimeout(() => {
      pawn.classList.remove("flying");
      pawn.classList.add("in-cell");
      pawn.style.left = "";
      pawn.style.top = "";
      cellEl.appendChild(pawn);
      Ses.play(result || "tik"); // blöf modunda sonuç gizli: nötr tık
      const fig = pawn.querySelector(".pawn-fig");
      fig.classList.add(result ? `react-${result}` : "react-neutral");
      let bubble = null;
      if (result) {
        cellEl.classList.add(`flash-${result}`);
        if (result !== NONE) {
          const arrows = document.createElement("div");
          arrows.className = `arrows arrows-${result}`;
          const glyph = result === PULL ? "⬇" : "⬆";
          for (let k = 0; k < 3; k++) {
            const a = document.createElement("span");
            a.textContent = glyph;
            arrows.appendChild(a);
          }
          pawn.appendChild(arrows);
        }
        bubble = document.createElement("div");
        bubble.className = `bubble bubble-${result} below`;
        const big = document.createElement("strong");
        big.textContent = REACTION_BUBBLE[result];
        const small = document.createElement("span");
        small.textContent = REACTION_SUB[result];
        bubble.append(big, small);
        cellEl.appendChild(bubble);
        // Ekranın altına taşacaksa, havadaki aracın üstüne alınır
        if (bubble.getBoundingClientRect().bottom > window.innerHeight) bubble.classList.replace("below", "above");
      }
      setTimeout(() => {
        pawn.classList.add("leaving");
        setTimeout(() => {
          pawn.remove();
          if (bubble) bubble.remove();
          cellEl.classList.remove("testing", "flash-cekme", "flash-itme", "flash-yok");
          resolve();
        }, LEAVE);
      }, REACT);
    }, FLY);
  });
}

// ---------------- Süre / ekran ----------------
function say(text) {
  lblMsg.textContent = text;
}

// Oyun açıklaması: ⓘ düğmesine basınca görünür, ekranda yer kaplamaz
const btnDesc = document.getElementById("btn-desc");
const gameDesc = document.getElementById("game-desc");
function setDesc(text) {
  gameDesc.textContent = text;
  gameDesc.style.display = "none";
  btnDesc.setAttribute("aria-expanded", "false");
}
btnDesc.addEventListener("click", (e) => {
  e.stopPropagation();
  const ac = gameDesc.style.display === "none";
  gameDesc.style.display = ac ? "block" : "none";
  btnDesc.setAttribute("aria-expanded", String(ac));
});
document.addEventListener("click", (e) => {
  if (!gameDesc.contains(e.target)) { gameDesc.style.display = "none"; btnDesc.setAttribute("aria-expanded", "false"); }
});

function tick() {
  if (game && game.level === 1 && finalTime === null) {
    refreshTimer();
    timerHandle = setTimeout(tick, 200);
  }
}
function stopTimer() {
  if (timerHandle) {
    clearTimeout(timerHandle);
    timerHandle = null;
  }
}
function elapsed() {
  return finalTime !== null ? finalTime : (Date.now() - startTime) / 1000;
}
function refreshTimer() {
  const t = elapsed();
  const m = Math.floor(t / 60);
  const s = (t % 60).toFixed(1).padStart(4, "0");
  let txt = `⏱ Süre: ${String(m).padStart(2, "0")}:${s}`;
  txt += `\nTest: ${game.testCount} (her test −${-L1_MOVE} puan)`;
  lblInfo.textContent = txt;
}

function refresh() {
  if (!game) return;
  const g = game;
  lblTitle.textContent = (g.level === 1 ? "TEKLİ" : "ÇOKLU") + (g.level === 1 || g.remote || g.mac ? ` · SEVİYE ${g.sev}` : ` · ${g.rows}×${g.cols}`) + (g.deneme ? " · DENEME" : "") +
    (g.level === 1 || !g.remote ? ` · ${g.tools.join("–")}` : "") +
    (g.bluff ? " · BLÖF" : "") + (g.ai >= 0 ? " · YZ" : "") +
    (g.remote ? ` · ODA ${g.kod}` : "");
  if (g.level === 1) {
    lblTurn.textContent = (g.players[0] && g.players[0] !== "Oyuncu" ? g.players[0] + " · " : "") + "Serbest test - hızlı ol!";
    lblTurn.style.color = "";
    if (!g.over) refreshTimer();
  } else if (g.over) {
    lblTurn.textContent = "Oyun bitti";
    lblTurn.style.color = "";
  } else {
    const st = playerStyle(g.current);
    lblTurn.textContent = `${st.mark} Sıra: ${g.players[g.current]}` +
      (g.remote && g.current === g.me ? " (sen)" : "") +
      (g.forced ? " (Zorunlu Tespit Turu)" : "");
    lblTurn.style.color = st.color;
    if (!g.over) {
      lblInfo.textContent = g.forced
        ? "Bu tur: taş yerleştirmek zorundasın"
        : `Bu tur: test ${g.testedThisTurn ? "✔" : "–"}   taş ${g.flaggedThisTurn ? "✔" : "–"}`;
    }
  }
  cellEls.forEach((el, i) => paintCell(i, el));
  refreshScores();
  renderTray();
}

function paintCell(i, el) {
  const g = game;
  const flag = g.flags.get(i);
  // Her araç için yalnızca bir kez (en son sonucu) gösterilir
  const byTool = new Map();
  (g.tests.get(i) || []).forEach((t) => byTool.set(t.tool, t));
  const hist = chkHistory.checked ? [...byTool.values()] : [];
  const sig = JSON.stringify([
    flag || 0, g.over, g.justPlaced === i,
    hist.map((t) => [t.tool, t.result, t.exposed, t.confirmed]),
  ]);
  if (el.dataset.sig === sig) return;
  el.dataset.sig = sig;
  // sürmekte olan test animasyonunun piyonu ve balonu karede kalır
  Array.from(el.children).forEach((ch) => {
    if (!ch.classList.contains("pawn") && !ch.classList.contains("bubble")) ch.remove();
  });
  el.classList.toggle("locked", !!flag && g.level === 2);

  if (flag) {
    const st = makeStone(flag.sym, flag.player);
    if (g.justPlaced === i) st.classList.add("drop");
    if (g.over) st.classList.add(g.board[i] === flag.sym ? "ok" : "bad");
    el.appendChild(st);
    if (g.level === 2 && !g.over) {
      const lock = document.createElement("span");
      lock.className = "cell-lock";
      lock.textContent = "🔒";
      el.appendChild(lock);
    }
  }
  if (g.over) {
    const real = document.createElement("span");
    real.className = "cell-real";
    real.textContent = `Gerçek: ${matLabel(g.board[i])}`;
    el.appendChild(real);
  } else if (hist.length) {
    const h = document.createElement("span");
    h.className = "cell-hist";
    hist.forEach((t, k) => {
      const part = document.createElement("span");
      part.className = `hist-${t.tool}`;
      part.textContent = `${t.tool}:${REACTION_SHORT[t.result]}${t.exposed ? "🤥" : ""}${t.confirmed ? "✔" : ""}`;
      if (k) h.appendChild(document.createTextNode(" "));
      h.appendChild(part);
    });
    el.appendChild(h);
  }
}

function refreshScores() {
  const g = game;
  const lines = [`Taşlı kare: ${g.flags.size}/${g.cellCount}`];
  if (g.level === 2) {
    g.players.forEach((name, p) => {
      let n = 0;
      for (const { player } of g.flags.values()) if (player === p) n++;
      lines.push(`${playerStyle(p).mark} ${name}: ${n} taş`);
    });
  }
  lblScore.textContent = lines.join("\n");
}

chkHistory.addEventListener("change", () => game && refresh());

// Adsız oyunun skoru "Oyun 1", "Oyun 2"... diye otomatik adla gider (ad sorulmaz)
function nextAutoName() {
  let n = 0;
  try { n = parseInt(localStorage.getItem("oyunSayaci"), 10) || 0; } catch (e) { /* yoksay */ }
  n++;
  try { localStorage.setItem("oyunSayaci", String(n)); } catch (e) { /* yoksay */ }
  return `Oyun ${n}`;
}

function askScoreName() { return nextAutoName(); }

function finish() {
  const g = game;
  g.over = true;
  g.phase = "over";
  Ses.play("bitis");
  sel = null;
  busy = false;
  stopTimer();
  finalTime = (Date.now() - startTime) / 1000;
  refresh();
  updateActions();
  const s = g.scores();
  let correct = 0;
  for (const [cell, { sym }] of g.flags.entries()) {
    if (g.board[cell] === sym) correct++;
  }
  let msg;
  if (g.level === 1) {
    refreshTimer();
    const tam = correct === g.cellCount;
    msg = `Doğru: ${correct}/${g.cellCount}  (+${correct * L1_CORRECT})\n` +
      `Yanlış: ${g.cellCount - correct}  (${(g.cellCount - correct) * L1_WRONG})\n` +
      `Test: ${g.testCount}  (${g.testCount * L1_MOVE})\n` +
      (tam ? `Hepsi doğru bonusu: +${L1_BONUS}\n` : "") +
      `Süre: ${finalTime.toFixed(1)} sn (eşit puanda kısa süre kazanır)\nPUAN: ${s[0]}`;
  } else {
    const order = s.map((_, p) => p).sort((a, b2) => s[b2] - s[a]);
    msg = order.map((p, k) => `${k + 1}. ${g.players[p]}: ${s[p]} puan`).join("\n");
    const birinci = order.filter((p) => s[p] === s[order[0]]).map((p) => g.players[p]);
    msg += birinci.length > 1 ? `\n\nBerabere: ${birinci.join(" ve ")}` : `\n\nKazanan: ${birinci[0]}`;
  }
  const ozet = msg;
  // Hata analizi: yanlış taşların nedeni (tek kişilik ve yapay zekâya karşı; yerel çok oyunculuda yok)
  if (g.level === 1 || g.ai >= 0) {
    const ana = typeof Gecmis !== "undefined" ? Gecmis.analizMetni(g, 0) : "";
    if (ana) msg += "\n\n" + ana;
  }
  say("OYUN BİTTİ!\n" + ozet);
  showModal("Oyun bitti", msg);
  if (g.level !== 1) Kutla.coklu(s, g.ai >= 0 ? 0 : null);
  if (g.deneme) { lblInfo.textContent = "Deneme oyunu bitti."; return; }
  if (typeof Gecmis !== "undefined") Gecmis.kaydet(g, g.level === 1 ? finalTime : 0);
  window.mhRekorHazir = null;
  if (g.level === 1) {
    // Rekor kontrolü: kayıtlar bu oyun saklanmadan ÖNCE okunur
    const ilkYerel = yerelListe(g.sev, g.pair);
    const etiket = skorEtiket(g.sev, g.pair).trim();
    const puanBu = s[0];
    const benAd = (g.players[0] && g.players[0] !== "Oyuncu") ? skorKimlik(g.players[0]).toLocaleLowerCase("tr") : "";
    window.mhRekorHazir = skorUzak(g.sev, g.pair).then((uz) => {
      const hepsi = uz.concat(ilkYerel);
      const adOf = (r) => skorKimlik(String(r.oyuncu).replace(new RegExp(etiket.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$"), "")).toLocaleLowerCase("tr");
      const en = hepsi.reduce((m, r) => Math.max(m, r.puan), -Infinity);
      const kendi = benAd ? hepsi.filter((r) => adOf(r) === benAd).reduce((m, r) => Math.max(m, r.puan), -Infinity) : -Infinity;
      return { yeni: puanBu > en, kisisel: puanBu <= en && kendi > -Infinity && puanBu > kendi };
    }).catch(() => null);
  }
  if (g.level === 1) {
    // Skor tablosu yalnızca Tekli Seviye 4, S–Fe oyunu için (4×4 tahta, S + Demir araçları, tam puan 330)
    const standart = true; // her seviye ve araç çifti kendi tablosuna yazılır
    if (!standart) {
      showModal("Oyun bitti", msg +
        "\n\nℹ️ Skor tablosu yalnızca Tekli Seviye 4'ün S–Fe oyunu içindir (4×4 tahta). " +
        "Bu oyun Geçmiş ve Analiz ekranına kaydedildi.");
    } else {
      // Ad oyun başlarken yazıldıysa tekrar sorulmaz
      const name = (g.players[0] && g.players[0] !== "Oyuncu") ? g.players[0] : askScoreName();
      saveScore(name + skorEtiket(g.sev, g.pair), s[0], correct, finalTime).then((ok) =>
        showModal("Oyun bitti",
          msg + (ok ? `\n\n✅ Skorun "${name}" adıyla kaydedildi.` : "\n\nℹ️ Skor sunucuya gönderilemedi; bu cihaza kaydedildi ve skor tablosunda görünür.")));
    }
  }
  lblInfo.textContent = "Oyun bitti. Oyundan çıkıp tekrar oynayabilirsin.";
}

// ---------------- Tam ekran kısayolları ----------------
document.addEventListener("keydown", (e) => {
  if (e.key === "F11") {
    e.preventDefault();
    if (!document.fullscreenElement) document.documentElement.requestFullscreen();
    else document.exitFullscreen();
  } else if (e.key === "Escape" && document.fullscreenElement) {
    document.exitFullscreen();
  }
});
