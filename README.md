# Raunt · Boks Antrenman Zamanlayıcısı

Raunt, torba ve gölge boks antrenmanı için yapılmış bir round zamanlayıcısı. Round sırasında kombinasyonları sesli okur ("jab, cross, hook"), zili ve son saniye uyarısını çalar, biten antrenmanları bir günlükte tutar. Sunucu yok, bütün veriler tarayıcının **LocalStorage**'ında saklanıyor.

> Web Geliştirme + Yapay Zeka eğitim programının 2. hafta projesi.

**Canlı demo:** _buraya Netlify linkini ekle_

![Round ekranı](docs/round.png)

| Başlangıç ekranı | Günlük ve istatistikler | Telefonda |
| --- | --- | --- |
| ![Antrenman](docs/antrenman.png) | ![Günlük](docs/gunluk.png) | ![Mobil](docs/mobil.png) |

## Özellikler

- **Round zamanlayıcısı:** hazırlık, round ve dinlenme fazları. Round sayısı ve süreler ayarlanabiliyor; hazır şablonlar var (Amatör maç, Torba, HIIT, Profesyonel).
- **Sesli kombinasyon okuma:** round boyunca rastgele aralıklarla kombinasyon seçip Web Speech API ile okuyor. Seviye (Kolay/Orta/Zor), okuma sıklığı ve okuma şekli (isimle ya da numarayla) seçilebiliyor.
- **Sentezlenmiş sesler:** zil, son 10 saniye tahta tıkırtısı ve geri sayım bipleri Web Audio API ile üretiliyor. Projede hiç ses dosyası yok.
- **Kombinasyon yönetimi (CRUD):** kendi kombinasyonlarını ekleyebilir, düzenleyebilir ve silebilirsin. Hazır kombinasyonları tek tek açıp kapatabilirsin. Girdi doğrulanıyor: bilinmeyen hareket ya da tekrar eden kombinasyon kabul edilmiyor.
- **Antrenman günlüğü (CRUD):** antrenman bitince round, süre, kombo sayısı, zorluk (1–10) ve not kaydediliyor. Kayıtlar düzenlenip silinebiliyor.
- **İstatistikler:** güncel ve en uzun günlük seri, toplam round ve süre, son 7 günün grafiği.
- **Yedekleme:** tüm veriler JSON olarak indirilip başka bir cihaza yüklenebiliyor.
- **Kullanım detayları:** boşluk tuşuyla başlatma ve duraklatma, antrenman sırasında ekranın kapanmaması (Wake Lock API), mobil uyumlu alt menü, erişilebilirlik etiketleri.

## Kullanılan teknolojiler

| Alan | Seçim |
| --- | --- |
| Kütüphane | React 19 |
| Derleme | Vite |
| Stil | Tailwind CSS v4 |
| Fontlar | Bebas Neue, Inter (`@fontsource` ile pakete gömülü) |
| Veri | LocalStorage (`useLocalStorage` hook'u) |
| Tarayıcı API'leri | Web Audio, Web Speech, Screen Wake Lock |
| Yayın | Netlify |
| Yapay zeka | Claude (Anthropic) |

## Kurulum

Node.js 20 veya üstü gerekiyor.

```bash
git clone https://github.com/KULLANICI_ADIN/raunt.git
cd raunt
npm install
npm run dev
```

Tarayıcıda `http://localhost:5173` adresini aç.

| Komut | Ne yapar |
| --- | --- |
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` | `dist/` klasörüne üretim derlemesi |
| `npm run preview` | Derlenmiş sürümü yerelde çalıştırır |
| `npm run lint` | Oxlint ile kod kontrolü |

## Yayına alma (Netlify)

`netlify.toml` dosyası hazır (build komutu `npm run build`, yayın klasörü `dist`).

1. Projeyi GitHub'a yükle.
2. Netlify'da **Add new site → Import an existing project → GitHub** adımlarını izleyip depoyu seç.
3. Ayarlar dosyadan otomatik okunur, **Deploy**'a bas.

Daha hızlı bir yol: `npm run build` çalıştırıp oluşan `dist` klasörünü [app.netlify.com/drop](https://app.netlify.com/drop) sayfasına sürükle.

## Proje yapısı

```
src/
├── App.jsx                  Sekmeler, LocalStorage durumu, yedek alma/yükleme
├── pages/
│   ├── Workout.jsx          Zamanlayıcı ekranı, kombinasyon okuma, sesler
│   ├── Combos.jsx           Kombinasyon listesi ve ekleme/düzenleme formu
│   ├── History.jsx          Günlük, istatistikler, haftalık grafik
│   └── Settings.jsx         Süreler, ses, veri yönetimi
├── components/
│   ├── ui.jsx               Button, Card, Segmented, Stepper, Modal...
│   └── SessionSummary.jsx   Antrenman sonu kaydetme penceresi
├── hooks/
│   ├── useWorkout.js        Zamanlayıcı motoru (faz geçişleri, duraklatma)
│   ├── useLocalStorage.js   LocalStorage ile senkron useState
│   └── useWakeLock.js       Ekranı açık tutma
└── lib/
    ├── combos.js            Hareketler, hazır kombinasyonlar, ayrıştırma, rastgele seçim
    ├── audio.js             Zil, tıkırtı, bip ve konuşma sentezi
    ├── stats.js             Seri, toplamlar, son 7 gün
    ├── settings.js          Varsayılanlar ve şablonlar
    ├── effort.js            Zorluk etiketleri
    └── format.js            Süre, tarih, id yardımcıları
```

## Veri modeli

LocalStorage'da dört anahtar var. Hepsi `v1` ile versiyonlandı, böylece ileride şema değişirse taşıma yapılabilir.

```js
// raunt.settings.v1
{ rounds: 6, roundSec: 180, restSec: 60, prepSec: 10, warnSec: 10,
  level: 'medium', callPace: 'normal', callStyle: 'names',
  voice: true, volume: 0.8, speechRate: 1.1 }

// raunt.sessions.v1: antrenman kayıtları
[{ id, date: '2026-12-06T19:30:00.000Z', roundsCompleted: 6, roundsPlanned: 6,
   roundSec: 180, restSec: 60, workSec: 1080, combosCalled: 162,
   level: 'medium', effort: 7, note: 'Sol hook’ta dirsek açılıyor' }]

// raunt.customCombos.v1: kullanıcının kombinasyonları
[{ id: 'c:…', moves: ['1', '2', 'slip', '2', '3'], level: 'medium', builtin: false }]

// raunt.disabledCombos.v1: kapatılan kombinasyonların id'leri
['b:1-6', 'c:…']
```

Kombinasyonlarda boksun numara sistemi kullanılıyor: 1 jab, 2 cross, 3 lead hook, 4 rear hook, 5 lead uppercut, 6 rear uppercut. Savunma hareketleri `slip`, `roll`, `pivot` ve `back` ile yazılıyor.

## Yapay zeka kullanımı

Geliştirme boyunca **Claude** (Anthropic) kullandım. Hangi aşamada ne için kullandığım aşağıda.

### 1. Fikir ve planlama
Eğitimin proje yönergesini Claude'a verip kendi ilgi alanlarıma uygun fikirler istedim. Gelen öneriler arasından (içerik planlayıcı, gitar pratik defteri, iş başvuru takibi) kapsamı küçük ama demosu etkileyici olduğu için boks zamanlayıcısını seçtim. Ekranlar (Antrenman, Kombolar, Günlük, Ayarlar) ve yukarıdaki veri modeli bu aşamada çıktı.

### 2. Kod üretimi
Projenin iskeletini, zamanlayıcı motorunu (`useWorkout`), ses sentezini ve sayfa bileşenlerini Claude yazdı. Teknik kararlardan bazıları:
- **Kaymayan zamanlayıcı:** Saniye saymak yerine her fazın bitiş zamanı (`performance.now()` ile) saklanıyor ve kalan süre ondan hesaplanıyor. Böylece tarayıcı `setInterval`'ı geciktirse de süre şaşmıyor.
- **Ses dosyası kullanmamak:** Zil sesi, farklı hızlarda sönen birkaç sinüs dalgasının toplamı olarak üretiliyor.
- **Ağırlıklı rastgele seçim:** Seçilen seviyedeki kombinasyonlar 3 kat daha sık geliyor ve aynı kombinasyon üst üste gelmiyor.

### 3. Test ve hata ayıklama
Uygulama, Playwright ile otomatik tarayıcı testlerinden geçirildi: tam bir antrenman akışı, duraklatma, dinlenmeyi atlama, kaydetme ve hatalı kombinasyon girişi denendi. Bu süreçte bulunan ve düzeltilen hatalar:
- **Türkçe büyük harf hatası:** Sayfa `lang="tr"` olduğu için CSS'teki `uppercase` "slip" kelimesini "SLİP" yapıyordu. Hareket adları artık JavaScript'teki `toUpperCase()` ile büyütülüyor.
- **Fazladan tick:** Antrenman bittikten sonra React yeniden çizmeden önce bir interval tick'i daha çalışabiliyordu. Bu da son round'u iki kez saydırabilirdi. `runningRef` koruması eklendi.
- **Mobil menü taşması:** Üstteki sekmeler 390 px genişlikte ekrana sığmıyordu. Mobilde alt menüye geçildi.
- **Lint uyarıları:** Render sırasında ref'e yazma (`useLayoutEffect`'e taşındı) ve bileşen dosyasından sabit dışa aktarma (`lib/effort.js`'e taşındı).

### 4. Dokümantasyon
Bu README'nin taslağını Claude hazırladı, ben gözden geçirip düzenledim.

### Benim katkım ve doğrulamam
_Buraya kendi yaptıklarını yaz: kodda neyi okuyup anladın, neyi değiştirdin, kendi antrenmanında denerken ne fark ettin. Örneğin: "Torba antrenmanında denedim, kombinasyon aralığını şu yüzden değiştirdim..."_

## Bilinen sınırlamalar

- Sesli okuma tarayıcının hazır seslerini kullanıyor. Ses kalitesi cihaza göre değişiyor; bazı Android tarayıcılarında İngilizce ses yüklü olmayabilir.
- iOS'ta sesin çalışması için antrenmanın bir dokunuşla başlatılması gerekiyor (tarayıcı kuralı). "Başla" butonu bunu zaten sağlıyor.
- Veriler yalnızca o tarayıcıda duruyor. Tarayıcı verilerini temizlersen günlük de silinir, bu yüzden düzenli olarak yedek al.

## Lisans

MIT
