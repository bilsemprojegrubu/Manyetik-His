#!/usr/bin/env python3
"""Nasıl oynanır videolarının seslendirmesini üretir (tools/anlatim.json -> <çıktı>/<video>_<ad>.wav + sureler.json).

Ses modeli: Supertonic 3 (yapay ses, MIT kodlu paket). İndirme:
  https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2
Harf adları "ne" ve "se" uzun okunsun (nee, see) diye yalnızca o "e"ler uzatılır; yerlerini HIZA modeli bulur:
  .../releases/download/asr-models/sherpa-onnx-omnilingual-asr-1600-languages-300M-ctc-int8-2025-11-12.tar.bz2
Kullanım:  pip install sherpa-onnx soundfile praat-parselmouth
  MODEL=<açılan klasör> HIZA=<açılan klasör> python3 tools/ses_uret.py <çıktı klasörü> [ses no 0-9] [hece/sn]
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


def videolar():
    cikti = sys.argv[1]
    os.makedirs(cikti, exist_ok=True)
    yalniz = os.environ.get("YALNIZ", "").split()
    yol = f"{cikti}/sureler.json"
    sureler = json.load(open(yol)) if yalniz and os.path.exists(yol) else {}
    for video, satirlar in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "anlatim.json"))).items():
        if yalniz and video not in yalniz: continue
        for s in satirlar:
            if os.environ.get("DEVAM") and os.path.exists(f"{cikti}/{video}_{s[0]}.wav"):  # yarıda kalan üretimi sürdür
                x, sr = sf.read(f"{cikti}/{video}_{s[0]}.wav"); sureler[f"{video}_{s[0]}"] = round(len(x) / sr, 2); continue
            P = []
            for c in bol(s[-1]):
                x, sr = parca(c)
                P += [x, np.zeros(int(sr * ARA), dtype="float32")]
            x = np.concatenate(P[:-1])
            sf.write(f"{cikti}/{video}_{s[0]}.wav", np.clip(x, -0.99, 0.99), sr)
            sureler[f"{video}_{s[0]}"] = round(len(x) / sr, 2)
    json.dump(sureler, open(yol, "w"))
    print(len(sureler), "cümle,", round(sum(sureler.values())), "sn")


if ANA: videolar()
