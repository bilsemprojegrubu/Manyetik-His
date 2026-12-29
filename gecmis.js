"use strict";

// ----------------------------------------------------------------------------
// GEÇMİŞ VE ANALİZ: biten oyunlar bu cihazda (localStorage) saklanır; menüdeki
// "Geçmiş ve Analiz" ekranı geçmiş listesini ve kişisel istatistikleri gösterir.
// Bu dosya sunucuya hiçbir şey göndermez. En fazla SINIR oyun tutulur.
// Araştırma kaydı: Tekli oyunlarda oyuncu kodu, sınıf kademesi, dizilim, her test ve taş adımı da
// saklanır; "Araştırma verileri" bölümünden Excel'de açılan dosya olarak indirilir.
// ----------------------------------------------------------------------------
const Gecmis = (() => {
  const KEY = "mh_gecmis";
  const SINIR = 2000;
  const ACIK = "mh_acik";      // süren Tekli oyun (yarım kalırsa anlaşılsın diye)
  const BILGI = "mh_oyuncu";   // { kod: { kademe, fiziksel } }
  const MODLAR = {
    tek: "Tek kişilik",
    uzman: "Uzman",
    yz: "Yapay zekâ",
    yzblof: "YZ (blöflü)",
    cok: "Çok oyunculu",
    online: "Çevrimiçi",
  };
  const MALZEMELER = ["N", "S", "Fe", "Cu"];

  function oku() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function yaz(liste) {
    let l = liste.slice(-SINIR);
    // Yer dolarsa önce en eski oyunların adım ayrıntısı, o da yetmezse en eski oyunlar bırakılır
    for (let k = 0; k < 60; k++) {
      try { localStorage.setItem(KEY, JSON.stringify(l)); return true; } catch (e) {
        const dolu = l.filter((o) => o.adim);
        if (dolu.length > 1) { const at = new Set(dolu.slice(0, Math.ceil(dolu.length / 5))); l = l.map((o) => { if (!at.has(o)) return o; const y = Object.assign({}, o); delete y.adim; y.kirpik = 1; return y; }); }
        else if (l.length > 1) l = l.slice(Math.ceil(l.length / 5));
        else return false;
      }
    }
    return false;
  }
  function oyuncuBilgi(kod) {
    try { return (JSON.parse(localStorage.getItem(BILGI) || "{}") || {})[kod] || {}; } catch (e) { return {}; }
  }
  function oyuncuBilgiYaz(kod, b) {
    try {
      const T = JSON.parse(localStorage.getItem(BILGI) || "{}") || {};
      T[kod] = b;
      localStorage.setItem(BILGI, JSON.stringify(T));
    } catch (e) { /* yoksay */ }
  }
  // Ekranın arkada kaldığı süre: başka sekmeye geçen oyuncunun süresi ayıklanabilsin
  let gizliBas = 0, gizliTop = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) gizliBas = Date.now();
    else if (gizliBas) { gizliTop += Date.now() - gizliBas; gizliBas = 0; }
  });
  function yarimiAktar() {
    try {
      const a = JSON.parse(localStorage.getItem(ACIK) || "null");
      if (!a) return;
      localStorage.removeItem(ACIK);
      const liste = oku();
      liste.push(Object.assign(a, { yarim: 1 }));
      yaz(liste);
    } catch (e) { /* yoksay */ }
  }
  // Araştırma dosyalarında ad yazmaz: her ada bu cihazda kendiliğinden bir kod verilir
  const KODLAR = "mh_kodlar"; // { adAnahtarı: kod }
  const kodlarOku = () => { try { return JSON.parse(localStorage.getItem(KODLAR) || "{}") || {}; } catch (e) { return {}; } };
  function kodBagla(ad, kod) {
    const T = kodlarOku();
    T[String(ad).toLocaleLowerCase("tr")] = kod;
    try { localStorage.setItem(KODLAR, JSON.stringify(T)); } catch (e) { /* yoksay */ }
  }
  function kodBul(ad, uret) {
    const k = String(ad || "").trim().toLocaleLowerCase("tr");
    if (!k) return "";
    if (kodMu(k)) return kodDuzelt(k);
    const T = kodlarOku();
    if (T[k] || !uret) return T[k] || "";
    const H = "ABCDEFGHJKLMNPRSTUVYZ", r = (n) => Math.floor(Math.random() * n);
    let kod;
    do kod = H[r(H.length)] + H[r(H.length)] + (100 + r(900)); while (Object.values(T).includes(kod));
    kodBagla(k, kod);
    return kod;
  }
  const kunye = (g) => {
    const ad = !g.deneme && g.players && g.players[0] !== "Oyuncu" ? g.players[0] : "";
    const kod = ad ? kodBul(ad, true) : "";
    const b = kod ? oyuncuBilgi(kod) : {};
    const k = { satir: g.rows, sutun: g.cols, araclar: g.tools, surum: SURUM };
    if (kod) k.kod = kod;
    if (b.kademe) k.kademe = b.kademe;
    if (b.fiziksel) k.fiziksel = b.fiziksel;
    if (g.sev) k.sev = g.sev;
    return k;
  };
  const SURUM = ((document.querySelector(".version") || {}).textContent || "").replace(/^v/, "").trim();
  // Tekli oyun başladı: bitmeden bırakılırsa "yarım" olarak kayda geçer
  function basla(g) {
    yarimiAktar();
    gizliTop = 0; gizliBas = 0;
    try { localStorage.setItem(ACIK, JSON.stringify(Object.assign({ t: Date.now(), mod: "tek" }, kunye(g)))); } catch (e) { /* yoksay */ }
  }
  const bitenler = () => oku().filter((o) => !o.yarim);

  // ---- strateji ve test verimi ----
  // Öncelik: test edilen karelerde ilk kullanılan araç. Karelerin en az %70'inde aynı araçsa o araç öncelikli.
  // Gereksiz test: o karedeki önceki testlerden sonucu zaten belli olan test.
  function strateji(adim) {
    const kare = {};
    let gereksiz = 0;
    for (const a of adim) {
      if (a[1] !== "T") continue;
      const k = kare[a[2]] = kare[a[2]] || { ilk: a[3], olasi: MALZEMELER.slice() };
      if (new Set(k.olasi.map((m) => react(a[3], m))).size === 1) gereksiz++;
      k.olasi = k.olasi.filter((m) => react(a[3], m) === a[4]);
    }
    const ilk = {}, kl = Object.values(kare);
    kl.forEach((k) => { ilk[k.ilk] = (ilk[k.ilk] || 0) + 1; });
    const s = Object.entries(ilk).sort((a, b) => b[1] - a[1])[0];
    const oncelik = !s ? "test yok" : s[1] / kl.length >= 0.7 ? s[0] : "karışık";
    return { oncelik, ilk, testli: kl.length, gereksiz };
  }

  // ---- hata analizi ----
  // Yanlış konan her taş için nedeni bulur. Neden, o karede oyuncunun elindeki bilgiye bağlıdır:
  //  testsiz  : kare hiç test edilmemiş, taş tahminle konmuş
  //  yetersiz : testler birden çok maddeyi açık bırakıyordu; ikinci araç farkı gösterecekti
  //  yorum    : testler konan taşı imkânsız kılıyordu (tepki yanlış yorumlanmış)
  //  blof     : rakibin yanlış açıklaması yanılttı
  const NEDEN_AD = {
    testsiz: "Hiç test etmeden tahmin",
    yetersiz: "Yetersiz test (tek araç)",
    yorum: "Tepkiyi yanlış yorumlama",
    blof: "Rakibin blöfüne kanma",
  };
  function hatalar(g, me) {
    const out = [];
    const tahta = g.board || [];
    const araclar = (g.tools || ["Fe", "N"]);
    for (const [cell, f] of g.flags.entries()) {
      if (f.player !== me || tahta[cell] === undefined || tahta[cell] === f.sym) continue;
      const gercek = tahta[cell], koyulan = f.sym;
      const kayitlar = g.tests.get(cell) || [];
      const olasi = MALZEMELER.filter((m) => kayitlar.every((t) => {
        const beklenen = t.player === me && t.real !== undefined ? t.real : t.result;
        return beklenen === undefined || react(t.tool, m) === beklenen;
      }));
      let k, arac = null;
      if (!kayitlar.length) k = "testsiz";
      else if (!olasi.includes(koyulan)) k = olasi.includes(gercek) ? "yorum" : "blof";
      else if (olasi.length > 1) {
        k = "yetersiz";
        const kullanilan = new Set(kayitlar.map((t) => t.tool));
        arac = araclar.find((a) => !kullanilan.has(a) && react(a, koyulan) !== react(a, gercek)) || null;
      } else k = "blof";
      out.push({ c: cellName(cell, g.size), y: koyulan, g: gercek, k, o: olasi, a: arac });
    }
    return out;
  }
  const ad = (s) => (typeof matLabel === "function" ? matLabel(s) : s);
  function hataSatiri(h) {
    let t = `${h.c}: ${ad(h.y)} koydun, gerçeği ${ad(h.g)} idi. `;
    if (h.k === "testsiz") t += "Bu kareyi hiç test etmemiştin.";
    else if (h.k === "yorum") t += `Testlerine göre bu kare ${(h.o || []).map(ad).join(" ya da ")} olmalıydı; tepkiyi yanlış yorumladın.`;
    else if (h.k === "yetersiz") {
      t += `Testlerin ${(h.o || []).map(ad).join(" ya da ")} ihtimalini açık bırakıyordu` +
        (h.a ? `; ${TOOL_NAMES[h.a]} ile de test etseydin ayırt edebilirdin.` : ".");
    } else t += "Rakibin açıklaması seni yanılttı.";
    return t;
  }
  // Oyun bitiş penceresi için metin ("" = hata yok ya da veri yok)
  function analizMetni(g, me) {
    try {
      const h = hatalar(g, me);
      if (!h.length) return "✅ Hiç hatan yok, tüm taşlar doğru!";
      const gosterilen = h.slice(0, 6).map((x) => "• " + hataSatiri(x));
      if (h.length > 6) gosterilen.push(`…ve ${h.length - 6} hata daha (Geçmiş ve Analiz'de).`);
      return `🔎 Hata analizi (${h.length} yanlış taş):\n` + gosterilen.join("\n");
    } catch (e) { return ""; }
  }

  // Biten oyunu kaydet. g: Game ya da çevrimiçi oyun nesnesi; sure: saniye (yalnızca tek kişilik)
  function kaydet(g, sure) {
    try {
      const online = !!g.remote;
      const me = online ? g.me : 0;
      const mod = online ? "online"
        : g.level === 1 ? (g.expert ? "uzman" : "tek")
        : g.ai >= 0 ? (g.bluff ? "yzblof" : "yz") : "cok";
      const s = (online && g.finalScores) ? g.finalScores : g.scores();
      const mal = {};
      let dogru = 0, toplam = 0;
      const tahta = g.board || [];
      for (const [cell, f] of g.flags.entries()) {
        if (f.player !== me || tahta[cell] === undefined) continue;
        const d = tahta[cell] === f.sym ? 1 : 0;
        mal[f.sym] = mal[f.sym] || [0, 0];
        mal[f.sym][0] += d;
        mal[f.sym][1]++;
        dogru += d;
        toplam++;
      }
      let test = 0, blof = 0;
      const arac = {};
      for (const arr of g.tests.values()) {
        for (const t of arr) {
          if (t.player !== me) continue;
          test++;
          arac[t.tool] = (arac[t.tool] || 0) + 1;
          if (t.real !== undefined && t.result !== undefined && t.real !== t.result) blof++;
        }
      }
      const enYuksek = Math.max(...s);
      const kayit = {
        t: Date.now(), mod, n: s.length, boyut: g.size,
        satir: g.rows || g.size, sutun: g.cols || g.size, araclar: g.tools || ["Fe", "N"],
        puan: s[me], kazandi: s.length > 1 ? s[me] === enYuksek : null,
        dogru, toplam, test, blof, mal, arac,
      };
      if (sure) kayit.sure = Math.round(sure * 10) / 10;
      if (mod !== "cok" && !online) kayit.hata = hatalar(g, me).slice(0, 40);
      if (mod === "cok") kayit.puanlar = s.slice();
      if (!online) Object.assign(kayit, kunye(g));
      if (mod === "tek" || mod === "uzman") {
        const adim = g.gunluk || [];
        kayit.tam = g.cellCount * 20 + 10;
        kayit.dizilim = tahta.slice();
        kayit.adim = adim;
        kayit.str = strateji(adim);
        kayit.izgara = chkHistory.checked ? 1 : 0; // test geçmişi karelerde görünüyor mu (hafıza yardımı)
        kayit.gizli = Math.round((gizliTop + (gizliBas ? Date.now() - gizliBas : 0)) / 100) / 10;
        try { localStorage.removeItem(ACIK); } catch (e) { /* yoksay */ }
      }
      const liste = oku();
      liste.push(kayit);
      yaz(liste);
    } catch (e) { /* geçmiş kaydı oyunu asla bozmasın */ }
  }

  // ---- ekran ----
  const menu = document.getElementById("menu-screen");
  const ekran = document.getElementById("history-screen");
  const govde = document.getElementById("history-body");
  let filtre = "hepsi", oyuncuF = "";

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  const yuzde = (a, b) => (b ? Math.round((100 * a) / b) : null);
  const ort = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  function tarih(t) {
    const d = new Date(t);
    const p = (n) => String(n).padStart(2, "0");
    return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  function malAd(s) {
    return typeof matLabel === "function" ? matLabel(s) : s;
  }

  function kutu(deger, etiket) {
    const k = el("div", "gc-tile");
    k.appendChild(el("div", "gc-num", String(deger)));
    k.appendChild(el("div", "gc-lbl", etiket));
    return k;
  }

  function cubuk(ad, oran, ek, hataRenk) {
    const r = el("div", "gc-bar-row");
    r.appendChild(el("span", "gc-bar-name", ad));
    const t = el("div", "gc-bar");
    const i = el("div", "gc-bar-fill");
    i.style.width = (oran === null ? 0 : oran) + "%";
    if (oran !== null && (hataRenk || oran < 60)) i.classList.add("low");
    t.appendChild(i);
    r.appendChild(t);
    r.appendChild(el("span", "gc-bar-val", oran === null ? "–" : `%${oran}${ek ? " " + ek : ""}`));
    return r;
  }

  // Son oyunların taş doğruluğu (%) çizgisi
  function egri(degerler) {
    const W = 300, H = 90, P = 8;
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("class", "gc-chart");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Son oyunlardaki doğruluk yüzdesi");
    const x = (i) => (degerler.length === 1 ? W / 2 : P + (i * (W - 2 * P)) / (degerler.length - 1));
    const y = (v) => H - P - (v / 100) * (H - 2 * P);
    [0, 50, 100].forEach((v) => {
      const l = document.createElementNS(ns, "line");
      l.setAttribute("x1", P); l.setAttribute("x2", W - P);
      l.setAttribute("y1", y(v)); l.setAttribute("y2", y(v));
      l.setAttribute("class", "gc-grid");
      svg.appendChild(l);
    });
    const pl = document.createElementNS(ns, "polyline");
    pl.setAttribute("points", degerler.map((v, i) => `${x(i)},${y(v)}`).join(" "));
    pl.setAttribute("class", "gc-line");
    svg.appendChild(pl);
    degerler.forEach((v, i) => {
      const c = document.createElementNS(ns, "circle");
      c.setAttribute("cx", x(i)); c.setAttribute("cy", y(v)); c.setAttribute("r", 3.5);
      c.setAttribute("class", "gc-dot");
      svg.appendChild(c);
    });
    return svg;
  }

  function ipucu(liste) {
    const mal = {};
    for (const k of liste) for (const [s, [d, n]] of Object.entries(k.mal || {})) {
      mal[s] = mal[s] || [0, 0];
      mal[s][0] += d; mal[s][1] += n;
    }
    const adaylar = Object.entries(mal).filter(([, [, n]]) => n >= 3)
      .map(([s, [d, n]]) => [s, d / n]).sort((a, b) => a[1] - b[1]);
    const satir = [];
    if (adaylar.length && adaylar[0][1] < 0.8) {
      satir.push(`En çok ${malAd(adaylar[0][0])} taşında yanılıyorsun (%${Math.round(adaylar[0][1] * 100)} doğru). ` +
        "Bu maddenin tepkilerine Bilgi Kartları'ndan yeniden bak.");
    } else if (adaylar.length) {
      satir.push("Bütün maddelerde başarılısın. Daha büyük tahtayı ya da yapay zekâyı dene.");
    }
    const uz = liste.filter((k) => k.mod === "tek" && k.sure);
    if (uz.length >= 3) {
      const son = ort(uz.slice(-3).map((k) => k.sure)), once = ort(uz.slice(0, -3).map((k) => k.sure));
      if (uz.length > 3 && son < once) satir.push("Son oyunlarında daha hızlısın.");
    }
    return satir;
  }

  function hataKartlari(kisisel) {
    // Tahta boyutuna göre doğruluk
    const boyut = {};
    for (const o of kisisel) {
      const ad2 = `${o.satir || o.boyut}×${o.sutun || o.boyut}`;
      boyut[ad2] = boyut[ad2] || [0, 0];
      boyut[ad2][0] += o.dogru; boyut[ad2][1] += o.toplam;
    }
    const bk = Object.keys(boyut);
    let k;
    if (bk.length > 1) {
      k = el("div", "set-card");
      k.appendChild(el("h2", "", "📐 Tahta boyutuna göre doğruluk"));
      bk.sort((a, b) => parseInt(a, 10) * parseInt(a.split("×")[1], 10) - parseInt(b, 10) * parseInt(b.split("×")[1], 10))
        .forEach((b) => k.appendChild(cubuk(b, yuzde(boyut[b][0], boyut[b][1]), `(${boyut[b][1]} taş)`)));
      govde.appendChild(k);
    }

    const hatali = kisisel.filter((o) => Array.isArray(o.hata));
    if (!hatali.length) return;
    const tum = hatali.flatMap((o) => o.hata);
    k = el("div", "set-card");
    k.appendChild(el("h2", "", "🔎 Hata analizi"));
    if (!tum.length) {
      k.appendChild(el("p", "gc-tip", "🎉 Kayıtlı oyunlarında hiç yanlış taş yok. Harika!"));
      govde.appendChild(k);
      return;
    }
    k.appendChild(el("p", "set-note", `Toplam ${tum.length} yanlış taşın nedenleri:`));
    const nedenler = {};
    tum.forEach((h) => { nedenler[h.k] = (nedenler[h.k] || 0) + 1; });
    Object.keys(NEDEN_AD).filter((n) => nedenler[n]).forEach((n) =>
      k.appendChild(cubuk(NEDEN_AD[n], yuzde(nedenler[n], tum.length), `(${nedenler[n]})`, true)));

    // En çok karıştırılan çiftler
    const cift = {};
    tum.forEach((h) => { const c = `${ad(h.y)} → ${ad(h.g)}`; cift[c] = (cift[c] || 0) + 1; });
    const sirali = Object.entries(cift).sort((a, b) => b[1] - a[1]).slice(0, 4);
    k.appendChild(el("p", "set-note", "En çok karıştırdıkların (koyduğun → gerçek):"));
    sirali.forEach(([c, n]) => k.appendChild(cubuk(c, yuzde(n, sirali[0][1]), `(${n} kez)`, true)));

    // Öneriler
    const baskin = Object.entries(nedenler).sort((a, b) => b[1] - a[1])[0][0];
    const oneri = {
      testsiz: "Test etmeden koyduğun taşlar çok yanlış çıkıyor. Her kareyi en az bir araçla test ettikten sonra taş koy.",
      yetersiz: "Tek araçla yetinince birden çok ihtimal kalıyor. İki aracı birlikte kullanmak maddeyi kesinleştirir.",
      yorum: "Tepkileri yanlış yorumluyorsun. Bilgi Kartları bölümünden hangi maddenin hangi araca nasıl tepki verdiğini tekrar et.",
      blof: "Rakiplerin blöfüne kanıyorsun. Çelişkili açıklamalara itiraz etmeyi dene; kendi testin en güvenilir bilgidir.",
    }[baskin];
    k.appendChild(el("p", "gc-tip", "💡 " + oneri));

    // Son oyunun hataları
    const son = hatali[hatali.length - 1];
    if (son.hata.length) {
      k.appendChild(el("p", "set-note", `Son oyunundaki hatalar (${tarih(son.t)}):`));
      son.hata.slice(0, 8).forEach((h) => k.appendChild(el("p", "gc-err", "• " + hataSatiri(h))));
    }
    govde.appendChild(k);
  }

  // ---- araştırma verilerini indirme (Türkçe Excel: ; ayırıcı, virgüllü ondalık) ----
  const MAL_AD = { N: "N", S: "S", Fe: "Fe", Cu: "Nötr" };
  const TEPKI_AD = { cekme: "çekme", itme: "itme", yok: "tepki yok" };
  function hucre(v) {
    if (v === null || v === undefined) return "";
    if (typeof v === "number") return String(Math.round(v * 1000) / 1000).replace(".", ",");
    const m = String(v);
    return /[;"\n]/.test(m) ? `"${m.replace(/"/g, '""')}"` : m;
  }
  const csv = (satirlar) => "\ufeff" + satirlar.map((r) => r.map(hucre).join(";")).join("\r\n") + "\r\n";
  const tekliler = () => oku().filter((o) => o.mod === "tek" || o.mod === "uzman");
  const oyunNo = (o) => `${o.kod || "kodsuz"}-${o.t}`;
  function oyunlarCsv() {
    const B = ["oyun_no", "tarih", "oyuncu_kodu", "kademe", "fiziksel_oyunu_once_oynadi", "bitti", "seviye", "tabla", "kare", "arac_cifti", "puan", "tam_puan", "yuzde_puan", "dogru", "yanlis",
      "test", "kare_basina_test", "sure_sn", "kare_basina_sure_sn", "ekran_arkada_sn", "hafiza_yardimi", "oncelikli_arac", "ilk_test_N", "ilk_test_S", "ilk_test_Demir", "test_edilmeyen_kare", "gereksiz_test", "tas_degistirme",
      "hata_testsiz", "hata_yetersiz_test", "hata_yanlis_yorum", "karistirma_konan_gercek", "dizilim", "surum"];
    const S = tekliler().map((o) => {
      const kare = (o.satir || 0) * (o.sutun || 0), tam = o.tam || kare * 20 + 10, st = o.str || null;
      const bas = [oyunNo(o), tarih(o.t), o.kod || "", o.kademe || "", o.fiziksel || "", o.yarim ? "hayır" : "evet", o.sev || (o.sutun === 4 ? o.satir : ""), `${o.satir}x${o.sutun}`, kare, (o.araclar || []).join("-")];
      if (o.yarim) return bas.concat(new Array(B.length - bas.length - 1).fill(""), [o.surum || ""]);
      const h = Array.isArray(o.hata) ? o.hata : null, say = (k) => (h ? h.filter((x) => x.k === k).length : "");
      const cift = {};
      (h || []).forEach((x) => { const c = `${MAL_AD[x.y]}>${MAL_AD[x.g]}`; cift[c] = (cift[c] || 0) + 1; });
      const alinan = o.adim ? o.adim.filter((a) => a[1] === "K").length - o.toplam : "";
      return bas.concat([o.puan, tam, (100 * o.puan) / tam, o.dogru, o.toplam - o.dogru, o.test, o.test / kare, o.sure, o.sure ? o.sure / kare : "", o.gizli === undefined ? "" : o.gizli, o.izgara === undefined ? "" : o.izgara ? "açık" : "kapalı",
        st ? (st.oncelik === "Fe" ? "Demir" : st.oncelik) : "", st ? st.ilk.N || 0 : "", st ? st.ilk.S || 0 : "", st ? st.ilk.Fe || 0 : "", st ? kare - st.testli : "", st ? st.gereksiz : "", alinan,
        say("testsiz"), say("yetersiz"), say("yorum") === "" ? "" : say("yorum") + say("blof"), Object.entries(cift).map(([c, n]) => `${c}:${n}`).join(" "),
        (o.dizilim || []).map((m) => MAL_AD[m]).join(" "), o.surum || ""]);
    });
    return csv([B].concat(S));
  }
  function adimlarCsv() {
    const S = [["oyun_no", "oyuncu_kodu", "kademe", "tabla", "arac_cifti", "adim", "saniye", "islem", "kare", "arac_veya_tas", "tepki", "karedeki_malzeme"]];
    for (const o of tekliler()) (o.adim || []).forEach((a, i) => {
      const m = a[2].match(/^([A-D])(\d+)$/), idx = m ? (Number(m[2]) - 1) * o.sutun + "ABCD".indexOf(m[1]) : -1;
      S.push([oyunNo(o), o.kod || "", o.kademe || "", `${o.satir}x${o.sutun}`, (o.araclar || []).join("-"), i + 1, a[0], { T: "test", K: "taş koyma", A: "taş alma" }[a[1]], a[2],
        a[1] === "T" && a[3] === "Fe" ? "Demir" : a[1] === "T" ? a[3] : MAL_AD[a[3]], a[4] === undefined ? "" : TEPKI_AD[a[4]] || a[4], MAL_AD[(o.dizilim || [])[idx]] || ""]);
    });
    return csv(S);
  }
  function indir(ad, icerik) {
    const url = URL.createObjectURL(new Blob([icerik], { type: "text/csv;charset=utf-8" }));
    const a = el("a");
    a.href = url; a.download = ad;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  function arastirmaKarti() {
    const k = el("div", "set-card");
    k.appendChild(el("h2", "", "🔬 Araştırma verileri (öğretmen)"));
    const t = tekliler(), biten = t.filter((o) => !o.yarim), kod = new Set(t.map((o) => o.kod).filter(Boolean));
    k.appendChild(el("p", "set-note", `Bu cihazda ${biten.length} biten, ${t.length - biten.length} yarım kalan Tekli oyun ve ${kod.size} oyuncu kodu var. Dosyalar Excel'de açılır; içinde ad yoktur.`));
    const eksik = biten.filter((o) => !o.adim).length;
    if (eksik) k.appendChild(el("p", "set-note", `${eksik} oyunda adım ayrıntısı yok (eski sürümde oynanmış ya da cihazda yer kalmamış).`));
    const r = el("div", "set-row"), gun = new Date(), p = (n) => String(n).padStart(2, "0"), ek = `${gun.getFullYear()}-${p(gun.getMonth() + 1)}-${p(gun.getDate())}`;
    [["📥 Oyunlar", "btn-veri-oyun", () => indir(`manyetik-his-oyunlar-${ek}.csv`, oyunlarCsv())], ["📥 Adımlar", "btn-veri-adim", () => indir(`manyetik-his-adimlar-${ek}.csv`, adimlarCsv())]].forEach(([a, id, f]) => {
      const b = el("button", "set-opt", a);
      b.type = "button"; b.id = id; b.disabled = !t.length;
      b.addEventListener("click", f);
      r.appendChild(b);
    });
    k.appendChild(r);
    k.appendChild(el("p", "set-note", "Oyunlar: her oyun bir satır. Adımlar: her test ve taş bir satır. Her cihazdan ayrı ayrı indirin; geçmişi temizlemeden önce yedek alın."));
    return k;
  }

  function ciz() {
    govde.textContent = "";
    const tumu = bitenler();
    const kodlar = [...new Set(tumu.map((o) => o.kod).filter(Boolean))].sort((a, b) => a.localeCompare(b, "tr"));
    if (oyuncuF && !kodlar.includes(oyuncuF)) oyuncuF = "";
    const hepsi = oyuncuF ? tumu.filter((o) => o.kod === oyuncuF) : tumu;
    if (!hepsi.length) {
      const k = el("div", "set-card");
      k.appendChild(el("p", "set-note", "Henüz biten bir oyun yok. Bir oyun oynayıp bitirince burada geçmişin ve analizin görünür."));
      govde.appendChild(k);
      return;
    }

    // Aynı cihazda birden çok oyuncu varsa biri seçilebilir
    if (kodlar.length > 1) {
      const sr = el("div", "name-row");
      const et = el("label", "", "Oyuncu:");
      et.htmlFor = "gc-oyuncu";
      const sec = el("select", "gc-sec");
      sec.id = "gc-oyuncu";
      const adlar = Object.fromEntries(Object.entries(kodlarOku()).map(([a, k]) => [k, a]));
      [["", "Hepsi"]].concat(kodlar.map((k) => [k, adlar[k] ? `${adlar[k]} (${k})` : k])).forEach(([v, a]) => { const o = el("option", "", a); o.value = v; sec.appendChild(o); });
      sec.value = oyuncuF;
      sec.addEventListener("change", () => { oyuncuF = sec.value; ciz(); });
      sr.append(et, sec);
      govde.appendChild(sr);
    }

    // Filtre
    const fr = el("div", "set-row");
    const secenekler = [["hepsi", "Hepsi"]].concat(Object.keys(MODLAR).filter((m) => hepsi.some((k) => k.mod === m)).map((m) => [m, MODLAR[m]]));
    if (!secenekler.some(([m]) => m === filtre)) filtre = "hepsi";
    secenekler.forEach(([m, ad]) => {
      const b = el("button", "set-opt" + (m === filtre ? " on" : ""), ad);
      b.type = "button";
      b.addEventListener("click", () => { filtre = m; ciz(); });
      fr.appendChild(b);
    });
    govde.appendChild(fr);

    const liste = filtre === "hepsi" ? hepsi : hepsi.filter((k) => k.mod === filtre);
    // Kişisel analizde yalnızca tek insan oyuncunun modları (aynı cihazdaki çok oyunculu hariç)
    const kisisel = liste.filter((k) => k.mod !== "cok" && k.toplam > 0);

    let k = el("div", "set-card");
    k.appendChild(el("h2", "", "📊 Özet"));
    const izgara = el("div", "gc-tiles");
    izgara.appendChild(kutu(liste.length, "oyun"));
    izgara.appendChild(kutu(liste.length ? Math.max(...liste.map((o) => o.puan)) : "–", "en yüksek puan"));
    izgara.appendChild(kutu(liste.length ? Math.round(ort(liste.map((o) => o.puan)) * 10) / 10 : "–", "ortalama puan"));
    const d = kisisel.reduce((s, o) => s + o.dogru, 0), n = kisisel.reduce((s, o) => s + o.toplam, 0);
    izgara.appendChild(kutu(n ? `%${yuzde(d, n)}` : "–", "doğru taş"));
    izgara.appendChild(kutu(kisisel.length ? Math.round(ort(kisisel.map((o) => o.test)) * 10) / 10 : "–", "oyun başı test"));
    const rek = liste.filter((o) => o.kazandi !== null);
    izgara.appendChild(kutu(rek.length ? `%${yuzde(rek.filter((o) => o.kazandi).length, rek.length)}` : "–", "kazanma"));
    k.appendChild(izgara);
    govde.appendChild(k);

    if (kisisel.length) {
      k = el("div", "set-card");
      k.appendChild(el("h2", "", "📈 Doğruluk (son oyunlar)"));
      const son = kisisel.slice(-15).map((o) => yuzde(o.dogru, o.toplam));
      k.appendChild(egri(son));
      k.appendChild(el("p", "set-note", `Son ${son.length} oyunda koyduğun taşların doğru olma yüzdesi (soldan sağa eskiden yeniye).`));
      govde.appendChild(k);

      k = el("div", "set-card");
      k.appendChild(el("h2", "", "🧲 Hangi maddeyi ne kadar doğru buldun?"));
      const mal = {};
      for (const o of kisisel) for (const [s, [dg, nt]] of Object.entries(o.mal || {})) {
        mal[s] = mal[s] || [0, 0];
        mal[s][0] += dg; mal[s][1] += nt;
      }
      MALZEMELER.filter((s) => mal[s]).forEach((s) => k.appendChild(cubuk(malAd(s), yuzde(mal[s][0], mal[s][1]), `(${mal[s][1]} taş)`)));
      const araclar = {};
      for (const o of kisisel) for (const [a, c] of Object.entries(o.arac || {})) araclar[a] = (araclar[a] || 0) + c;
      const toplamTest = Object.values(araclar).reduce((x, y) => x + y, 0);
      if (toplamTest) {
        k.appendChild(el("p", "set-note", "Test araçlarını kullanma payın:"));
        Object.entries(araclar).forEach(([a, c]) =>
          k.appendChild(cubuk(a === "Fe" ? "Demir" : a + " aracı", yuzde(c, toplamTest), `(${c} test)`)));
      }
      const blof = kisisel.reduce((s, o) => s + (o.blof || 0), 0);
      if (blof) k.appendChild(el("p", "set-note", `Blöflü oyunlarda ${blof} kez yalan söyledin.`));
      const ip = ipucu(kisisel);
      ip.forEach((t) => k.appendChild(el("p", "gc-tip", "💡 " + t)));
      govde.appendChild(k);
    }

    if (kisisel.length) hataKartlari(kisisel);

    k = el("div", "set-card");
    k.appendChild(el("h2", "", "🕘 Geçmiş oyunlar"));
    const tablo = el("div", "gc-list");
    liste.slice().reverse().slice(0, 30).forEach((o) => {
      const r = el("div", "gc-item");
      const ust = el("div", "gc-item-top");
      ust.appendChild(el("b", "", MODLAR[o.mod] || o.mod));
      ust.appendChild(el("span", "gc-date", tarih(o.t)));
      r.appendChild(ust);
      let t = `${o.puan} puan`;
      if (o.toplam) t += ` · ${o.dogru}/${o.toplam} doğru`;
      if (o.sure) t += ` · ${o.sure.toFixed(1)} sn`;
      if (o.test) t += ` · ${o.test} test`;
      if (o.mod === "cok" && o.puanlar) t = "Puanlar: " + o.puanlar.join(" – ");
      else if (o.kazandi !== null) t += o.kazandi ? " · 🏆 kazandın" : " · kaybettin";
      r.appendChild(el("div", "gc-item-line", t));
      tablo.appendChild(r);
    });
    k.appendChild(tablo);
    if (liste.length > 30) k.appendChild(el("p", "set-note", `Son 30 oyun gösteriliyor (toplam ${liste.length}).`));
    govde.appendChild(k);

    govde.appendChild(arastirmaKarti());

    k = el("div", "set-card");
    const sil = el("button", "set-opt", "🗑 Geçmişi temizle");
    sil.type = "button";
    sil.addEventListener("click", () => {
      if (confirm("Bu cihazdaki tüm oyun geçmişi silinsin mi? Bu işlem geri alınamaz.")) {
        try { localStorage.removeItem(KEY); localStorage.removeItem(ACIK); } catch (e) { /* yoksay */ }
        ciz();
      }
    });
    k.appendChild(sil);
    k.appendChild(el("p", "set-note", "Bu ayrıntılı geçmiş yalnızca bu cihazda saklanır. Skor Tablosu için sunucuya yalnızca oyuncu kodu, oyun, puan, doğru sayısı ve süre gider."));
    govde.appendChild(k);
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
  document.getElementById("btn-history").addEventListener("click", ac);
  document.getElementById("btn-history-back").addEventListener("click", kapat);

  yarimiAktar(); // sayfa kapanınca yarım kalan oyun

  return { basla, kodBul, kodBagla, oyuncuBilgi, oyuncuBilgiYaz, oyunlarCsv, adimlarCsv, kaydet, ac, kapat, oku, strateji, hatalar, analizMetni };
})();
