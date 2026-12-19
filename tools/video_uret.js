// Nasıl oynanır videolarını üretir: oyunu tarayıcıda kendisi oynar, ekranı kaydeder, altyazı ekler.
// Kullanım (Playwright ve ffmpeg gerekir; site "python3 -m http.server 8123" ile açık olmalı):
//   node tools/video_uret.js [tek|yz|yzblof|cok ...]   → videolar/*.mp4
// Kurallar değişirse bu dosyayı güncelleyip videoları yeniden üretin.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const URL = process.env.SITE || "http://localhost:8123/index.html";
const OUT = path.join(__dirname, "..", "videolar");
const TMP = path.join(process.env.TMPDIR || "/tmp", "mh_video_tmp");
const W = 1920, H = 1080;
const ZOOM = W / 1100; // sayfa düzeni 1100 genişlikteki gibi kalsın, görüntü 1080p olsun
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const OVERLAY = `
(() => {
  const css = document.createElement("style");
  css.textContent = \`
  #vcap{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);max-width:88%;z-index:99999;
    background:rgba(25,12,3,.88);color:#fff6dc;font:700 21px/1.35 Arial,sans-serif;padding:11px 20px;border-radius:12px;
    text-align:center;box-shadow:0 4px 14px rgba(0,0,0,.5);transition:opacity .25s;pointer-events:none}
  #vcap:empty{opacity:0}
  #vcur{position:fixed;width:22px;height:22px;border-radius:50%;background:rgba(255,230,90,.85);border:3px solid #7a4b00;
    z-index:99998;pointer-events:none;transform:translate(-50%,-50%);left:-50px;top:-50px;transition:transform .08s}
  #vcur.down{transform:translate(-50%,-50%) scale(.7);background:rgba(255,120,60,.9)}
  #vtitle{position:fixed;inset:0;z-index:100000;background:linear-gradient(160deg,#5e3a1a,#8a5a2b);color:#fff3dc;display:flex;
    flex-direction:column;align-items:center;justify-content:center;text-align:center;font-family:Arial,sans-serif;padding:30px}
  #vtitle h1{font-size:44px;margin:0 0 14px} #vtitle p{font-size:24px;margin:6px 0;max-width:760px;line-height:1.4}
  \`;
  document.head.appendChild(css);
  const cap = document.createElement("div"); cap.id = "vcap"; document.body.appendChild(cap);
  const cur = document.createElement("div"); cur.id = "vcur"; document.body.appendChild(cur);
  document.addEventListener("mousemove", (e) => { cur.style.left = e.clientX + "px"; cur.style.top = e.clientY + "px"; }, true);
  document.addEventListener("mousedown", () => cur.classList.add("down"), true);
  document.addEventListener("mouseup", () => cur.classList.remove("down"), true);
  window.__cap = (t) => { cap.textContent = t || ""; };
  window.__title = (h, lines) => {
    let t = document.getElementById("vtitle");
    if (!h) { if (t) t.remove(); return; }
    if (!t) { t = document.createElement("div"); t.id = "vtitle"; document.body.appendChild(t); }
    t.innerHTML = ""; const e = document.createElement("h1"); e.textContent = h; t.appendChild(e);
    (lines || []).forEach((l) => { const p = document.createElement("p"); p.textContent = l; t.appendChild(p); });
  };
})();`;

class Rec {
  constructor(page) { this.p = page; this.x = 40; this.y = 40; this.t0 = Date.now(); this.cues = []; }
  cue(m) { this.cues.push({ t: Math.round((Date.now() - this.t0) / 100) / 10, m }); }
  async cap(t, ms = 2500) { this.cue(t); await this.p.evaluate((t) => window.__cap(t), t); await wait(ms); }
  async title(h, lines, ms = 3200) {
    this.cue([h].concat(lines || []).join(". "));
    await this.p.evaluate(([h, l]) => window.__title(h, l), [h, lines || []]); await wait(ms);
    await this.p.evaluate(() => window.__title(null)); await wait(300);
  }
  async box(sel) {
    await this.p.locator(sel).first().scrollIntoViewIfNeeded().catch(() => {});
    const b = await this.p.locator(sel).first().boundingBox();
    if (!b) throw new Error("yok: " + sel);
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  }
  async move(x, y, steps = 22) { await this.p.mouse.move(x, y, { steps }); this.x = x; this.y = y; }
  async click(sel, after = 700) {
    const c = await this.box(sel);
    await this.move(c.x, c.y); await wait(250);
    await this.p.mouse.down(); await wait(90); await this.p.mouse.up(); await wait(after);
  }
  async menuyeDon() {
    const c = await this.box("#btn-menu");
    await this.move(c.x, c.y); await wait(250);
    await this.p.evaluate(() => {
      const m = document.getElementById("modal-overlay");
      if (m && m.style.display !== "none") document.getElementById("modal-close").click();
      document.getElementById("btn-menu").click();
    });
    await wait(900);
  }
  async drag(from, to) {
    const a = await this.box(from);
    await this.move(a.x, a.y); await wait(250);
    await this.p.mouse.down(); await wait(120);
    const b = await this.box(to);
    await this.p.mouse.move(b.x, b.y, { steps: 30 }); await wait(250);
    await this.p.mouse.up(); this.x = b.x; this.y = b.y;
  }
  async idle() { // animasyon bitene kadar
    for (let i = 0; i < 80; i++) {
      if (!(await this.p.evaluate(() => busy))) break;
      await wait(150);
    }
    await wait(300);
  }
  cell(i) { return `#board-grid .cell[data-i="${i}"]`; }
  async tool(t, i, bekle = 1400) { await this.drag(`#tool-tray .tray-item:has(.pawn-${t})`, this.cell(i)); await this.idle(); await wait(bekle); }
  async stone(s, i, bekle = 1200) { await this.drag(`#stone-tray .tray-item:has(.stone-${s})`, this.cell(i)); await wait(bekle); }
  async board() { return this.p.evaluate(() => game.board.slice()); }
  async cellOf(m, skip = []) { const b = await this.board(); return b.findIndex((x, i) => x === m && !skip.includes(i)); }
  async closeModal() {
    if (await this.p.evaluate(() => document.getElementById("modal-overlay").style.display !== "none")) {
      await this.click("#modal-close", 400);
    }
  }
  // Sıra bizde (oyuncu 0) ve oynamaya hazır olana kadar bekle; itiraz/pencere çıkarsa işle
  async myTurn(onChallenge) {
    for (let i = 0; i < 200; i++) {
      await this.closeModal();
      const st = await this.p.evaluate(() => ({ cur: game.current, ph: game.phase, busy, over: game.over }));
      if (st.over) return false;
      if (st.ph === "challenge") { if (onChallenge) await onChallenge(); continue; }
      if (st.cur === 0 && st.ph === "play" && !st.busy) return true;
      await wait(250);
    }
    return false;
  }
}

async function kayit(ad, fn) {
  fs.rmSync(TMP, { recursive: true, force: true });
  fs.mkdirSync(TMP, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: W, height: H }, recordVideo: { dir: TMP, size: { width: W, height: H } },
  });
  await ctx.addInitScript(`window.addEventListener("DOMContentLoaded",()=>{document.documentElement.style.zoom=${ZOOM};${OVERLAY}});`);
  await ctx.addInitScript(() => { try { localStorage.setItem("mh_ses", "0"); } catch (e) {} });
  const page = await ctx.newPage();
  const r = new Rec(page);
  r.t0 = Date.now();
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  page.on("dialog", (d) => d.accept());
  await page.goto(URL); await wait(800);
  await fn(r, page);
  await wait(600);
  await ctx.close(); await browser.close();
  const webm = fs.readdirSync(TMP).find((f) => f.endsWith(".webm"));
  const hedef = path.join(OUT, ad + ".mp4");
  execSync(`ffmpeg -y -loglevel error -i "${path.join(TMP, webm)}" -vf "scale=1920:-2,fps=25" -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -movflags +faststart -an "${hedef}"`);
  fs.writeFileSync(path.join(OUT, ad + ".json"), JSON.stringify(r.cues));
  execSync(`ffmpeg -y -loglevel error -ss 6 -i "${hedef}" -frames:v 1 -q:v 4 "${path.join(OUT, ad + ".jpg")}"`);
  console.log(ad, (fs.statSync(hedef).size / 1e6).toFixed(2) + " MB", errs.length ? "HATA: " + errs.join(" | ") : "hatasız");
}

const SENARYOLAR = {
  // ------------------------------------------------------------------ 1
  async tek(r) {
    await r.title("Tekli (Tek Oyunculu)", ["Zamana karşı: gizli kareleri az hamleyle ve kısa sürede doğru tespit et."]);
    await r.cap("Ana menüde üç seviye var. Seviye 1: 2×4 tahta, N ve S araçları. Önce onu seçelim.", 3500);
    await r.click("#btn-level1", 900);
    await r.cap("Tabloda 8 gizli kare var: 2 N, 2 S, 2 demir (Fe), 2 bakır (Cu). Süre hemen başlar.", 3800);
    await r.cap("Doğru taş +20, yanlış taş −5. Her hamle (araç koymak) −10 puan; taş koymak hamle sayılmaz.", 4200);
    const n = await r.cellOf("N");
    await r.cap("N aracı bir karede İTME hissederse orası kesin N mıknatısıdır. Tek hamle yeter.", 2800);
    await r.tool("N", n, 1500);
    await r.stone("N", n, 1500);
    const cu = await r.cellOf("Cu");
    await r.cap("N aracıyla tepki YOKSA kare kesin bakırdır (Cu): demir de, mıknatıs da tepki verirdi.", 3500);
    await r.tool("N", cu, 1500);
    await r.stone("Cu", cu, 1500);
    const s = await r.cellOf("S");
    await r.cap("N aracı ÇEKTİ: kare S mıknatıs ya da demir olabilir. İkinci araç gerek.", 3200);
    await r.tool("N", s, 1300);
    await r.cap("S aracı İTTİ: kare kesin S mıknatıs. Demir olsaydı S aracı da çekerdi.", 3500);
    await r.tool("S", s, 1300);
    await r.stone("S", s, 1500);
    const fe = await r.cellOf("Fe");
    await r.cap("İki araç da ÇEKİYORSA: kare demir (Fe).", 2800);
    await r.tool("N", fe, 1000); await r.tool("S", fe, 1000);
    await r.stone("Fe", fe, 1500);
    await r.cap("Az hamle = çok puan. Hepsi doğruysa +10 bonus; eşit puanda kısa süre kazanır.", 3800);
    await r.cap("Seviye 2: 3×4 tahta, N ve Demir araçları (tam puan 250). Seviye 3: 4×4, S ve Demir araçları (tam puan 330).", 4800);
    await r.cap("Skor Tablosu'na yalnızca Seviye 3 puanları yazılır. İyi şanslar!", 3000);
  },
  // ------------------------------------------------------------------ 3
  async yz(r) {
    await r.title("Yapay Zekâya Karşı", ["Sırayla oynanır. Her tur: bir zorunlu test + isteğe bağlı bir taş."]);
    await r.cap("Çoklu bölümünde seviyeyi seç (burada Seviye 1: N ve S araçları). Blöf kutusu BOŞ iken \"Yapay Zekâya Karşı\"ya bas.", 3500);
    await r.click("#btn-ai", 1000);
    await r.cap("Sırayla oynanır. Her turda önce bir test yaparsın. Test araçlarından birini seçersin.", 3300);
    const n = await r.cellOf("N");
    await r.tool("N", n, 1200);
    await r.cap("Tepkiyi herkes görür. İtme: kare kesin N. Şimdi taş yerleştirebilirsin.", 2800);
    await r.cap("Doğru taş +10, yanlış taş −10. İlk konan taş kareyi KİLİTLER.", 3300);
    await r.stone("N", n, 1500);
    await r.cap("Taşı koyunca sıra yapay zekâya geçer: o da test yapar ve taş koyabilir.", 2500);
    await r.myTurn();
    await r.cap("Yapay zekâ oynadı. Sıra sende! Rakibin testlerini kareler üstünde görebilirsin.", 3000);
    const fe = await r.cellOf("Fe");
    await r.tool("N", fe, 1200);
    await r.cap("Emin değilsen taş koymak zorunda değilsin: \"Taş koymadan bitir (Pas)\" düğmesi.", 3200);
    await r.click("#action-panel button", 1500);
    await r.myTurn();
    await r.cap("Herkes art arda 2 tam tur pas geçerse ZORUNLU TESPİT TURU başlar:", 3000);
    await r.cap("Test yapılmaz; herkes sırayla bir taş yerleştirmek zorundadır. Tahmin et!", 3200);
    await r.cap("Tüm kareler dolunca oyun biter; en yüksek puanlı kazanır.", 3000);
  },
  // ------------------------------------------------------------------ 4
  async yzblof(r) {
    await r.title("Yapay Zekâ + Blöf", ["Tepkiyi yalnızca testi yapan görür. Doğruyu söyleyebilir ya da blöf yapabilirsin!"]);
    await r.cap("Menüde \"Blöf modu\" kutusunu işaretle, sonra \"Yapay Zekâya Karşı\"ya bas.", 1500);
    await r.click("#chk-bluff", 800);
    await r.click("#btn-ai", 1000);
    const n = await r.cellOf("N"), fe = await r.cellOf("Fe");
    await r.cap("Test yap: bu modda tepkiyi ekranda yalnızca SEN görürsün.", 3000);
    await r.tool("N", n, 600);
    await r.cap("Şimdi rakibine tepkiyi açıklarsın: doğruyu söyle ya da blöf yap.", 3000);
    await r.click("#action-panel button:has-text('Blöf yapma')", 1200);
    await r.cap("Bu kez doğruyu söyledik. Taşı koyalım.", 2000);
    await r.stone("N", n, 1500);
    await r.cap("Sıra yapay zekâda. O da açıklama yapar: doğru söyleyebilir ya da blöf yapabilir.", 3200);
    await r.myTurn(async () => {
      await r.cap("Yapay zekâ bir test açıkladı. Sana itiraz hakkı geldi: blöf yapıyor mu?", 3500);
      await r.click("#action-panel button:has-text('Doğru söylüyor')", 1000);
    });
    await r.cap("Şimdi bir blöf deneyelim: gerçek tepkiyi sakla, başka bir tepki söyle.", 3000);
    await r.tool("N", fe, 600);
    await r.click("#action-panel button:text-is('🤥 Blöf yap')", 900);
    await r.cap("Gerçekte olmayan bir tepki seçiyoruz.", 1800);
    await r.click("#action-panel button:has-text('de')", 1200);
    await r.cap("Rakip itiraz ederse ve blöfü yakalarsa: yakalayan +10, blöfçü −10.", 3500);
    await r.cap("Haksız itiraz eden ise −10 kaybeder. Yapay zekâ da blöf yapıp itiraz edebilir!", 3500);
    await r.myTurn(async () => {
      await r.cap("Yapay zekânın tepkisine itiraz edebilirsin. Emin değilsen kabul et.", 3200);
      await r.click("#action-panel button:has-text('Doğru söylüyor')", 1000);
    });
    await r.cap("Test geçmişi karelerde açıklanan tepkileri gösterir; blöf olabileceğini unutma!", 3200);
  },
  // ------------------------------------------------------------------ 5
  async cok(r, p) {
    await r.title("Çoklu Oyuncu", ["Aynı cihazda sırayla (2–4 kişi, tahta 4×4) ya da arkadaşlarınla çevrimiçi."]);
    await r.cap("Çoklu bölümünde seviyeyi seç: 1 = N ve S araçları, 2 = Demir + kurayla N ya da S, 3 = N, S ve Demir.", 4800);
    await r.click("label:has(input[name=csev][value='3'])", 900);
    await r.cap("Seviye 3'ü seçtik: üç araç da var. Oyuncu sayısını (2–4) seç.", 2800);
    await r.click("label:has(input[name=pcount][value='4'])", 700);
    await r.cap("Oyuncu adlarını yazabilirsin, sonra \"Oyunu Başlat\".", 2200);
    await r.click("#btn-level2", 1000);
    await r.cap("Herkes aynı ekrandan sırayla oynar. Sıra kimdeyse onun adı ve rengi yazar.", 3300);
    await r.cap("Her tur: bir araç seç, bir kareyi test et (zorunlu). Herkes tepkiyi görür.", 3300);
    await r.cap("Emin olan kendi taşını koyar. Doğru taş +10, yanlış taş −10; ilk konan taş kareyi KİLİTLER.", 4000);
    const araclar = ["N", "S", "Fe", "N"];
    for (let k = 0; k < 4; k++) {
      const c = k * 5 % 16;
      const m = (await r.board())[c];
      await r.cap(`Oyuncu ${k + 1}: bir test yapar ve taşını koyar.`, 1500);
      await r.tool(araclar[k], c, 700);
      await r.closeModal();
      await r.stone(m, c, 1700);
      await r.idle();
    }
    await r.cap("Herkesin taşı kendi rengindedir; kimin hangi kareye taş koyduğu görünür.", 3200);
    await r.cap("Herkes art arda iki tam tur pas geçerse zorunlu tespit turu başlar. Kareler dolunca oyun biter.", 4200);
    await r.menuyeDon();
    await r.title("Çevrimiçi (Arkadaşlarla)", [
      "1) E-posta ya da kullanıcı adıyla hesap aç; yönetici onaylar (davet koduyla anında).",
      "2) Onaylı oyuncu oda kurar, 5 harflik kodu arkadaşlarına gönderir.",
      "3) Kurucu 2–8 oyuncu hazır olunca oyunu başlatır. Herkes kendi cihazında oynar.",
      "4) Oyun bitince puanlar Sıralama'ya otomatik yazılır.",
    ], 7500);
    await r.cap("Menüdeki \"🌐 Arkadaşlarla Oyna\" düğmesinden başla.", 1500);
    await r.click("#btn-online", 1500);
    await r.cap("Hesabınla giriş yap ya da kayıt ol. Kurallar tüm modlarda aynıdır.", 3500);
  },
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const secilen = process.argv.slice(2);
  for (const ad of secilen.length ? secilen : Object.keys(SENARYOLAR)) {
    if (!SENARYOLAR[ad]) { console.log("bilinmeyen:", ad); continue; }
    await kayit(ad, SENARYOLAR[ad]);
  }
})();
