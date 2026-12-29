// Nasıl oynanır videolarını üretir: oyunu tarayıcıda kendisi oynar, ekranı kaydeder, altyazı ekler.
// Kullanım (Playwright ve ffmpeg gerekir; site "python3 -m http.server 8123" ile açık olmalı):
//   1) MODEL=<ses modeli> python3 tools/ses_uret.py /tmp/mh_ses      (metinler: tools/anlatim.json)
//   2) node tools/video_uret.js [tek|yz|yzblof|cok ...]              → videolar/*.mp4 (sesli)
// Kurallar değişirse bu dosyayı güncelleyip videoları yeniden üretin.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const URL = process.env.SITE || "http://localhost:8123/index.html";
const OUT = path.join(__dirname, "..", "videolar");
const TMP = path.join(process.env.TMPDIR || "/tmp", "mh_video_tmp");
const W = 1920, H = 1080;
const CW = 1280, CH = 720, BAR = 78; // sayfa düzeni 1280×720; altta yalnızca altyazıya ayrılan şerit var
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const OVERLAY = `
(() => {
  if (window === window.top) return;
  const css = document.createElement("style");
  css.textContent = \`
  #vcur{position:fixed;width:22px;height:22px;border-radius:50%;background:rgba(255,230,90,.85);border:3px solid #7a4b00;
    z-index:99998;pointer-events:none;transform:translate(-50%,-50%);left:-50px;top:-50px;transition:transform .08s}
  #vcur.down{transform:translate(-50%,-50%) scale(.7);background:rgba(255,120,60,.9)}
  #vtitle{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;font-family:Nunito,Arial,sans-serif;
    background:radial-gradient(900px 600px at 50% 35%,#f4d9a8,transparent 70%),repeating-linear-gradient(90deg,rgba(110,66,28,.07) 0 2px,transparent 2px 46px),linear-gradient(180deg,#e3bd88,#c69a63);animation:vgir .5s ease-out}
  #vtitle .kart{background:#fbf1da;border-radius:34px;padding:38px 70px 42px;text-align:center;color:#3b2410;min-width:760px;
    box-shadow:inset 0 3px 0 #fff9,0 30px 60px -20px rgba(70,38,10,.65);animation:vyuksel .7s cubic-bezier(.2,.9,.3,1.1) both}
  #vtitle img{height:130px;mix-blend-mode:multiply;display:block;margin:0 auto 14px}
  #vtitle .ust{font-weight:800;font-size:19px;letter-spacing:.28em;color:#9a6a38}
  #vtitle h1{font-weight:900;font-size:58px;margin:4px 0 0;line-height:1.15}
  #vtitle .cizgi{width:120px;height:7px;border-radius:4px;margin:16px auto;background:linear-gradient(90deg,#c93c2c 50%,#2c62c0 50%)}
  #vtitle p{font-weight:600;font-size:27px;margin:0;color:#6b4423}
  @keyframes vgir{from{opacity:0}} @keyframes vyuksel{from{transform:translateY(34px);opacity:0}}
  \`;
  document.head.appendChild(css);
    const cur = document.createElement("div"); cur.id = "vcur"; document.body.appendChild(cur);
  document.addEventListener("mousemove", (e) => { cur.style.left = e.clientX + "px"; cur.style.top = e.clientY + "px"; }, true);
  document.addEventListener("mousedown", () => cur.classList.add("down"), true);
  document.addEventListener("mouseup", () => cur.classList.remove("down"), true);
  window.__title = (h, lines) => {
    let t = document.getElementById("vtitle");
    if (!h) { if (t) t.remove(); return; }
    if (!t) { t = document.createElement("div"); t.id = "vtitle"; document.body.appendChild(t); }
    t.innerHTML = "";
    const kart = document.createElement("div"); kart.className = "kart"; t.appendChild(kart);
    const ekle = (tag, cls, yazi) => { const e = document.createElement(tag); e.className = cls; if (yazi) e.textContent = yazi; kart.appendChild(e); return e; };
    ekle("img", "").src = "icons/logo.png";
    ekle("div", "ust", "NASIL OYNANIR?");
    ekle("h1", "", h); ekle("div", "cizgi");
    (lines || []).forEach((l) => ekle("p", "", l));
  };
})();`;

// Seslendirme: önce tools/ses_uret.py çalıştırılır, cümleler SES klasöründeki .wav dosyalarıdır.
const SES = process.env.SES || "/tmp/mh_ses";
const ANLATIM = JSON.parse(fs.readFileSync(path.join(__dirname, "anlatim.json"), "utf8"));
const SURE = JSON.parse(fs.readFileSync(path.join(SES, "sureler.json"), "utf8"));

class Rec {
  constructor(page, ad) { this.p = page; this.f = page.frames().find((f) => f.name() === "oyun"); this.ad = ad; this.x = 40; this.y = 40; this.cues = []; }
  satir(k) { const s = ANLATIM[this.ad].find((x) => x[0] === k); if (!s) throw new Error("anlatım yok: " + k); return s; }
  // Cümleyi söyle, altyazısını göster; is verilirse konuşurken o hareketi de yap
  async soyle(k, is) {
    const s = this.satir(k), sure = SURE[`${this.ad}_${k}`];
    this.cues.push({ t: Date.now() / 1000, sure, dosya: path.join(SES, `${this.ad}_${k}.wav`) });
    await this.p.evaluate((t) => window.__cap(t), s.length === 4 ? "" : s[1]);
    if (s.length === 4) await this.f.evaluate(([h, l]) => window.__title(h, l), [s[1], [s[2]]]);
    await Promise.all([wait(sure * 1000 + 350), is ? is() : null]);
    if (s.length === 4) { await this.f.evaluate(() => window.__title(null)); await wait(300); }
  }
  async box(sel) {
    await this.f.locator(sel).first().scrollIntoViewIfNeeded().catch(() => {});
    const b = await this.f.locator(sel).first().boundingBox();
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
    await this.closeModal();
    await this.click("#btn-menu", 500);
    await this.click(".modal-overlay .sifirla-btn", 700); // "Evet"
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
      if (!(await this.f.evaluate(() => busy || animCells.size > 0))) break;
      await wait(150);
    }
    await wait(300);
  }
  cell(i) { return `#board-grid .cell[data-i="${i}"]`; }
  async tool(t, i, bekle = 1400) { await this.drag(`#tool-tray .tray-item:has(.pawn-${t})`, this.cell(i)); await this.idle(); await wait(bekle); }
  async stone(s, i, bekle = 1200) { await this.drag(`#stone-tray .tray-item:has(.stone-${s})`, this.cell(i)); await wait(bekle); }
  async board() { return this.f.evaluate(() => game.board.slice()); }
  async cellOf(m, skip = []) { const b = await this.board(); return b.findIndex((x, i) => x === m && !skip.includes(i)); }
  async closeModal() {
    if (await this.f.evaluate(() => document.getElementById("modal-overlay").style.display !== "none")) {
      await this.click("#modal-close", 400);
    }
  }
  // Sıra bizde (oyuncu 0) ve oynamaya hazır olana kadar bekle; itiraz/pencere çıkarsa işle
  async myTurn(onChallenge) {
    for (let i = 0; i < 200; i++) {
      await this.closeModal();
      const st = await this.f.evaluate(() => ({ cur: game.current, ph: game.phase, busy, over: game.over }));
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
  const ctx = await browser.newContext({ viewport: { width: W, height: H } });
  await ctx.route((u) => u.hostname !== "localhost", (r) => r.abort()); // kayıt sırasında sunucuya bir şey yazılmasın
  await ctx.addInitScript(`window.addEventListener("DOMContentLoaded",()=>{${OVERLAY}});`);
  await ctx.addInitScript(() => { try { localStorage.setItem("mh_ses", "0"); } catch (e) {} });
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  page.on("dialog", (d) => d.accept());
  // Dış sayfa: üstte oyun, altta altyazı şeridi (altyazı oyunun hiçbir yerini kapatmaz)
  await ctx.route("**/__video.html", (r) => r.fulfill({ contentType: "text/html; charset=utf-8", body: `<!doctype html><style>
    @font-face{font-family:Nunito;font-weight:800;src:url(vendor/yazi/nunito-latin-800.woff2);unicode-range:U+0000-00FF,U+0131,U+2000-206F,U+2212}
    @font-face{font-family:Nunito;font-weight:800;src:url(vendor/yazi/nunito-latin-ext-800.woff2);unicode-range:U+0100-02BA,U+1E00-1E9F}
    html{overflow:hidden} body{margin:0;background:#3b2412;width:${CW}px;height:${CH}px;transform:scale(${W / CW});transform-origin:0 0} iframe{display:block;border:0;width:${CW}px;height:${CH - BAR}px}
    #vcap{height:${BAR}px;display:flex;align-items:center;justify-content:center;text-align:center;color:#fff6dc;font:800 27px/1.25 Nunito,Arial,sans-serif;padding:0 40px;box-sizing:border-box;background:linear-gradient(180deg,#4d3018,#32200f);border-top:4px solid #e0b06a}
    </style><iframe name="oyun" src="${URL}"></iframe><div id="vcap"></div><script>window.__cap=(t)=>{document.getElementById("vcap").textContent=t||""}</script>` }));
  await page.goto(URL.replace(/[^/]*$/, "__video.html")); await wait(1500);
  const r = new Rec(page, ad);
  // Ekranı kare kare al: her karenin zamanı bilinir, ses tam yerine oturur
  const cdp = await ctx.newCDPSession(page);
  const kareler = [];
  cdp.on("Page.screencastFrame", (f) => {
    const n = path.join(TMP, `k${String(kareler.length).padStart(5, "0")}.jpg`);
    fs.writeFileSync(n, Buffer.from(f.data, "base64"));
    kareler.push({ n, t: f.metadata.timestamp });
    cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 88, maxWidth: W, maxHeight: H });
  await fn(r, page);
  await wait(900);
  const son = Date.now() / 1000;
  await cdp.send("Page.stopScreencast");
  await browser.close();
  // Konuşma aralarındaki uzun beklemeleri hızlandır: görüntü akar ama sessizlik en çok ENCOK sn sürer
  const ENCOK = 1.1, t0 = kareler[0].t, bosluk = [];
  r.cues.forEach((c, i) => {
    const b = c.t + 0.12 + c.sure, s = i + 1 < r.cues.length ? r.cues[i + 1].t + 0.12 : son;
    if (s - b > ENCOK) bosluk.push([b, s, Math.max(ENCOK, (s - b) / 3)]);
  });
  const yeniT = (t) => { let x = t - t0; for (const [b, s, d] of bosluk) x -= Math.max(0, Math.min(t, s) - b) * (1 - d / (s - b)); return x; };
  const liste = kareler.map((k, i) => `file '${k.n}'\nduration ${(Math.max(0.0005, yeniT(i + 1 < kareler.length ? kareler[i + 1].t : son) - yeniT(k.t))).toFixed(4)}`);
  liste.push(`file '${kareler[kareler.length - 1].n}'`);
  fs.writeFileSync(path.join(TMP, "liste.txt"), liste.join("\n"));
  const hedef = path.join(OUT, ad + ".mp4");
  const girdi = r.cues.map((c) => `-i "${c.dosya}"`).join(" ");
  const gec = r.cues.map((c, i) => { const ms = Math.max(0, Math.round(yeniT(c.t + 0.12) * 1000)); return `[${i + 1}:a]adelay=${ms}:all=1[a${i}]`; }).join(";");
  const karis = r.cues.map((_, i) => `[a${i}]`).join("") + `amix=inputs=${r.cues.length}:normalize=0,highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=7,aresample=44100,apad[ses]`;
  execSync(`ffmpeg -y -loglevel error -f concat -safe 0 -i "${path.join(TMP, "liste.txt")}" ${girdi} -filter_complex "${gec};${karis}" ` +
    `-map 0:v -map "[ses]" -vf "scale=${W}:${H},fps=25" -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -c:a aac -b:a 96k -ac 1 -t ${yeniT(son).toFixed(2)} -movflags +faststart "${hedef}"`);
  execSync(`ffmpeg -y -loglevel error -ss 1 -i "${hedef}" -frames:v 1 -vf scale=1280:-2 -q:v 4 "${path.join(OUT, ad + ".jpg")}"`);
  console.log(ad, yeniT(son).toFixed(0) + " sn", kareler.length + " kare", (fs.statSync(hedef).size / 1e6).toFixed(2) + " MB", errs.length ? "HATA: " + errs.join(" | ") : "hatasız");
}

// Çoklu oyunda videonun hep aynı oyuncuyla başlaması için kura sabitlenir
async function baslat(r, p) {
  await r.f.evaluate(() => { window.__mr = Math.random; Math.random = () => 0.01; });
  await r.click("#btn-coklu-go", 60);
  await r.f.evaluate(() => { Math.random = window.__mr; });
  await wait(700);
}
const sec = (kap, ad) => `#${kap} .opt-btn:text-is("${ad}")`;

const SENARYOLAR = {
  async tek(r) {
    await r.soyle("bas");
    await r.soyle("menu", () => r.click("#btn-home-tekli", 300));
    await r.soyle("deneme", async () => { await wait(1200); await r.click(".deneme-btn", 400); });
    await r.soyle("madde");
    const n = await r.cellOf("N"), cu = await r.cellOf("Cu"), s = await r.cellOf("S"), fe = await r.cellOf("Fe");
    await r.soyle("nTest", () => r.tool("N", n, 200));
    await r.soyle("nIter");
    await r.soyle("nTas", () => r.stone("N", n, 300));
    await r.soyle("cuTest", () => r.tool("N", cu, 200));
    await r.soyle("cuYok", async () => { await wait(1300); await r.stone("Cu", cu, 300); });
    await r.soyle("sTest", () => r.tool("N", s, 200));
    await r.soyle("sCeker", async () => { await wait(1800); await r.tool("S", s, 100); });
    await r.soyle("sIter", async () => { await wait(1200); await r.stone("S", s, 300); });
    await r.soyle("feTest", () => r.tool("N", fe, 100));
    await r.soyle("feTest2", async () => { await wait(700); await r.tool("S", fe, 100); });
    await r.soyle("feSonuc", async () => { await wait(900); await r.stone("Fe", fe, 300); });
    await r.soyle("puan");
    await r.soyle("son");
  },
  async yz(r, p) {
    await r.soyle("bas");
    await r.soyle("menu", async () => { await r.click("#btn-home-coklu", 900); await r.click("#btn-mode-ai", 300); });
    await r.soyle("sec", async () => { await r.click(sec("opt-tools", "N–S"), 500); await baslat(r, p); });
    const n = await r.cellOf("N");
    await r.soyle("test", () => r.tool("N", n, 200));
    await r.soyle("tas", async () => { await wait(900); await r.stone("N", n, 0); });
    await r.soyle("izle", () => r.myTurn());
    await r.soyle("kilit");
    const dolu = await r.f.evaluate(() => [...game.flags.keys()]);
    const fe = await r.cellOf("Fe", dolu);
    await r.soyle("test2", () => r.tool("N", fe, 200));
    await r.soyle("pas", async () => { await wait(1600); await r.click("#action-panel button:has-text('Pas')", 200); });
    await r.soyle("zorunlu");
    await r.soyle("son");
  },
  async yzblof(r, p) {
    await r.soyle("bas");
    await r.click("#btn-home-coklu", 400); await r.click("#btn-mode-ai", 200);
    await r.soyle("sec", async () => { await r.click(sec("opt-bluff", "Açık"), 700); await baslat(r, p); });
    const fe = await r.cellOf("Fe");
    await r.soyle("test", () => r.tool("N", fe, 200));
    await r.soyle("gor");
    await r.soyle("karar", async () => { await wait(2200); await r.click("#action-panel button:text-is('🤥 Blöf yap')", 900); });
    await r.click("#action-panel button >> nth=0", 700);
    await r.soyle("itiraz");
    await r.soyle("pas", () => r.click("#action-panel button:has-text('Pas')", 200));
    for (let i = 0; i < 100 && !(await r.f.evaluate(() => game.phase === "challenge")); i++) { await r.closeModal(); await wait(200); }
    await r.soyle("inan");
    await r.soyle("kabul", async () => { await wait(2600); await r.click("#action-panel button:has-text('Doğru söylüyor')", 300); });
    await r.soyle("son");
  },
  async cok(r, p) {
    await r.soyle("bas");
    await r.soyle("menu", async () => { await r.click("#btn-home-coklu", 900); await r.click("#btn-mode-local", 300); });
    await r.soyle("sec", async () => { await r.click(sec("opt-players", "3"), 400); await r.click(sec("opt-tools", "N–S–Fe"), 500); await baslat(r, p); });
    await r.soyle("renk");
    const n = await r.cellOf("N"), s = await r.cellOf("S");
    await r.soyle("o1", () => r.tool("N", n, 200));
    await r.soyle("o1tas", () => r.stone("N", n, 900));
    await r.soyle("o2", () => r.tool("Fe", s, 200));
    await r.soyle("o2pas", () => r.click("#action-panel button:has-text('Pas')", 200));
    await r.soyle("son");
    await r.menuyeDon();
    await r.f.evaluate(() => { const b = document.getElementById("btn-coklu-modes"); if (b.offsetParent) b.click(); });
    if (!(await r.f.evaluate(() => document.getElementById("btn-online").offsetParent !== null))) await r.click("#btn-home-coklu", 500);
    await r.soyle("cevrim", async () => { await wait(1000); await r.click("#btn-online", 300); });
    await r.soyle("oda");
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
