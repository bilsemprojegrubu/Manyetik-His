"use strict";

// Bilgi kartları. Kart içeriğini buraya ekleyin:
//   front / back: { label, title, sub, sections: [{ h, p, list }] }  (**kalın** işaretlenebilir)
//   color: kartın vurgu rengi
//   text:  yalnızca düz metin kartı için
//   image: görsel dosyasının yolu (ör. "kartlar/kart1.png")
// Hiçbiri yoksa kart "yakında" olarak görünür.
const CARDS = [
  {
    id: 0, title: "Kart 0 — Nasıl Oynanır? / Kurallar", text: "", image: "", color: "#b5545e",
    front: {
      label: "Kart 0 · Ön yüz · Oyun mantığı",
      title: "Nasıl Oynanır?",
      sections: [
        { h: "Amaç",
          p: "Tablanın bölmelerinde dört çeşit gizli malzeme vardır: **N, S, Fe** ve **Nötr**. Her malzemeden eşit sayıda bulunur (4×4 tablada dörder adet). " +
             "Test araçlarını üst kapaktaki karelere yerleştirip tepkiyi hisset, mantıkla çıkar, kareyi işaret taşıyla işaretle." },
        { h: "Hazırlık (hakem yapar)",
          p: "Her oyundan önce oyun dışı biri (hakem) malzemeleri yeniden karıştırıp tablanın karelerine yerleştirir. Oyuncu tablayı yalnızca kapalı haliyle görür." },
        { h: "Araç gizli malzemeye ne yapar?",
          list: ["**N aracı:** N → iter · S → çeker · Fe → çeker · Nötr → tepki yok",
                 "**S aracı:** N → çeker · S → iter · Fe → çeker · Nötr → tepki yok",
                 "**Demir aracı:** N → çeker · S → çeker · Fe → tepki yok · Nötr → tepki yok"] },
        { h: "Üç adım",
          p: "**1 Test et:** aracı kareye yerleştir, tepkiyi hisset. **2 Çıkarım yap:** tabloyla olasılıkları ele, gerekirse ikinci aracı dene. " +
             "**3 İşaretle:** emin olduğun kareye N kutbu, S kutbu, Fe veya Cu/Al taşını koy." },
        { h: "Kesin çıkarımlar",
          list: ["N aracı **itiyorsa** kare N'dir; S aracı itiyorsa kare S'dir.",
                 "N veya S aracıyla **tepki yoksa** kare Nötr'dür.",
                 "Demir aracı **çekiyorsa** kare mıknatıstır (N veya S).",
                 "N veya S aracı **çekiyorsa** kare zıt kutup mıknatıs ya da Fe'dir; ikinci araçla ayır."] },
      ],
    },
    back: {
      label: "Kart 0 · Arka yüz · Kurallar",
      title: "Oyun Grupları ve Puanlama",
      sections: [
        { h: "Gruplar",
          p: "İki oyun grubu var: **Tekli** ve **Çoklu**. Tekli on seviyedir: tabla büyür; her seviyede üç araç çifti oynanır. Çoklu'da tahtayı (2×4 – 10×4), araçları, oyuncu sayısını ve blöf modunu kutulardan seçersin. İstersen önce 🧪 Deneme oyunu'nu oyna; hiçbir şey kaydedilmez.",
          list: ["**10 seviye:** Seviye N tahtası N×4 olur (1×4, 2×4 … 10×4)",
                 "**Her seviyede 3 oyun:** N–S, N–Fe ve S–Fe araçları",
                 "**Kuramsal en yüksek puan** = kare sayısı × 20 + 10 (ör. Seviye 4 = 330). Hiç hamle yapmadan hepsini doğru bilmek demektir; pratikte ulaşılamaz, skor tablosunda gerçekte alınan en iyi puan gösterilir."] },
        { h: "Tekli · tek oyuncu, zamana karşı",
          p: "Kronometreyi başlat; araçları istediğin sırayla kullan.",
          list: ["Doğru taş **+20**, yanlış taş **−5** puan.",
                 "Her **hamle** (araç koymak) **−10**; taş koymak hamle sayılmaz.",
                 "Tüm kareler doğruysa **+10 bonus**. Eşit puanda kısa süre kazanır."] },
        { h: "Çoklu · 2–6 oyuncu, sırayla",
          list: ["**Tahta** 2×4 – 10×4. **Araçlar:** N–S, N–Fe, S–Fe, N–S–Fe ya da kurayla. İlk başlayan kurayla belirlenir.",
                 "Sırası gelen, bir araç seçip bir kareyi test eder (zorunlu); herkes tepkiyi izler.",
                 "Emin olan kendi taşını koyar; **ilk taş kareyi kilitler**. Doğru **+10**, yanlış **−10**. Taş koymayan “pas” der; art arda iki tam tur pas gelirse zorunlu tespit turu başlar."] },
        { h: "Oyun sonu",
          p: "Tüm kareler dolunca tablayı yuvadan çek; malzemeler görünür, karşılaştırma yapılır ve puanlar hesaplanır. Çıkan nötr malzemeye göre Kart 3 (bakır) veya Kart 4 (alüminyum), her oyunda Kart 1 ve Kart 2 okunur. Cu/Al taşı, altında bakır da alüminyum da olsa doğrudur." },
        { h: "His ipucu",
          p: "Demir aracını yavaşça indir: ağırlığın yanında ek bir çekim hissediyorsan kare mıknatıstır." },
      ],
    },
  },
  {
    id: 1, title: "Kart 1 — Mıknatıslar", text: "", image: "", color: "#8b2a1a",
    front: {
      label: "Kart 1 · Ön yüz · Oyun içi etkisi",
      title: "Mıknatıslar",
      sections: [
        { h: "Oyundaki Rolü",
          p: "4 gizli N-Kutbu ve 4 gizli S-Kutbu yuvası ile N-Kutbu Test Aracı." },
        { h: "Oyun Tepkileri",
          list: ["N aracı + N yuva: **İTER** (araç oturmaz)",
                 "N aracı + S yuva: **ÇEKER** (araç yapışır)",
                 "Demir aracı: N ve S kutbunu **ÇEKER**"] },
        { h: "Stratejik Kullanım",
          p: "İtme %100 kesin veridir; hissedildiği an N işaret taşı yerleştirilir. " +
             "Çekimde kare S veya Fe'dir; Demir aracı ayırt eder (S çeker, Fe tepki vermez)." },
      ],
    },
    back: {
      label: "Kart 1 · Arka yüz · Fizik bilgisi",
      title: "Mıknatıslar",
      sections: [
        { h: "Temel",
          p: "Mıknatıs çevresinde manyetik alan oluşturur. Zıt kutuplar çeker, aynı kutuplar iter. " +
             "Tek bir kutup başına bulunamaz: mıknatıs ne kadar küçük parçalara bölünürse bölünsün " +
             "her parçanın bir ucu N (kuzey), diğer ucu S (güney) kutbu olur." },
        { h: "İleri",
          p: "Mıknatısı ikiye bölersen her parça yine N ve S kutuplu iki kutuplu bir mıknatıs olur (atom boyutuna kadar böyledir). Çeşitler: " +
             "**Doğal** (manyetit Fe₃O₄, maghemait, pirotit), " +
             "**Yapay** (neodyum, alniko, ferit, samaryum-kobalt), " +
             "**Elektromıknatıs** (solenoid, vinç, röle)." },
        { h: "Güvenlik",
          p: "Oyundaki neodim mıknatıslar çok güçlüdür; yutulmamalı, parmak sıkışmasına dikkat edilmelidir." },
      ],
    },
  },
  {
    id: 2, title: "Kart 2 — Ferromanyetizma", text: "", image: "", color: "#1f4560",
    front: {
      label: "Kart 2 · Ön yüz · Oyun içi etkisi",
      title: "Ferromanyetik Maddeler",
      sections: [
        { h: "Oyundaki Rolü",
          p: "Gizli Fe (Demir) yuvaları ve Demir Test Aracı." },
        { h: "Oyun Tepkileri",
          list: ["N-Kutbu aracı: güçlü **ÇEKME**",
                 "Demir aracı: **SIFIR TEPKİ**"] },
        { h: "Stratejik Kullanım",
          p: "N aracıyla çekilen ancak Demir aracıyla çekilmeyen kare kesinlikle Demir (Fe) parçasıdır. " +
             "Oyuncu kendi rengindeki Fe işaret taşını yerleştirir." },
      ],
    },
    back: {
      label: "Kart 2 · Arka yüz · Fizik bilgisi",
      title: "Ferromanyetik Maddeler",
      sections: [
        { h: "Temel",
          p: "Mıknatısın her iki kutbu da demiri çeker. Bu yüzden \"çekiyorsa mıknatıstır\" demek yanlıştır; " +
             "kesin kanıt itmedir." },
        { h: "İleri",
          p: "Alanla aynı yönde çok güçlü mıknatıslanırlar (μᵣ >> 1). Sert çelik ve kobalt gibileri alan " +
             "kalksa da mıknatıslığını korur; oyundaki yumuşak demir korumaz." },
        { h: "Örnekler", p: "Demir, Nikel, Kobalt, Sert çelik." },
        { h: "Dikkat", p: "Paslanmaz çeliklerin çoğu mıknatıslanmaz." },
      ],
    },
  },
  {
    id: 3, title: "Kart 3 — Diyamanyetizma (Bakır sürümü)", text: "", image: "", color: "#7a4318",
    front: {
      label: "Kart 3 · Ön yüz · Oyun içi etkisi",
      title: "Diyamanyetik Maddeler",
      sub: "Nötr malzeme: Bakır sürümü",
      sections: [
        { h: "Oyundaki Rolü",
          p: "Bakır (Cu) sürümünde 4 gizli nötr yuva." },
        { h: "Oyun Tepkileri",
          list: ["N-Kutbu aracı: **SIFIR TEPKİ**",
                 "Demir aracı: **SIFIR TEPKİ**"] },
        { h: "Stratejik Kullanım",
          p: "N aracıyla sıfır tepki kareyi tek başına nötr yapar; Demir aracıyla da sıfır bunu doğrular. " +
             "Oyuncu Cu/Al işaret taşını yerleştirir. Bu oyunda alüminyum kullanılmaz." },
      ],
    },
    back: {
      label: "Kart 3 · Arka yüz · Fizik bilgisi",
      title: "Diyamanyetik Maddeler",
      sub: "Nötr malzeme: Bakır sürümü",
      sections: [
        { h: "Temel",
          p: "Bakır, altın ve su mıknatısa yapışmaz; mıknatıs onları çok hafifçe iter." },
        { h: "İleri",
          p: "Alanla zıt yönde zayıfça mıknatıslanırlar (μᵣ < 1). Bu kuvvet oyunda hissedilmez." },
        { h: "Statik ve hareket",
          p: "Durağan testte sıfır tepki; hareket halinde bakır mıknatısı yavaşlatır (Kart 5)." },
        { h: "Düşün", p: "Bakır mıknatısı iter ama neden hissetmedik?" },
        { h: "Örnekler", p: "Bakır, Gümüş, Altın, Su, Elmas, Karbon, Kurşun." },
      ],
    },
  },
  {
    id: 4, title: "Kart 4 — Paramanyetizma (Alüminyum sürümü)", text: "", image: "", color: "#2f4f4a",
    front: {
      label: "Kart 4 · Ön yüz · Oyun içi etkisi",
      title: "Paramanyetik Maddeler",
      sub: "Nötr malzeme: Alüminyum sürümü",
      sections: [
        { h: "Oyundaki Rolü",
          p: "Alüminyum (Al) sürümünde 4 gizli nötr yuva." },
        { h: "Oyun Tepkileri",
          list: ["N-Kutbu aracı: **SIFIR TEPKİ**",
                 "Demir aracı: **SIFIR TEPKİ**"] },
        { h: "Stratejik Kullanım",
          p: "Çekim çok zayıf olduğundan alüminyum nötr kabul edilir; oyuncu Cu/Al işaret taşını " +
             "yerleştirir. Bakırdan ayırt edilemediği için ikisi aynı oyunda kullanılmaz." },
      ],
    },
    back: {
      label: "Kart 4 · Arka yüz · Fizik bilgisi",
      title: "Paramanyetik Maddeler",
      sub: "Nötr malzeme: Alüminyum sürümü",
      sections: [
        { h: "Temel",
          p: "Alüminyum mıknatısa yapışmaz; mıknatıs onu çok hafifçe çeker." },
        { h: "İleri",
          p: "Alanla aynı yönde zayıfça mıknatıslanırlar (μᵣ biraz > 1); alan kalkınca " +
             "mıknatıslıklarını hemen kaybederler." },
        { h: "Düşün", p: "Alüminyum çekilir ama neden hissetmedik?" },
        { h: "Örnekler", p: "Alüminyum, Magnezyum, Titanyum, Platin, Hava." },
      ],
    },
  },
  {
    id: 5, title: "Kart 5 — Deney Köşesi", text: "", image: "", color: "#4b3a7a",
    front: {
      label: "Kart 5 · Ön yüz · Deney adımları",
      title: "Deney Köşesi",
      sub: "Sıfır tepki gerçekten sıfır mı?",
      sections: [
        { h: "Malzeme",
          p: "Bakır veya alüminyum boru, plastik boru, borudan rahat geçen neodim mıknatıs, yastık, kronometre." },
        { h: "Adımlar",
          list: ["Mıknatısı plastik boruya bırak, süreyi ölç.",
                 "Aynı mıknatısı metal boruya bırak, süreyi ölç.",
                 "İki süreyi karşılaştır."] },
        { h: "Güvenlik",
          p: "Öğretmen gözetiminde yapın; önce plastik boruyla deneyin, mıknatıs sıkışabilir." },
      ],
    },
    back: {
      label: "Kart 5 · Arka yüz · Açıklama",
      title: "Deney Köşesi",
      sub: "Sıfır tepki gerçekten sıfır mı?",
      sections: [
        { h: "Sonuç", p: "Mıknatıs metal boruda belirgin biçimde yavaş düşer." },
        { h: "Temel",
          p: "Metal, hareket eden mıknatısa direnç gösterir. Durağan durumda bu direnç yoktur, " +
             "bu yüzden oyunda tepki sıfırdır." },
        { h: "İleri",
          p: "Hareket, iletken boruda girdap akımları oluşturur; bu akımların alanı hareketi engeller " +
             "(Lenz yasası). Bu etki dia/paramanyetizma değil, iletkenlikten kaynaklanır." },
      ],
    },
  },
];
