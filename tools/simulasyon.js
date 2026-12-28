// Strateji simülasyonu: tahtayı oyunun kendi newBoard() işlevi dizer, tepkileri oyunun react() işlevi verir.
// Kullanım: (depo klasöründe) python3 -m http.server 8123  +  PLAYWRIGHT_PATH=... node tools/simulasyon.js [dizilim sayısı]
// A: 1. araçla bütün kareler, çekenlere 2. araç. B: Demir aracıyla bütün kareler, sonra N ile bütün kareler.
// C: karelere sırayla bakar; kalan madde sayılarını bilir ve sonucu kesinleşen testi yapmaz.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.goto("http://localhost:8123/index.html");
  const R = await p.evaluate((N) => {
    const out = [];
    for (const [ad, satir, sutun] of [["2x2", 2, 2], ["2x4", 2, 4], ["3x4", 3, 4], ["4x4", 4, 4]]) {
      for (const [a1, a2] of [["N", "S"], ["N", "Fe"], ["S", "Fe"], ["B", ""]]) {
        for (const str of a1 === "B" ? ["B"] : ["A", "C"]) {
          let top = 0, enAz = 1e9, enCok = 0, yanlis = 0;
          for (let i = 0; i < N; i++) {
            const t = newBoard(compositionForCells(satir * sutun)), kalan = {};
            t.forEach((m) => { kalan[m] = (kalan[m] || 0) + 1; });
            let n = 0;
            const dene = (arac, m) => { n++; return react(arac, m); };
            const uyan = (l, arac, r) => l.filter((m) => react(arac, m) === r);
            for (const m of t) {
              let l = str === "C" ? Object.keys(kalan).filter((k) => kalan[k] > 0) : ["N", "S", "Fe", "Cu"];
              if (str === "B") { l = uyan(l, "Fe", dene("Fe", m)); l = uyan(l, "N", dene("N", m)); }
              else for (const arac of [a1, a2]) {
                // C: kalan seçenekleri ayırmayan aracı kullanmaz. A: 1. aracı her karede kullanır.
                const ayirir = new Set(l.map((k) => react(arac, k))).size > 1;
                if (l.length > 1 && (ayirir || str === "A")) l = uyan(l, arac, dene(arac, m));
              }
              if (l.length !== 1 || l[0] !== m) yanlis++;
              kalan[m]--;
            }
            top += n; enAz = Math.min(enAz, n); enCok = Math.max(enCok, n);
          }
          out.push([ad, str, str === "B" ? "Fe-N" : `${a1}-${a2}`, (top / N).toFixed(2), enAz, enCok, yanlis]);
        }
      }
    }
    return out;
  }, Number(process.argv[2] || 20000));
  console.log("tabla strateji çift ort en-az en-çok yanlış");
  R.forEach((r) => console.log(r.join("  ")));
  await b.close();
})();
