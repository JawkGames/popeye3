# Popeye Brick – çalışma notları

Tuğla kırma (blok kırma) türünde dikey mobil oyun: Popeye teknesinde durur, başının üstündeki tahtayla ıspanak konservesini sektirir, sandıkları kırar.
Canvas 2D + ES modülleri, bağımlılık yok. Kod `js/`, giriş `index.html` (`js/main.js`). Kullanıcı Türkçe yazar.

## Kurallar (her değişiklikte)
- **Mobil oyun (Android uygulaması).** Son ürün AAB (Google Play) + test APK. Tarayıcı sürümü yalnız test içindir. Dikey (sensorPortrait), gerçek tam ekran.
- Her değişiklikte `js/config.js` → `META.surum` artırılır (Android `versionName` buradan okunur). Sürüm geçmişi `NOTLAR.md`'ye yazılır.
- Kontrol: `find js scripts -name '*.js' -exec node --check {} \;`. Oyun mantığı tarayıcısız denenebilir (Node ile `js/game.js` içe aktarılır; DOM gerekmez).
- Görsel test / ekran görüntüsü kullanıcı istemedikçe yok.
- Commit'ten sonra kullanıcıya commit'e sabitli test linki verilir: `https://raw.githack.com/JawkGames/<repo>/<commit>/index.html`
- Android derlemesi yalnız kullanıcı isteyince: `main` → `mobil` dalına gönderilir (`.github/workflows/derle.yml`), APK + AAB "son" sürüm sayfasına yüklenir. AAB'den önce: reklam kimlikleri gerçek mi (`AD_CONFIG`, test kimliği `ca-app-pub-3940256099942544` yok), `isTestMode: false`.
- Arayüz yazıları yalnız `js/lang/<kod>.js` (16 dil). Yeni anahtar: en + tr yeter, eksik anahtar İngilizceden düşer. Dil seçimi pencereli liste (`_lang`).
- Ses düğmesi 3 adım: müzik kapalı → hepsi kapalı → hepsi açık (`audio.cycleSound`).
- Tam ekran düğmesi (sağ üst, yalnız tarayıcıda) + O tuşu. Dokunmatik tuşlar (◀ ▶ çapa) bilgisayarda da görünür.
- Yükleme ekranı: kapak siyah-beyazdan soldan sağa renklenir, dolunca ana menü açılır.

## Yapı (veri odaklı)
- `js/config.js`: tüm sayılar. Yeni sandık türü = `BRICKS` satırı + `js/cizim/nesneler.js` `BRICK_DRAW` çizicisi. Yeni güç = `POWERS` satırı + `ICON` çizicisi + `game.js` `applyPower` + dil dosyalarında `p.<id>`. Yeni dünya = `WORLDS` satırı + `cizim/sahne.js` `SCENERY` çizicisi + dil `w` dizisi.
- `js/levels.js`: elle çizilen desenler `HAND` (12 sütun; `.` boş, `*` palet rengi, `a..h` renk, `S` demir, `X` çelik, `T` barut fıçısı, `C` hazine) + şekil üretici `SHAPES` (tohumlu, simetrik). Her dünyanın 1., 4., 7. ve 10. bölümü elle çizilmiş desen, diğerleri üretilir. Çelikle dört yanı kapanan sandık kalmaz.
- `js/game.js` mantık (sabit adım 1/60, top fiziği 4 alt adım), `js/render.js` çizim (arka plan + sandık görselleri önbellekte), `js/ui.js` arayüz, `js/input.js` girdi, `js/audio.js` ses + kodla müzik, `js/ads.js` AdMob, `js/save.js` kayıt (`popeyebrick.v1`).
- Görseller tamamen kodla çizilir (`js/cizim/`); Popeye çizimi `popeye.js` (1929 çizgi roman görünümü, PopeyeDigDog'dan).
- İkonlar `tools/ikon.html` ile çizilir; `.github/workflows/ikon.yml` `js/cizim/**` değişince yeniden üretip depoya yazar (`assets/icons`, `android-res`).

## Reklam (AdMob, gerçek)
- Uygulama `ca-app-pub-7983529419004158~2762984305`, geçiş `/4838804108`, ödüllü geçiş `/1310301833`, ödüllü `/1314171261`.
- Geçiş: bölüm sonunda "Sonraki Bölüm" (en az 70 sn arayla). Kısa ödüllü: bölüm puanını ikiye katla. Uzun ödüllü: oyun bitince kaldığın yerden devam (3 can, aynı sandıklar).
