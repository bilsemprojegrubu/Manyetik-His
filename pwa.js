"use strict";

// ----------------------------------------------------------------------------
// UYGULAMA OLARAK YÜKLE (PWA)
// Tarayıcı destekliyorsa (Chrome, Edge, Android) menüdeki "📲 Uygulamayı yükle"
// düğmesi yüklemeyi başlatır. iPhone/iPad'de (Safari) nasıl ekleneceği anlatılır.
// Yüklenen uygulama da internet ister (çevrimdışı çalışma yoktur).
// ----------------------------------------------------------------------------
(() => {
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => { /* yoksay */ });
    });
  }

  const btn = document.getElementById("btn-install");
  let deferred = window.__bip || null; // index.html'de erken yakalanan sinyal

  const standalone = () =>
    window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const ua = () => navigator.userAgent;
  const isIos = () =>
    /iphone|ipad|ipod/i.test(ua()) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); // iPadOS
  const isAndroid = () => /android/i.test(ua());

  // Düğme her zaman görünür (yüklü uygulamanın içinde hariç). Tarayıcı yüklemeyi doğrudan
  // başlatamıyorsa tarayıcıya göre adım adım yönerge gösterilir.
  function refresh() {
    if (btn) btn.style.display = standalone() ? "none" : "block";
  }

  function yonerge() {
    const u = ua();
    if (isIos()) {
      return ["Uygulamayı yükle (iPhone / iPad)",
        "1. Safari'de bu sayfayı aç (başka tarayıcıda olmaz).\n2. Alttaki (ya da üstteki) Paylaş düğmesine ⬆️ dokun.\n" +
        "3. \"Ana Ekrana Ekle\"yi seç ve Ekle'ye dokun.\n\nBundan sonra ana ekranındaki simgeden açabilirsin."];
    }
    if (/firefox/i.test(u) && !isAndroid()) {
      return ["Uygulamayı yükle",
        "Firefox bilgisayarda siteleri uygulama olarak yüklemeyi desteklemiyor.\n\nChrome ya da Edge ile aynı adresi açarsan " +
        "yükleyebilirsin. (Oyun Firefox'ta sorunsuz oynanır.)"];
    }
    if (isAndroid()) {
      return ["Uygulamayı yükle (Android)",
        "1. Sağ üstteki ⋮ menüsünü aç.\n2. \"Uygulamayı yükle\" ya da \"Ana ekrana ekle\"yi seç.\n3. Yükle'ye dokun.\n\n" +
        "Menüde görünmüyorsa sayfayı bir kez kapatıp yeniden aç."];
    }
    if (/edg\//i.test(u)) {
      return ["Uygulamayı yükle (Edge)",
        "1. Adres çubuğunun sağındaki yükle simgesine ⊕ tıkla (varsa).\n" +
        "2. Yoksa sağ üstteki ⋯ menüsü → Uygulamalar → \"Bu siteyi uygulama olarak yükle\".\n3. Yükle'ye tıkla.\n\n" +
        "Görünmüyorsa sayfayı bir kez yenileyip tekrar dene."];
    }
    return ["Uygulamayı yükle (Chrome)",
      "1. Adres çubuğunun sağındaki yükle simgesine ⊕ tıkla (varsa).\n" +
      "2. Yoksa sağ üstteki ⋮ menüsü → \"Yayınla, kaydet ve paylaş\" → \"Sayfayı uygulama olarak yükle\" " +
      "(ya da doğrudan \"Uygulamayı yükle\").\n3. Yükle'ye tıkla.\n\nGörünmüyorsa sayfayı bir kez yenileyip tekrar dene."];
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();          // kendi düğmemizle göstereceğiz
    deferred = e;
    refresh();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    refresh();
    showModal("Yüklendi", "Manyetik-His Kutup Savaşları uygulaması yüklendi. Artık ana ekranından, masaüstünden ya da başlat menüsünden açabilirsin.");
  });

  async function yukle() {
    deferred = deferred || window.__bip || null;
    if (deferred) {
      deferred.prompt();
      try { await deferred.userChoice; } catch (e) { /* yoksay */ }
      deferred = null;
      window.__bip = null;
      refresh();
    } else if (!("serviceWorker" in navigator) || !location.protocol.startsWith("http")) {
      // Bilgisayardaki .html dosyası (file://) ya da önizleme: tarayıcılar böyle sayfaları uygulama olarak yüklemez.
      showModal("Uygulamayı yükle",
        "Bu sayfa bilgisayardaki bir HTML dosyası ya da önizleme olarak açık; tarayıcılar böyle sayfaları uygulama olarak yüklemez.\n\n" +
        "• HTML dosyasını açmak için dosyaya çift tıklaman yeter.\n" +
        "• Ayrı uygulama olarak yüklemek için oyunu internet adresinden Chrome ya da Edge ile aç ve orada \"📲 Uygulamayı yükle\"ye bas: " +
        "https://bilsemprojegrubu.github.io/Manyetik-His/");
    } else {
      const [baslik, metin] = yonerge();
      showModal(baslik, metin);
    }
  }

  // Bilgisayarda iki seçenek sorulur; telefonda doğrudan yükleme başlar (kısayol dosyası telefonda işe yaramaz)
  function secenekSor() {
    const ov = document.createElement("div");
    ov.className = "modal-overlay";
    ov.style.display = "flex";
    ov.style.zIndex = "9999";
    const box = document.createElement("div");
    box.className = "modal-box";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "Uygulamayı yükle");
    const baslik = document.createElement("div");
    baslik.className = "modal-title";
    baslik.textContent = "Uygulamayı yükle";
    const metin = document.createElement("div");
    metin.className = "modal-body";
    metin.textContent = "Uygulama kendi penceresinde açılır. Kısayol ise oyunu tarayıcıda açar.";
    box.append(baslik, metin);
    [["📲 Uygulama olarak yükle", "big-btn go-btn", yukle], ["🖥 Masaüstüne kısayol indir", "big-btn alt-btn", kisayolIndir], ["Vazgeç", "big-btn alt-btn back-btn", null]].forEach(([yazi, sinif, is]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = sinif;
      b.textContent = yazi;
      b.addEventListener("click", () => { ov.remove(); if (is) is(); });
      box.appendChild(b);
    });
    ov.appendChild(box);
    document.body.appendChild(ov);
  }
  if (btn) btn.addEventListener("click", () => (isIos() || isAndroid() ? yukle() : secenekSor()));

  // Masaüstü kısayolu: tarayıcı doğrudan masaüstüne dosya bırakamaz; işletim sistemine uygun
  // bir kısayol dosyası indirilir, oyuncu onu masaüstüne taşır.
  function kisayolIndir() {
    const url = location.origin + location.pathname.replace(/[^/]*$/, "");
    const u = ua();
    let ad, icerik, tur;
    if (/mac/i.test(u)) {
      ad = "Manyetik-His Kutup Savaşları.webloc";
      icerik = '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n' +
        `<plist version="1.0"><dict><key>URL</key><string>${url}</string></dict></plist>\n`;
      tur = "application/octet-stream";
    } else if (/linux|x11/i.test(u)) {
      ad = "Manyetik-His Kutup Savaşları.desktop";
      icerik = `[Desktop Entry]\nType=Link\nName=Manyetik-His Kutup Savaşları\nURL=${url}\n`;
      tur = "application/x-desktop";
    } else {
      ad = "Manyetik-His Kutup Savaşları.url";
      icerik = `[InternetShortcut]\r\nURL=${url}\r\n`;
      tur = "application/octet-stream";
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([icerik], { type: tur }));
    a.download = ad;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    showModal("Kısayol indirildi",
      `"${ad}" dosyası indirilenler klasörüne indi.\n\nOnu masaüstüne sürükle; çift tıklayınca oyun tarayıcıda açılır.\n\n` +
      "Gerçek uygulama olarak eklemek için \"📲 Uygulamayı yükle\"ye basıp \"Uygulama olarak yükle\"yi seç.");
  }
  refresh();

  // ---- Yeni sürüme kendiliğinden geçiş ----
  // Yüklü uygulama günlerce açık kalabilir ya da tarayıcı eski sayfayı saklayabilir. Açılışta, pencereye dönünce
  // ve arada bir siteye bakılır; yeni sürüm varsa sayfa yalnızca ana sayfadayken (oyun bölünmeden) yenilenir.
  const surum = () => (document.querySelector(".version") || {}).textContent || "";
  let sonBakis = 0, sonDokunus = 0, yeniSurum = "";
  document.addEventListener("pointerdown", () => { sonDokunus = Date.now(); }, true);
  async function surumeBak() {
    if (!location.protocol.startsWith("http") || document.hidden || Date.now() - sonBakis < 60000) return;
    sonBakis = Date.now();
    try {
      const y = await fetch("index.html?t=" + sonBakis, { cache: "no-store" });
      const m = y.ok && (await y.text()).match(/class="version">(v[\d.]+)</);
      if (m && m[1] !== surum()) yeniSurum = m[1];
    } catch (e) { /* internet yok: sonra bakılır */ }
    yenile();
  }
  function yenile() {
    if (!yeniSurum) return;
    const ana = document.getElementById("home-panel"), acik = Array.from(document.querySelectorAll(".modal-overlay")).some((e) => getComputedStyle(e).display !== "none");
    if (!ana || ana.offsetParent === null || acik || Date.now() - sonDokunus < 3000) return;
    try { // aynı sürüm için bir kez dene: sunucu eski sayfayı verirse sonsuz yenileme olmasın
      if (sessionStorage.getItem("mh_yenilendi") === yeniSurum) { yeniSurum = ""; return; }
      sessionStorage.setItem("mh_yenilendi", yeniSurum);
    } catch (e) { return; }
    location.reload();
  }
  window.addEventListener("load", surumeBak);
  window.addEventListener("focus", surumeBak);
  document.addEventListener("visibilitychange", surumeBak);
  setInterval(surumeBak, 5 * 60000);
  setInterval(yenile, 2000);

  window.__pwa = { refresh }; // testler için
})();
