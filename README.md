# Namaz Experience

Tarayıcıda çalışan 3D namaz öğrenme simülasyonu (Three.js). Uygulama Hanefî mezhebine göre hazırlanmıştır, eğitim amaçlıdır.

- Dört mod: Öğren (altı ders, mini sınavlar), Abdest (cami avlusunda, şadırvanda oturarak, 16 adım, su israfı uyarısıyla), Kendin yap, Tam namaz
- On iki ortam: Süleymaniye, Sultanahmet ve Ayasofya esinli camiler, Mescid-i Haram (Kâbe’ye karşı namaz), dört ev sahnesi (biri renkli çocuk odası), dört doğa sahnesi
- Kız ve erkek çocuk, erkek ve kadın karakterler; kıyafet ve seccade seçimi, serbest keşif
- Görsel efektler: düzlemsel yansıma, parçacıklar, kenar ışığı, bloom (Ayarlar, Grafik kalitesi: Orta ve Yüksek)
- Çocuk karakter seçilince renkli arayüz, kıza ve erkeğe ayrı renkte oda, çocuk seccadeleri; erkeklere küçük beyaz takke (abdestte çıkar)
- Sureler internet varken hafız tilavetiyle, dualar ve tesbihler karakterin yapay sesiyle dinlenir
- Sure ve dua kütüphanesi, Türkçe ve İngilizce arayüz

## Çalıştırma

Derleme adımı yoktur. Klasörü bir web sunucusuyla aç:

    python3 -m http.server 8000

Sonra `http://localhost:8000` adresine git.

## Lisanslar

İnsan modelleri Microsoft Rocketbox (MIT), Kur'an metni quran-json (CC BY 4.0), 3D motoru three.js (MIT). Sesler Supertonic 3 ile üretildi (OpenRAIL-M); adam, kadın, kız ve erkek çocuk için ayrı ses paketi vardır. Hafız tilaveti (Sa'd el-Gâmidî) depoya eklenmedi; [semarketir/quranjson](https://github.com/semarketir/quranjson) adresinden çalışma anında akar. Ayrıntı: `assets/lisanslar.txt`.
Türkçe ve İngilizce anlamlar bu proje için yazılmıştır, resmî meal değildir.
