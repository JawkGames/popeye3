# Popeye Brick — notlar

## Oyun
- Dikey tuğla kırma. Popeye teknesinde, başının üstünde tahta taşır; ıspanak konservesi tahtadan seker. Konserve denize düşerse can gider.
- 6 dünya × 10 bölüm = 60 bölüm: Güneşli Liman, Gün Batımı Koyu, Mercan Adası, Fırtınalı Deniz (yağmur + şimşek), Buzdağı Suları (kar), Hazine Koyu (gece).
- Sandıklar: renkli tahta sandık (1 vuruş), demir kuşaklı sandık (2 vuruş, dünya ilerledikçe +0,5), çelik levha (kırılmaz), barut fıçısı (çevresindeki 8 kareyi patlatır, zincirleme), hazine sandığı (her zaman güç düşürür).
- Güçler (`POWERS`): Ispanak (tahta büyür 22 sn), Üçlü Konserve (her konserve üçe ayrılır, en çok 9), Top Atışı (12 sn gülle), Çapa (20 sn konserve tahtaya yapışır, dokununca fırlar), Sakin Deniz (16 sn yavaş), Ateşli Konserve (9 sn sandıkları delip geçer), Güvenlik Ağı (18 sn, bir konserveyi kurtarır), Ekstra Can, Delik Tekne (kötü: tahta küçülür 12 sn).
- Martılar uçar; konserve çarpınca yön değiştirir, martı düşer (+150). Gülleler de düşürür.
- Puan: sandık puanı + dünya × 10, tekneye dokunmadan art arda kırınca %10'ar artar (en çok 2 kat). Her 25.000 puanda +1 can (en çok 6).
- Konserve hızı: 300 + bölüm × 2,6 + bölüm içinde saniyede 3,2 (en çok 520).
- Uzun süre (8 sn) hiçbir sandığa değilmezse sekme açısı biraz bozulur (sonsuz döngü olmasın).
- Kontrol: parmakla sürükle (tahta parmağı izler), kısa dokunuş = fırlat; ◀ ▶ ve çapa tuşları; klavye ←/→ (A/D), Boşluk/↑ fırlat, P/Esc duraklat, O tam ekran.

## Sesler (CC0 — https://github.com/wyzowl/sfx-kit, OGG; PopeyeDigDog'dan)
| Dosya | Kaynak ses | Kullanım |
|---|---|---|
| click | interface/click-button-medium | düğmeler |
| boom | booms-and-bass/boom-hit-strong | barut fıçısı |
| gem | money/money-coin-drop | hazine sandığı |
| pickup | notifications/notification-success-sparkle | güç alma |
| wobble | notifications/notification-failure-wobble | kötü güç |
| shield | impacts/impact-light-firm | çelik levha, çapa, ağ |
| life | notifications/notification-success-flourish | +1 can |
| die | notifications/notification-failure-fall | can gitti |
| clear | notifications/notification-success-fanfare | bölüm tamam |
| gameover | notifications/notification-failure-low | oyun bitti |
| victory | celebration/celebration-fireworks | 60 bölüm bitti |
| harpoon | swishes-and-zips/zip-out-medium | top atışı |
| squash | impacts/impact-medium-firm | martı düştü |
| fire | whooshes/whoosh-medium-hard | ateşli konserve |
| warp | bounce-spin-zoom/move-zoom-in | bölüm başı |
| pop, crash, treat | (yedek) | — |
Sandık vuruşu, tahtaya sekme, suya düşme ve müzikler kodla üretilir (`audio.js` `blip`, `splash`, `TUNES`).

## Sürüm geçmişi
- v1.0.1: Popeye büyüdü (tahtayı başının üstünde taşır), deniz biraz aşağı indi, bildirimler küçüldü.
- v1.0.0: İlk sürüm. 60 bölüm, 9 güç, martılar, 6 dünya, 16 dil, AdMob (geçiş, ödüllü, ödüllü geçiş), kodla çizilen tüm görseller, ikon üretim iş akışı.
