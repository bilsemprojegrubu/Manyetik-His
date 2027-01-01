# 🧲 MANYETİK-HİS Kutup Savaşları

**Güncel oyun sürümü: v5.66** · **[▶️ Oyunu oyna: bilsemprojegrubu.github.io/Manyetik-His](https://bilsemprojegrubu.github.io/Manyetik-His/)** · [Oyun sürümleri](#-oyun-sürümleri)

Manyetik-His Kutup Savaşları, görünmeyen manyetik kuvvetleri oyun yoluyla öğreten **eğitici bir mantık, hafıza ve manyetizma masa oyunudur**. Bu depoda oyunun dijitalleştirilmiş test sürümü ve güncellemeleri yer alır.

Tabladaki 16 gizli madde (N-Kutbu mıknatıs, S-Kutbu mıknatıs, demir ve bakır) dışarıdan birbirinin aynısı görünür. Oyuncular test araçlarını karelere yerleştirir. Hissettikleri itme, çekme ya da tepkisizlik üzerinden mantıksal çıkarım yaparak gizli maddeleri bulur ve kareye doğru işaret taşını koyar.

> Bu proje, Bilsem Proje Grubu'nun TÜBİTAK ve Teknofest çalışmaları kapsamında geliştirilmektedir. Dijital sürüm, gerçek masa oyununun kurallarını ve dengesini test etmek için hazırlanmıştır.

## 🔬 Oyundaki fizik ilkeleri

| Gizli madde | Demir test aracı | N-Kutbu test aracı | Çıkarım |
|---|---|---|---|
| **S-Kutbu mıknatıs** | Çeker | Çeker | Zıt kutup |
| **N-Kutbu mıknatıs** | Çeker | **İter** | Aynı kutup |
| **Demir (Fe)** | Tepki yok | Çeker | Ferromanyetik metal |
| **Bakır (Cu) / Nötr** | Tepki yok | Tepki yok | Manyetik olmayan metal |

İtme tepkisi yalnızca iki mıknatıs arasında oluştuğu için oyundaki en kesin veridir.

## 📲 Uygulama olarak yükle

Oyun telefona ya da bilgisayara **uygulama gibi eklenebilir**: ana ekranda, masaüstünde ya da başlat menüsünde simgesi olur ve tam ekran açılır. Açmak için internet gerekir.

| Cihaz | Nasıl yüklenir? |
|---|---|
| **Android (Chrome)** | Menüdeki **📲 Uygulamayı yükle** düğmesine bas (ya da ⋮ → *Uygulamayı yükle* / *Ana ekrana ekle*). |
| **Bilgisayar (Chrome / Edge)** | **📲 Uygulamayı yükle** düğmesine bas; **Uygulama olarak yükle** ya da **🖥 Masaüstüne kısayol indir** seçeneğini seç. |
| **iPhone / iPad (Safari)** | **Paylaş** ⬆️ → **Ana Ekrana Ekle**. |

## 🕹️ Nasıl oynanır? (web sürümü)

1. **Oyunu aç:** <https://bilsemprojegrubu.github.io/Manyetik-His/> (bilgisayar, tablet ya da telefon; kurulum yok).
2. **Mod seç:** Tekli Oyun ya da Çoklu Oyun (yapay zekâya karşı, aynı cihazda 2–6 kişi, çevrimiçi). İlk kez oynuyorsan 🧪 Deneme oyunu ile başla.
3. **Test et:** Bir **test aracını** (N aracı, S aracı ya da Demir aracı) kareye sürükle. Test aracının tepkisi (⬇ çekti, ⬆ itti, • tepki yok) kareye not edilir.
4. **Çıkarım yap:** Tepkiyi yukarıdaki tabloyla karşılaştır. İtme kesin bilgidir: kare, iten aracın kutbudur.
5. **Taş koy:** Emin olduğun kareye **işaret taşını** (N, S, Fe, Cu/Al) sürükle. Telefonda önce taşa ya da araca, sonra kareye dokun.
6. **Bitir:** Bütün kareler dolunca maddeler görünür, doğrular yeşil, yanlışlar kırmızı çerçevelenir ve puanlar gösterilir. Tekli skorlar **🏆 Skor Tablosu**'na kaydedilir.
7. **Arkadaşlarla oyna (çevrimiçi):** Ana menüden **🌐 Arkadaşlarla Oyna**'ya gir, kayıt ol, yönetici onayını bekle (davet kodun varsa hemen girersin), oda kur ve oda kodunu arkadaşlarına gönder. Kurulum için [`supabase/README.md`](supabase/README.md).
8. **Öğren:** Ana menüdeki **📚 Kartlara Göz At** bölümünden her malzemenin bilgi kartını (ön yüz: oyun etkisi, arka yüz: fizik bilgisi) oku.

## 🎮 Oyun modları

Web sürümünde ([`index.html`](index.html)) test araçları **piyon biçimindedir**, işaret taşları **kare taşlardır**; hepsi sürüklenip karelere bırakılır (dokunmatik ekranda önce seçilip sonra kareye dokunulur). Taşların üzerinde kabartma harf (N, S, Fe, Cu/Al) ve renk körlüğü için oyuncuya özel bir şekil işareti bulunur. Her maddeden tahtadaki sayı kadar taş vardır.

**Tekli: tek oyunculu, zamana karşı**
- 10 seviye vardır; Seviye n tahtası n×4'tür. Her seviyede N–S, N–Fe ve S–Fe araçlarıyla üç oyun oynanır (toplam 30 oyun). Masa oyununun karşılığı **Seviye 4**'tür (4×4).
- Araçları dilediğin sırayla kullanırsın. Bütün karelere taş koyunca süre durur. Taşlar o ana kadar değiştirilebilir.
- Doğru taş **+20**, yanlış taş **−5**, her test **−10**; taş koymak puan düşürmez. Hepsi doğruysa **+10**. Puan eşitse süresi kısa olan önde olur.
- Skor Tablosu'nda her oyunun kendi tablosu ve 30 oyunun toplamı olan Genel sıralama vardır.

**Çoklu: yapay zekâya karşı ya da aynı cihazda 2–6 oyuncu**
- Tahta (2×4 – 10×4), araçlar (N–S, N–Fe, S–Fe, N–S–Fe ya da kurayla) ve blöf modu seçilir. İlk başlayan kurayla belirlenir.
- Oyuncular sırayla oynar. Bir tur, **zorunlu bir test** ve **isteğe bağlı bir taştan** oluşur; taş koymadan bitirmek **pas**tır.
- İlk konan taş kareyi kilitler. Doğru taş **+10**, yanlış taş **−10**. Puanlar eşitse oyun berabere biter.
- Herkes üst üste iki tur pas geçerse **Zorunlu Tespit Turu** başlar: test yapılmaz, herkes sırayla taş koyar.
- **Yapay zekâya karşı (2 kişilik):** Yapay zekâ, herkese açık test bilgilerinden çıkarım yapar, yalnızca kesin bildiği kareye taş koyar.
- **Blöf modu (isteğe bağlı):** Test eden tepkiyi gizlice görür, sonra doğruyu ya da başka bir tepkiyi açıklar. Sıradaki oyuncu itiraz edebilir: blöfü yakalarsa **+10** (blöf yapan −10), haksız çıkarsa **−10**. Yapay zekâ duruma göre blöf yapar ve itiraz eder.

**🌐 Arkadaşlarla Oyna (çevrimiçi, 2–8 oyuncu; araçlar N ve Demir):** E-posta (ya da kullanıcı adı) ve şifreyle hesap açılır, bir yönetici onaylar (davet koduyla kayıt olan hemen girer). Onaylı oyuncu oda kurar, 5 harflik kodu ya da bağlantıyı arkadaşlarına gönderir; kurucu oyunu başlatır. Yönetici paneli: başvuruları onayla / reddet, başkasını yönetici yap, davet kodu üret. Gizli tahta ve kurallar sunucuda çalışır, tarayıcıdan hile yapılamaz. Blöf modu çevrimiçi de açılabilir. Bitmiş maçlar kaydedilir; **🏆 Sıralama** galibiyet sayısına ve ortalama puana göre sıralar.

**📚 Kartlara Göz At:** Ana menüden bilgi kartlarına ulaşılır. Kart metinleri ve görselleri [`cards.js`](cards.js) dosyasından eklenir.

## ▶️ Nasıl çalıştırılır?

**Web sürümü:** <https://bilsemprojegrubu.github.io/Manyetik-His/> adresinden açılır ya da `index.html` tarayıcıda açılır. Aşağıdaki Python sürümü eski masaüstü sürümüdür ve yalnızca temel kuralları içerir.

Gereken tek şey **Python 3.8 veya üzeri**dir (Tkinter Python ile birlikte gelir, ek kurulum yoktur).

1. [`manyetik_his.py`](manyetik_his.py) dosyasını indir.
2. Dosyanın bulunduğu klasörde şu komutu çalıştır:

   ```bash
   python manyetik_his.py
   ```

   macOS ve Linux'ta `python3 manyetik_his.py` gerekebilir.
3. Windows'ta alternatif olarak dosyayı **IDLE** ile açıp **Run → Run Module** (F5) yapabilirsin.

Kısayollar: **F11** tam ekran, **Esc** tam ekrandan çıkış.

> Windows'ta Python kurarken **"Add Python to PATH"** ve **"tcl/tk and IDLE"** seçeneklerinin işaretli olduğundan emin ol.

## ⚙️ Ayarlar

Denge testleri için [`script.js`](script.js) dosyasının başındaki `AYARLAR` bölümünden şunlar değiştirilebilir:

- `L1_CORRECT`, `L1_WRONG`, `L1_MOVE`, `L1_BONUS`: Tekli puanları
- `L2_CORRECT`, `L2_WRONG`: Çoklu puanları
- `TEKLI_CIFTLER`, `COKLU_ARACLAR`: seviyelerin tahta ve araçları
- `PASS_ROUNDS_FOR_FORCED`: Zorunlu Tespit Turu için gereken art arda pas turu
- `BLUFF_CAUGHT`, `BLUFF_FALSE_ALARM`: Blöf itirazı puanları
- `compositionFor()`: Tahtadaki madde dağılımı

## 🗺️ Yol haritası

- [x] Seviye 1 (tek oyunculu, zamana karşı)
- [x] Seviye 2 (aynı cihazda çok oyunculu)
- [x] Web sürümü ve tam ekran desteği
- [x] Skor kaydı ve rekor tablosu (Supabase)
- [x] Animasyonlar
- [x] Zorluk ayarları (Uzman modu)
- [x] Yapay zekâ rakibi, blöf modu, 8 oyuncuya kadar
- [x] Bilgi kartları
- [ ] Ses efektleri
- [x] İnternet üzerinden uzaktan çok oyunculu (hesap, onay, oda, yönetici paneli)
- [ ] Anlık bağlantı (Supabase Realtime) ile daha hızlı güncelleme
- [ ] Kişisel skorlar ve sıralama

## 📜 Oyun sürümleri

Bu tablo oyunun kendi sürümlerini anlatır: kurallar, modlar, oynanış ve görünüm.

| Oyun sürümü | Tarih | Oyunda neler değişti |
|---|---|---|
| **v5.66** | 1 Oca 2027 | Yapay zekâ son karelerde kalan taşları sayar ve belli olan taşı pas geçmeden koyar (her zorlukta). |
| **v5.65** | 1 Oca 2027 | Yapay zekânın saçma hamleleri düzeltildi: test ettiği karede sonucu görünce taşı koyar, aynı testi tekrarlamaz, notlarla çelişen taş koymaz, doğru olduğunu bildiği söze itiraz etmez. |
| **v5.64** | 31 Ara 2026 | Çoklu oyunda önce yalnızca **Serbest / Seviyeli Maç** seçilir, ayarlar sonraki adımda gelir. |
| **v5.63** | 31 Ara 2026 | Seviyeli Maç ekranında Blöf modu kutusu yanda; kutu açıklamaları her temada okunur. |
| **v5.62** | 31 Ara 2026 | Yapay zekâya **zorluk seçimi**: Kolay, Orta (varsayılan), Zor (önceki hâli). |
| **v5.61** | 31 Ara 2026 | **Seviyeli Maç** (Yapay Zekâya Karşı ve Aynı Cihazda): Seviye 1–9, tahta büyür, araçlar sırayla değişir, puanlar toplanır, istenen turda bitirilir. |
| **v5.60** | 31 Ara 2026 | Ayarlar, Geçmiş, Nasıl oynanır ve Bilgi Kartları sayfalarında **Ana Sayfa** düğmesi altta sabit. |
| **v5.59** | 31 Ara 2026 | Başlangıç sayfasına dönen tüm düğmelerin adı **Ana Sayfa** oldu. |
| **v5.58** | 31 Ara 2026 | Oyundaki "Menüye dön" düğmesinin adı **Oyundan Çık** oldu. |
| **v5.57** | 31 Ara 2026 | Oyunda **Menüye dön** düğmesi ekranın altında sabit; sayfayı kaydırmadan görünür. |
| **v5.56** | 30 Ara 2026 | Üst üste binen yazılar düzeltildi: tepki kutusu aracın üstünü kapatmıyor; test notları taşlardaki "kutup" yazısına binmiyor. |
| **v5.55** | 30 Ara 2026 | **Sesli okuma:** "Ne" ve "Se" geçen 27 oyun kaydı videolardaki yöntemle yeniden okutuldu. |
| **v5.54** | 30 Ara 2026 | **Oyunun adı:** Ad her yerde iki nokta olmadan "Manyetik-His Kutup Savaşları". Sekme başlığı, yüklenen uygulama, masaüstü kısayolu ve ustalık belgesi güncellendi. |
| **v5.53** | 29 Ara 2026 | **Video anlatımı:** "Ne" ve "Se" dinlenerek seçilen yöntemle okunuyor (tekli ve yapay zekâ videoları). |
| **v5.52** | 29 Ara 2026 | **Video anlatımı:** "Ne" ve "Se" harflerindeki uzatma kaldırıldı; artık vurgusuz, doğal okunuyor. |
| **v5.51** | 29 Ara 2026 | **Video anlatımı düzeltildi:** "Ne" ve "Se" harfleri uzun okunuyor (tekli ve yapay zekâ videoları); tekli videoda puanlama cümleleri eşit hızda. |
| **v5.50** | 29 Ara 2026 | **Nasıl oynanır yenilendi:** dört video yeni tasarımla baştan kaydedildi; anlatım metni sunucu diliyle yeniden yazılıp seslendirildi; yeni açılış kartları ve altyazı şeridi. Sayfada numaralı adımlar ve yeni kart görünümü. |
| **v5.49** | 29 Ara 2026 | **Yeni görsel tasarım:** yumuşak ahşap zemin, yuvarlak yazı tipi, çizgi simgeler; bilgisayarda ana sayfa iki sütun; kare kutup tabanlı üç boyutlu test araçları; derinlikli tahta, tepki halkaları ve krem panel kartları. Tekli oyunda taş rengi maddeyi gösterir. |
| **v5.48** | 29 Ara 2026 | **Tekli ve Çoklu iki sütun:** bilgisayarda Tekli'de bilgiler solda, oyuna başlama sağda; Çoklu'da oyun türleri yan yana. Yazılar ve düğmeler büyüdü. |
| **v5.47** | 29 Ara 2026 | **Her sayfa ekrana uyar:** bilgisayarda ana sayfa, Tekli, Çoklu, Bilgi Kartları, Nasıl oynanır, Geçmiş, çevrimiçi sayfa ve açılan pencereler de ekran boyutuna göre büyür. Telefonda değişiklik yok. |
| **v5.46** | 29 Ara 2026 | Bilgisayarda Ayarlar, ekranda boş yer kaldıkça büyür. |
| **v5.45** | 29 Ara 2026 | Ayarlar 1600×900 gibi orta boy bilgisayar ekranlarında da kaydırmadan sığar. |
| **v5.44** | 29 Ara 2026 | Alçak bilgisayar ekranlarında (ör. 1366×700) Ayarlar kaydırmadan sığar. |
| **v5.43** | 29 Ara 2026 | Bilgisayarda Ayarlar kartları arasındaki boşluklar kalktı; Test animasyonu ve Önizleme yukarı çıktı. |
| **v5.42** | 29 Ara 2026 | **Bilgisayarda büyük Ayarlar:** ayarlar iki sütuna yayılır; yazılar, düğmeler ve renk kutuları büyüdü. Telefonda değişiklik yok. |
| **v5.41** | 29 Ara 2026 | **Daha büyük Bilgi Kartları:** kartlar yan yana büyük ve renkli kutular olarak dizilir; açılan kart ekranı daha çok kaplar, yazıları büyüdü. |
| **v5.40** | 29 Ara 2026 | **Kurallar tek yerde:** "Nasıl oynanır?" ekranına kesin çıkarımlar ve üç adım eklendi. Kart 0 ve "Kuralların yazılı özeti" düğmesi kaldırıldı; Bilgi Kartları yalnızca fizik konularını anlatır (Kart 1–6). |
| **v5.39** | 29 Ara 2026 | **Yeniden ad ile giriş:** Tekli oyunda kod yerine ad yazılır. Skor tablosunda adlar ayırt etmeye yetecek kadar kısaltılır (A•••, Ah•••, Ahm•••), oyuncu kendi satırını tam adıyla "(sen)" olarak görür. İnternete yalnızca ilk üç harf ve kısa bir işaret gider. Kodla yapılan ilerleme, eski kod yazılarak ada taşınır. Araştırma dosyalarında ad yerine kendiliğinden verilen kod yazar. |
| **v5.38** | 29 Ara 2026 | **Daha dikkatli yapay zekâ:** Elinde kesin bir taş yoksa önce, test edince hemen taş koyabileceği kareyi dener (ör. senin Ne aracıyla "çekti" bulduğun kareyi Se ile). |
| **v5.37** | 29 Ara 2026 | **Yeni alt başlık:** Oyunun adı artık "Manyetik-His: Kutup Savaşları". Ana ekran, sekme başlığı, yüklenen uygulamanın adı ve ana ekranın sesli okuması güncellendi. |
| **v5.36** | 29 Ara 2026 | **Araştırma kaydı:** Tekli oyunlarda oyuncu kodu, sınıf kademesi, masa oyununun önce oynanıp oynanmadığı, dizilim, her test ve taş adımı, öncelikli araç, gereksiz test ve yarım kalan oyun da kaydedilir. Geçmiş ve Analiz ekranından oyuncu seçilir, veriler Excel'de açılan iki dosya olarak indirilir. Kayıt sınırı 200'den 2000 oyuna çıktı. Bu veriler yalnızca cihazda durur. |
| **v5.35** | 29 Ara 2026 | **Ad yerine kod:** Tekli oyunda gerçek ad yerine kod yazılır (1-2 harf + 2-3 rakam, ör. B07; kodu olmayana 🎲 Kod ver). Adla oynamış oyuncunun ilerlemesi yazdığı koda taşınır. Skor Tablosu eski adları açık göstermez. |
| **v5.34** | 28 Ara 2026 | Büyük tahta artık alçak bilgisayar ekranlarında da çalışır (Windows ölçeği %125–150 iken büyümüyordu). Yan panel boş yere göre daha çok büyür. **Kendiliğinden güncelleme:** yüklü uygulama ya da açık kalan sayfa, ana sayfadayken yeni sürüme geçer; oyun bölünmez. |
| **v5.33** | 28 Ara 2026 | **Bilgisayarda büyük tahta:** tahta ekrana sığan en büyük boya gelir (kare en çok 170 px); taşlar, test aracı ve yan panel de büyür, hepsi ekranda ortalanır. 🔊 düğmesi ⓘ düğmesinin üstüne binmez. |
| **v5.32** | 28 Ara 2026 | Ana sayfa ekranda dikey olarak ortalanır (Tekli ve Çoklu sayfaları yukarıdan başlar). |
| **v5.31** | 28 Ara 2026 | Bilgisayarda ana ekran sadeleşti: **📲 Uygulamayı yükle**ye basınca "Uygulama olarak yükle" ve "Masaüstüne kısayol indir" seçenekleri çıkar. Telefonda değişiklik yok. |
| **v5.30** | 28 Ara 2026 | "Dene bakalım!" masası düğmelerden ayrılıp biraz aşağı indi (boş yere göre; küçük ekranda az). |
| **v5.29** | 28 Ara 2026 | "Dene bakalım!" masasında hareket hâlindeki araç tutulunca parmaktan kaymıyor. |
| **v5.28** | 28 Ara 2026 | **Dene bakalım!** Ana sayfada küçük deneme masası: üç test aracı ve içi görünen dört kare. Dokunulmazsa sessizce kendi kendine gösterir; araç sürüklenince çekme ve itme elde hissedilir. Puan tutulmaz. Sığmayan küçük ekranda sıkışır ya da gizlenir. |
| **v5.27** | 28 Ara 2026 | **Kutlamalar:** tekli oyunda 1–3 yıldız (1: bitirdi, 2: hepsi doğru, 3: hepsi doğru ve kare başına en çok 1,5 test), seviye bitince konfeti, rekorda havai fişek ve kupa, 10 seviye bitince "Kutupların Ustası" belgesi. Melodiler ve sesli tebrikler 🔊 ile kapanır; test animasyonu kapalıysa yalnızca yazı ve yıldız görünür. |
| **v5.26** | 28 Ara 2026 | **Konuşma hızı dengelendi:** videolarda ve uzun sesli okumalarda (yardım, bilgi kartları, kurallar) her kelime eşit hızda, duraklamalar eşit uzunlukta. Videolardaki uzun sessiz beklemeler kısaltıldı. |
| **v5.25** | 28 Ara 2026 | **Sesli okuma yenilendi:** oyun mesajları, bilgi kartları ve yardım artık videolardaki aynı erkek sesle ve aynı hızda okunuyor (`sesler/` klasöründeki kayıtlar). Yazılan oyuncu adları "Oyuncu 1" gibi okunur; geçmiş, skor tablosu ve çevrimiçi ekranı cihazın kendi sesiyle okunur. |
| **v5.24** | 28 Ara 2026 | **İlerleme kaybolmuyor:** cihazda kayıt yoksa oyun, aynı adla sunucuya yazılmış skorlardan kaldığın yeri bulur ("Baştan başla" diyen oyuncuda eski yer geri getirilmez). Cihazda daha geride bir kayıt varsa "Eski yerime dön" düğmesi çıkar. Skor Tablosu'nun seçim kutuları telefonda taşmıyor. |
| **v5.23** | 28 Ara 2026 | **Nasıl oynanır yenilendi:** kısa ve net adımlar, araç–madde tepki tablosu. **Yeni sesli videolar:** doğal Türkçe anlatım videonun içinde (cihazın robot sesi kullanılmaz), altyazı ayrı şeritte, içerik güncel kurallara göre. Beraberlikte tek kazanan gösterilmez. Kart 6 (Kapanış Soruları) eklendi, Kart 5'in güvenlik uyarıları tamamlandı. "N aracı, S aracı, Demir aracı", "madde" ve "tahta" adları her yerde aynı. |
| **v5.22** | 25 Ara 2026 | **Uygulamayı yükle** düğmesi geri geldi (telefon ve bilgisayar); çevrimdışı çalışma yine yok. |
| **v5.21** | 25 Ara 2026 | İkonda M ile birlikte "Manyetik-His" yazısının tamamı. |
| **v5.20** | 25 Ara 2026 | İkonda piyonların üstünde N, S, Fe yazıları. |
| **v5.19** | 25 Ara 2026 | Yeni ikon: taş ve piyonlardan oluşan **M** harfi; logodaki piyonlarda N, S, Fe yazıları. |
| **v5.18** | 25 Ara 2026 | N ve S işaret taşlarında harfin altında küçük "kutup" yazısı. |
| **v5.17** | 25 Ara 2026 | **İnternetsiz çalışma kaldırıldı:** "Uygulamayı yükle" düğmesi, çevrimdışı açılma ve çevrimdışı uyarısı yok; oyun internetten açılır. |
| **v5.16** | 25 Ara 2026 | **Genel sıralama** (30 oyunun toplamı); 4×4'ten büyük tahtalar yatay; N ve S araçlarının altında "kutup" yazısı, fiziksel araçtaki gibi iki renkli piyonlar (araç rengi ayarı kaldırıldı); telefonda tek satır araç/taş alanı ve sabit tahta boyutu; yeni düğme renkleri; güncellenen bilgi kartları ve kurallar. |
| **v5.15** | 24 Ara 2026 | **Yeni ana sayfa:** Tekli Oyun ve Çoklu Oyun seçimi; Tekli 10 seviye (her seviyede 3 araç çifti, toplam 30 oyun), Çoklu'da 2×4 – 10×4 tahta ve 2–6 oyuncu; ekrana sığdırma düzeltmeleri. |
| **v5.14** | 20 Ara 2026 | **Ekran düzeni:** "Tespit taşları" yerine "İşaret taşları"; test araçları üstte, işaret taşları altta; oyun açıklaması ⓘ düğmesinin içinde (ekranda yer kaplamaz); nötr taş her yerde "Cu/Al"; oyuncu taşları kırmızı, mavi ve gri olmayan renklerde (araç renkleriyle karışmaz). |
| **v5.13** | 19 Ara 2026 | **Sesli okuma:** üç mod (Kapalı / Otomatik / Düğmeyle; düğmede köşede 🔊 Oku), cümle aralarında nefes payı, cihazdaki en doğal Türkçe sesi otomatik seçme ve Ayarlar'dan ses seçimi. Ekran/sayfa değişince konuşma ve video durur. "Alüminyum" yanlış okunuyordu (harf sınırı hatası), düzeltildi. |
| **v5.12** | 19 Ara 2026 | Nasıl oynanır videoları Kart 0 kurallarına göre yeniden kaydedildi (Tekli seviyeler, hamle −10, Çoklu seviyeler); Uzman videosu kaldırıldı. |
| **v5.11** | 28 Kas 2026 | **Oyun Kart 0'a göre yeniden düzenlendi.** Tekli: 3 seviye (2×4 N–S, 3×4 N–Demir, 4×4 S–Demir; tam puan 170/250/330), doğru +20, yanlış −5, her test −10, hepsi doğruysa +10 bonus. Çoklu: 2–4 oyuncu, hep 4×4, seviye 1 = N+S, 2 = Demir + kurayla N/S, 3 = N+S+Demir. Uzman modu ve araç çifti ayarı kaldırıldı. Kartlara **Kart 0** eklendi. Skor tablosu yalnızca Tekli Seviye 3 içindir. |
| **v5.10** | 27 Kas 2026 | **3. test aracı: S-Kutbu** (Ayarlar'dan 2 araç seçilir: Demir+N, N+S, Demir+S). **Tahta boyutları** 2×2, 2×4, 4×4, 4×6, 6×6, 6×8, 8×8; çok oyunculuda 2 kişi 16 kare, her yeni oyuncu +4 kare. **Hata analizi**: oyun sonunda ve Geçmiş ekranında nedenleriyle birlikte barlar. Kare adları (A1, B2…) karelerin içinden kenara taşındı. Animasyon sürerken hamle yapma tüm yerel modlara (yapay zekâ, çok oyunculu) genişletildi. Skor tablosu yalnızca 4×4 + Demir/N oyunlarını kapsar; çevrimiçi mod Demir+N ve kare tahtayla kalır. |
| **v5.9** | 14 Kas 2026 | Kullanım kolaylığı: Ayarlar'a **🎞 Test animasyonu (Açık/Kapalı)**. Tek kişilik oyunda test animasyonu sürerken beklemeden taş seçip koyma ve başka kareyi test etme (sonuç hemen işlenir). |
| **v5.8** | 13 Kas 2026 | Bilgisayarda menüye **🖥 Masaüstüne kısayol indir** düğmesi: Windows `.url`, Mac `.webloc`, Linux `.desktop` kısayol dosyası indirir; masaüstüne taşınır. |
| **v5.7** | 08 Kas 2026 | **📊 Geçmiş ve Analiz:** biten oyunlar bu cihazda saklanır; özet, doğruluk grafiği, malzeme bazında doğruluk, ipucu ve geçmiş listesi. |
| **v5.6** | 30 Eki 2026 | Nasıl oynanır videoları **1080p (1920×1080)** olarak yeniden kaydedildi; yazılar çok daha keskin. Videolar 3–5 MB (mobil veride biraz daha geç yüklenir). |
| **v5.5** | 30 Eki 2026 | Nasıl oynanır: başka videoya geçince önceki video ve sesli anlatım durur. Uzman modu videosu 24 testi aşınca ne olduğunu da gösterir (25. testten itibaren −1 puan). |
| **v5.4** | 30 Eki 2026 | Menüde Ayarlar, Nasıl oynanır ve Skor Tablosu diğer seçenekler gibi kutucuk düğmesi oldu; "blöflü" yazımı düzeltildi. |
| **v5.3** | 30 Eki 2026 | **Sesli sistem:** Ayarlar'da **🔊 Sesli okuma** (sıra, test tepkisi, puan ve sonuç mesajları yüksek sesle okunur; hız seçilir; varsayılan kapalı). **Nasıl oynanır?** videolarında **Sesli anlatım** düğmesi: altyazılar cihazın sesiyle okunur, konuşma sürerken video bekler. Ses cihazın kendi Türkçe sesidir; internetsiz de çalışır. |
| **v5.2** | 30 Eki 2026 | **Ayarlar ve nasıl oynanır videoları:** menüde **⚙ Ayarlar**: 4 tema (Tahta, Ceviz, Gece, Keçe), taş rengi ve test aracı rengi setleri, 4. malzeme için **bakır yerine alüminyum** seçeneği (yalnızca görünen ad değişir). Ayarlar cihazda saklanır. **Nasıl oynanır?** artık 5 kısa videolu: Tek oyunculu, Uzman modu, Yapay zekâ (blöfsüz), Yapay zekâ (blöflü), Çok oyunculu. |
| **v5.1** | 26 Eki 2026 | **Uygulamayı yükle düğmesi her zaman görünür:** tarayıcı yüklemeyi doğrudan başlatamıyorsa Chrome, Edge, Android, iPhone ve Firefox için adım adım yönerge gösterilir. Yükleme sinyali sayfa açılır açılmaz yakalanır. |\n| **v5.0** | 25 Eki 2026 | **İndirilebilir uygulama (PWA):** telefona ve bilgisayara uygulama gibi yüklenir (menüde **📲 Uygulamayı yükle** düğmesi; iPhone için "Ana Ekrana Ekle" yönergesi). Yüklenince tam ekran açılır ve internetsiz de oynanır; yeni sürüm internet varken kendini günceller. Magnet ikonu ve çevrimdışı uyarısı eklendi. |
| **v4.5** | 24 Eki 2026 | Yapay zekâya karşı oyunda ses: blöfte yapay zekâ tepkiyi açıklarken ses çalar, sıra sana dönünce "sıra sende" uyarısı gelir. |\n| **v4.4** | 24 Eki 2026 | Piyonun kareye giderkenki ses efekti daha hafif ve yumuşak yapıldı. |
| **v4.3** | 24 Eki 2026 | **Ses efektleri:** taş bırakma, piyonun uçuşu, çekme / itme / tepki yok, blöf ve itiraz, sıra sende uyarısı, zorunlu tur ve oyun sonu sesleri. Sağ üstteki 🔊 düğmesiyle kapatılır. **Çevrimiçi sıralama:** bitmiş çevrimiçi maçlar kaydedilir; sıralama (galibiyet, ortalama puan) ve son maçlar listesi. |
| **v4.2** | 24 Eki 2026 | Giriş ve kayıt formlarından örnek isim yazıları kaldırıldı. |
| **v4.1** | 24 Eki 2026 | **E-posta ile giriş (Medar gibi):** giriş ve kayıt alanı "E-posta veya kullanıcı adı"; içinde `@` varsa gerçek e-posta olarak işlenir. Yönetici panelinde kullanıcıların e-postası görünür. |
| **v4.0** | 24 Eki 2026 | **Çevrimiçi çok oyunculu mod:** arkadaşlarla farklı cihazlardan oyna. Hesap açma, **yönetici onayı** ve davet kodu; yönetici panelinde başvuruları onaylama, başkasını yönetici yapma. **Oda kurma** (5 harflik kod ya da bağlantı), kurucu oyuncu çıkarabilir, odayı devredebilir, oyunu başlatır, bitince yeni oyun açar. 2–8 oyuncu, blöf modu çevrimiçi de çalışır. Tahta ve kurallar sunucuda olduğu için hile yapılamaz. Başkasının hamlesi kendi ekranında animasyonla görünür. |
| **v3.2** | 24 Eki 2026 | **Daha anlaşılır animasyonlar:** çekmede kare yeşil yanıp piyon yuvaya yapışır, itmede kare kırmızı yanıp piyon havaya fırlar (oklar ve açıklayıcı balonla); tepki yoksa piyon sakin oturur. **Kaydırma hatası düzeltildi:** test sırasında ekran kayarsa piyon kareyle birlikte kayar, kareden çıkmaz. **Blöf modu:** menüde YZ düğmesinin üstüne alındı. Test sonrası gerçek tepkiyi sen görürsün, "Blöf yapma" ya da "Blöf yap" seçersin; rakibin açıklaması için "Blöf yapıyor (itiraz)" ya da "Doğru söylüyor (kabul)" seçeneği çıkar. Karar paneli ekrana otomatik kayar. |
| **v3.1** | 23 Eki 2026 | **Test araçlarının renkleri:** N-Kutbu piyonu kırmızı, Demir piyonu gri (hafıza yardımında araç adları da aynı renkte). Taşlar oyuncunun renginde kalır. **Skor kaydı:** oyun bitince isim girmek isteyip istemediğin sorulur; istemezsen skor "Oyun 1", "Oyun 2" gibi otomatik adla kaydedilir. **Hafıza yardımı:** aynı araçla tekrar test edilen karede tepki üst üste yazılmaz, her araç için bir kez görünür. |
| **v3.0** | 23 Eki 2026 | **Görünüm:** ahşap tahta temalı arayüz. "Test et / bayrak dik" seçenekleri yerine kare **işaret taşları** (N, S, Fe, Cu) ve altı kare **piyon test araçları**; hepsi sürükle-bırak. Taş bırakma ve çekme / itme / tepki yok animasyonları. **Yeni modlar:** yapay zekâya karşı 2 kişilik oyun, blöf modu (blöf, itiraz, puanlama), Uzman modu (24 ücretsiz test). **Oyuncu sayısı:** 8 kişiye kadar; 5+ oyuncuda tabla n×n. **Bilgi kartları:** 5 kart, ön yüzde oyun etkisi, arka yüzde fizik bilgisi. **Kural düzeltmeleri:** Seviye 2'de her turda iki araçtan birini seçme, zorunlu test, pas ve Zorunlu Tespit Turu. |
| **v2.1** | 23 Eki 2026 | Seviye 1 skoru kaydedilir; menüden en iyi 10 oyuncu görülür (skor tablosu). |
| **v2.0** | 16 Eki 2026 | Oyun tarayıcıda oynanır hâle geldi. Kurallar v1 ile aynı. |
| **v1.0** | 11 Eki 2026 | İlk sürüm: 4×4 tabla, 16 gizli madde (4 N, 4 S, 4 Fe, 4 Cu), Demir ve N-Kutbu test araçları. Seviye 1 (tek oyunculu, zamana karşı) ve Seviye 2 (2–4 oyunculu). |

## 📄 Dosyalar

| Dosya | Açıklama |
|---|---|
| [`index.html`](index.html) | Web sürümünün sayfası |
| [`style.css`](style.css) | Ahşap tema, taşlar, piyonlar ve animasyonlar |
| [`script.js`](script.js) | Oyun mantığı, yapay zekâ, blöf ve skor tablosu |
| [`cards.js`](cards.js) | Bilgi kartlarının içeriği |
| [`sw.js`](sw.js) | Uygulamanın yüklenebilmesi için; hiçbir şeyi önbelleğe almaz |
| [`pwa.js`](pwa.js) | "Uygulamayı yükle" ve masaüstü kısayolu düğmeleri |
| [`manifest.webmanifest`](manifest.webmanifest) | Uygulama bilgileri (ad, ikon, renkler) |
| [`icon.svg`](icon.svg), [`icons/`](icons/) | Uygulama ikonları |
| [`gecmis.js`](gecmis.js) | Oyun geçmişi (localStorage), analiz ekranı ve araştırma verilerinin indirilmesi |
| [`settings.js`](settings.js) | Ayarlar ekranı: tema, taş/araç renkleri, alüminyum seçeneği |
| [`konus.js`](konus.js) | Sesli okuma: `sesler/` klasöründeki kayıtları çalar, kaydı olmayan yazıları cihaz sesiyle okur. Kayıtlar [`tools/okuma_uret.py`](tools/okuma_uret.py) ile üretilir |
| [`yardim.js`](yardim.js), [`videolar/`](videolar/) | Nasıl oynanır ekranı ve 4 öğretici video (mp4, sesli ve altyazılı) |
| [`tools/anlatim.json`](tools/anlatim.json), [`tools/ses_uret.py`](tools/ses_uret.py), [`tools/video_uret.js`](tools/video_uret.js) | Video metinleri, seslendirme (Supertonic 3 yapay sesi; N ve S "nee", "see" okunur) ve videoları oyundan otomatik kaydeden betik (Playwright + ffmpeg) |
| [`ses.js`](ses.js) | Ses efektleri (tarayıcıda üretilir, ses dosyası yok) |
| [`dene.js`](dene.js) | Ana sayfadaki "Dene bakalım!" deneme masası |
| [`kutla.js`](kutla.js) | Kutlamalar: yıldızlar, konfeti, havai fişek, "Kutupların Ustası" belgesi |
| [`online.js`](online.js) | Çevrimiçi mod: giriş, onay, yönetim paneli, odalar, oyunun sunucuyla bağlantısı |
| [`supabase/`](supabase/) | Sunucu kurulumu: `01_cevrimici_oyun.sql` ve adım adım rehber |
| [`vendor/supabase.js`](vendor/supabase.js) | Supabase tarayıcı kütüphanesi (MIT lisanslı, projeye dahil) |
| [`manyetik_his.py`](manyetik_his.py) | Eski masaüstü sürümü (v1, Tkinter) |
| `README.md` | Bu tanıtım sayfası |

> **Güncelleme notu:** Her yeni sürümde `index.html` içindeki dosya bağlantılarındaki `?v=` numarası ve menüdeki sürüm yazısı birlikte artırılmalı. Böylece tarayıcılar eski dosyaları göstermez.

---

*Bilsem Proje Grubu*
