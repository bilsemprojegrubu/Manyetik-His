"use strict";

// ----------------------------------------------------------------------------
// NASIL OYNANIR: her oyun modu için kısa video + özet adımlar
// Videolar videolar/ klasöründedir (tools/video_uret.js ile üretilir).
// ----------------------------------------------------------------------------
const Yardim = (() => {
  const MODLAR = [
    { id: "tek", ad: "Tekli", ikon: "⏱", ozet: [
      "Menüde Tekli Oyun'u aç, Oyuncu adını yaz ve ▶ Oyuna başla'ya bas. Oyunlar sırayla açılır: Seviye 1 N–S → N–Fe → S–Fe, sonra Seviye 2, … Seviye 10'a kadar (toplam 30 oyun). Her oyun bitince Sonraki oyun düğmesi çıkar.",
      "Yarıda bıraktıysan ▶ Oyuna devam et kaldığın oyundan sürdürür; ↺ Baştan başla ilerlemeni silip Seviye 1'den başlatır.",
      "Seviye N tahtası N×4'tür (Seviye 1 = 1×4, Seviye 10 = 10×4). Sütunlar üstte A B C D, satırlar yanda 1, 2, 3 … diye adlanır (ör. B3).",
      "Maddeler eşit dağıtılır: N, S, Fe ve Nötr (bakır ya da alüminyum).",
      "Test aracını sürükleyip kareye bırak; tepkiye bakarak maddeyi bul. N ya da S aracı İTERSE kare o kutuptur.",
      "N ya da S aracıyla tepki yoksa kare Nötr. Demir aracı çekerse kare mıknatıstır (N veya S). N/S aracı çekerse zıt kutup ya da Fe: ikinci araçla ayır.",
      "Bilgi: Mıknatıs ne kadar bölünürse bölünsün her parçanın bir kutbu N (kuzey), bir kutbu S (güney) olur; tek kutuplu mıknatıs yoktur.",
      "Doğru taş +20, yanlış taş −5. Her hamle (araç koymak) −10; taş koymak hamle sayılmaz. Hepsi doğruysa +10 bonus. Kuramsal en yüksek puan = kare sayısı × 20 + 10 (hiç hamle yapmadan hepsi doğru; pratikte ulaşılamaz). Eşit puanda kısa süre kazanır.",
      "Oyun bitince puanın, şimdiye kadarki en yüksek puanın ve hesaplaman kutularda görünür; her seviyenin üçüncü oyunundan sonra seviye toplam skoru da çıkar.",
      "🏆 Skor Tablosu: 30 oyunun her biri kendi tablosuna yazılır; tabloda seviye ve araç çifti seçilir. Skor, başta yazdığın adla kaydedilir.",
      "🧪 Deneme oyunu: ad gerekmez, 2×4 tahtada N–S araçlarıyla oynanır. Puan, geçmiş ve ilerleme kaydedilmez; bitince Gerçek oyuna başla diyebilirsin.",
    ] },
    { id: "yz", ad: "Yapay zekâ (blöfsüz)", ikon: "🤖", ozet: [
      "Menüde Çoklu Oyun'u aç ve 🤖 Yapay Zekâya Karşı kutusunu seç. Blöf modu Kapalı kalsın.",
      "Kutulardan seçersin: Tahta (2×4 – 10×4) ve Araçlar (N–S, N–Fe, S–Fe, N–S–Fe ya da 🎲 Kurayla). Sonra ▶ Oyunu Başlat. İlk başlayan kurayla belirlenir.",
      "Her tur bir zorunlu test + isteğe bağlı bir taş. Taş koymadan bitirmek pas sayılır.",
      "Doğru +10, yanlış −10. İlk konan taş kareyi kilitler.",
      "Herkes art arda 2 tam tur pas geçerse Zorunlu Tespit Turu başlar: test yok, herkes taş koyar.",
    ] },
    { id: "yzblof", ad: "Yapay zekâ (blöflü)", ikon: "🤥", ozet: [
      "Menüde Çoklu Oyun → 🤖 Yapay Zekâya Karşı'yı seç ve Blöf modunu Açık yap.",
      "Testin gerçek tepkisini yalnızca testi yapan görür; rakibine doğruyu söyler ya da blöf yaparsın.",
      "Sıradaki oyuncu itiraz edebilir: blöfü yakalarsa +10 (blöfçü −10), haksız çıkarsa −10.",
      "Yapay zekâ da blöf yapar ve itiraz eder. Geçmişteki tepkilerin doğru olduğunu varsayma!",
    ] },
    { id: "cok", ad: "Çok oyunculu", ikon: "👥", ozet: [
      "Aynı Cihazda 2–6 kişi sırayla oynar. Tahta (2×4 – 10×4), Oyuncu sayısı, Araçlar ve Blöf modu ayrı kutulardan seçilir; isimleri ✎ İsimleri yaz düğmesiyle yazarsın. İlk başlayan kurayla belirlenir.",
      "Blöf modu Açıkken aynı cihazda: testi yapan tepkiyi görürken diğer oyuncular ekrana bakmamalıdır.",
      "Çevrimiçi: 🌐 Arkadaşlarla Oyna kutusunda hesap aç, yönetici onaylasın (davet koduyla anında), oda kur, 5 harfli kodu paylaş.",
      "Kurucu oyunu başlatır; herkes kendi cihazından oynar. Çevrimiçi oyunda tahta ve araçlar sabittir, yalnızca blöf modu seçilir. Puanlar Sıralama'ya otomatik yazılır.",
    ] },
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

  // Sesli anlatım: videonun altyazı metinlerini (videolar/<id>.json) cihazın sesiyle okur.
  // Konuşma sürerken video bekler; böylece ses ve görüntü hiç kaymaz.
  let anlatim = false;
  function anlatimKur(kart, v, id) {
    if (typeof Konus === "undefined" || !Konus.destek) return;
    const bar = el("div", "set-row");
    const b = el("button", "set-opt" + (anlatim ? " on" : ""), anlatim ? "🔊 Sesli anlatım: açık" : "🔇 Sesli anlatım: kapalı");
    b.type = "button";
    bar.appendChild(b);
    kart.appendChild(bar);
    let cues = null;
    let sira = 0;
    let konusuyor = false;
    let kullaniciDurdurdu = false;
    fetch(`videolar/${id}.json`).then((r) => r.json()).then((j) => { cues = j; }).catch(() => { cues = null; });

    function devam() { konusuyor = false; if (!kullaniciDurdurdu && anlatim) v.play().catch(() => {}); }
    function kontrol() {
      if (!anlatim || !cues || konusuyor) return;
      if (sira < cues.length && v.currentTime >= cues[sira].t) {
        const c = cues[sira++];
        konusuyor = true;
        v.pause();
        Konus.soyle(c.m, { bitince: devam });
      }
    }
    v.addEventListener("timeupdate", kontrol);
    v.addEventListener("seeked", () => {
      Konus.sustur(); konusuyor = false;
      sira = cues ? cues.findIndex((c) => c.t > v.currentTime) : 0;
      if (sira < 0) sira = cues.length;
    });
    v.addEventListener("pause", () => { if (!konusuyor && !v.ended) kullaniciDurdurdu = true; });
    v.addEventListener("play", () => { kullaniciDurdurdu = false; });
    v.addEventListener("ended", () => { sira = 0; });
    v.addEventListener("playing", () => { if (sira >= (cues ? cues.length : 0) && v.currentTime < 1) sira = 0; });
    b.addEventListener("click", () => {
      anlatim = !anlatim;
      Konus.sustur(); konusuyor = false;
      b.className = "set-opt" + (anlatim ? " on" : "");
      b.textContent = anlatim ? "🔊 Sesli anlatım: açık" : "🔇 Sesli anlatım: kapalı";
      if (anlatim) { sira = cues ? cues.findIndex((c) => c.t >= v.currentTime - 0.3) : 0; if (sira < 0) sira = cues.length; }
    });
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
    v.preload = "metadata";
    v.setAttribute("playsinline", "");
    v.poster = `videolar/${m.id}.jpg`;
    v.src = `videolar/${m.id}.mp4`;
    kart.appendChild(v);
    kart.appendChild(el("p", "set-note", "Video internet gerektirir. Altyazılıdır; sesli anlatımı aşağıdan açabilirsin."));
    anlatimKur(kart, v, m.id);
    const ul = el("ul", "help-list");
    m.ozet.forEach((t) => ul.appendChild(el("li", "", t)));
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
  document.getElementById("btn-help-text").addEventListener("click", () => showRulesText());
  return { ac, kapat };
})();
