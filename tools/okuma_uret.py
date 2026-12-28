#!/usr/bin/env python3
"""Oyun içi sesli okumanın kayıtlarını üretir: sesler/<ad>.mp3 (videolardaki ses ve hızla).

Kullanım:  MODEL=... HIZA=... python3 tools/okuma_uret.py [parça no] [parça sayısı]
Var olan dosyalar atlanır; bir metin değişince o .mp3 dosyasını silip yeniden çalıştırın.
Oyun hangi kaydı ne zaman çalacağını konus.js içinde seçer.
"""
import os, re, subprocess, sys, tempfile

BIR = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"]
ON = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"]


def sayi(n):
    if n == 0: return "sıfır"
    y, k = divmod(n, 100)
    return " ".join(x for x in ["" if y == 0 else "yüz" if y == 1 else BIR[y] + " yüz", ON[k // 10], BIR[k % 10]] if x)


def bas(t): return {"i": "İ", "ı": "I"}.get(t[0], t[0].upper()) + t[1:]


M = {}
# kareler: masa ve çoklu 4 sütun × 10 satır, çevrimiçi 8×8'e kadar
for h, ad in zip("ABCDEFGH", ["A", "Be", "Ce", "De", "E", "Fe", "Ge", "He"]):
    for n in range(1, 11 if h in "ABCD" else 9): M[f"h_{h}{n}"] = f"{ad} {sayi(n)} karesi."
ARAC = {"N": "Ne aracı", "S": "Se aracı", "Fe": "Demir aracı"}
TAS = {"N": "Ne", "S": "Se", "Fe": "Demir", "Cu": "Bakır alüminyum"}
TEPKI = {"cekme": "çekti", "itme": "itti", "yok": "tepki vermedi"}
for a, ad in ARAC.items():
    M[f"seca_{a}"] = f"{ad} seçildi. Şimdi bir kareye dokun."
    for t, y in TEPKI.items(): M[f"t_{a}_{t}"] = f"{ad} {y}."
for s, ad in TAS.items():
    M[f"tas_{s}"] = f"{ad} taşı kondu."
    M[f"al_{s}"] = f"{ad} taşı geri alındı. Başka bir kareye bırakabilirsin."
    M[f"bit_{s}"] = f"{ad} taşların bitti. Bir taşı geri almak için karesine dokun."
    M[f"sect_{s}"] = f"{ad} taşı seçildi. Şimdi bir kareye dokun."
M["gercek_cekme"], M["gercek_itme"], M["gercek_yok"] = "Gerçekte araç çekti.", "Gerçekte araç itti.", "Gerçekte tepki yoktu."

# oyuncular: yazılan adlar kaydedilemez, sırasıyla "Oyuncu bir" diye okunur
KISI = {str(n): (f"Oyuncu {sayi(n)}", None) for n in range(1, 9)}
KISI["yz"] = ("Yapay zekâ", None)
SIRA = {"1": "birde", "2": "ikide", "3": "üçte", "4": "dörtte", "5": "beşte", "6": "altıda", "7": "yedide", "8": "sekizde"}
for k, (ad, _) in KISI.items():
    M[f"sira_{k}"] = "Sıra yapay zekâda." if k == "yz" else f"Sıra oyuncu {SIRA[k]}."
    M[f"ad_{k}"] = f"{ad}."
    M[f"basla_{k}"] = f"Kura çekildi. İlk {ad if k == 'yz' else 'o' + ad[1:]} başlıyor.".replace("Yapay", "yapay")
    M[f"acik_{k}"] = f"{ad} tepkiyi açıkladı."
    M[f"itir_{k}"] = f"{ad} itiraz etti."
    M[f"itiryok_{k}"] = f"{ad} itiraz etmedi."
    M[f"kazan_{k}"] = f"{ad} kazandı."
    M[f"pas_{k}"] = f"{ad} pas geçti."
M.update({"sira_sen": "Sıra sende.", "ad_sen": "Sen.", "basla_sen": "Kura çekildi. İlk sen başlıyorsun.", "acik_sen": "Tepkiyi açıkladın.",
          "itir_sen": "İtiraz ettin.", "itiryok_sen": "İtiraz etmedin.", "kazan_sen": "Tebrikler, sen kazandın!", "pas_sen": "Pas geçtin."})

for n in range(0, 811, 5): M[f"p_{n}"] = f"{bas(sayi(n))} puan."
for n in range(0, 41): M[f"d_{n}"] = f"{bas(sayi(n))} doğru."; M[f"y_{n}"] = f"{bas(sayi(n))} yanlış."
M["eksi"], M["puanin"], M["berabere"], M["hepsi"] = "Eksi.", "Puanın şöyle.", "Oyun berabere bitti.", "Hepsi doğru, tebrikler!"
M["eksi10"], M["bitti"] = "On puan düştü.", "Oyun bitti."
M["ayrinti"] = "Ayrıntılar ekranda yazıyor."
M["yakalandi"] = "Bu bir blöftü! İtiraz eden on puan kazandı, blöf yapan on puan kaybetti."
M["haksiz"] = "Ama söylenen tepki doğruydu. İtiraz eden on puan kaybetti."
M["bekle_acik"] = "Test yapıldı. Açıklaması bekleniyor."
M["gecildi"] = "Oyuncunun sırası geçildi."
M["basladi"] = "Oyun başladı."

# sabit uyarılar
M.update({
    "u_bitti": "Oyun bitti.", "u_bekle": "Bir saniye bekle.", "u_sira": "Şimdi sıra sende değil.", "u_yz": "Sıra yapay zekâda, biraz bekle.",
    "u_itiraz": "Önce itiraz et ya da kabul et.", "u_acikla": "Önce testin sonucunu açıkla.",
    "u_kilitli": "Bu kare kilitli.", "u_sec": "Önce bir test aracı ya da işaret taşı seç.",
    "u_zorunlu": "Zorunlu tespit turunda test yapılmaz. Bir taş koymalısın.", "u_testkilit": "Bu kare kilitli, test gerekmez.",
    "u_testyapildi": "Bu turda zaten test yaptın. Taş koy ya da turu bitir.", "u_suruyor": "Bu karede test sürüyor, biraz bekle.",
    "u_tasvar": "Bu turda zaten taş koydun.", "u_taskilit": "Bu kare kilitli, taş konamaz.", "u_ayni": "Bu karede zaten bu taş var.",
    "zorunlu": "Zorunlu tespit turu başladı. Herkes üst üste iki tur pas geçti. Şimdi herkes sırayla bir taş koymak zorunda, test yapılmaz.",
    "a_otomatik": "Otomatik okuma açık.", "a_dugme": "Okuma düğmesi açık.",
    "a_dene": "Sıra oyuncu ikide. A bir karesi. Demir taşı kondu.",
})

# kutlamalar (kutla.js çalar)
for n in range(1, 10): M[f"kut_s{n}"] = f"Tebrikler! {['Birinci', 'İkinci', 'Üçüncü', 'Dördüncü', 'Beşinci', 'Altıncı', 'Yedinci', 'Sekizinci', 'Dokuzuncu'][n - 1]} seviyeyi tamamladın."
M.update({"kut_rekor": "Tebrikler! Yeni rekor kırdın!", "kut_kisisel": "Tebrikler! Kendi rekorunu kırdın!", "kut_tebrik": "Tebrikler!", "kut_kazandin": "Tebrikler, oyunu kazandın!",
          "kut_sonra": "Bir dahaki sefere!", "kut_usta": "Tebrikler! On seviyenin hepsini tamamladın. Artık sen kutupların ustasısın!"})

TABLO = "Ne aracı ne kutbunu iter, se kutbunu ve demiri çeker. Se aracı se kutbunu iter, ne kutbunu ve demiri çeker. Demir aracı iki kutbu da çeker, demire tepki vermez. Nötür kare hiçbir araca tepki vermez."
KESIN = "İterse kesindir: kare, aracın kutbudur. Çekerse ikinci aracı dene."
# ekranlar ("Oku" düğmesi)
M.update({
    "e_ana": "Kutupların Savaşı. Tekli oyun ya da çoklu oyun seç.",
    "e_tekli": "Tekli oyun. Kodunu yaz ve oyuna başla. Kodun yoksa kod ver düğmesine bas. İlk kez oynuyorsan deneme oyununu seç. Nasıl oynanır, bilgi kartları, ayarlar, geçmiş ve skor tablosu da bu ekrandadır.",
    "e_coklu": "Çoklu oyun. Yapay zekâya karşı, aynı cihazda ya da internetten arkadaşlarınla oynayabilirsin.",
    "e_secim": "Oyun ayarları. Tahtayı ve araçları seç, istersen blöf modunu aç, sonra oyunu başlat.",
    "e_kartlar": "Bilgi kartları. Okumak istediğin karta dokun.",
    "e_ayarlar": "Ayarlar. Taş renklerini, test animasyonunu ve sesli okumayı buradan değiştirebilirsin.",
    "y_tek": f"Tekli oyun. Tahtanın altında dört madde saklı: ne kutbu, se kutbu, demir ve nötür. Hangisi nerede, bul. Bir test aracını kareye sürükle. Tepkiye bak: itti mi, çekti mi, tepki yok mu? Emin değilsen aynı kareyi ikinci araçla dene. Emin olunca işaret taşını kareye koy. Bütün kareler dolunca oyun biter. {TABLO} {KESIN} Doğru taş yirmi puan kazandırır. Yanlış taş beş, her test on puan götürür. Hepsi doğruysa on puan daha alırsın. İlk kez oynuyorsan deneme oyunuyla başla.",
    "y_yz": f"Yapay zekâya karşı oyun. Sırayla oynarsınız, puanı yüksek olan kazanır. Tahtayı ve araçları seç, oyunu başlat. Sıran gelince bir kareyi test et. Eminsen taşını koy, değilsen pas geç. Rakibinin testlerini de izle, sana ipucu verir. {TABLO} {KESIN} Doğru taş on puan kazandırır, yanlış taş on puan götürür. İlk konan taş kareyi kilitler. Herkes üst üste iki tur pas geçerse artık test yapılmaz, sırayla taş konur.",
    "y_yzblof": "Blöf modu. Tepkiyi yalnızca testi yapan görür. Rakibine doğruyu da söyleyebilir, blöf de yapabilir. Blöf modunu açık yap ve oyunu başlat. Bir kareyi test et. Doğruyu söyle ya da blöf yap. Rakibin tepki söyleyince karar ver: inan ya da itiraz et. Blöfü yakalayan on puan kazanır, yakalanan on puan kaybeder. Haksız itiraz eden de on puan kaybeder. Karelerde yazan tepkiler blöf olabilir.",
    "y_cok": f"Arkadaşlarla oyun. Aynı cihazda altı, internetten sekiz kişiye kadar oynayabilirsiniz. Kişi sayısını, tahtayı ve araçları ayarla. Sırası gelen bir kareyi test eder. Emin olan kendi renginden bir taş koyar, olmayan pas geçer. Kareler dolunca puanı en yüksek olan kazanır. {TABLO} {KESIN} Doğru taş on puan kazandırır, yanlış taş on puan götürür. Uzaktaysanız arkadaşlarla oyna düğmesini seç. Hesap aç, onay bekle, oda kur ve kodu arkadaşına gönder.",
    "kurallar": f"Kuralların özeti. Tahtanın altında dört madde saklı: ne kutbu, se kutbu, demir ve nötür. Her birinden eşit sayıda var. Hangisi nerede, bul. {TABLO} İtme kesin bilgidir. Çekme tek başına yetmez, ikinci aracı dene. Tekli oyunda on seviye, her seviyede üç oyun var. Doğru taş yirmi puan kazandırır. Yanlış taş beş, her test on puan götürür. Hepsi doğruysa on puan daha alırsın. Puanlar eşitse süresi kısa olan önde olur. Çoklu oyunda sıran gelince bir kareyi test et. Emin olduğun kareye taş koy ya da pas geç. İlk konan taş kareyi kilitler. Doğru taş on puan kazandırır, yanlış taş on puan götürür. Herkes üst üste iki tur pas geçerse artık test yapılmaz, sırayla taş konur. Puanı en yüksek olan kazanır. Eşitse oyun berabere biter. Blöf modunda tepkiyi yalnızca testi yapan görür. Doğruyu söyler ya da blöf yapar. Sıradaki oyuncu itiraz edebilir. Blöfü yakalarsa on puan alır, blöf yapan on puan kaybeder. Haksız itiraz on puan götürür.",
    "k0_on": f"Nasıl oynanır? Tahtanın karelerinde dört çeşit gizli madde vardır: ne kutbu, se kutbu, demir ve nötür. Nötür madde bakır ya da alüminyumdur. Her oyunda maddeler yeniden karıştırılır ve oyun bitene kadar gizli kalır. {TABLO} Oyun üç adımdır. Önce test et: aracı kareye bırak, tepkiye bak. Sonra çıkarım yap: gerekirse ikinci aracı dene. En son işaretle: emin olduğun kareye taşını koy. İtme kesin bilgidir. Ne ya da se aracı tepki vermiyorsa kare nötürdür. Demir aracı çekiyorsa kare mıknatıstır. Ne ya da se aracı çekiyorsa kare zıt kutup ya da demirdir, ikinci araçla ayır.",
    "k0_arka": "Oyun grupları ve puanlama. Tekli oyunda on seviye var, her seviyede üç oyun oynanır. Doğru taş yirmi puan kazandırır, yanlış taş beş puan götürür. Her test on puan götürür, taş koymak puan düşürmez. Hepsi doğruysa on puan daha alırsın. Puan eşitse süresi kısa olan önde olur. Çoklu oyunda sırası gelen bir kareyi test eder. Emin olan kendi taşını koyar, olmayan pas geçer. İlk taş kareyi kilitler. Doğru taş on puan kazandırır, yanlış taş on puan götürür. Herkes üst üste iki tur pas geçerse artık test yapılmaz, sırayla taş konur. Blöf modunda tepkiyi yalnızca testi yapan görür, rakibi itiraz edebilir. Kareler dolunca maddeler görünür, puanlar hesaplanır. Bakır alüminyum taşı, kare bakır da olsa alüminyum da olsa doğrudur.",
    "k1_on": "Mıknatıslar. Oyundaki rolü: gizli ne ve se kutbu kareleri, ne ve se araçları. Ne aracı ne karesini iter, araç oturmaz. Ne aracı se karesini çeker, araç kareye çekilir. Se aracı için tersi geçerlidir. Demir aracı iki kutbu da çeker. İtme kesin bilgidir. Görüldüğü an kutup belli olur ve işaret taşı konur. Ne aracı çekiyorsa kare se kutbu ya da demirdir. Demir aracı bunları ayırt eder: se kutbunu çeker, demire tepki vermez.",
    "k1_arka": "Mıknatıslar, fizik bilgisi. Mıknatıs çevresinde manyetik alan oluşturur. Zıt kutuplar çeker, aynı kutuplar iter. Tek bir kutup tek başına bulunamaz. Mıknatıs ne kadar küçük parçalara bölünürse bölünsün, her parçanın bir yanı kuzey, öbür yanı güney kutbu olur. Doğal mıknatıslar manyetit, maghemit ve pirotittir. Yapay mıknatıslar neodim, alniko, ferrit ve samaryum kobalttır. Elektromıknatıslar bobinde, vinçte ve rölede kullanılır. Güvenlik: güçlü neodim mıknatıslar yutulmamalı, parmak sıkışmasına dikkat edilmelidir.",
    "k2_on": "Ferromanyetik maddeler. Oyundaki rolü: gizli demir kareleri ve demir aracı. Ne ve se aracı demiri güçlü çeker. Demir aracı demire tepki vermez. Ne ya da se aracının çektiği, ama demir aracının çekmediği kare kesinlikle demirdir. Demir işaret taşını koy.",
    "k2_arka": "Ferromanyetik maddeler, fizik bilgisi. Mıknatısın her iki kutbu da demiri çeker. Bu yüzden ne ya da se aracının çekmesi kareyi mıknatıs yapmaz, kare demir de olabilir. Kesin kanıt itmedir. İleri bilgi: ferromanyetik maddeler alanla aynı yönde çok güçlü mıknatıslanır. Bağıl geçirgenlikleri birden çok büyüktür. Sert çelik ve kobalt gibileri alan kalksa da mıknatıslığını korur, yumuşak demir korumaz. Örnekler: demir, nikel, kobalt ve sert çelik. Dikkat: paslanmaz çeliklerin çoğu mıknatıslanmaz.",
    "k3_on": "Diyamanyetik maddeler. Nötür madde bakırdır. Nötür kareler bakır ya da alüminyumdur. Oyunda ikisi aynı davranır ve aynı taşla işaretlenir. Bakır diyamanyetiktir. Ne, se ve demir araçlarının hiçbiri tepki vermez. Ne ya da se aracıyla tepki yoksa kare nötürdür. Demir aracıyla da tepki yoksa bu doğrulanır. Demirden farkı şudur: demiri ne ve se araçları çeker.",
    "k3_arka": "Diyamanyetik maddeler, fizik bilgisi. Bakır, altın ve su mıknatısa yapışmaz, mıknatıs onları çok hafifçe iter. İleri bilgi: diyamanyetik maddeler alanla zıt yönde zayıfça mıknatıslanır. Bağıl geçirgenlikleri birden küçüktür. Bu kuvvet oyunda hissedilmez. Durağan testte tepki yoktur, hareket halinde bakır mıknatısı yavaşlatır. Düşün: bakır mıknatısı iter, ama neden hissetmedik? Örnekler: bakır, gümüş, altın, su, elmas, karbon ve kurşun.",
    "k4_on": "Paramanyetik maddeler. Nötür madde alüminyumdur. Nötür kareler bakır ya da alüminyumdur. Alüminyum paramanyetiktir, oyunda bakırla aynı davranır ve aynı taşla işaretlenir. Ne, se ve demir araçlarının hiçbiri tepki vermez. Çekim çok zayıf olduğu için alüminyum nötür kabul edilir. Bakırdan ayırt edilemez.",
    "k4_arka": "Paramanyetik maddeler, fizik bilgisi. Alüminyum mıknatısa yapışmaz, mıknatıs onu çok hafifçe çeker. İleri bilgi: paramanyetik maddeler alanla aynı yönde zayıfça mıknatıslanır. Bağıl geçirgenlikleri birden biraz büyüktür. Alan kalkınca mıknatıslıklarını hemen kaybederler. Düşün: alüminyum çekilir, ama neden hissetmedik? Örnekler: alüminyum, magnezyum, titanyum, platin ve hava.",
    "k5_on": "Deney köşesi. Sıfır tepki gerçekten sıfır mı? Malzemeler: bakır veya alüminyum boru, plastik boru, borudan rahat geçen neodim mıknatıs, yastık ve kronometre. Bu deney oyunun dışındadır. Mıknatısı plastik boruya bırak, süreyi ölç. Aynı mıknatısı metal boruya bırak, süreyi ölç. İki süreyi karşılaştır. Güvenlik: bu deneyi öğretmen yapar, öğrenci mıknatısı eline almaz. Neodim mıknatıs çok güçlüdür, yutulması çok tehlikelidir. Önce plastik boruyla deneyin, mıknatıs sıkışabilir. Kalp pili gibi tıbbi cihazı olanlar uzak durmalıdır.",
    "k5_arka": "Deney köşesi, açıklama. Mıknatıs metal boruda belirgin biçimde yavaş düşer. Metal, hareket eden mıknatısa direnç gösterir. Durağan durumda bu direnç yoktur, bu yüzden oyunda tepki yoktur. İleri bilgi: hareket, iletken boruda girdap akımları oluşturur. Bu akımların alanı hareketi engeller. Buna Lenz yasası denir. Bu etki diyamanyetizma ya da paramanyetizma değil, iletkenlikten kaynaklanır.",
    "k6_on": "Kapanış soruları. Önce cevapla, sonra arka yüze bak. Birinci soru. Ne aracı bir kareyi itiyor, kare nedir? İkinci soru. Ne aracı çekiyor, demir aracı tepki vermiyor, kare nedir? Üçüncü soru. Ne aracı çekiyor, se aracı itiyor, kare nedir? Dördüncü soru. Demir aracı bir kareyi çekiyor, kare demir olabilir mi? Beşinci soru. Ne ya da se aracı tepkisiz, kare nedir? Taşta neden bakır alüminyum yazıyor? Altıncı soru. Demir, mıknatısın her iki kutbu tarafından da neden çekilir? Yedinci soru. Diyamanyetik ve paramanyetik maddeler arasındaki fark nedir?",
    "k6_arka": "Kapanış soruları, cevaplar. Birinci cevap. Ne kutbu mıknatıstır, itme yalnızca iki mıknatıs arasında olur. İkinci cevap. Demirdir, demir aracı demire tepki vermez, ne aracı onu çeker. Üçüncü cevap. Se kutbu mıknatıstır, se aracı yalnızca se kutbunu iter. Dördüncü cevap. Hayır, demir aracı yalnızca mıknatısı çeker. Beşinci cevap. Nötürdür, bakır ya da alüminyum olabilir. Araçlar ikisine de tepki vermediği için ayıramaz. Altıncı cevap. Demir, mıknatısın alanında mıknatıslanır, bu yüzden her iki kutup da onu çeker. Yedinci cevap. Diyamanyetikler alana zıt yönde, paramanyetikler aynı yönde zayıfça mıknatıslanır.",
})

if __name__ == "__main__":
    kok = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "sesler")
    os.makedirs(kok, exist_ok=True)
    if sys.argv[1:] == ["liste"]: print(len(M), "kayıt,", sum(map(len, M.values())), "harf"); sys.exit()
    no, adet = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (0, 1)
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import numpy as np, soundfile as sf, ses_uret as U
    U.ADAY, U.YETER = 4, 0.45
    onbellek = {}
    for ad, metin in list(M.items())[no::adet]:
        yol = os.path.join(kok, ad + ".mp3")
        if os.path.exists(yol): continue
        if len(metin) > 45:  # uzun metin: 2-4 cümlelik öbekler hâlinde, dengeli okuma
            G = [""]
            for c in re.findall(r"[^.!?]+[.!?]+", metin):
                if G[-1] and len(G[-1]) + len(c) > 190: G.append("")
                G[-1] = (G[-1] + " " + c.strip()).strip()
            if len(G) > 1 and len(G[-1]) < 60:  # sonda tek kısa cümle kalmasın
                *once, son = re.findall(r"[^.!?]+[.!?]+", G[-2])
                if once: G[-2:] = ["".join(once).strip(), son.strip() + " " + G[-1]]
            P = []
            for g in G:
                if g not in onbellek: onbellek[g] = U.oku(g, 4)
                q, sr = onbellek[g]; P += q
            x = U.birlestir(P, sr)
        else:
            P = []
            for c in U.bol(metin):
                if c not in onbellek: onbellek[c] = U.parca(c)
                x, sr = onbellek[c]
                P += [x, np.zeros(int(sr * U.ARA), dtype="float32")]
            x = np.concatenate(P[:-1])
        with tempfile.NamedTemporaryFile(suffix=".wav") as g:
            sf.write(g.name, np.clip(x, -0.99, 0.99), sr)
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", g.name, "-af", "volume=4dB,alimiter=limit=0.9", "-ac", "1", "-ar", "24000", "-b:a", "48k", yol + ".tmp.mp3"], check=True)
        os.replace(yol + ".tmp.mp3", yol)
        print("TAMAM", ad, flush=True)
