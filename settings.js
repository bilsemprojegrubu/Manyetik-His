"use strict";

// ----------------------------------------------------------------------------
// AYARLAR: tema, taş renkleri, test aracı renkleri, nötr malzeme (bakır / alüminyum)
// Seçimler bu cihazda saklanır (localStorage). Oyun kuralları değişmez; yalnızca görünüm.
// ----------------------------------------------------------------------------
const Ayarlar = (() => {
  const KEY = "mh_ayar";
  const TEMALAR = [
    { id: "tahta", ad: "☀ Açık tahta", renk: ["#d9b27c", "#8a5a2b"] },
    { id: "ceviz", ad: "🌰 Koyu ceviz", renk: ["#6b4a30", "#3e2916"] },
    { id: "gece", ad: "🌙 Gece mavisi", renk: ["#2d3f63", "#2f4a7a"] },
    { id: "kece", ad: "🟩 Yeşil keçe", renk: ["#3f7a58", "#2f6b4f"] },
  ];
  const TAS_SETLERI = [
    { ad: "Klasik", renk: PLAYER_STYLES.map((s) => s.color) },
    { ad: "Pastel", renk: ["#6fa8dc", "#7fc68a", "#f2b269", "#b99bd6", "#6cc3cb", "#f08fb3", "#e58b82", "#9aa5ad"] },
    { ad: "Koyu", renk: ["#123f86", "#17622f", "#9a5200", "#5b2a74", "#00626d", "#8e2152", "#7d2118", "#33393d"] },
    { ad: "Canlı", renk: ["#0066ff", "#00c853", "#ff9100", "#aa00ff", "#00e5ff", "#ff4081", "#ff1744", "#607d8b"] },
  ];
  const ARAC_SETLERI = [
    { ad: "Klasik (N kırmızı, S mavi, Fe gri)", N: "#e2574a", S: "#3b82c4", Fe: "#a3adb6" },
    { ad: "Mor / Yeşil / Altın", N: "#8e44ad", S: "#2e9e6b", Fe: "#d4a72c" },
    { ad: "Turuncu / Camgöbeği / Mavi", N: "#f08a24", S: "#1aa7b8", Fe: "#3b6fc4" },
    { ad: "Siyah / Sarı / Beyaz", N: "#2b2b2b", S: "#e0b400", Fe: "#f1f1f1" },
  ];
  const VARSAYILAN = {
    tema: "tahta",
    tas: TAS_SETLERI[0].renk.slice(),
    N: ARAC_SETLERI[0].N,
    Fe: ARAC_SETLERI[0].Fe,
    S: ARAC_SETLERI[0].S,
    araclar: "Fe-N",
    notr: "Cu",
    anim: true,
  };
  const HEX = /^#[0-9a-fA-F]{6}$/;
  let a = Object.assign({}, VARSAYILAN, { tas: VARSAYILAN.tas.slice() });

  function yukle() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!s || typeof s !== "object") return;
      if (TEMALAR.some((t) => t.id === s.tema)) a.tema = s.tema;
      if (Array.isArray(s.tas)) s.tas.slice(0, 8).forEach((c, i) => { if (HEX.test(c)) a.tas[i] = c; });
      if (HEX.test(s.N)) a.N = s.N;
      if (HEX.test(s.Fe)) a.Fe = s.Fe;
      if (HEX.test(s.S)) a.S = s.S;
      if (["Fe-N", "N-S", "Fe-S"].includes(s.araclar)) a.araclar = s.araclar;
      if (s.notr === "Al" || s.notr === "Cu") a.notr = s.notr;
      if (typeof s.anim === "boolean") a.anim = s.anim;
    } catch (e) { /* bozuk kayıt: varsayılanlar */ }
  }
  function kaydet() {
    try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { /* yoksay */ }
  }

  // #rrggbb rengini oranla koyulaştır (piyon gövdesinin gölgesi için)
  function koyulastir(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * k));
    return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
  }

  function uygula() {
    const root = document.documentElement;
    root.setAttribute("data-tema", a.tema);
    const tm = TEMALAR.find((t) => t.id === a.tema);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && tm) meta.setAttribute("content", tm.renk[1]);
    PLAYER_STYLES.forEach((s, i) => { s.color = a.tas[i]; });
    ["N", "S", "Fe"].forEach((t) => {
      root.style.setProperty("--pawn-" + t, a[t]);
      root.style.setProperty("--pawn-" + t + "2", koyulastir(a[t], 0.62));
    });
    NOTR_ETIKET = a.notr === "Al" ? "Al" : "Cu";
  }

  // ---------------- arayüz ----------------
  const ekran = document.getElementById("settings-screen");
  const govde = document.getElementById("settings-body");
  const menu = document.getElementById("menu-screen");

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function secenek(metin, acik, fn, renkler) {
    const b = el("button", "set-opt" + (acik ? " on" : ""), metin);
    b.type = "button";
    if (renkler) {
      const sw = el("span", "set-swatch");
      renkler.forEach((c) => { const i = el("i"); i.style.background = c; sw.appendChild(i); });
      b.appendChild(sw);
    }
    b.addEventListener("click", fn);
    return b;
  }
  function renkSecici(etiket, deger, fn) {
    const w = el("label", "set-pick");
    const inp = el("input");
    inp.type = "color";
    inp.value = deger;
    inp.addEventListener("input", () => fn(inp.value));
    w.append(inp, el("span", "", etiket));
    return w;
  }
  function degistir(fn) { fn(); kaydet(); uygula(); ciz(); }

  function onizleme() {
    const w = el("div", "set-preview");
    [0, 1, 2, 3].forEach((i) => w.appendChild(makeStone(MATERIALS[i], i)));
    TOOLS.forEach((t) => w.appendChild(makePawn(t)));
    return w;
  }

  function ciz() {
    govde.innerHTML = "";

    let k, r;
    k = el("div", "set-card");
    k.appendChild(el("h2", "", "🎨 Tema"));
    r = el("div", "set-row");
    TEMALAR.forEach((t) => r.appendChild(secenek(t.ad, a.tema === t.id,
      () => degistir(() => { a.tema = t.id; }), t.renk)));
    k.appendChild(r);
    govde.appendChild(k);

    k = el("div", "set-card");
    k.appendChild(el("h2", "", "⬛ Tespit taşı renkleri (oyuncu 1–8)"));
    r = el("div", "set-row");
    TAS_SETLERI.forEach((s) => r.appendChild(secenek(s.ad, s.renk.every((c, i) => c === a.tas[i]),
      () => degistir(() => { a.tas = s.renk.slice(); }), s.renk.slice(0, 4))));
    k.appendChild(r);
    r = el("div", "set-row");
    a.tas.forEach((c, i) => r.appendChild(renkSecici("Oyuncu " + (i + 1), c, (v) => {
      a.tas[i] = v; kaydet(); uygula(); onizlemeYenile();
    })));
    k.appendChild(r);
    k.appendChild(el("p", "set-note", "Taşın rengi oyuncuyu gösterir; köşedeki şekil renk körlüğü için ek işarettir."));
    govde.appendChild(k);

    k = el("div", "set-card");
    k.appendChild(el("h2", "", "♟ Test aracı renkleri"));
    r = el("div", "set-row");
    ARAC_SETLERI.forEach((s) => r.appendChild(secenek(s.ad, s.N === a.N && s.S === a.S && s.Fe === a.Fe,
      () => degistir(() => { a.N = s.N; a.S = s.S; a.Fe = s.Fe; }), [s.N, s.S, s.Fe])));
    k.appendChild(r);
    r = el("div", "set-row");
    r.appendChild(renkSecici("N aracı", a.N, (v) => { a.N = v; kaydet(); uygula(); onizlemeYenile(); }));
    r.appendChild(renkSecici("S-Kutbu aracı", a.S, (v) => { a.S = v; kaydet(); uygula(); onizlemeYenile(); }));
    r.appendChild(renkSecici("Demir aracı", a.Fe, (v) => { a.Fe = v; kaydet(); uygula(); onizlemeYenile(); }));
    k.appendChild(r);
    govde.appendChild(k);

    k = el("div", "set-card");
    k.appendChild(el("h2", "", "4. malzeme: bakır mı, alüminyum mu?"));
    r = el("div", "set-row");
    r.appendChild(secenek("Bakır (Cu)", a.notr === "Cu", () => degistir(() => { a.notr = "Cu"; })));
    r.appendChild(secenek("Alüminyum (Al)", a.notr === "Al", () => degistir(() => { a.notr = "Al"; })));
    k.appendChild(r);
    k.appendChild(el("p", "set-note",
      "Her ikisi de iki test aracına tepki vermez; oyun kuralı değişmez, yalnızca taşın üzerindeki yazı değişir. " +
      "Çevrimiçi oyunda herkes kendi ekranındaki seçimi görür."));
    govde.appendChild(k);

    k = el("div", "set-card");
    k.appendChild(el("h2", "", "🎞 Test animasyonu"));
    r = el("div", "set-row");
    r.appendChild(secenek("Açık", a.anim, () => degistir(() => { a.anim = true; })));
    r.appendChild(secenek("Kapalı (hızlı)", !a.anim, () => degistir(() => { a.anim = false; })));
    k.appendChild(r);
    k.appendChild(el("p", "set-note",
      "Kapalıyken test aracı uçuş ve tepki animasyonu oynamaz; sonuç hemen yazıyla ve karedeki işaretle görünür. " +
      "Tek kişilik oyunda animasyon açıkken de beklemeden taş seçip koyabilir, başka kareyi test edebilirsin."));
    govde.appendChild(k);

    k = el("div", "set-card");
    k.appendChild(el("h2", "", "🔊 Sesli okuma"));
    if (typeof Konus === "undefined" || !Konus.destek) {
      k.appendChild(el("p", "set-note", "Bu tarayıcı sesli okumayı desteklemiyor."));
    } else {
      const test = () => Konus.soyle("Sıra Oyuncu 2'de. A1 karesine demir taşı bırakıldı. Alüminyum nötr kabul edilir.");
      r = el("div", "set-row");
      [["Kapalı", "kapali"], ["Otomatik", "otomatik"], ["Düğmeyle", "dugme"]].forEach(([ad, m]) =>
        r.appendChild(secenek(ad, Konus.mod === m, () => { Konus.modAyarla(m); if (m !== "kapali") Konus.soyle(m === "otomatik" ? "Otomatik okuma açık." : "Okuma düğmesi açık."); ciz(); })));
      k.appendChild(r);
      r = el("div", "set-row");
      [["Yavaş", 0.8], ["Normal", 1], ["Hızlı", 1.25]].forEach(([ad, h]) =>
        r.appendChild(secenek(ad, Math.abs(Konus.hiz - h) < 0.01, () => { Konus.hizAyarla(h); test(); ciz(); })));
      k.appendChild(r);
      const sesler = Konus.sesler();
      if (sesler.length > 1) {
        k.appendChild(el("p", "set-note", "Ses seç (cihazındaki Türkçe sesler):"));
        r = el("div", "set-row");
        r.appendChild(secenek("Otomatik (en doğal)", !Konus.sesSecili, () => { Konus.sesAyarla(""); test(); ciz(); }));
        sesler.forEach((ad) =>
          r.appendChild(secenek(ad.replace(/^Microsoft\s+|\s*-\s*Turkish.*$|\s*\(Turkish.*\)$/gi, ""), Konus.sesSecili === ad, () => { Konus.sesAyarla(ad); test(); ciz(); })));
        k.appendChild(r);
      }
      k.appendChild(el("p", "set-note",
        "Otomatik: oyundaki mesajlar (sıra, test tepkisi, puan, sonuç) kendiliğinden okunur. " +
        "Düğmeyle: köşede 🔊 Oku düğmesi çıkar; basınca bulunduğun ekran okunur, tekrar basınca durur. " +
        "Başka sayfaya geçince okuma durur. Sesi cihaz üretir: " +
        (Konus.trSesVar() ? "Türkçe ses bulundu (" + Konus.sesAd + ")." : "Türkçe ses bulunamadı, ses robotik ya da yabancı aksanlı olabilir. Telefon ayarlarından Türkçe ses paketi indirebilirsin.")));
    }
    govde.appendChild(k);

    k = el("div", "set-card");
    k.appendChild(el("h2", "", "👀 Önizleme"));
    prev = onizleme();
    k.appendChild(prev);
    const sifirla = secenek("↺ Varsayılana dön", false, () => degistir(() => {
      a = Object.assign({}, VARSAYILAN, { tas: VARSAYILAN.tas.slice() });
    }));
    const sr = el("div", "set-row");
    sr.appendChild(sifirla);
    k.appendChild(sr);
    govde.appendChild(k);
  }
  let prev = null;
  function onizlemeYenile() {
    if (!prev) return;
    const yeni = onizleme();
    prev.replaceWith(yeni);
    prev = yeni;
  }

  function ac() {
    menu.style.display = "none";
    ekran.style.display = "";
    ciz();
    window.scrollTo(0, 0);
  }
  function kapat() {
    ekran.style.display = "none";
    menu.style.display = "";
  }
  document.getElementById("btn-settings").addEventListener("click", ac);
  document.getElementById("btn-settings-back").addEventListener("click", kapat);

  yukle();
  uygula();
  return { ac, kapat, get: () => a, uygula };
})();
