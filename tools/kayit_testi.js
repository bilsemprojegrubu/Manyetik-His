// Kayıt tutarlılığı sınaması: oyunları rastgele kararlarla oynatır, bağımsız tuttuğu günlüğü indirilen
// veri dosyalarıyla karşılaştırır. Kullanım: python3 -m http.server 8123 + PLAYWRIGHT_PATH=... node tools/kayit_testi.js [kod sayısı]
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
(async () => {
  const b = await chromium.launch(), c = await b.newContext(), p = await c.newPage(), hata = [];
  p.on("pageerror", (e) => hata.push(String(e)));
  await p.route(/supabase\.co/, (r) => r.request().method() === "GET" ? r.fulfill({ status: 200, contentType: "application/json", body: "[]" }) : r.fulfill({ status: 201, body: "" }));
  await p.goto("http://localhost:8123/index.html"); await p.waitForTimeout(500);
  const KOD = Number(process.argv[2] || 10);
  const R = await p.evaluate(async (KOD) => {
    const beklenen = [], bekle = (ms) => new Promise((r) => setTimeout(r, ms)), rnd = (n) => Math.floor(Math.random() * n);
    const temizle = () => document.querySelectorAll("body > .modal-overlay:not(#modal-overlay)").forEach((x) => x.remove());
    let anim = animateTool; animateTool = () => Promise.resolve();
    for (let k = 0; k < KOD; k++) {
      const kod = "T" + String(10 + k), kd = "ABCD"[k % 4], fz = k % 2 ? "evet" : "hayır";
      Gecmis.oyuncuBilgiYaz(kod, { kademe: kd, fiziksel: fz });
      for (let sev = 1; sev <= 10; sev++) for (let pair = 0; pair < 3; pair++) {
        startGame(1, [kod], { sev, pair });
        const g = game, t = [], L = [], n = g.cellCount, konan = {};
        const sirali = [...Array(n).keys()].sort(() => Math.random() - 0.5);
        let degis = 0;
        for (const i of sirali) {
          const kac = rnd(4) ? 1 + rnd(2) : 0;
          for (const a of (rnd(2) ? g.tools : g.tools.slice().reverse()).slice(0, kac)) { await useTool(i, a); L.push(["T", i, a, react(a, g.board[i])]); await Promise.resolve(); await Promise.resolve(); }
          let s = ["N", "S", "Fe", "Cu"].filter((m) => g.stonesLeft(0, m) > 0);
          let m = s.includes(g.board[i]) && rnd(5) ? g.board[i] : s[rnd(s.length)];
          if (rnd(6) === 0 && L.length) { placeStone(i, m); if (game === g && !g.over) { L.push(["K", i, m]); pickUpStone(i); L.push(["A", i, m]); degis++; s = ["N", "S", "Fe", "Cu"].filter((x) => g.stonesLeft(0, x) > 0); m = s[rnd(s.length)]; } else { L.push(["K", i, m]); konan[i] = m; break; } }
          L.push(["K", i, m]); konan[i] = m; placeStone(i, m);
        }
        const d = Object.keys(konan).filter((i) => konan[i] === g.board[i]).length, T = L.filter((x) => x[0] === "T").length;
        beklenen.push({ kod, kd, fz, tabla: `${g.rows}x${g.cols}`, cift: g.tools.join("-"), dizi: g.board.slice(), dogru: d, yanlis: n - d, test: T, puan: d * 20 - (n - d) * 5 - T * 10 + (d === n ? 10 : 0), degis, L, over: g.over });
        temizle(); await bekle(2);
      }
    }
    // yarım kalan oyun
    startGame(1, ["T99"], { sev: 3, pair: 1 }); await useTool(0, "N"); startGame(1, ["T98"], { sev: 1, pair: 0 });
    animateTool = anim;
    return { beklenen, oyun: Gecmis.oyunlarCsv(), adim: Gecmis.adimlarCsv(), boyut: (localStorage.getItem("mh_gecmis") || "").length };
  }, KOD);
  const oku = (m) => { const [h, ...r] = m.replace(/^\ufeff/, "").trim().split("\r\n").map((x) => x.split(";")); return r.map((x) => Object.fromEntries(h.map((a, i) => [a, x[i]]))); };
  const O = oku(R.oyun), A = oku(R.adim), M = { N: "N", S: "S", Fe: "Fe", Cu: "Nötr" }, TP = { cekme: "çekme", itme: "itme", yok: "tepki yok" };
  let kotu = 0, adimSay = 0; const bitti = O.filter((o) => o.bitti === "evet"), grup = {};
  A.forEach((a) => (grup[a.oyun_no] = grup[a.oyun_no] || []).push(a));
  // aynı milisaniyede başlayan oyun olmasın
  if (new Set(bitti.map((o) => o.oyun_no)).size !== bitti.length) { kotu++; console.log("oyun_no yineleniyor"); }
  R.beklenen.forEach((e, i) => {
    const o = bitti[i], g = (o && grup[o.oyun_no]) || [], y = Number(e.tabla.split("x")[1]);
    const ayni = o && e.over && o.oyuncu_kodu === e.kod && o.kademe === e.kd && o.fiziksel_oyunu_once_oynadi === e.fz && o.tabla === e.tabla && o.arac_cifti === e.cift && +o.dogru === e.dogru && +o.yanlis === e.yanlis && +o.test === e.test && +o.puan === e.puan && +o.tas_degistirme === e.degis &&
      +o.hata_testsiz + +o.hata_yetersiz_test + +o.hata_yanlis_yorum === e.yanlis && o.dizilim === e.dizi.map((m) => M[m]).join(" ") && g.length === e.L.length &&
      e.L.every((l, k) => g[k].kare === "ABCD"[l[1] % y] + (Math.floor(l[1] / y) + 1) && g[k].islem === { T: "test", K: "taş koyma", A: "taş alma" }[l[0]] && (l[0] === "T" ? g[k].tepki === TP[l[3]] : g[k].arac_veya_tas === M[l[2]]) && g[k].karedeki_malzeme === M[e.dizi[l[1]]]);
    adimSay += e.L.length;
    if (!ayni) { kotu++; if (kotu < 4) console.log("UYUŞMAZ", i, JSON.stringify(o), JSON.stringify({ ...e, L: e.L.length, dizi: 0 }), g.length); }
  });
  console.log(`oyun ${R.beklenen.length}, adım ${adimSay}, uyuşmayan ${kotu}, yarım ${O.length - bitti.length}, depo ${(R.boyut / 1024).toFixed(0)} KB, sayfa hatası ${hata.length}`, hata.slice(0, 3));
  console.log(R.oyun.split("\r\n").slice(0, 3).join("\n")); console.log(R.adim.split("\r\n").slice(0, 4).join("\n"));
  await b.close(); process.exit(kotu || hata.length ? 1 : 0);
})();
