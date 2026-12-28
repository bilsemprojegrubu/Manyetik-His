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
          p: "Tahtanın karelerinde dört çeşit gizli madde vardır: **N, S, Fe** ve **Nötr** (bakır ya da alüminyum). Her oyunda maddeler yeniden karıştırılır ve oyun bitene kadar gizli kalır. " +
             "Test araçlarını karelere bırakıp tepkiyi izle, mantıkla çıkar, kareyi işaret taşıyla işaretle." },
        { h: "Araç gizli maddeye ne yapar?",
          list: ["**N aracı:** N → iter · S → çeker · Fe → çeker · Nötr → tepki yok",
                 "**S aracı:** N → çeker · S → iter · Fe → çeker · Nötr → tepki yok",
                 "**Demir aracı:** N → çeker · S → çeker · Fe → tepki yok · Nötr → tepki yok"] },
        { h: "Üç adım",
          p: "**1 Test et:** aracı kareye bırak, tepkiye bak. **2 Çıkarım yap:** tabloyla olasılıkları ele, gerekirse ikinci aracı dene. " +
             "**3 İşaretle:** emin olduğun kareye N, S, Fe ya da Cu/Al taşını koy." },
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
        { h: "Tekli · tek oyuncu",
          p: "10 seviye var, her seviyede N–S, N–Fe ve S–Fe araçlarıyla 3 oyun oynanır. İlk kez oynuyorsan 🧪 Deneme oyunu ile başla.",
          list: ["Doğru taş **+20**, yanlış taş **−5**.",
                 "Her test **−10**; taş koymak puan düşürmez.",
                 "Hepsi doğruysa **+10**. Puan eşitse süresi kısa olan önde olur."] },
        { h: "Çoklu · sırayla",
          list: ["Sırası gelen bir kareyi test eder (zorunlu).",
                 "Emin olan kendi taşını koyar, olmayan pas geçer. **İlk taş kareyi kilitler.**",
                 "Doğru taş **+10**, yanlış taş **−10**.",
                 "Herkes üst üste iki tur pas geçerse test biter, sırayla herkes taş koyar.",
                 "**Blöf modunda** tepkiyi yalnızca testi yapan görür; rakibi itiraz edebilir."] },
        { h: "Oyun sonu",
          p: "Kareler dolunca maddeler görünür, puanlar hesaplanır. Cu/Al taşı, kare bakır da olsa alüminyum da olsa doğrudur." },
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
          p: "Gizli N ve S kutbu kareleri; N ve S test araçları." },
        { h: "Oyun Tepkileri",
          list: ["N aracı + N kare: **İTER** (araç oturmaz)",
                 "N aracı + S kare: **ÇEKER** (araç kareye çekilir)",
                 "S aracı için tersi geçerlidir.",
                 "Demir aracı: N ve S karesini **ÇEKER**"] },
        { h: "Stratejik Kullanım",
          p: "İtme kesin bilgidir; görüldüğü an kutup belli olur ve işaret taşı konur. " +
             "N aracıyla çekimde kare S veya Fe'dir; Demir aracı ayırt eder (S çeker, Fe tepki vermez)." },
      ],
    },
    back: {
      label: "Kart 1 · Arka yüz · Fizik bilgisi",
      title: "Mıknatıslar",
      sections: [
        { h: "Temel",
          p: "Mıknatıs çevresinde manyetik alan oluşturur. Zıt kutuplar çeker, aynı kutuplar iter. " +
             "Tek bir kutup başına bulunamaz: mıknatıs ne kadar küçük parçalara bölünürse bölünsün " +
             "her parçanın bir yanı N (kuzey), öbür yanı S (güney) kutbu olur." },
        { h: "Çeşitler",
          p: "**Doğal** (manyetit Fe₃O₄, maghemit, pirotit), " +
             "**yapay** (neodim, alniko, ferrit, samaryum-kobalt), " +
             "**elektromıknatıs** (solenoid, vinç, röle)." },
        { h: "Güvenlik",
          p: "Güçlü neodim mıknatıslar yutulmamalı; parmak sıkışmasına dikkat edilmelidir." },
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
          p: "Gizli Fe (demir) kareleri ve Demir test aracı." },
        { h: "Oyun Tepkileri",
          list: ["N ve S aracı: güçlü **ÇEKME**",
                 "Demir aracı: **TEPKİ YOK**"] },
        { h: "Stratejik Kullanım",
          p: "N (veya S) aracıyla çeken ama Demir aracıyla çekmeyen kare kesinlikle Fe'dir. " +
             "Fe işaret taşını koy." },
      ],
    },
    back: {
      label: "Kart 2 · Arka yüz · Fizik bilgisi",
      title: "Ferromanyetik Maddeler",
      sections: [
        { h: "Temel",
          p: "Mıknatısın her iki kutbu da demiri çeker. Bu yüzden N ya da S aracının çekmesi kareyi mıknatıs yapmaz (Fe de olabilir); " +
             "kesin kanıt itmedir." },
        { h: "İleri",
          p: "Alanla aynı yönde çok güçlü mıknatıslanırlar (μᵣ >> 1). Sert çelik ve kobalt gibileri alan " +
             "kalksa da mıknatıslığını korur; yumuşak demir korumaz." },
        { h: "Örnekler", p: "Demir, Nikel, Kobalt, Sert çelik." },
        { h: "Dikkat", p: "Paslanmaz çeliklerin çoğu mıknatıslanmaz." },
      ],
    },
  },
  {
    id: 3, title: "Kart 3 — Diyamanyetizma (Bakır)", text: "", image: "", color: "#7a4318",
    front: {
      label: "Kart 3 · Ön yüz · Oyun içi etkisi",
      title: "Diyamanyetik Maddeler",
      sub: "Nötr madde: Bakır",
      sections: [
        { h: "Oyundaki Rolü",
          p: "Nötr kareler bakır ya da alüminyumdur; oyunda ikisi aynı davranır ve Cu/Al taşıyla işaretlenir. Bakır diyamanyetiktir." },
        { h: "Oyun Tepkileri",
          list: ["N ve S aracı: **TEPKİ YOK**",
                 "Demir aracı: **TEPKİ YOK**"] },
        { h: "Stratejik Kullanım",
          p: "N veya S aracıyla tepki yoksa kare Nötr'dür. Demir aracıyla da tepki yoksa bu doğrulanır (Fe'den farkı: Fe'yi N/S aracı çeker)." },
      ],
    },
    back: {
      label: "Kart 3 · Arka yüz · Fizik bilgisi",
      title: "Diyamanyetik Maddeler",
      sub: "Nötr madde: Bakır",
      sections: [
        { h: "Temel",
          p: "Bakır, altın ve su mıknatısa yapışmaz; mıknatıs onları çok hafifçe iter." },
        { h: "İleri",
          p: "Alanla zıt yönde zayıfça mıknatıslanırlar (μᵣ < 1). Bu kuvvet oyunda hissedilmez." },
        { h: "Statik ve hareket",
          p: "Durağan testte tepki yok; hareket halinde bakır mıknatısı yavaşlatır (Kart 5)." },
        { h: "Düşün", p: "Bakır mıknatısı iter ama neden hissetmedik?" },
        { h: "Örnekler", p: "Bakır, Gümüş, Altın, Su, Elmas, Karbon, Kurşun." },
      ],
    },
  },
  {
    id: 4, title: "Kart 4 — Paramanyetizma (Alüminyum)", text: "", image: "", color: "#2f4f4a",
    front: {
      label: "Kart 4 · Ön yüz · Oyun içi etkisi",
      title: "Paramanyetik Maddeler",
      sub: "Nötr madde: Alüminyum",
      sections: [
        { h: "Oyundaki Rolü",
          p: "Nötr kareler bakır ya da alüminyumdur; alüminyum paramanyetiktir. Oyunda bakırla aynı davranır ve Cu/Al taşıyla işaretlenir." },
        { h: "Oyun Tepkileri",
          list: ["N ve S aracı: **TEPKİ YOK**",
                 "Demir aracı: **TEPKİ YOK**"] },
        { h: "Stratejik Kullanım",
          p: "Çekim çok zayıf olduğundan alüminyum nötr kabul edilir. Bakırdan ayırt edilemez; ikisi de aynı taşla işaretlenir." },
      ],
    },
    back: {
      label: "Kart 4 · Arka yüz · Fizik bilgisi",
      title: "Paramanyetik Maddeler",
      sub: "Nötr madde: Alüminyum",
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
          p: "Bakır veya alüminyum boru, plastik boru, borudan rahat geçen neodim mıknatıs, yastık, kronometre (oyun dışında, gerçek bir deney)." },
        { h: "Adımlar",
          list: ["Mıknatısı plastik boruya bırak, süreyi ölç.",
                 "Aynı mıknatısı metal boruya bırak, süreyi ölç.",
                 "İki süreyi karşılaştır."] },
        { h: "Güvenlik",
          p: "Bu deneyi öğretmen yapar, öğrenci mıknatısı eline almaz. Neodim mıknatıs çok güçlüdür, yutulması çok tehlikelidir. " +
             "Önce plastik boruyla deneyin, mıknatıs sıkışabilir. Kalp pili gibi tıbbi cihazı olanlar uzak durmalıdır." },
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
             "bu yüzden oyunda tepki yoktur." },
        { h: "İleri",
          p: "Hareket, iletken boruda girdap akımları oluşturur; bu akımların alanı hareketi engeller " +
             "(Lenz yasası). Bu etki dia/paramanyetizma değil, iletkenlikten kaynaklanır." },
      ],
    },
  },
  {
    id: 6, title: "Kart 6 — Kapanış Soruları", text: "", image: "", color: "#a8301f",
    front: {
      label: "Kart 6 · Ön yüz · Sorular",
      title: "Kapanış Soruları",
      sections: [
        { h: "Önce cevapla, sonra arka yüze bak",
          list: ["**1.** N aracı bir kareyi itiyor. Kare nedir?",
                 "**2.** N aracı çekiyor, Demir aracı tepki vermiyor. Kare nedir?",
                 "**3.** N aracı çekiyor, S aracı itiyor. Kare nedir?",
                 "**4.** Demir aracı bir kareyi çekiyor. Kare demir olabilir mi?",
                 "**5.** N (veya S) aracı tepkisiz. Kare nedir? Taşta neden Cu/Al yazıyor?",
                 "**6.** Demir, mıknatısın her iki kutbu tarafından da neden çekilir?",
                 "**7. (İleri)** Diyamanyetik ve paramanyetik maddeler arasındaki fark nedir?"] },
      ],
    },
    back: {
      label: "Kart 6 · Arka yüz · Cevaplar",
      title: "Kapanış Soruları",
      sections: [
        { h: "Cevaplar",
          list: ["**1.** N kutup mıknatıs. İtme yalnızca iki mıknatıs arasında olur.",
                 "**2.** Demir (Fe). Demir aracı demire tepki vermez, N aracı onu çeker.",
                 "**3.** S kutup mıknatıs. N aracı S'yi çeker (Fe de çekerdi); S aracı yalnızca S'yi iter.",
                 "**4.** Hayır. Demir aracı yalnızca mıknatısı (N veya S) çeker.",
                 "**5.** Nötr (bakır veya alüminyum). Araçlar ikisine de tepki vermediği için ayıramaz.",
                 "**6.** Mıknatısın alanında mıknatıslanır (ferromanyetik); bu yüzden her iki kutup da onu çeker.",
                 "**7.** Diyamanyetikler alana zıt yönde (μᵣ < 1), paramanyetikler aynı yönde (μᵣ > 1) zayıfça mıknatıslanır."] },
      ],
    },
  },
];
