#!/usr/bin/env python3
"""Nasıl oynanır videolarının seslendirmesini üretir (tools/anlatim.json -> <çıktı>/<video>_<ad>.wav + sureler.json).

Ses modeli: Supertonic 3 (yapay ses, MIT kodlu paket). İndirme:
  https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2
Harf adları "ne" ve "se" uzun okunsun (nee, see) diye yalnızca o "e"ler uzatılır; yerlerini HIZA modeli bulur:
  .../releases/download/asr-models/sherpa-onnx-omnilingual-asr-1600-languages-300M-ctc-int8-2025-11-12.tar.bz2
Akış: metin 2-4 cümlelik öbekler hâlinde birkaç kez okutulur, en dengeli okuma seçilir; sonra her kelimenin hızı
beklenen süresine getirilir, duraklamalar eşitlenir (oku). Çok kısa cümleler (oyundaki sayılar, kareler) için: parca.
Kullanım:  pip install sherpa-onnx soundfile praat-parselmouth
  MODEL=<açılan klasör> HIZA=<açılan klasör> python3 tools/ses_uret.py <çıktı klasörü> [ses no 0-9]
"""
import difflib, json, os, re, sys
import numpy as np, parselmouth, soundfile as sf, sherpa_onnx as so
from parselmouth.praat import call

D = os.environ["MODEL"]
ANA = __name__ == "__main__"  # okuma_uret.py bu dosyadaki işlevleri kullanır
ses = int(sys.argv[2]) if ANA and len(sys.argv) > 2 else 7
HEDEF = float(sys.argv[3]) if ANA and len(sys.argv) > 3 else 6.3  # konuşma hızı: hece/sn, bütün cümlelerde aynı
ADAY = 5     # her cümle parçası için denenecek okuma sayısı; en dengelisi seçilir
YETER = 0.0  # puanı bundan iyi olan okuma bulununca aramayı bırak (0: bütün adayları dene)
ARA = 0.42   # cümleler arasındaki duraklama (sn)
tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(
    supertonic=so.OfflineTtsSupertonicModelConfig(
        duration_predictor=f"{D}/duration_predictor.int8.onnx", text_encoder=f"{D}/text_encoder.int8.onnx",
        vector_estimator=f"{D}/vector_estimator.int8.onnx", vocoder=f"{D}/vocoder.int8.onnx",
        tts_json=f"{D}/tts.json", unicode_indexer=f"{D}/unicode_indexer.bin", voice_style=f"{D}/voice.bin"),
    num_threads=1)))
H = os.environ["HIZA"]
hiza = so.OfflineRecognizer.from_omnilingual_asr_ctc(model=f"{H}/model.int8.onnx", tokens=f"{H}/tokens.txt", num_threads=1)
E_SURE = 0.22  # "ne" ve "se" sözcüklerinde e'nin toplam süresi (sn)
UNLU = "aeıioöuü"


def kucuk(t): return t.replace("İ", "i").replace("I", "ı").lower()


ONCU = None  # kısa cümlelerde model dili şaşırmasın diye önce bu Türkçe cümle dinletilir


def coz(x, sr):
    global ONCU
    if ONCU is None: ONCU = np.concatenate([uret("Bugün bütün arkadaşlarımızla birlikte oyun oynuyoruz.", 0.9)[0], np.zeros(int(sr * 0.4), dtype="float32")])
    st = hiza.create_stream(); st.accept_waveform(sr, np.concatenate([ONCU, x])); hiza.decode_stream(st)
    t0 = len(ONCU) / sr
    k = [(c if len(c) == 1 else "?", z - t0) for c, z in zip(st.result.tokens, st.result.timestamps) if z >= t0 - 0.05]
    while k and k[0][0] == " ": k.pop(0)
    return "".join(c for c, _ in k), [z for _, z in k] + [len(x) / sr]


def e_yerleri(a, b, z):
    """Metindeki ne/se sözcüklerinin "e" sesinin (baş, son) zamanları; bulunamazsa None"""
    es = {}
    for m in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(m.size): es[m.a + k] = m.b + k
    yer = []
    for m in re.finditer(r"\b[ns]e\b", a):
        k = es.get(m.end() - 1)
        if k is None: return None
        yer.append((z[k] - 0.01, max(z[k] + 0.045, z[k + 1] - 0.005)))
    return yer


def olc(b, z):
    """(hece/sn, cümle içi dengesizlik); virgül duraklamaları sayılmaz"""
    t = np.array([q for c, q in zip(b, z) if c in UNLU])
    d = np.diff(t); d = d[d < 0.36]
    if len(d) < 3: return None, 0.0
    p = np.array([d[i:i + 4].mean() for i in range(max(1, len(d) - 3))])
    return 1 / d.mean(), float(p.max() / p.min() - 1)


def esnet(x, sr, yer, oran):
    """Bütün cümleyi oran kadar, ne/se'nin e'sini E_SURE'ye kadar uzatır; ses perdesi değişmez"""
    if not yer and abs(oran - 1) < 0.01: return x
    man = call(parselmouth.Sound(x.astype("float64"), sr), "To Manipulation", 0.005, 70, 300)
    tier = call(man, "Extract duration tier")
    call(tier, "Add point", 0.0, oran)
    for b, s in yer:
        k = max(oran, E_SURE / (s - b))
        for t, v in ((b - 0.005, oran), (b, k), (s, k), (s + 0.005, oran)): call(tier, "Add point", t, v)
    call([man, tier], "Replace duration tier")
    return call(man, "Get resynthesis (overlap-add)").values[0].astype("float32")


def uret(metin, hiz):
    g = so.GenerationConfig(); g.sid = ses; g.speed = hiz; g.num_steps = 24; g.extra = {"lang": "tr"}
    a = tts.generate(metin, g)
    x = np.array(a.samples, dtype="float32")
    dolu = np.where(np.abs(x) > 0.01)[0]  # baştaki ve sondaki sessizliği kırp
    pay = int(a.sample_rate * 0.03)
    return x[max(0, dolu[0] - pay): dolu[-1] + pay * 2], a.sample_rate


def bol(metin):
    """Cümlelere böl; çok kısa olanlar (İtti!, Çekti.) tek başına iyi okunmaz, komşusuyla birleşir"""
    P = []
    for c in re.findall(r"[^.!?]+[.!?]+", metin):
        c = c.strip()
        if P and sum(h in UNLU for h in kucuk(P[-1])) < 4: P[-1] += " " + c
        else: P.append(c)
    if len(P) > 1 and sum(h in UNLU for h in kucuk(P[-1])) < 4: P[-2:] = [P[-2] + " " + P[-1]]
    return P


def parca(metin):
    """Tek cümleyi hedef hızda, içi en dengeli okumayla üretir"""
    a, hiz, eniyi, zayif = kucuk(metin), 0.9, None, None
    for n in range(ADAY * 3):
        x, sr = uret(metin, hiz)
        b, z = coz(x, sr)
        yer = e_yerleri(a, b, z)
        benzer = difflib.SequenceMatcher(None, re.sub(r"[^\w ]", "", a), b, autojunk=False).ratio()
        if yer is None: continue
        if benzer < 0.8:  # hizalayıcı kısa sayı cümlelerini kaçırabilir; "ne/se" yoksa en yakın okuma yedek tutulur
            if not yer and (zayif is None or benzer > zayif[0]): zayif = (benzer, x, sr)
            if n >= 6 and not re.search(r"\b[ns]e\b", a): break
            continue
        v, deng = olc(b, z)
        oran = 1.0
        if not v:  # kısa parçada hız, toplam süreden bulunur
            hece = sum(h in UNLU for h in a)
            kisa = (hece / HEDEF + 0.12) / (len(x) / sr - 0.09)
            oran = float(np.clip(kisa, 0.8, 1.3))
        else:
            oran = v / HEDEF
            hiz = float(np.clip(hiz / oran, 0.6, 1.25))  # sonraki okuma hedefe daha yakın olsun
        puan = 3 * abs(np.log(oran)) + deng + 2 * (1 - benzer)
        if eniyi is None or puan < eniyi[0]: eniyi = (puan, x, sr, yer, float(np.clip(oran, 0.85, 1.18)), v, deng)
        if n + 1 >= ADAY or eniyi[0] < YETER: break
    if eniyi is None and zayif:
        _, x, sr = zayif
        eniyi = (9, x, sr, [], float(np.clip((sum(h in UNLU for h in a) / HEDEF + 0.12) / (len(x) / sr - 0.09), 0.85, 1.18)), None, 0.0)
        print("  DİNLE:", metin, flush=True)
    if eniyi is None: sys.exit("okunamadı: " + metin)
    _, x, sr, yer, oran, v, deng = eniyi
    x = esnet(x, sr, yer, oran)
    x = x * (0.09 / np.sqrt((x[np.abs(x) > 0.01] ** 2).mean()))  # ses yüksekliği de eşit olsun
    print(f"  {metin}  {'' if v is None else f'{v:.1f} -> {v / oran:.1f} hece/sn, iç oran {1 + deng:.2f}'}", flush=True)
    return x, sr


# ---- dengeli okuma ----
OKUMA = (0.9, 0.95, 0.85, 0.92, 0.88, 0.97)  # her öbek için denenecek model hızları
E_KISA = 0.21                                # öbek içinde "ne/se"nin e'si (sn)
DURAK = {",": 0.20, ":": 0.26, ".": 0.44, "!": 0.44, "?": 0.46}  # noktalamadaki sessizlik (sn)
# kelimenin beklenen süresi: sabit + ünlü + uzun ünsüz + r/l + öteki ünsüz + öbek sonu payı (86 okumadan çıkarıldı)
KATSAYI = (0.053, 0.055, 0.085, 0.048, 0.052, 0.041)
HAFIF = {"bir": .75, "o": .8, "ilk": .8, "de": .85, "da": .85, "ya": .85, "ve": .9, "çok": .85, "bu": .9}


def beklenen(w, son):
    if w in ("ne", "se"): return 0.31
    u, f, k = (sum(c in g for c in w) for g in ("aeıioöuüâ", "sşçfzcj", "rl"))
    return float(np.dot(KATSAYI, (1, u, f, k, len(w) - u - f - k, son))) * HAFIF.get(w, 1)


def guc(x, sr):
    n = int(sr * .005); m = len(x) // n
    return np.convolve(np.sqrt((x[:m * n].reshape(m, n) ** 2).mean(1)), np.ones(3) / 3, "same")


def sessizlikler(x, sr):
    r = guc(x, sr); d = np.diff(np.r_[0, (r < np.percentile(r, 95) * .045).astype(int), 0])
    return [(a * .005, b * .005) for a, b in zip(np.where(d == 1)[0], np.where(d == -1)[0]) if b - a >= 10]


def incele(x, sr, m):
    """Kelimelerin yeri, gerçek ve beklenen süresi: (benzerlik, kelimeler, ne/se yerleri, sessizlikler); eksik okumada None"""
    a = kucuk(m); t, z = coz(x, sr); es = {}
    for q in difflib.SequenceMatcher(None, a, t, autojunk=False).get_matching_blocks():
        for k in range(q.size): es[q.a + k] = z[q.b + k]
    benzer = difflib.SequenceMatcher(None, re.sub(r"[^\w ]", "", a), t, autojunk=False).ratio()
    K = [(q.group(), es.get(q.start()), q.end()) for q in re.finditer(r"\w+", a)]
    S, son, L, yer = sessizlikler(x, sr), len(x) / sr - .05, [], e_yerleri(a, t, z)
    if yer is None: return None
    for j, (w, b, e) in enumerate(K):
        n = K[j + 1][1] if j + 1 < len(K) else son
        if b is None or n is None or n <= b + .03: return None
        nok = m[e:e + 1] if m[e:e + 1] in tuple(DURAK) else ""
        d = n - b - sum(max(0, min(q, n) - max(p, b)) for p, q in S)
        L.append({"w": w, "b": b, "n": n, "d": max(d, .03), "e": beklenen(w, bool(nok)), "nok": nok})
    return benzer, L, yer, S


def sapma(L):
    """Her kelimede log(gerçek / beklenen süre), komşularıyla yumuşatılmış; 0 = tam hızında"""
    y = np.zeros(len(L))
    for j, l in enumerate(L):
        if l["w"] in ("ne", "se"): continue
        I = [(j, 2)] + [(k, 1) for k in (j - 1, j + 1) if 0 <= k < len(L) and L[k]["w"] not in ("ne", "se") and not L[min(j, k)]["nok"]]
        y[j] = np.log(sum(L[i]["d"] * w for i, w in I) / sum(L[i]["e"] * w for i, w in I))
    return y


def kirp(x, sr):
    r = guc(x, sr); q = np.where(r > np.percentile(r, 95) * .03)[0]; n = int(sr * .005)
    a = max(0, q[0] * n - int(.015 * sr)); y = x[a:min(len(x), (q[-1] + 1) * n + int(.035 * sr))].copy()
    f = int(.008 * sr); y[:f] *= np.linspace(0, 1, f); f = int(.02 * sr); y[-f:] *= np.linspace(1, 0, f)
    return y, a / sr


def dengele(x, sr, bilgi):
    """Okumayı noktalamadan böler, kelime hızlarını eşitler -> [(noktalama, ses)]"""
    _, L, yer, S = bilgi
    f, rm, sinir = np.clip(np.exp(-.92 * sapma(L)), .72, 1.42), guc(x, sr), [0.0]
    for l in L[:-1]:
        if not l["nok"]: continue
        s = [(p, q) for p, q in S if p < l["n"] + .05 and q > l["n"] - .6 and q > l["b"] + .1]
        if s: p, q = max(s, key=lambda t: t[1] - t[0]); sinir.append((p + q) / 2)
        else:
            c = int(l["n"] / .005)
            sinir.append(min(range(max(0, c - 14), min(len(rm), c + 3)), key=lambda i: rm[i]) * .005)
    sinir.append(len(x) / sr)
    out, j = [], 0
    for t0, t1 in zip(sinir, sinir[1:]):
        J = []
        while j < len(L):
            J.append(j); j += 1
            if L[j - 1]["nok"]: break
        y, ofs = kirp(x[int(t0 * sr):int(t1 * sr)], sr); ofs += t0; boy = len(y) / sr
        g = np.ones(int(boy / .005) + 1); no = lambda t: max(0, int((t - ofs) / .005))
        for i in J: g[0 if i == J[0] else no(L[i]["b"]): len(g) if i == J[-1] else no(L[i]["n"])] = f[i]
        g = np.convolve(np.pad(g, 6, "edge"), np.ones(9) / 9, "same")[6:-6]  # kelimeden kelimeye yumuşak geçiş
        for b, s in yer:
            if b >= ofs and s <= ofs + boy + .02: g[no(b):no(s)] = np.clip(E_KISA / (s - b), 1, 2.6)
        for p, q in S:  # öbek içinde takılma varsa kısalt
            if p > ofs + .05 and q < ofs + boy - .05 and q - p > .09: g[no(p):no(q)] = .08 / (q - p)
        man = call(parselmouth.Sound(y.astype("float64"), sr), "To Manipulation", .005, 70, 320)
        tier = call(man, "Extract duration tier")
        for i, v in enumerate(g): call(tier, "Add point", i * .005 + .0025, float(v))
        call([man, tier], "Replace duration tier")
        y, _ = kirp(call(man, "Get resynthesis (overlap-add)").values[0].astype("float32"), sr)
        out.append((L[J[-1]]["nok"] or ".", y * (.09 / np.sqrt((y[np.abs(y) > .01] ** 2).mean()))))
    return out


def oku(metin, okuma=len(OKUMA)):
    """Metnin en dengeli okuması -> ([(noktalama, ses)], sr)"""
    A = []
    for k in range(3 * len(OKUMA)):
        x, sr = uret(metin, OKUMA[k % len(OKUMA)]); b = incele(x, sr, metin)
        if b and b[0] > .93:
            y = sapma(b[1]); A.append((y.std() + .3 * np.abs(y).max() + .5 * abs(y.mean()) + 3 * (1 - b[0]), k, x, b))
        if k + 1 >= okuma and A: break
    if not A:  # bir sözcük hiç çözülemediyse cümle cümle dene, o da olmazsa kısa cümle yöntemiyle oku
        c = [t.strip() for t in re.findall(r"[^.!?]+[.!?]+", metin)]
        if len(c) == 1: x, sr = parca(metin); return [(metin[-1], x)], sr
        return sum((oku(t, okuma)[0] for t in c), []), sr
    p, _, x, b = min(A, key=lambda t: t[:2])
    P = dengele(x, sr, b); s = incele(birlestir(P, sr), sr, metin)
    print(f"  {metin[:60]}…  benzer {b[0]:.2f}, sapma {sapma(b[1]).std():.2f} -> {'?' if not s else format(sapma(s[1]).std(), '.2f')}", flush=True)
    return P, sr


def birlestir(P, sr):
    y = []
    for n, x in P: y += [x, np.zeros(int(sr * DURAK[n]), dtype="float32")]
    return np.concatenate(y[:-1])


def noktalama_sayisi(t): return len(re.findall(r"\w[" + re.escape("".join(DURAK)) + "]", t))


E_VIDEO = 0.33  # videolarda "nee", "see": e'nin son süresi (sn)


def uzat(x, sr, metin):
    """Bitmiş cümlede her "ne/se" sözcüğünün e'sini E_VIDEO'ya getirir; e, sonraki harfin başlangıcına kadar sürer"""
    a = kucuk(metin); W = list(re.finditer(r"\b[ns]e\b", a))
    if not W: return x
    b, z = coz(x, sr); es = {}
    for m in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(m.size): es[m.a + k] = m.b + k
    yer = []
    for m in W:
        k = es.get(m.end() - 1)
        if k is None: print("  DİNLE (e bulunamadı):", metin, flush=True); continue
        j = k + 1
        while j < len(b) and b[j] == " ": j += 1
        p, q = z[k] - 0.01, max(z[k] + 0.06, z[j] - 0.005)
        if q - p < E_VIDEO: yer.append((p, q))
    if not yer: return x
    man = call(parselmouth.Sound(x.astype("float64"), sr), "To Manipulation", 0.005, 70, 320)
    tier = call(man, "Extract duration tier")
    call(tier, "Add point", 0.0, 1.0)
    for p, q in yer:
        k = min(E_VIDEO / (q - p), 3.5)
        for t, v in ((p - 0.005, 1.0), (p, k), (q, k), (q + 0.005, 1.0)): call(tier, "Add point", float(t), float(v))
    call([man, tier], "Replace duration tier")
    return call(man, "Get resynthesis (overlap-add)").values[0].astype("float32")


def videolar():
    cikti = sys.argv[1]
    os.makedirs(cikti, exist_ok=True)
    yalniz, sureler = os.environ.get("YALNIZ", "").split(), {}
    yol = f"{cikti}/sureler.json"
    if yalniz and os.path.exists(yol): sureler = json.load(open(yol))
    for video, satirlar in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "anlatim.json"))).items():
        if yalniz and video not in yalniz: continue
        G = [[]]
        for s in satirlar:  # satırları birlikte okunacak öbeklere topla
            if G[-1] and sum(len(q[-1]) for q in G[-1]) + len(s[-1]) > 190: G.append([])
            G[-1].append(s)
        for g in G:
            P, sr = oku(" ".join(s[-1] for s in g))
            for s in g:
                n = noktalama_sayisi(s[-1]); x = uzat(birlestir(P[:n], sr), sr, s[-1]); P = P[n:]
                sf.write(f"{cikti}/{video}_{s[0]}.wav", np.clip(x, -0.99, 0.99), sr)
                sureler[f"{video}_{s[0]}"] = round(len(x) / sr, 2)
            assert not P
    json.dump(sureler, open(yol, "w"))
    print(len(sureler), "cümle,", round(sum(sureler.values())), "sn")


if ANA: videolar()
