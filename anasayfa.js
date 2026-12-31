// Ana sayfa: TEKLİ OYUN / ÇOKLU OYUN seçimi. Her bölümün kendi ayarları açılınca görünür.
(function () {
  const $ = (id) => document.getElementById(id);
  const panels = { home: $("home-panel"), tekli: $("tekli-panel"), coklu: $("coklu-panel") };
  const links = $("shared-links");
  const slots = { tekli: $("slot-tekli"), coklu: $("slot-coklu") };
  // Ortak bölümler (Kartlar, Ayarlar, Geçmiş, Nasıl oynanır) açık olan bölümün altına taşınır
  const parking = links.parentNode;
  const help = $("btn-help");
  const tops = { tekli: $("top-tekli"), coklu: $("top-coklu") };
  function show(which) {
    for (const k in panels) panels[k].style.display = k === which ? "block" : "none";
    // "Nasıl oynanır?" tekli ve çoklu bölümlerde en üstte durur
    if (tops[which]) tops[which].appendChild(help);
    if (slots[which]) slots[which].appendChild(links);
    else parking.appendChild(links);
    try { sessionStorage.setItem("mh_panel", which); } catch (e) {}
    window.scrollTo(0, 0);
  }
  $("btn-home-tekli").addEventListener("click", () => show("tekli"));
  $("btn-home-coklu").addEventListener("click", () => show("coklu"));
  document.querySelectorAll("[data-back]").forEach((b) => b.addEventListener("click", () => show("home")));
  const baslat = $("btn-tekli-start"), seviyeler = $("tekli-levels");
  // (Seviye listesi artık gösterilmiyor; oyunlar sırayla açılıyor)
  $("btn-home-tekli").addEventListener("click", () => { baslat.style.display = ""; seviyeler.style.display = "none"; });
  // ---- Çoklu: önce oyun türü kutuları, sonra tahta / oyuncu sayısı / araçlar / blöf kutuları ----
  const modlar = $("coklu-modes"), secenek = $("coklu-options");
  const TAHTALAR = [2, 3, 4, 5, 6, 7, 8, 9, 10];
  const ARACLAR = [
    { k: "NS", ad: "N–S", t: ["N", "S"] },
    { k: "NF", ad: "N–Fe", t: ["N", "Fe"] },
    { k: "SF", ad: "S–Fe", t: ["S", "Fe"] },
    { k: "NSF", ad: "N–S–Fe", t: ["N", "S", "Fe"] },
    { k: "rand", ad: "🎲 Kurayla", t: null },
  ];
  const sec = { mod: "ai", rows: 4, players: 2, tools: "NS", bluff: false, mac: false, zorluk: "orta", adim: "cesit" }; // adim: önce oyun çeşidi, sonra ayarlar
  function secimKutusu(kap, liste, aktifMi, tikla) {
    kap.textContent = "";
    liste.forEach((o) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "opt-btn" + (aktifMi(o) ? " on" : "");
      b.textContent = o.ad;
      b.addEventListener("click", () => { tikla(o); cizSecenek(); });
      kap.appendChild(b);
    });
  }
  function cizSecenek() {
    const yz = sec.mod === "ai";
    $("opt-title").textContent = yz ? "🤖 Yapay Zekâya Karşı" : "👥 Aynı Cihazda";
    $("opt-players-box").style.display = yz ? "none" : "";
    $("opt-names-box").style.display = yz ? "none" : "";
    secimKutusu($("opt-cesit"), [{ m: false, ad: "Serbest" }, { m: true, ad: "🏆 Seviyeli Maç" }], (o) => sec.adim !== "cesit" && o.m === sec.mac, (o) => { sec.mac = o.m; sec.adim = "ayar"; window.scrollTo(0, 0); });
    $("opt-board").closest(".opt-box").style.display = sec.mac ? "none" : "";
    $("opt-tools").closest(".opt-box").style.display = sec.mac ? "none" : "";
    $("mac-not").style.display = sec.mac ? "" : "none";
    $("opt-zorluk-box").style.display = yz ? "" : "none";
    secimKutusu($("opt-zorluk"), [{ k: "kolay", ad: "Kolay" }, { k: "orta", ad: "Orta" }, { k: "zor", ad: "Zor" }], (o) => o.k === sec.zorluk, (o) => { sec.zorluk = o.k; });
    secimKutusu($("opt-board"), TAHTALAR.map((n) => ({ n, ad: `${n}×4` })), (o) => o.n === sec.rows, (o) => { sec.rows = o.n; });
    secimKutusu($("opt-players"), [2, 3, 4, 5, 6].map((n) => ({ n, ad: String(n) })), (o) => o.n === sec.players, (o) => {
      sec.players = o.n;
      const r = document.querySelector(`input[name="pcount"][value="${o.n}"]`);
      r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true }));
    });
    secimKutusu($("opt-tools"), ARACLAR, (o) => o.k === sec.tools, (o) => { sec.tools = o.k; });
    $("bluff-warn").style.display = !yz && sec.bluff ? "" : "none";
    secimKutusu($("opt-bluff"), [{ b: false, ad: "Kapalı" }, { b: true, ad: "Açık" }], (o) => o.b === sec.bluff, (o) => { sec.bluff = o.b; $("chk-bluff").checked = o.b; });
    $("bluff-warn").style.display = !yz && sec.bluff ? "" : "none";
    // 1. adım: yalnızca oyun çeşidi. 2. adım: seçilen çeşidin ayarları.
    const ilk = sec.adim === "cesit";
    secenek.querySelectorAll(".opt-box").forEach((k) => {
      if (k.contains($("opt-cesit"))) k.style.display = ilk ? "" : "none";
      else if (ilk) k.style.display = "none";
      else if (k.id !== "opt-zorluk-box" && !k.contains($("opt-board")) && !k.contains($("opt-tools"))) k.style.display = k.id === "opt-players-box" && yz ? "none" : "";
    });
    $("opt-cesit").closest(".opt-grid2").classList.toggle("tek", ilk);
    $("mac-not").style.display = ilk ? "" : "none";
    $("btn-coklu-go").style.display = ilk ? "none" : "";
    $("btn-coklu-modes").textContent = ilk ? "← Oyun türünü değiştir" : "← Oyun çeşidini değiştir";
    if (!ilk) $("opt-title").textContent += sec.mac ? " · 🏆 Seviyeli Maç" : " · Serbest";
  }
  function modSec(mod) {
    sec.mod = mod;
    sec.adim = "cesit";
    if (mod === "ai") sec.players = 2;
    modlar.style.display = "none";
    secenek.style.display = "block";
    cizSecenek();
    window.scrollTo(0, 0);
  }
  function modlaraDon() { secenek.style.display = "none"; modlar.style.display = ""; }
  $("btn-mode-ai").addEventListener("click", () => modSec("ai"));
  $("btn-mode-local").addEventListener("click", () => modSec("local"));
  $("btn-coklu-modes").addEventListener("click", () => {
    if (sec.adim === "ayar") { sec.adim = "cesit"; cizSecenek(); } else modlaraDon();
  });
  $("btn-names-toggle").addEventListener("click", () => {
    const k = $("name-inputs"), acik = k.style.display === "none";
    k.style.display = acik ? "flex" : "none";
    $("btn-names-toggle").textContent = acik ? "✎ İsimleri gizle ▴" : "✎ İsimleri yaz ▾";
    $("btn-names-toggle").setAttribute("aria-expanded", acik ? "true" : "false");
  });
  $("btn-home-coklu").addEventListener("click", modlaraDon);
  $("btn-coklu-go").addEventListener("click", () => {
    let araclar = (ARACLAR.find((o) => o.k === sec.tools) || ARACLAR[0]).t;
    if (!araclar) { const havuz = ARACLAR.filter((o) => o.t); araclar = havuz[Math.floor(Math.random() * havuz.length)].t; }
    const opts = { rows: sec.rows, tools: araclar.slice(), bluff: sec.bluff };
    let adlar;
    if (sec.mod === "ai") {
      let me = "Sen";
      try { me = localStorage.getItem("oyuncuAdi") || "Sen"; } catch (e) {}
      adlar = [me, "Yapay Zekâ"];
      opts.ai = true;
      opts.zorluk = sec.zorluk;
    } else {
      adlar = Array.from($("name-inputs").querySelectorAll("input")).map((inp, i) => inp.value.trim() || `Oyuncu ${i + 1}`);
    }
    if (sec.mac) {
      macTuru({ adlar, ai: !!opts.ai, zorluk: sec.zorluk, bluff: sec.bluff, ilk: Math.floor(Math.random() * adlar.length), turlar: [] }, 1);
    } else {
      startGame(2, adlar, opts);
    }
  });
  // Tekli: 10 seviye, her seviyede N–S, N–Fe ve S–Fe olmak üzere üç oyun
  const liste = $("tekli-levels");
  const CIFTLER = ["N–S", "N–Fe", "S–Fe"];
  for (let sev = 1; sev <= 0; sev++) {
    const satir = document.createElement("div");
    satir.className = "lvl-row";
    const baslik = document.createElement("div");
    baslik.className = "lvl-title";
    baslik.textContent = `SEVİYE ${sev} · ${sev}×4 tahta · tam puan ${sev * 4 * 20 + 10}`;
    const dugmeler = document.createElement("div");
    dugmeler.className = "lvl-btns";
    CIFTLER.forEach((ad, pair) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "big-btn btn-tekli";
      b.textContent = ad;
      b.addEventListener("click", () => startGame(1, ["Oyuncu"], { sev, pair }));
      dugmeler.appendChild(b);
    });
    satir.append(baslik, dugmeler);
    liste.appendChild(satir);
  }
  // ---- Sıralı ilerleme: Seviye 1 N–S → N–Fe → S–Fe → Seviye 2 ... Seviye 10 S–Fe ----
  const SIRA = [];
  for (let sev = 1; sev <= 10; sev++) for (let pair = 0; pair < 3; pair++) SIRA.push({ sev, pair });
  // İlerleme oyuncu adına göre ayrı tutulur: aynı cihazda her oyuncunun kendi kaydı olur.
  const KEY = "mh_seri";    // eski (tek kişilik) kayıt
  const KEY2 = "mh_seri2";  // { adAnahtarı: { ad, i, p } }
  const anahtar = (a) => String(a || "").trim().toLocaleLowerCase("tr");
  let oyuncular = {};
  try { oyuncular = JSON.parse(localStorage.getItem(KEY2) || "{}") || {}; } catch (e) { oyuncular = {}; }
  try { // eski kayıt varsa son kullanılan oyuncuya devret
    const eski = JSON.parse(localStorage.getItem(KEY) || "null"), son = localStorage.getItem("oyuncuAdi");
    if (eski && son && eski.i > 0 && Array.isArray(eski.p) && !oyuncular[anahtar(son)]) {
      oyuncular[anahtar(son)] = { ad: son, i: eski.i, p: eski.p };
      localStorage.setItem(KEY2, JSON.stringify(oyuncular));
    }
  } catch (e) {}
  let st = { i: 0, p: [] };
  let akt = "", aktAd = "";
  function yukle(adi) {
    akt = anahtar(adi); aktAd = String(adi || "").trim();
    const o = akt && oyuncular[akt];
    st = o && typeof o.i === "number" ? { i: o.i, p: Array.isArray(o.p) ? o.p.slice() : [] } : { i: 0, p: [] };
  }
  const kaydetSt = () => {
    if (!akt) return;
    oyuncular[akt] = { ad: aktAd, i: st.i, p: st.p };
    if (st.i === 0) oyuncular[akt].sifir = 1; // bilerek baştan başladı: eski puanlardan geri yükleme
    try { localStorage.setItem(KEY2, JSON.stringify(oyuncular)); } catch (e) {}
  };
  // Bu cihazda kayıt yoksa (başka tarayıcı/cihaz ya da silinen veriler) ilerleme, sunucudaki
  // skorlardan bulunur. Böylece aynı adla giren oyuncu kaldığı yerden sürdürür.
  let arama = null; // { ad, soz }: süren arama
  const arandi = new Set();
  const ileri = {}; // sunucuda daha ileride kaydı bulunan oyuncular
  async function sunucudanBul(k, adi) {
    // Türkçe i/ı büyük-küçük harfi sunucuda eşleşmeyebilir: o harfler yerine "herhangi bir harf" sorulur
    const kalip = skorKimlik(adi).replace(/[iıİI*%_\\,()"]/g, "_") + " ·*";
    const res = await supaFetch(`skorlar?select=oyuncu,puan&oyuncu=ilike.${encodeURIComponent(kalip)}&limit=2000`);
    if (!res.ok) throw new Error(res.status);
    const p = [];
    (await res.json()).forEach((x) => {
      const m = String(x.oyuncu).match(/^(.*?) ·(\d+)(NS|NF|SF)$/);
      if (!m || anahtar(m[1]) !== anahtar(skorKimlik(adi))) return;
      const idx = (parseInt(m[2], 10) - 1) * 3 + SKOR_CIFT.indexOf(m[3]);
      if (idx < 0 || idx >= SIRA.length) return;
      const puan = Number(x.puan);
      if (typeof p[idx] !== "number" || puan > p[idx]) p[idx] = puan;
    });
    // Oyunlar sırayla açılır: en ileri oynanan oyunun bir sonrası, kaldığı yerdir (arada sunucuya ulaşmamış skor olabilir)
    const i = p.length;
    return { i, p: Array.from({ length: i }, (_, k2) => (typeof p[k2] === "number" ? p[k2] : null)) };
  }
  function kaydiAra() {
    const k = akt, adi = aktAd, o = oyuncular[k];
    // sunucuya adın kendisi değil, kısaltılmış kimliği sorulur
    if (Array.from(k).length < 2) return null;
    if (!k || (o && o.sifir) || arandi.has(k)) return null;
    if (arama && arama.k === k) return arama.soz;
    const soz = sunucudanBul(k, adi).then((b) => {
      arandi.add(k);
      const v = oyuncular[k];
      if (!b.i || (v && v.sifir)) return;
      // Bu cihazda daha geride bir kayıt varsa kendiliğinden değiştirme: oyuncuya düğmeyle sor
      if (v && v.i > 0) { if (b.i > v.i) ileri[k] = b; return; }
      ileriYaz(k, adi, b);
    }).catch(() => { /* internet yok: sonra yeniden denenir */ }).then(() => {
      if (arama && arama.k === k) arama = null;
      bilgiGuncelle();
    });
    arama = { k, soz };
    bilgiGuncelle();
    return soz;
  }
  function ileriYaz(k, adi, b) {
    oyuncular[k] = { ad: adi, i: b.i, p: b.p };
    try {
      localStorage.setItem(KEY2, JSON.stringify(oyuncular));
      const T = JSON.parse(localStorage.getItem("mh_en2") || "{}"), E = T[k] || (T[k] = {});
      b.p.forEach((x, n) => { if (typeof x === "number") E[n] = E[n] === undefined ? x : Math.max(E[n], x); });
      localStorage.setItem("mh_en2", JSON.stringify(T));
    } catch (e) {}
    if (akt === k) yukle(adi);
  }
  let aktif = null;
  const info = document.createElement("div");
  info.className = "menu-note";
  const sifirla = document.createElement("button");
  sifirla.type = "button";
  sifirla.className = "big-btn alt-btn sifirla-btn";
  sifirla.textContent = "↺ Baştan başla";
  const denemeBtn = document.createElement("button");
  denemeBtn.type = "button";
  denemeBtn.className = "big-btn deneme-btn";
  denemeBtn.textContent = "🧪 Deneme oyunu";
  const denemeNot = document.createElement("div");
  denemeNot.className = "menu-note";
  denemeNot.textContent = "Ad gerekmez; puan, geçmiş ve ilerleme kaydedilmez.";
  const ileriBtn = document.createElement("button");
  ileriBtn.type = "button";
  ileriBtn.className = "big-btn alt-btn sifirla-btn";
  ileriBtn.style.display = "none";
  ileriBtn.addEventListener("click", () => {
    const b = ileri[akt];
    if (!b) return;
    delete ileri[akt];
    ileriYaz(akt, aktAd, b);
    bilgiGuncelle();
  });
  baslat.after(info, ileriBtn, sifirla, denemeBtn, denemeNot);
  const ad = (o) => `Seviye ${o.sev} · ${CIFTLER[o.pair]}`;
  function bilgiGuncelle() {
    const b = aktAd ? ileri[akt] : null;
    ileriBtn.style.display = b && b.i > st.i ? "" : "none";
    if (b) ileriBtn.textContent = b.i < SIRA.length ? `⏩ Eski yerime dön: ${ad(SIRA[b.i])}` : "⏩ Eski kaydımı getir";
    if (arama && arama.k === akt && !st.i) { info.textContent = `🔎 ${aktAd} için kayıtlı ilerleme aranıyor…`; return; }
    const selam = !aktAd ? "" : (oyuncular[akt] && oyuncular[akt].i > 0 ? `👤 ${oyuncular[akt].ad || aktAd} tanındı. ` : `👤 Yeni oyuncu: ${aktAd}. `);
    if (st.i >= SIRA.length) info.textContent = selam + "Tüm oyunlar tamamlandı. Başla'ya basarsan baştan oynarsın.";
    else info.textContent = `${selam}Sıradaki oyun: ${ad(SIRA[st.i])} (${SIRA[st.i].sev}×4 tahta)`;
    // Yarıda kalmış oyun varsa iki seçenek: Oyuna devam et / Baştan başla
    const devam = st.i > 0 && st.i < SIRA.length;
    baslat.textContent = devam ? "▶ Oyuna devam et" : "▶ Oyuna başla";
    // İlk kez oynayana deneme oyunu belirgin, ilerlemesi olana sönük durur
    denemeBtn.classList.toggle("deneme-soluk", st.i > 0);
    sifirla.style.display = devam ? "" : "none";
  }
  // Oyuncu adı: oyun başlarken yazılır, bir sonraki seferde hazır gelir
  const adKutu = $("inp-oyuncu");
  try { adKutu.value = localStorage.getItem("oyuncuAdi") || ""; } catch (e) {}
  // Daha önce oynayanların adları öneri olarak çıkar; yeni ad yazan yeni oyuncu olur
  const adListe = document.createElement("datalist");
  adListe.id = "oyuncu-listesi";
  adKutu.setAttribute("list", "oyuncu-listesi");
  adKutu.after(adListe);
  function adListesiYenile() {
    adListe.textContent = "";
    Object.keys(oyuncular).forEach((k) => { const o = document.createElement("option"); o.value = oyuncular[k].ad || k; adListe.appendChild(o); });
  }
  adListesiYenile();
  yukle(adKutu.value);
  let araZaman = 0;
  ["input", "change", "keyup", "blur"].forEach((o) => adKutu.addEventListener(o, () => {
    yukle(adDuzelt(adKutu.value)); bilgiGuncelle();
    clearTimeout(araZaman);
    araZaman = setTimeout(kaydiAra, o === "blur" || o === "change" ? 0 : 700); // yazarken her harfte sorma
  }));
  // Araştırma bilgisi (isteğe bağlı): oyunun ada verdiği koda bağlı olarak yalnızca bu cihazda durur
  const selK = $("sel-kademe"), selF = $("sel-fiziksel");
  let bilgiAd = null;
  function arastirmaYukle() {
    const k = anahtar(adDuzelt(adKutu.value));
    if (k === bilgiAd) return;
    const onceki = bilgiAd;
    bilgiAd = k;
    if (!k) return;
    const b = Gecmis.oyuncuBilgi(Gecmis.kodBul(k));
    // Ad yazılmadan önce seçim yapıldıysa ve adın kaydı yoksa seçim korunur
    if (onceki === "" && b.kademe === undefined && b.fiziksel === undefined) return;
    selK.value = b.kademe || ""; selF.value = b.fiziksel || "";
  }
  const arastirmaYaz = () => { if (bilgiAd && (selK.value || selF.value || Gecmis.kodBul(bilgiAd))) Gecmis.oyuncuBilgiYaz(Gecmis.kodBul(bilgiAd, true), { kademe: selK.value, fiziksel: selF.value }); };
  selK.addEventListener("change", arastirmaYaz);
  selF.addEventListener("change", arastirmaYaz);
  arastirmaYukle();
  ["input", "change", "blur"].forEach((o) => adKutu.addEventListener(o, arastirmaYukle));
  let oyuncuAdi = "";
  function oyunBaslat(idx) {
    aktif = idx;
    startGame(1, [oyuncuAdi], SIRA[idx]);
  }
  // Kodla oynanan dönemdeki ilerleme ada taşınır
  function ilerlemeyiTasi(eski, yeniAd) {
    const o = oyuncular[eski], y = anahtar(yeniAd);
    if (!o) return;
    oyuncular[y] = { ad: yeniAd, i: o.i, p: o.p };
    delete oyuncular[eski];
    try {
      localStorage.setItem(KEY2, JSON.stringify(oyuncular));
      const T = JSON.parse(localStorage.getItem("mh_en2") || "{}");
      if (T[eski]) { T[y] = T[eski]; delete T[eski]; localStorage.setItem("mh_en2", JSON.stringify(T)); }
    } catch (e) {}
  }
  // Bu cihazda kodla kaydedilmiş ilerleme varsa yeni yazılan ada bir kez eski kodu sorulur
  function eskiKoduSor(ad) {
    const k = anahtar(ad);
    if (kodMu(ad) || oyuncular[k] || !Object.keys(oyuncular).some((x) => kodMu(x) && oyuncular[x].i > 0)) return;
    const kod = kodDuzelt(prompt(`${ad}, daha önce kodla oynadıysan eski kodunu yaz (ör. B07).\nYoksa boş bırak.`) || "");
    if (!kodMu(kod) || !oyuncular[anahtar(kod)]) return;
    ilerlemeyiTasi(anahtar(kod), ad);
    Gecmis.kodBagla(k, kod); // araştırma verisi aynı kodla sürer
  }
  // Ad yazılmışsa kaydeder ve true döner; boşsa kutuyu işaretler
  function adAl() {
    const ad = adDuzelt(adKutu.value);
    if (Array.from(ad).length < 2) {
      adKutu.classList.add("name-missing");
      adKutu.focus();
      return false;
    }
    adKutu.classList.remove("name-missing");
    oyuncuAdi = ad;
    adKutu.value = ad;
    eskiKoduSor(ad);
    arastirmaYukle(); arastirmaYaz();
    try { localStorage.setItem("oyuncuAdi", ad); } catch (e) {}
    yukle(ad);
    adListesiYenile();
    return true;
  }
  let bekliyor = false;
  baslat.addEventListener("click", async () => {
    if (bekliyor || !adAl()) return;
    clearTimeout(araZaman);
    const ara = kaydiAra();
    if (ara && !st.i) { // eski kayıt aranıyorsa en çok 4 saniye bekle
      bekliyor = true;
      await Promise.race([ara, new Promise((c) => setTimeout(c, 4000))]);
      bekliyor = false;
    }
    if (st.i >= SIRA.length) { st = { i: 0, p: [] }; kaydetSt(); }
    oyunBaslat(st.i);
  });
  sifirla.addEventListener("click", () => {
    if (!adAl()) return;
    mhConfirm("İlerleme silinip Seviye 1 · N–S oyunundan başlansın mı?", () => { st = { i: 0, p: [] }; kaydetSt(); bilgiGuncelle(); oyunBaslat(0); }, "Evet, baştan başla");
  });
  $("btn-home-tekli").addEventListener("click", () => { bilgiGuncelle(); kaydiAra(); });
  bilgiGuncelle();
  function sonDialog(idx, puan, g) {
    const o = SIRA[idx];
    let en = puan;
    try {
      const T = JSON.parse(localStorage.getItem("mh_en2") || "{}");
      const E = T[akt] || (T[akt] = {});
      en = Math.max(puan, E[idx] === undefined ? puan : E[idx]);
      E[idx] = en;
      localStorage.setItem("mh_en2", JSON.stringify(T));
    } catch (e) {}
    let dogru = 0, yanlis = 0, hamle = 0;
    const tahta = g.board || [];
    for (const [c, f] of g.flags.entries()) { if (f.player !== 0 || tahta[c] === undefined) continue; if (tahta[c] === f.sym) dogru++; else yanlis++; }
    for (const arr of g.tests.values()) for (const t of arr) if (t.player === 0) hamle++;
    const bonus = tahta.length && dogru === tahta.length ? "+10" : "yok";
    let m = `${ad(o)} bitti.`; let ek = ""; let seviyeSatir = null;
    const puanSatir = [["Şimdiye kadarki en yüksek", en], ["Senin puanın", puan]];
    const hesapSatir = [[`Doğru sayısı: ${dogru} (×20)`, `+${dogru * 20}`], [`Yanlış sayısı: ${yanlis} (×5)`, `−${yanlis * 5}`], [`Test sayısı: ${hamle} (×10)`, `−${hamle * 10}`], ["Hepsi tam bonusu", bonus]];
    if (o.pair === 2) {
      const b = idx - 2;
      let top = 0, tam = 0;
      for (let k = b; k <= idx; k++) { top += st.p[k] || 0; tam += o.sev * 4 * 20 + 10; }
      seviyeSatir = [[[0, 1, 2].map((k) => `${CIFTLER[k]}: ${st.p[b + k] || 0}`).join("  ·  "), top]];
      const atik = "" +
        [0, 1, 2].map((k) => `${CIFTLER[k]}: ${st.p[b + k] || 0}`).join("   ");
    }
    const sonraki = idx + 1 < SIRA.length ? SIRA[idx + 1] : null;
    if (!sonraki) ek += "\n\nTüm seviyeleri tamamladın!";
    const ov = document.createElement("div");
    ov.className = "modal-overlay";
    ov.style.display = "flex";
    ov.style.zIndex = "9999";
    const box = document.createElement("div");
    box.className = "modal-box";
    const body = document.createElement("div");
    body.className = "modal-body";
    const baslikEl = document.createElement("div");
    baslikEl.style.cssText = "font-weight:bold;margin-bottom:10px;text-align:center;background:var(--paper2);border:2px solid var(--wood-dark);border-radius:8px;padding:8px;color:var(--wood-darker)";
    baslikEl.textContent = m;
    const satirEl = document.createElement("div");
    satirEl.style.cssText = "display:flex;gap:8px;align-items:stretch";
    const kutuYap = (baslik, satirlar) => {
      const k = document.createElement("div");
      k.style.cssText = "flex:1 1 0;min-width:0;background:var(--paper2);border:2px solid var(--wood-dark);border-radius:8px;padding:8px;font-size:0.85rem";
      const h = document.createElement("div");
      h.style.cssText = "font-weight:bold;margin-bottom:6px;color:var(--wood-darker)";
      h.textContent = baslik;
      k.appendChild(h);
      satirlar.forEach(([a, b]) => {
        const r = document.createElement("div");
        r.style.cssText = "display:flex;justify-content:space-between;gap:6px;margin:3px 0";
        const x = document.createElement("span"); x.textContent = a;
        const y = document.createElement("b"); y.textContent = b;
        r.append(x, y);
        k.appendChild(r);
      });
      return k;
    };
    satirEl.append(kutuYap("Puan", puanSatir), kutuYap("Hesaplama", hesapSatir));
    Kutla.bitir();
    const yildizEl = Kutla.yildizlar(g);
    body.append(baslikEl, yildizEl, satirEl);
    let belgePuani = null;
    if (!sonraki) belgePuani = Kutla.usta(aktAd, (st.p || []).reduce((a, b) => a + (b || 0), 0));
    else if (o.pair === 2) yildizEl.after(Kutla.seviye(o.sev));
    const rekorHazir = window.mhRekorHazir;
    if (rekorHazir) {
      Promise.race([rekorHazir, new Promise((r) => setTimeout(() => r(null), 3000))]).then((r) => {
        if (!r || puan <= 0 || (!r.yeni && !r.kisisel)) return;
        if (!ov.isConnected) return; // oyuncu bu arada geçtiyse kutlama yapma
        const e = Kutla.rekor(r.yeni, !sonraki); // son oyunda belge zaten kutlanıyor
        yildizEl.after(e);
      });
    }
     if (seviyeSatir) { const sk = kutuYap(`Seviye ${o.sev} skoru`, seviyeSatir); sk.style.marginTop = "10px"; body.appendChild(sk); }
    if (ek.trim()) { const e = document.createElement("div"); e.style.cssText = "margin-top:10px;text-align:center;font-weight:bold;background:var(--paper2);border:2px solid var(--wood-dark);border-radius:8px;padding:8px"; e.textContent = ek.trim(); body.appendChild(e); }
    if (!sonraki) {
      // Son oyun: 30 oyunun genel toplamı ve genel sıra
      const gk = document.createElement("div");
      gk.style.cssText = "margin-top:10px;text-align:center;font-weight:bold;background:#ffe9a8;border:2px solid #c98a00;border-radius:8px;padding:8px;color:#5a3b00;white-space:pre-line";
      gk.textContent = "Genel toplam hesaplanıyor…";
      body.appendChild(gk);
      const genelOzet = async () => {
        const tum = await skorHepsiCek();
        const liste = skorListele(tum, true, 0);
        const i = liste.findIndex((o) => String(o.ad).trim().toLocaleLowerCase("tr") === akt);
        if (i < 0) throw new Error("oyuncu yok");
        return { toplam: liste[i].puan, oynanan: liste[i].oynanan, sira: i + 1, n: liste.length };
      };
      Promise.race([genelOzet(), new Promise((_, r) => setTimeout(() => r(new Error("zaman")), 4000))]).then((r) => {
        belgePuani(r.toplam);
        gk.textContent = `🏆 Genel toplam: ${r.toplam} puan (${r.oynanan}/30 oyun)\n` + (r.sira === 1 && r.n > 1 ? "🥇 Genel sıralamada birincisin!" : `Genel sıran: ${r.sira}. / ${r.n} oyuncu`);
      }).catch(() => {
        const top = (st.p || []).reduce((a, b) => a + (b || 0), 0);
        gk.textContent = `🏆 Genel toplam: ${top} puan (bu cihazda kayıtlı puanlara göre)`;
      });
    }
    box.appendChild(body);
    const kapat = () => { Kutla.bitir(); ov.remove(); $("modal-overlay").style.display = "none"; };
    if (sonraki) {
      const n = document.createElement("button");
      n.className = "big-btn go-btn";
      n.style.whiteSpace = "pre-line";
      n.textContent = `▶ Sonraki oyun\nSeviye ${sonraki.sev} · ${CIFTLER[sonraki.pair]}`;
      n.addEventListener("click", () => { kapat(); oyunBaslat(idx + 1); });
      box.appendChild(n);
    }
    const d = document.createElement("button");
    d.className = "big-btn alt-btn back-btn";
    d.textContent = "🏠 Ana Sayfa";
    d.addEventListener("click", () => {
      kapat();
      game = null;
      $("game-screen").style.display = "none";
      $("menu-screen").style.display = "block";
      bilgiGuncelle();
    });
    box.appendChild(d);
    ov.appendChild(box);
    document.body.appendChild(ov);
  }
  // ---- Deneme oyunu: Seviye 2 (2×4), N–S; hiçbir yere kaydedilmez ----
  function denemeBaslat() {
    aktif = null;
    startGame(1, [adDuzelt(adKutu.value) || "Deneme"], { sev: 2, pair: 0, deneme: true });
  }
  denemeBtn.addEventListener("click", denemeBaslat);
  function denemeDialog(g) {
    const puan = g.scores()[0], tam = g.rows * g.cols * 20 + 10;
    const ov = document.createElement("div");
    ov.className = "modal-overlay";
    ov.style.display = "flex";
    ov.style.zIndex = "9999";
    const box = document.createElement("div");
    box.className = "modal-box";
    const body = document.createElement("div");
    body.className = "modal-body";
    let dogru = 0, yanlis = 0, hamle = 0;
    const tahta = g.board || [];
    for (const [c, f] of g.flags.entries()) { if (f.player !== 0 || tahta[c] === undefined) continue; if (tahta[c] === f.sym) dogru++; else yanlis++; }
    for (const arr of g.tests.values()) for (const t of arr) if (t.player === 0) hamle++;
    const bonus = tahta.length && dogru === tahta.length ? "+10" : "yok";
    const kutuStil = "background:var(--paper2);border:2px solid var(--wood-dark);border-radius:8px;padding:8px;";
    const baslikEl = document.createElement("div");
    baslikEl.style.cssText = kutuStil + "font-weight:bold;margin-bottom:10px;text-align:center;color:var(--wood-darker)";
    baslikEl.textContent = "Deneme oyunu bitti.";
    const satirEl = document.createElement("div");
    satirEl.style.cssText = "display:flex;gap:8px;align-items:stretch";
    const kutuYap = (baslik, satirlar) => {
      const k = document.createElement("div");
      k.style.cssText = kutuStil + "flex:1 1 0;min-width:0;font-size:0.85rem;white-space:normal";
      const h = document.createElement("div");
      h.style.cssText = "font-weight:bold;margin-bottom:6px;color:var(--wood-darker)";
      h.textContent = baslik;
      k.appendChild(h);
      satirlar.forEach(([a, b]) => {
        const r = document.createElement("div");
        r.style.cssText = "display:flex;justify-content:space-between;gap:6px;margin:3px 0";
        const x = document.createElement("span"); x.textContent = a;
        const y = document.createElement("b"); y.textContent = b;
        r.append(x, y);
        k.appendChild(r);
      });
      return k;
    };
    satirEl.append(
      kutuYap("Puan", [["Senin puanın", puan]]),
      kutuYap("Hesaplama", [[`Doğru sayısı: ${dogru} (×20)`, `+${dogru * 20}`], [`Yanlış sayısı: ${yanlis} (×5)`, `−${yanlis * 5}`], [`Test sayısı: ${hamle} (×10)`, `−${hamle * 10}`], ["Hepsi tam bonusu", bonus]])
    );
    const notEl = document.createElement("div");
    notEl.style.cssText = kutuStil + "margin-top:10px;text-align:center;font-size:0.9rem";
    notEl.textContent = "Bu oyun kaydedilmedi. Hazırsan gerçek oyuna başlayabilirsin.";
    Kutla.bitir();
    body.append(baslikEl, Kutla.yildizlar(g), satirEl, notEl);
    box.appendChild(body);
    const kapat = () => { Kutla.bitir(); ov.remove(); $("modal-overlay").style.display = "none"; };
    const menuyeDon = () => {
      kapat();
      game = null;
      $("game-screen").style.display = "none";
      $("menu-screen").style.display = "block";
      bilgiGuncelle();
    };
    const gercek = document.createElement("button");
    gercek.className = "big-btn";
    gercek.textContent = "▶ Gerçek oyuna başla";
    // Ad yazılıysa gerçek oyun doğrudan başlar; yazılmadıysa menüde ad kutusu işaretlenir
    gercek.addEventListener("click", () => { menuyeDon(); baslat.click(); });
    const tekrar = document.createElement("button");
    tekrar.className = "big-btn alt-btn";
    tekrar.textContent = "↻ Tekrar dene";
    tekrar.addEventListener("click", () => { kapat(); denemeBaslat(); });
    const menu = document.createElement("button");
    menu.className = "big-btn alt-btn back-btn";
    menu.textContent = "🏠 Ana Sayfa";
    menu.addEventListener("click", menuyeDon);
    box.append(gercek, tekrar, menu);
    ov.appendChild(box);
    document.body.appendChild(ov);
  }
  // ---- Seviyeli Maç: Seviye k = (k+1)×4 tahta, araçlar sırayla; istenen turda bitirilir ----
  const MAC_SON = 9;
  const MAC_ARAC = [["N", "S"], ["N", "Fe"], ["S", "Fe"]];
  function macTuru(mac, sev) {
    const opts = { sev, rows: sev + 1, tools: MAC_ARAC[(sev - 1) % 3].slice(), bluff: mac.bluff, ai: mac.ai, zorluk: mac.zorluk, mac };
    // başlayan oyuncu her turda sırayla değişir (ilk turdaki kura rastgeledir)
    if (sev > 1) opts.ilk = (mac.ilk + sev - 1) % mac.adlar.length;
    else opts.ilk = mac.ilk;
    startGame(2, mac.adlar, opts);
  }
  function macKutusu(baslik, metin, dugmeler) {
    const ov = document.createElement("div");
    ov.className = "modal-overlay mac-kutu";
    ov.style.display = "flex";
    const box = document.createElement("div");
    box.className = "modal-box";
    const h = document.createElement("div"); h.className = "modal-title"; h.textContent = baslik;
    const m = document.createElement("div"); m.className = "modal-body"; m.style.whiteSpace = "pre-line"; m.textContent = metin;
    box.append(h, m);
    dugmeler.forEach(([yazi, sinif, is]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "big-btn " + sinif;
      b.textContent = yazi;
      b.addEventListener("click", () => { ov.remove(); is(); });
      box.appendChild(b);
    });
    ov.appendChild(box);
    document.body.appendChild(ov);
  }
  function macToplam(mac) {
    const t = mac.adlar.map((_, p) => mac.turlar.reduce((a, tur) => a + tur[p], 0));
    const sira = t.map((_, p) => p).sort((a, b) => t[b] - t[a]);
    return { t, sira };
  }
  function macSonucu(mac) {
    const { t, sira } = macToplam(mac);
    const birinci = sira.filter((p) => t[p] === t[sira[0]]).map((p) => mac.adlar[p]);
    macKutusu("🏆 Maç bitti",
      `${mac.turlar.length} tur oynandı.\n\n` + sira.map((p, k) => `${k + 1}. ${mac.adlar[p]}: ${t[p]} puan`).join("\n") +
      (birinci.length > 1 ? `\n\nBerabere: ${birinci.join(" ve ")}` : `\n\nKazanan: ${birinci[0]}`),
      [["🏠 Ana Sayfa", "alt-btn back-btn", () => { game = null; $("game-screen").style.display = "none"; $("menu-screen").style.display = "block"; }]]);
  }
  function macTurSonu(g) {
    const mac = g.mac;
    mac.turlar.push(g.scores());
    $("modal-overlay").style.display = "none";
    const goster = () => {
      const { t, sira } = macToplam(mac);
      const tur = mac.turlar[mac.turlar.length - 1];
      const metin = sira.map((p, k) => `${k + 1}. ${mac.adlar[p]}: ${t[p]} puan (bu tur ${tur[p]})`).join("\n");
      const d = [];
      if (g.sev < MAC_SON) d.push([`▶ Sonraki tur: Seviye ${g.sev + 1}`, "go-btn", () => macTuru(mac, g.sev + 1)]);
      d.push(["🏁 Burada bitir", "alt-btn", () => macSonucu(mac)]);
      d.push(["👁 Tahtayı gör", "alt-btn", () => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "big-btn go-btn"; b.textContent = "Tur sonucuna dön";
        b.addEventListener("click", () => { b.remove(); goster(); });
        $("action-panel").appendChild(b);
      }]);
      macKutusu(`Seviye ${g.sev} bitti`, metin, d);
    };
    goster();
  }

  const eskiFinish = finish;
  finish = function () {
    const g = game;
    eskiFinish();
    if (g && g.deneme) { denemeDialog(g); return; }
    if (g && g.mac) { macTurSonu(g); return; }
    if (!g || g.level !== 1 || aktif === null) return;
    const idx = aktif;
    aktif = null;
    const puan = g.scores()[0];
    st.p[idx] = puan;
    st.i = Math.max(st.i, idx + 1);
    kaydetSt();
    sonDialog(idx, puan, g);
  };
  show("home");
})();

// Sayfa içi onay kutusu: tarayıcının confirm() penceresi bloke edilen yerlerde (gömülü önizleme gibi)
// "Menüye dön" düğmesi sessizce çalışmaz hale geliyordu.
function mhConfirm(mesaj, tamam, evetMetin) {
  const ov = document.createElement("div");
  ov.className = "modal-overlay";
  ov.style.display = "flex";
  ov.style.zIndex = "9999";
  const box = document.createElement("div");
  box.className = "modal-box";
  const body = document.createElement("div");
  body.className = "modal-body";
  body.textContent = mesaj;
  // Güvenli seçenek (vazgeç) üstte ve yeşil; geri alınamayan seçenek (evet) altta, kırmızı çerçeveli
  const evet = document.createElement("button");
  evet.className = "big-btn alt-btn sifirla-btn";
  evet.textContent = evetMetin || "Evet";
  const hayir = document.createElement("button");
  hayir.className = "big-btn go-btn";
  hayir.textContent = "Vazgeç";
  const kapat = () => ov.remove();
  evet.addEventListener("click", () => { kapat(); tamam(); });
  hayir.addEventListener("click", kapat);
  box.append(body, hayir, evet);
  ov.appendChild(box);
  document.body.appendChild(ov);
}
