"use strict";

// ----------------------------------------------------------------------------
// SESLİ OKUMA: mesajları tarayıcının konuşma sentezi (speechSynthesis) ile okur.
// Ses dosyası yoktur; sesi cihaz üretir. Üç mod: Kapalı / Otomatik / Düğmeyle.
//  - Otomatik: oyundaki mesajlar kendiliğinden okunur.
//  - Düğmeyle: köşedeki "Oku" düğmesine basınca o ekrandaki metin okunur.
// Ekran/sayfa değişince konuşma hemen durur. Varsayılan: kapalı.
// ----------------------------------------------------------------------------
const Konus = (() => {
  const KEY = "mh_konus";
  const destek = typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  let mod = "kapali"; // kapali | otomatik | dugme
  let hiz = 1;
  let sesAdi = ""; // "" = en doğal olanı kendisi seç
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null");
    if (s) {
      if (s.mod === "otomatik" || s.mod === "dugme" || s.mod === "kapali") mod = s.mod;
      else if (s.acik) mod = "otomatik"; // eski sürümden
      if (s.hiz >= 0.6 && s.hiz <= 1.6) hiz = s.hiz;
      if (typeof s.ses === "string") sesAdi = s.ses;
    }
  } catch (e) { /* yoksay */ }

  function kaydet() {
    try { localStorage.setItem(KEY, JSON.stringify({ mod, hiz, ses: sesAdi })); } catch (e) { /* yoksay */ }
  }

  // ---- ses seçimi: Türkçe sesler arasında en doğal olanı bul ----
  function trSesler() {
    if (!destek) return [];
    return speechSynthesis.getVoices().filter((v) => /^tr/i.test(v.lang));
  }
  function sesPuani(v) {
    const n = v.name || "";
    let p = 0;
    if (/neural|natural|online/i.test(n)) p += 60; // Microsoft "Online (Natural)" sesleri
    if (/google/i.test(n)) p += 35;
    if (/premium|enhanced|gelişmiş/i.test(n)) p += 30;
    if (/microsoft/i.test(n)) p += 15;
    if (/^tr[-_]TR$/i.test(v.lang)) p += 5;
    if (/compact/i.test(n)) p -= 10;
    if (/espeak|festival/i.test(n)) p -= 100; // çok robotik
    return p;
  }
  let ses = null;
  function sesSec() {
    if (!destek) return null;
    const l = trSesler();
    ses = (sesAdi && l.find((v) => v.name === sesAdi)) || l.slice().sort((a, b) => sesPuani(b) - sesPuani(a))[0] || null;
    return ses;
  }
  if (destek) {
    sesSec();
    if (speechSynthesis.addEventListener) speechSynthesis.addEventListener("voiceschanged", sesSec);
  }
  function trSesVar() { return !!(destek && (ses || sesSec())); }

  // ---- okunacak metni düzelt: simge/emoji at, kısaltmaları ve zor sözcükleri düzgün söyle ----
  // Not: \b Türkçe harflerde (ü, ı, ö...) çalışmaz; "Alüminyum" içindeki "Al" yanlışlıkla
  // değişirdi. Bu yüzden harf/rakam komşuluğu Unicode ile denetlenir.
  const ONCE = "(?<![\\p{L}\\p{N}])";
  const SONRA = "(?![\\p{L}\\p{N}])";
  const kelime = (s) => new RegExp(ONCE + s + SONRA, "gu");
  // Sesli söyleyişi düzgün olmayan sözcükler (gerekirse buraya eklenir)
  const SOYLENIS = [
    [/nötr/giu, "nötr"],
    [/paramanyetizma/giu, "para manyetizma"],
    [/diyamanyetizma/giu, "diya manyetizma"],
    [/ferromanyetizma/giu, "ferro manyetizma"],
    [/mıknatıs/giu, "mıknatıs"],
    [/blöf/giu, "blöf"],
  ];
  function temizle(t) {
    let s = String(t)
      .replace(/[←-⇿⬀-⯿]/gu, " ")
      .replace(/\p{Extended_Pictographic}/gu, " ")
      .replace(/[■-◿☀-➿️]/gu, " ")
      .replace(/[−–]\s?(\d)/g, "eksi $1")
      .replace(/\+\s?(\d)/g, "artı $1")
      .replace(/\s*\((Fe|Cu|Al)\)/g, "")
      .replace(/Cu\s*\/\s*Al/g, "bakır ya da alüminyum")
      .replace(kelime("Fe"), "demir")
      .replace(kelime("Cu"), "bakır")
      .replace(kelime("Al"), "alüminyum")
      .replace(/\b([A-H])([1-8])\b/g, "$1 $2")
      .replace(kelime("N"), "nee")
      .replace(kelime("S"), "see")
      .replace(/(\d)\s*×\s*(\d)/g, "$1 çarpı $2")
      .replace(/×/g, " çarpı ")
      .replace(/[“”"]/g, "")
      .replace(/\s*[|·•]\s*/g, ". ")
      .replace(/\s+/g, " ")
      .trim();
    SOYLENIS.forEach(([a, b]) => { s = s.replace(a, b); });
    return s;
  }

  // Metni cümlelere böl; her parça kendi tonlamasıyla okunur, arada nefes payı bırakılır
  // (cümle sonu uzun, virgülde kısa). Aralıksız okuma robotik duyulur.
  const NEFES_CUMLE = 450, NEFES_VIRGUL = 220;
  function bol(t) {
    const out = [];
    t.split(/(?<=[.!?…])\s+/).forEach((c) => {
      c = c.trim();
      if (!c) return;
      if (c.length <= 90) { out.push({ t: c, p: NEFES_CUMLE }); return; }
      let cur = "";
      c.split(/(?<=[,;:])\s+/).forEach((x) => {
        if (cur && (cur + " " + x).length > 90) { out.push({ t: cur, p: NEFES_VIRGUL }); cur = x; } else cur = cur ? cur + " " + x : x;
      });
      if (cur) out.push({ t: cur, p: NEFES_CUMLE });
    });
    return out;
  }

  // ---- konuşma kuyruğu ----
  let nesil = 0; // her yeni konuşma/susturma eskisini geçersiz kılar (eski bitince-çağrıları çalışmaz)
  let konusuyor = false;
  function sustur() {
    nesil++;
    konusuyor = false;
    if (destek) speechSynthesis.cancel();
    dugmeGuncelle();
  }

  // zorla: mod kapalıyken de oku (ör. video anlatımı, "Dene" düğmesi)
  function soyle(metin, o = {}) {
    if (!destek) { if (o.bitince) o.bitince(); return false; }
    const t = temizle(metin);
    if (!t) { if (o.bitince) o.bitince(); return false; }
    nesil++;
    const benim = nesil;
    speechSynthesis.cancel();
    const parcalar = bol(t);
    let i = 0;
    konusuyor = true;
    dugmeGuncelle();
    const bitir = () => {
      if (benim !== nesil) return;
      konusuyor = false; dugmeGuncelle();
      if (o.bitince) o.bitince();
    };
    const sonraki = () => {
      if (benim !== nesil) return;
      if (i >= parcalar.length) { bitir(); return; }
      const par = parcalar[i++];
      const u = new SpeechSynthesisUtterance(par.t);
      u.lang = "tr-TR";
      if (ses || sesSec()) u.voice = ses;
      u.rate = (o.hiz || hiz) * 0.95; // biraz yavaş: daha rahat, daha az makine gibi
      u.pitch = 1;
      const gec = () => { if (benim === nesil) setTimeout(sonraki, par.p); };
      u.onend = gec;
      u.onerror = gec;
      speechSynthesis.speak(u);
    };
    sonraki();
    return true;
  }

  // ---- oyun mesajlarını izle (Otomatik mod) ----
  const lblMsg = document.getElementById("lbl-msg");
  const lblTurn = document.getElementById("lbl-turn");
  const mTitle = document.getElementById("modal-title");
  const mBody = document.getElementById("modal-body");
  const oyunEkrani = document.getElementById("game-screen");
  const modalOverlay = document.getElementById("modal-overlay");
  let bekleyen = { modal: "", msg: "", sira: "" };
  let zamanlayici = null;
  let sonMsg = "";
  let sonSira = "";

  function otomatik() { return mod === "otomatik"; }
  function oyundaMi() { return oyunEkrani && oyunEkrani.style.display !== "none"; }
  function bekleyeniSil() {
    if (zamanlayici) { clearTimeout(zamanlayici); zamanlayici = null; }
    bekleyen = { modal: "", msg: "", sira: "" };
  }
  function oku() {
    zamanlayici = null;
    const b = bekleyen;
    bekleyen = { modal: "", msg: "", sira: "" };
    if (!otomatik()) return;
    const parcalar = [b.modal, b.sira, b.msg].filter(Boolean);
    if (parcalar.length) soyle(parcalar.join(". "));
  }
  function planla() { if (!zamanlayici) zamanlayici = setTimeout(oku, 250); }

  function siraMetni() {
    // "▲ Sıra: Oyuncu 2 · ..." gibi etiketten yalnızca sırayı al
    const t = (lblTurn.textContent || "").trim();
    const m = t.match(/Sıra:\s*([^·|(\n]+)/);
    return m ? "Sıra " + m[1].trim() : "";
  }

  if (destek && lblMsg) {
    new MutationObserver(() => {
      if (!otomatik() || !oyundaMi()) return;
      const t = (lblMsg.textContent || "").trim();
      if (t && t !== sonMsg) { sonMsg = t; bekleyen.msg = t; planla(); }
    }).observe(lblMsg, { childList: true, characterData: true, subtree: true });

    new MutationObserver(() => {
      if (!otomatik() || !oyundaMi()) return;
      const t = siraMetni();
      if (t && t !== sonSira) { sonSira = t; bekleyen.sira = t; planla(); }
    }).observe(lblTurn, { childList: true, characterData: true, subtree: true });

    new MutationObserver(() => {
      if (!otomatik() || !modalOverlay || modalOverlay.style.display === "none") return;
      bekleyen.modal = [mTitle.textContent, mBody.textContent].filter(Boolean).join(". ");
      bekleyen.msg = ""; bekleyen.sira = "";
      planla();
    }).observe(modalOverlay, { attributes: true, attributeFilter: ["style"] });
  }

  // ---- sayfa/ekran değişince konuşma dursun ----
  function ekranDegisti() {
    sustur(); bekleyeniSil(); sonMsg = ""; sonSira = "";
    // Yardım videoları arkada çalmaya devam etmesin
    document.querySelectorAll("video").forEach((v) => { try { v.pause(); } catch (e) { /* yoksay */ } });
    dugmeGuncelle();
  }
  if (destek) {
    const izle = new MutationObserver(ekranDegisti);
    document.querySelectorAll(".screen").forEach((e) => izle.observe(e, { attributes: true, attributeFilter: ["style", "class"] }));
    // Pencere kapanınca (ya da sekme gizlenince) sus
    document.addEventListener("visibilitychange", () => { if (document.hidden) sustur(); });
    window.addEventListener("pagehide", sustur);
    // Oyun bırakılıp yeni oyun başlayınca tekrar tutmasın; pencereyi kapatınca da dursun
    document.addEventListener("click", (e) => {
      if (e.target && e.target.closest && e.target.closest("#btn-menu, #modal-close")) { sustur(); bekleyeniSil(); sonMsg = ""; sonSira = ""; }
    });
  }

  // ---- "Oku" düğmesi (Düğmeyle modu) ----
  function gorunenEkran() {
    return Array.prototype.find.call(document.querySelectorAll(".screen"), (e) => e.style.display !== "none" && e.offsetParent !== null) || null;
  }
  function ekranMetni() {
    const sec = (window.getSelection && String(window.getSelection())).trim();
    if (sec) return sec;
    if (modalOverlay && modalOverlay.style.display !== "none") {
      return [mTitle.textContent, mBody.textContent].filter(Boolean).join(". ");
    }
    if (oyundaMi()) {
      return [siraMetni(), (lblMsg.textContent || "").trim()].filter(Boolean).join(". ");
    }
    const e = gorunenEkran();
    return e ? (e.innerText || "").slice(0, 1500) : "";
  }
  let dugme = null;
  function dugmeKur() {
    if (!destek || dugme) return;
    const st = document.createElement("style");
    st.textContent = "#konus-dugme{position:fixed;right:14px;bottom:14px;z-index:99999;border:0;border-radius:999px;" +
      "padding:12px 18px;font:700 16px system-ui,sans-serif;background:#3b2a1a;color:#fff;box-shadow:0 3px 10px rgba(0,0,0,.4);cursor:pointer}" +
      "#konus-dugme.calıyor{background:#b3261e}";
    document.head.appendChild(st);
    dugme = document.createElement("button");
    dugme.id = "konus-dugme";
    dugme.type = "button";
    dugme.addEventListener("click", () => {
      if (konusuyor) { sustur(); return; }
      soyle(ekranMetni());
    });
    document.body.appendChild(dugme);
    dugmeGuncelle();
  }
  function dugmeGuncelle() {
    if (!dugme) return;
    dugme.style.display = mod === "dugme" ? "block" : "none";
    dugme.className = konusuyor ? "calıyor" : "";
    dugme.textContent = konusuyor ? "⏹ Durdur" : "🔊 Oku";
  }
  if (destek) {
    if (document.body) dugmeKur(); else document.addEventListener("DOMContentLoaded", dugmeKur);
  }

  function modAyarla(m) {
    mod = m === "otomatik" || m === "dugme" ? m : "kapali";
    kaydet();
    if (mod !== "otomatik") { bekleyeniSil(); }
    sustur();
    sonMsg = ""; sonSira = "";
    dugmeGuncelle();
  }
  function hizAyarla(h) { hiz = h; kaydet(); }
  function sesAyarla(ad) { sesAdi = ad || ""; kaydet(); sesSec(); }

  return {
    destek, soyle, sustur, temizle, trSesVar, modAyarla, hizAyarla, sesAyarla,
    ayarla: (v) => modAyarla(v ? "otomatik" : "kapali"), // eski çağrılar için
    sesler: () => trSesler().map((v) => v.name),
    get mod() { return mod; },
    get acik() { return mod === "otomatik"; },
    get hiz() { return hiz; },
    get sesAd() { return ses ? ses.name : ""; },
    get sesSecili() { return sesAdi; },
  };
})();
