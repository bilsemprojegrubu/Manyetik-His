"use strict";

// ----------------------------------------------------------------------------
// SESLİ OKUMA: oyunun cümleleri önceden kaydedilmiştir (sesler/*.mp3); videolardaki ses ve
// hızla aynıdır. Kayıtlar tools/okuma_uret.py ile üretilir. Üç mod: Kapalı / Otomatik / Düğmeyle.
//  - Otomatik: oyundaki mesajlar kendiliğinden okunur.
//  - Düğmeyle: köşedeki "Oku" düğmesine basınca o ekran okunur.
// Yazılan oyuncu adları kaydedilemez, "Oyuncu bir" diye okunur. Kaydı olmayan ekranlar
// (geçmiş, skor tablosu, çevrimiçi) ve seçilen yazılar cihazın kendi sesiyle okunur.
// Ekran/sayfa değişince konuşma hemen durur. Varsayılan: kapalı.
// ----------------------------------------------------------------------------
const Konus = (() => {
  const KEY = "mh_konus";
  const SURUM = "5.27";
  const cihaz = typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  const destek = typeof Audio !== "undefined" && typeof fetch !== "undefined";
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
    if (!cihaz) return [];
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
    if (!cihaz) return null;
    const l = trSesler();
    ses = (sesAdi && l.find((v) => v.name === sesAdi)) || l.slice().sort((a, b) => sesPuani(b) - sesPuani(a))[0] || null;
    return ses;
  }
  if (cihaz) {
    sesSec();
    if (speechSynthesis.addEventListener) speechSynthesis.addEventListener("voiceschanged", sesSec);
  }
  function trSesVar() { return !!(cihaz && (ses || sesSec())); }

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

  // ---- kayıtlı sesler ----
  let calar = null; // tek ses öğesi: telefonlar, dokunuşla bir kez açılan öğenin sonradan çalmasına izin verir
  const SESSIZ = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";
  const depo = new Map(); // ad -> Promise<blob adresi>
  function getir(ad) {
    if (!depo.has(ad)) {
      const s = fetch(`sesler/${ad}.mp3?v=${SURUM}`).then((y) => { if (!y.ok) throw new Error(ad); return y.blob(); }).then((b) => URL.createObjectURL(b));
      s.catch(() => depo.delete(ad)); // bağlantı koptuysa sonra yeniden denensin
      depo.set(ad, s);
    }
    return depo.get(ad);
  }
  function calarKur() {
    if (!calar) { calar = new Audio(); calar.preservesPitch = true; }
    return calar;
  }
  if (destek) document.addEventListener("pointerdown", () => {
    if (mod === "kapali" || calar) return;
    calarKur().src = SESSIZ;
    calar.play().catch(() => { /* yoksay */ });
  }, true);

  // Kayıtları sırayla çal; hız seçimi videodaki hıza göredir (Normal = videodaki hız)
  const ARA_MS = 180;
  function cal(adlar, o = {}) {
    if (!destek || !adlar.length) { if (o.bitince) o.bitince(); return false; }
    sustur();
    const benim = nesil;
    const a = calarKur();
    if (!o.sessizce && a.paused && !a.src) { a.src = SESSIZ; a.play().catch(() => { /* yoksay */ }); }
    konusuyor = true;
    dugmeGuncelle();
    const bitir = () => {
      if (benim !== nesil) return;
      konusuyor = false; dugmeGuncelle();
      if (o.bitince) o.bitince();
    };
    const adresler = adlar.map((x) => getir(x));
    adresler.forEach((x) => x.catch(() => { /* aşağıda ele alınır */ }));
    let i = 0;
    const sonraki = () => {
      if (benim !== nesil) return;
      if (i >= adresler.length) { bitir(); return; }
      adresler[i++].then((adres) => {
        if (benim !== nesil) return;
        const gec = () => { a.onended = a.onerror = null; if (benim === nesil) setTimeout(sonraki, ARA_MS); };
        a.onended = gec; a.onerror = gec;
        a.src = adres;
        a.playbackRate = hiz < 0.95 ? 0.9 : hiz > 1.05 ? 1.15 : 1;
        a.play().catch(bitir);
      }, sonraki); // inmeyen parça atlanır
    };
    sonraki();
    return true;
  }

  // ---- mesajı kayıtlara çevir ----
  // Bilinmeyen mesajda null döner (cihaz sesiyle okunur).
  const TASLAR = { N: "N", S: "S", Fe: "Fe", Cu: "Cu", "Cu/Al": "Cu" };
  const ARACLAR = { "N aracı": "N", "S aracı": "S", "Demir aracı": "Fe" };
  const SABIT = {
    "Oyun bitti.": "u_bitti", "Bir saniye...": "u_bekle", "Sıra yapay zekâda.": "u_yz", "Önce itiraz et ya da kabul et.": "u_itiraz",
    "Önce testin sonucunu açıkla.": "u_acikla", "Bu kare kilitli.": "u_kilitli",
    "Önce bir test aracı ya da işaret taşı seç (veya sürükleyip bırak).": "u_sec",
    "Zorunlu tespit turunda test yapılmaz; bir taş yerleştirmelisin.": "u_zorunlu", "Bu kare kilitli, test gerekmez.": "u_testkilit",
    "Bu turda zaten test yaptın. Taş yerleştir veya turu bitir.": "u_testyapildi", "Bu karede test sürüyor, bir an bekle.": "u_suruyor",
    "Bu turda zaten taş koydun.": "u_tasvar", "Bu kare kilitli, taş konamaz.": "u_taskilit", "Bu karede zaten bu taş var.": "u_ayni",
  };
  const oyun = () => (typeof game !== "undefined" ? game : null);
  function kisi(i) {
    const g = oyun();
    if (!g || i < 0) return null;
    if (g.remote) return i === g.me ? "sen" : String(i + 1);
    if (g.ai >= 0) return i === g.ai ? "yz" : "sen";
    return String(i + 1);
  }
  function kisiAdi(ad) { const g = oyun(); return g ? kisi(g.players.indexOf(ad)) : null; }
  const tepkiAdi = (t) => (/ÇEKTİ/.test(t) ? "cekme" : /İTTİ/.test(t) ? "itme" : /TEPKİ YOK/.test(t) ? "yok" : null);
  const kayitVar = (l) => (l.every(Boolean) && !l.some((x) => /null|undefined/.test(x)) ? l : null);
  function puan(n) { return (n < 0 ? ["eksi"] : []).concat("p_" + Math.min(810, Math.abs(Math.round(n / 5) * 5))); }

  function bitisKayit() {
    const g = oyun();
    if (!g || !g.over || !g.scores) return ["bitti"];
    const s = g.finalScores || g.scores();
    if (g.level === 1) {
      let d = 0;
      for (const [c, f] of g.flags.entries()) if (g.board[c] === f.sym) d++;
      const y = g.cellCount - d;
      return ["bitti"].concat(y ? ["d_" + d, "y_" + y] : ["hepsi"], "puanin", puan(s[0]));
    }
    const sira = s.map((_, p) => p).sort((a, b) => s[b] - s[a]);
    const l = ["bitti"];
    sira.forEach((p) => l.push("ad_" + kisi(p), ...puan(s[p])));
    l.push(sira.length > 1 && s[sira[0]] === s[sira[1]] ? "berabere" : "kazan_" + kisi(sira[0]));
    return l;
  }

  function kayit(metin) {
    const t = String(metin || "").trim();
    let m;
    if (SABIT[t]) return [SABIT[t]];
    if (/^OYUN BİTTİ!/.test(t)) return bitisKayit();
    if ((m = t.match(/^(?:([^]*) - )?([A-H]\d+) karesi, (.+? aracı):\n([^\n]+)/))) {
      const tepki = `t_${ARACLAR[m[3]]}_${tepkiAdi(m[4])}`;
      const l = m[1] === undefined ? [] : ["ad_" + kisiAdi(m[1])];
      return kayitVar(l.concat("h_" + m[2], tepki, /\n\(\d+\. test:/.test(t) ? "eksi10" : []));
    }
    if ((m = t.match(/^([^]*) açıkladı: ([A-H]\d+) karesi, (.+? aracı):\n([^\n]+)/)))
      return kayitVar(["acik_" + kisiAdi(m[1]), "h_" + m[2], `t_${ARACLAR[m[3]]}_${tepkiAdi(m[4])}`]);
    if ((m = t.match(/^([A-H]\d+) karesine (\S+) taşı bırakıldı\.$/))) return kayitVar(["h_" + m[1], "tas_" + TASLAR[m[2]]]);
    if ((m = t.match(/^([^]*), ([A-H]\d+) karesine (\S+) taşı bıraktı\.$/))) return kayitVar(["ad_" + kisiAdi(m[1]), "h_" + m[2], "tas_" + TASLAR[m[3]]]);
    if ((m = t.match(/^([A-H]\d+) karesindeki (\S+) taşı alındı/))) return kayitVar(["h_" + m[1], "al_" + TASLAR[m[2]]]);
    if ((m = t.match(/^(\S+) taşların bitti/))) return kayitVar(["bit_" + TASLAR[m[1]]]);
    if ((m = t.match(/^(\S+) taşı seçildi/))) return kayitVar(["sect_" + TASLAR[m[1]]]);
    if ((m = t.match(/^(.+? aracı) seçildi/))) return kayitVar(["seca_" + ARACLAR[m[1]]]);
    if ((m = t.match(/Kura çekildi: ilk ([^]*) başlıyor\.$/))) return kayitVar(["basla_" + kisiAdi(m[1])]);
    if ((m = t.match(/^Oyun başladı! İlk sıra: ([^]*)\.$/)) || (m = t.match(/^Çevrimiçi oyun\. Sıra: ([^]*)\.$/))) return kayitVar(["basladi", "sira_" + kisiAdi(m[1])]);
    if ((m = t.match(/^Sıra ([^]*) oyuncusunda\.$/))) return ["u_sira"];
    if ((m = t.match(/^([^]*) pas geçti\.$/))) return kayitVar(["pas_" + kisiAdi(m[1])]);
    if ((m = t.match(/^([^]*) itiraz etmedi\.$/))) return kayitVar(["itiryok_" + kisiAdi(m[1])]);
    if ((m = t.match(/^🚨 ([^]*) itiraz etti: [^]*BLÖF yapmıştı!\nGerçek tepki: ([^\n]+)/))) return kayitVar(["itir_" + kisiAdi(m[1]), "yakalandi", "gercek_" + tepkiAdi(m[2])]);
    if ((m = t.match(/^([^]*?) itiraz etti ama /))) return kayitVar(["itir_" + kisiAdi(m[1]), "haksiz"]);
    if ((m = t.match(/^([^]*), ([A-H]\d+) karesini .+ ile test etti\./))) return kayitVar(["ad_" + kisiAdi(m[1]), "h_" + m[2], "bekle_acik"]);
    if ((m = t.match(/^([A-H]\d+) karesinde GERÇEK tepki:\n([^\n]+)/))) return kayitVar(["h_" + m[1], "gercek_" + tepkiAdi(m[2])]);
    if (/sırası kurucu tarafından geçildi/.test(t)) return ["gecildi"];
    return null;
  }
  function pencereKayit() {
    const b = (mTitle.textContent || "").trim();
    if (b === "Oyun bitti") return bitisKayit();
    if (b === "Zorunlu Tespit Turu") return ["zorunlu"];
    if (b === "Kuralların yazılı özeti") return ["kurallar"];
    const k = b.match(/^Kart (\d) —/);
    if (k) return [`k${k[1]}_${/ARKA YÜZ/i.test(mBody.textContent.replace(/^Ön yüzArka yüz/, "")) ? "arka" : "on"}`];
    return null;
  }
  // Kayıt varsa kayıttan, yoksa cihaz sesiyle oku
  function okut(kayitlar, metin, o) { return kayitlar ? cal(kayitlar, o) : soyle(metin, o); }
  function sustur() {
    nesil++;
    konusuyor = false;
    if (cihaz) speechSynthesis.cancel();
    if (calar) calar.pause();
    dugmeGuncelle();
  }

  // zorla: mod kapalıyken de oku (ör. video anlatımı, "Dene" düğmesi)
  function soyle(metin, o = {}) {
    if (!cihaz) { if (o.bitince) o.bitince(); return false; }
    const t = temizle(metin);
    if (!t) { if (o.bitince) o.bitince(); return false; }
    sustur();
    const benim = nesil;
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
  let bitenOyun = null;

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
    if (b.modal) {
      const l = pencereKayit();
      // Oyun sonu penceresi skor kaydedilince yenilenir; aynı sonuç ikinci kez okunmaz
      if (l && l[0] === "bitti") { if (bitenOyun === oyun()) return; bitenOyun = oyun(); }
      okut(l, b.modal);
      return;
    }
    if (oyun() && oyun().over && bitenOyun === oyun()) return;
    const k = b.msg ? kayit(b.msg) : [];
    const l = k && k.concat(b.sira ? "sira_" + kisi(oyun() ? oyun().current : -1) : []);
    if (l && l.length && !l.some((x) => /null/.test(x))) cal(l);
    else soyle([b.msg, b.sira].filter(Boolean).join(". "));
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
  const acikMi = (id) => { const e = document.getElementById(id); return !!(e && e.offsetParent !== null); };
  function ekranKayit() {
    if (modalOverlay && modalOverlay.style.display !== "none") return pencereKayit();
    if (oyundaMi()) {
      const g = oyun(), k = lblMsg.textContent.trim() ? kayit(lblMsg.textContent) : [];
      if (!g || !k) return null;
      const l = k.concat(g.level === 2 && !g.over ? "sira_" + kisi(g.current) : []);
      return l.length ? l : ["u_sec"];
    }
    const e = gorunenEkran();
    if (!e) return null;
    if (e.id === "help-screen") { const v = e.querySelector("video"); const m = v && (v.currentSrc || v.src).match(/videolar\/(\w+)\.mp4/); return m ? ["y_" + m[1]] : null; }
    if (e.id === "cards-screen") return ["e_kartlar"];
    if (e.id === "settings-screen") return ["e_ayarlar"];
    if (e.id === "menu-screen") return [acikMi("btn-coklu-go") ? "e_secim" : acikMi("btn-mode-ai") ? "e_coklu" : acikMi("btn-home-tekli") ? "e_ana" : "e_tekli"];
    return null;
  }
  function ekranMetni() {
    if (modalOverlay && modalOverlay.style.display !== "none") return [mTitle.textContent, mBody.textContent].filter(Boolean).join(". ");
    if (oyundaMi()) return [(lblMsg.textContent || "").trim(), siraMetni()].filter(Boolean).join(". ");
    const e = gorunenEkran();
    return e ? (e.innerText || "").slice(0, 1500) : "";
  }
  function ekraniOku() {
    const sec = (window.getSelection && String(window.getSelection())).trim();
    if (sec) return soyle(sec);
    return okut(ekranKayit(), ekranMetni());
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
      ekraniOku();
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
    destek, cal, kayit, ekranKayit, soyle, sustur, temizle, trSesVar, modAyarla, hizAyarla, sesAyarla,
    ayarla: (v) => modAyarla(v ? "otomatik" : "kapali"), // eski çağrılar için
    sesler: () => trSesler().map((v) => v.name),
    get mod() { return mod; },
    get konusuyor() { return konusuyor; },
    get acik() { return mod === "otomatik"; },
    get hiz() { return hiz; },
    get sesAd() { return ses ? ses.name : ""; },
    get sesSecili() { return sesAdi; },
  };
})();
