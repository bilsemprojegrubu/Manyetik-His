"use strict";

// ----------------------------------------------------------------------------
// KUTLAMA: yıldızlar, konfeti, havai fişek, "Kutupların Ustası" belgesi
// Kutlama başarıya göre büyür: oyun (yıldız) < seviye (konfeti) < rekor (havai fişek) < 10 seviye (belge).
// 🔊 kapalıysa ses çıkmaz. Test animasyonu kapalıysa (ya da cihaz az hareket istiyorsa) yalnızca yazı ve
// yıldız görünür. Ekrana dokununca hareket hemen biter; altındaki düğmeler her zaman basılabilir.
// ----------------------------------------------------------------------------
const Kutla = (() => {
  const RENK = ["#c8281e", "#1f4fc4", "#dfa06e", "#f6c445", "#3aa655", "#fff3dc"];
  const hareketli = () => animAcik() && !REDUCED_MOTION;
  let kanvas = null, cizim = 0;
  let tur = 0;      // her yeni kutlama/kapatma eskisini geçersiz kılar
  let sira = 0;     // sesler üst üste binmesin: bir sonrakinin başlayabileceği an (ms)
  let klip = null;

  function parcaciklariBitir() {
    cancelAnimationFrame(cizim);
    if (kanvas) kanvas.remove();
    kanvas = null;
  }
  // Pencere kapanınca ya da yeni oyuna geçilince her şeyi durdur
  function bitir() {
    tur++; sira = 0;
    parcaciklariBitir();
    if (klip) { try { klip.stop(); } catch (e) { /* yoksay */ } klip = null; }
    document.querySelectorAll(".kutla-belge").forEach((e) => e.remove());
  }
  document.addEventListener("pointerdown", parcaciklariBitir, true);

  function yildizCiz(c, r) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r;
      c.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    c.closePath(); c.fill();
  }
  const ras = (a, b) => a + Math.random() * (b - a);
  const renk = () => RENK[Math.floor(Math.random() * RENK.length)];

  // tip: "konfeti" | "fisek"; sn: süre
  function patlat(tip, sn) {
    if (!hareketli()) return;
    parcaciklariBitir();
    kanvas = document.createElement("canvas");
    kanvas.className = "kutla-kanvas";
    const W = window.innerWidth, H = window.innerHeight, o = Math.min(window.devicePixelRatio || 1, 1.5);
    kanvas.width = W * o; kanvas.height = H * o;
    document.body.appendChild(kanvas);
    const c = kanvas.getContext("2d");
    c.scale(o, o);
    const P = [], t0 = performance.now(), adet = Math.min(130, Math.round(W / 6) + 50);
    if (tip === "konfeti") {
      for (let i = 0; i < adet; i++) P.push({ x: ras(0, W), y: ras(-H * 0.7, -10), vx: ras(-25, 25), vy: ras(170, 300), b: ras(5, 10), a: ras(0, 6), d: ras(-6, 6), r: renk(), s: i % 5 === 0, t: 0, o: Infinity });
    }
    let sonFisek = -1, once = t0;
    const kare = (t) => {
      if (!kanvas) return;
      const dt = Math.min(0.05, (t - once) / 1000), g = (t - t0) / 1000;
      once = t;
      c.clearRect(0, 0, W, H);
      if (tip === "fisek" && g < sn - 1.3 && g - sonFisek > 0.42) {
        sonFisek = g;
        const x = ras(W * 0.12, W * 0.88), y = ras(H * 0.1, H * 0.45), r = renk(), r2 = renk(), guc = Math.min(W, 700) * ras(0.28, 0.42);
        for (let i = 0; i < 44; i++) {
          const a = i / 44 * Math.PI * 2, v = guc * (i % 2 ? 1 : 0.62) * ras(0.9, 1.1);
          P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, b: ras(3, 5.5), a: a, d: 3, r: i % 2 ? r : r2, s: i % 4 === 0, t: 0, o: ras(0.9, 1.3), f: true });
        }
      }
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i];
        p.t += dt;
        if (p.t > p.o || p.y > H + 20) { P.splice(i, 1); continue; }
        if (p.f) { p.vx *= 1 - 1.9 * dt; p.vy = p.vy * (1 - 1.9 * dt) + 130 * dt; } else p.vx += Math.sin(p.t * 3 + p.a) * 40 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.d * dt;
        c.save();
        c.globalAlpha = Math.max(0, Math.min(1, p.f ? (1 - p.t / p.o) * 1.6 : (sn - g) * 1.5));
        c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = p.r;
        if (p.s) yildizCiz(c, p.b * 1.3);
        else if (p.f) { c.beginPath(); c.arc(0, 0, p.b * 0.6, 0, 7); c.fill(); }
        else c.fillRect(-p.b / 2, -p.b * 0.3, p.b, p.b * 0.6 * Math.max(0.25, Math.abs(Math.cos(p.t * 5 + p.a))));
        c.restore();
      }
      if (g < sn) cizim = requestAnimationFrame(kare); else parcaciklariBitir();
    };
    cizim = requestAnimationFrame(kare);
  }

  // Sırayla: önceki ses bitince melodi, ardından sesli tebrik (sesli okuma sürüyorsa bitmesini bekler)
  function siraya(is, sure, bas = 0) {
    const benim = tur, an = performance.now(), t = Math.max(an + bas, sira);
    sira = t + sure;
    setTimeout(() => { if (benim === tur) is(); }, t - an);
  }
  function soyle(ad) {
    if (!ad) return;
    const benim = tur, hazir = Ses.yukle(`sesler/${ad}.mp3?v=5.54`);
    const dene = (kalan) => {
      if (benim !== tur || !Ses.enabled) return;
      if (typeof Konus !== "undefined" && Konus.konusuyor && kalan > 0) { setTimeout(() => dene(kalan - 1), 400); return; }
      hazir.then((b) => { if (b && benim === tur) klip = Ses.cal(b); });
    };
    siraya(() => dene(75), 2900, 1500); // en uzun kısa tebrik 2,7 sn: sonraki melodi üstüne binmesin
  }

  // Tekli oyunda yıldız: 1 bitirdi, 2 hepsi doğru, 3 hepsi doğru ve kare başına en çok 1,5 test.
  // (Her kareyi önce kutup aracıyla deneyip yalnızca "çekti" çıkanı ikinci araçla denemek tam bu kadar tutar.)
  const azTest = (kare) => Math.floor(kare * 1.5);
  function yildizSay(g) {
    const tam = g.flags.size === g.cellCount && [...g.flags].every(([c, f]) => g.board[c] === f.sym);
    return !tam ? 1 : g.testCount > azTest(g.cellCount) ? 2 : 3;
  }
  function yildizlar(g) {
    const n = yildizSay(g), d = document.createElement("div");
    d.className = "kutla-yildizlar" + (hareketli() ? " canli" : "");
    const s = document.createElement("div");
    s.setAttribute("role", "img");
    s.setAttribute("aria-label", `3 yıldızdan ${n} tanesi`);
    for (let i = 0; i < 3; i++) {
      const y = document.createElement("span");
      y.className = "kutla-yildiz" + (i < n ? " dolu" : "");
      y.textContent = "★";
      y.style.animationDelay = `${0.9 + i * 0.35}s`;
      s.appendChild(y);
    }
    const a = document.createElement("div");
    a.className = "kutla-ipucu";
    a.textContent = n === 3 ? "Hepsi doğru, hem de az testle!" : n === 2 ? `Hepsi doğru! 3 yıldız için en çok ${azTest(g.cellCount)} test yap.` : "Bütün taşlar doğru olursa 2 yıldız alırsın.";
    d.append(s, a);
    siraya(() => { for (let i = 0; i < n; i++) setTimeout(() => Ses.play("yildiz" + (i + 1)), i * 350); }, n * 350 + 250, 900);
    return d;
  }
  function serit(simge, yazi, sinif = "") {
    const e = document.createElement("div");
    e.className = "kutla-serit " + sinif + (hareketli() ? " canli" : "");
    const i = document.createElement("span"); i.className = "kutla-simge"; i.textContent = simge;
    const y = document.createElement("span"); y.textContent = yazi;
    e.append(i, y);
    return e;
  }

  function seviye(sev) {
    siraya(() => { patlat("konfeti", 4); Ses.play("seviye"); }, 1900);
    soyle("kut_s" + sev);
    return serit("🎉", `Tebrikler! Seviye ${sev} tamamlandı`);
  }
  function rekor(yeni, sessiz) {
    if (!sessiz) {
      siraya(() => { patlat("fisek", yeni ? 4.5 : 3); Ses.play("fanfar"); }, 1900);
      soyle(yeni ? "kut_rekor" : "kut_kisisel");
    }
    return serit(yeni ? "🏆" : "⭐", yeni ? "Yeni rekor!" : "Kendi rekorunu kırdın!", "altin");
  }
  // 10 seviye bitti: tam ekran belge. Dönen işlev toplam puanı sonradan yazar.
  function usta(ad, toplam) {
    const benim = tur;
    const ov = document.createElement("div");
    ov.className = "kutla-belge" + (hareketli() ? " canli" : "");
    const k = document.createElement("div");
    k.className = "kutla-kagit";
    const ekle = (etiket, sinif, yazi) => { const e = document.createElement(etiket); if (sinif) e.className = sinif; e.textContent = yazi; k.appendChild(e); return e; };
    ekle("div", "kutla-kupa", "🏆");
    ekle("div", "kutla-ust", "Manyetik-His Kutup Savaşları");
    ekle("h2", "", "Kutupların Ustası");
    ekle("div", "kutla-ad", ad);
    ekle("p", "", "10 seviyeyi ve 30 oyunu tamamladı.");
    const p = ekle("div", "kutla-puan", `Toplam puan: ${toplam}`);
    ekle("div", "kutla-tarih", new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }));
    const b = ekle("button", "big-btn go-btn", "Sonucu gör");
    b.type = "button";
    b.addEventListener("click", () => ov.remove());
    ov.appendChild(k);
    siraya(() => { document.body.appendChild(ov); patlat("fisek", 6); Ses.play("usta"); }, 3200);
    soyle("kut_usta");
    return (yeni) => { if (benim === tur) p.textContent = `Toplam puan: ${yeni}`; };
  }
  // Çoklu oyun sonucu ("Oyun bitti" penceresi). ben: bu cihazdaki oyuncu; aynı cihazda oynanıyorsa null
  function coklu(puanlar, ben) {
    bitir();
    const en = Math.max(...puanlar), kim = puanlar.map((v, i) => (v === en ? i : -1)).filter((i) => i >= 0);
    const kazandi = ben === null || kim.includes(ben);
    const e = kim.length > 1 ? (kazandi ? serit("🤝", "Berabere! Tebrikler") : null) : kazandi ? serit("🎉", ben === null ? "Tebrikler!" : "Tebrikler, kazandın!") : serit("💪", "Bir dahaki sefere!", "sade");
    if (e) document.getElementById("modal-body").before(e);
    if (kazandi) siraya(() => patlat("konfeti", 4), 300, 300);
    if (e) soyle(kim.length > 1 || ben === null ? "kut_tebrik" : kazandi ? "kut_kazandin" : "kut_sonra");
  }

  return { bitir, yildizlar, yildizSay, seviye, rekor, usta, coklu };
})();
document.getElementById("modal-close").addEventListener("click", () => Kutla.bitir());
