"use strict";

// ----------------------------------------------------------------------------
// NASIL OYNANIR: her oyun modu için kısa sesli video + kısa adımlar
// Videolar videolar/ klasöründedir (tools/video_uret.js ile üretilir).
// ----------------------------------------------------------------------------
const Yardim = (() => {
  const ORTAK = "Maddeler her oyunda yeniden karışır. Cu/Al taşı, kare bakır da olsa alüminyum da olsa doğrudur.";
  // adim: yapılacaklar (sırayla) · puan: [puan, ne için] · not: kısa ek bilgi
  const MODLAR = [
    { id: "tek", ad: "Tekli", ikon: "🎯", tablo: true,
      amac: "Tahtanın altında dört madde saklı: N, S, demir (Fe) ve nötr (Cu/Al). Hangisi nerede, bul.",
      adim: [
        "Bir test aracını kareye sürükle.",
        "Tepkiye bak: itti mi, çekti mi, tepki yok mu?",
        "Emin değilsen aynı kareyi ikinci araçla dene.",
        "Emin olunca işaret taşını kareye koy.",
        "Bütün kareler dolunca oyun biter.",
      ],
      puan: [["+20", "doğru taş"], ["−5", "yanlış taş"], ["−10", "her test"], ["+10", "hepsi doğruysa"]],
      not: ["İlk kez oynuyorsan 🧪 Deneme oyunu ile başla.", "10 seviye var, her seviyede 3 oyun. Seviye arttıkça tahta büyür. Kaldığın yerden devam edersin.", "Puanlar eşitse süresi kısa olan önde olur.", ORTAK] },
    { id: "yz", ad: "Yapay zekâ", ikon: "🤖", tablo: true,
      amac: "Yapay zekâyla sırayla oynarsın. Puanı yüksek olan kazanır.",
      adim: [
        "Tahtayı ve araçları seç, ▶ Oyunu Başlat'a bas.",
        "Sıran gelince bir kareyi test et.",
        "Eminsen taşını koy, değilsen pas geç.",
        "Rakibinin testlerini de izle, sana ipucu verir.",
      ],
      puan: [["+10", "doğru taş"], ["−10", "yanlış taş"]],
      not: ["İlk konan taş kareyi kilitler.", "Herkes üst üste iki tur pas geçerse test biter, sırayla herkes taş koyar.", "Puanlar eşitse oyun berabere biter.", ORTAK] },
    { id: "yzblof", ad: "Blöf modu", ikon: "🤥",
      amac: "Tepkiyi yalnızca testi yapan görür. Rakibine doğruyu da söyleyebilir, blöf de yapabilir.",
      adim: [
        "Blöf modunu Açık yap ve oyunu başlat.",
        "Bir kareyi test et. Tepkiyi yalnızca sen görürsün.",
        "Doğruyu söyle ya da blöf yap.",
        "Rakibin tepki söyleyince karar ver: inan ya da itiraz et.",
      ],
      puan: [["+10", "blöfü yakalayan"], ["−10", "yakalanan blöfçü"], ["−10", "haksız itiraz eden"]],
      not: ["Karelerde yazan tepkiler blöf olabilir."] },
    { id: "cok", ad: "Arkadaşlarla", ikon: "👥", tablo: true,
      amac: "Aynı cihazda 2–6 kişi, internetten 2–8 kişi oynar.",
      adim: [
        "Aynı Cihazda'yı seç. Kişi sayısını, tahtayı ve araçları ayarla.",
        "Sırası gelen bir kareyi test eder.",
        "Emin olan kendi renginden bir taş koyar, olmayan pas geçer.",
        "Kareler dolunca puanı en yüksek olan kazanır.",
      ],
      puan: [["+10", "doğru taş"], ["−10", "yanlış taş"]],
      not: ["Uzaktaysanız 🌐 Arkadaşlarla Oyna'yı seç: hesap aç, onay bekle, oda kur, kodu arkadaşına gönder.",
            "Aynı cihazda blöf oynarken, test eden tepkiyi görürken ekrana bakmayın.", "Puanlar eşitse oyun berabere biter.", ORTAK] },
  ];
  // Araç × madde tepki tablosu
  const TEPKI = [["N aracı", "⬆ iter", "⬇ çeker", "⬇ çeker", "– yok"], ["S aracı", "⬇ çeker", "⬆ iter", "⬇ çeker", "– yok"], ["Demir aracı", "⬇ çeker", "⬇ çeker", "– yok", "– yok"]];

  const CIKARIM = [
    "N aracı itiyorsa kare N'dir; S aracı itiyorsa kare S'dir.",
    "N veya S aracıyla tepki yoksa kare nötrdür.",
    "Demir aracı çekiyorsa kare mıknatıstır (N veya S).",
    "N veya S aracı çekiyorsa kare zıt kutup ya da demirdir; ikinci araçla ayır.",
  ];

  const ekran = document.getElementById("help-screen");
  const govde = document.getElementById("help-body");
  const menu = document.getElementById("menu-screen");
  let secili = 0;
  let GORUNEN = MODLAR; // açık bölüme göre: Tekli'de yalnızca Tekli, Çoklu'da yalnızca çoklu anlatımları

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function tepkiTablosu() {
    const t = el("table", "help-tepki");
    const bas = el("tr");
    ["", "N", "S", "Fe", "Cu/Al"].forEach((x) => bas.appendChild(el("th", "", x)));
    t.appendChild(bas);
    TEPKI.forEach((satir) => {
      const tr = el("tr");
      satir.forEach((x, i) => tr.appendChild(el(i ? "td" : "th", x.startsWith("⬆") ? "iter" : x.startsWith("⬇") ? "ceker" : "", x)));
      t.appendChild(tr);
    });
    return t;
  }

  function ciz() {
    govde.innerHTML = "";
    const sekmeler = el("div", "help-tabs");
    GORUNEN.forEach((m, i) => {
      const b = el("button", "set-opt" + (i === secili ? " on" : ""), `${m.ikon} ${m.ad}`);
      b.type = "button";
      b.addEventListener("click", () => {
        // Eski videoyu ve sesli anlatımı durdur: arkada çalmaya devam etmesin
        govde.querySelectorAll("video").forEach((v) => { v.pause(); v.removeAttribute("src"); v.load(); });
        if (typeof Konus !== "undefined") Konus.sustur();
        secili = i; ciz();
      });
      sekmeler.appendChild(b);
    });
    if (GORUNEN.length > 1) govde.appendChild(sekmeler);

    const m = GORUNEN[secili] || GORUNEN[0];
    const kart = el("div", "set-card");
    kart.appendChild(el("h2", "", `${m.ikon} ${m.ad}`));
    const v = document.createElement("video");
    v.className = "help-video";
    v.controls = true;
    v.title = m.ad + " nasıl oynanır videosu";
    v.preload = "metadata";
    v.setAttribute("playsinline", "");
    v.poster = `videolar/${m.id}.jpg?v=5.26`;
    v.src = `videolar/${m.id}.mp4?v=5.26`;
    kart.appendChild(v);
    kart.appendChild(el("p", "set-note", "🔊 Video sesli ve altyazılıdır."));
    kart.appendChild(el("p", "help-amac", m.amac));
    kart.appendChild(el("h3", "", "Ne yaparsın?"));
    const ol = el("ol", "help-list");
    m.adim.forEach((t) => ol.appendChild(el("li", "", t)));
    kart.appendChild(ol);
    if (m.tablo) {
      kart.appendChild(el("h3", "", "Hangi araç ne yapar?"));
      kart.appendChild(tepkiTablosu());
      kart.appendChild(el("h3", "", "Kesin çıkarımlar"));
      const kesin = el("ul", "help-list");
      CIKARIM.forEach((t) => kesin.appendChild(el("li", "", t)));
      kart.appendChild(kesin);
      kart.appendChild(el("p", "help-ipucu", "Üç adım: 1 Test et. 2 Çıkarım yap. 3 İşaretle."));
    }
    kart.appendChild(el("h3", "", "Puan"));
    const pu = el("div", "help-puan");
    m.puan.forEach(([p, ne]) => { const s = el("span", "help-p"); s.append(el("b", "", p), document.createTextNode(" " + ne)); pu.appendChild(s); });
    kart.appendChild(pu);
    const ul = el("ul", "help-list help-not");
    m.not.forEach((t) => ul.appendChild(el("li", "", t)));
    kart.appendChild(ul);
    govde.appendChild(kart);
  }

  function ac() {
    const tekliAcik = document.getElementById("tekli-panel").style.display !== "none";
    GORUNEN = MODLAR.filter((m) => (tekliAcik ? m.id === "tek" : m.id !== "tek"));
    secili = 0;
    menu.style.display = "none";
    ekran.style.display = "";
    ciz();
    window.scrollTo(0, 0);
  }
  function kapat() {
    govde.querySelectorAll("video").forEach((v) => { v.pause(); v.removeAttribute("src"); v.load(); });
    if (typeof Konus !== "undefined") Konus.sustur();
    ekran.style.display = "none";
    menu.style.display = "";
  }
  document.getElementById("btn-help").addEventListener("click", ac);
  document.getElementById("btn-help-back").addEventListener("click", kapat);
  return { ac, kapat };
})();
