# Namaz Experience

Tarayıcıda çalışan 3D namaz öğrenme simülasyonu (Three.js). Uygulama Hanefî mezhebine göre hazırlanmıştır, eğitim amaçlıdır.

- Dört mod: Öğren (altı ders, mini sınavlar), Abdest (14 adım), Kendin yap, Tam namaz
- On ortam: iki Osmanlı camisi, dört ev sahnesi (biri renkli çocuk odası), dört doğa sahnesi
- Kız ve erkek çocuk, erkek ve kadın karakterler; kıyafet ve seccade seçimi, serbest keşif
- Çocuk karakter seçilince renkli arayüz ve çocuk seccadeleri
- Anlatım, tekbir ve tesbihler için yapay ses (tilavet değildir)
- Sure ve dua kütüphanesi, Türkçe ve İngilizce arayüz

## Çalıştırma

Derleme adımı yoktur. Klasörü bir web sunucusuyla aç:

    python3 -m http.server 8000

Sonra `http://localhost:8000` adresine git.

## Lisanslar

İnsan modelleri Microsoft Rocketbox (MIT), Kur'an metni quran-json (CC BY 4.0), 3D motoru three.js (MIT). Sesler Piper ile üretildi: Türkçe fahrettin (CC0), İngilizce ljspeech (kamu malı), Arapça kareem (lisansı belirsiz, gerçek bir hoca kaydıyla değiştirilmesi önerilir). Ayrıntı: `assets/lisanslar.txt`.
Türkçe ve İngilizce anlamlar bu proje için yazılmıştır, resmî meal değildir.
