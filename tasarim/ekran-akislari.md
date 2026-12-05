# Geçici Barınma ve Taşınma Platformu — MVP Ekran Akışları

Bu belge, ara rapordaki dört kullanıcı rolü için ilk arayüz kapsamını tanımlar. İlk prototip sentetik verilerle çalışır. Gerçek belediye entegrasyonu, gerçek ilan doğrulaması ve gerçek toplu taşıma süreleri bu ilk ekran taslağının kapsamına dahil değildir.

## MVP kapsamı

- Hane, geçici konut önerilerini arar ve değerlendirir.
- Konut sahibi ilan ve müsaitlik bilgisi girer.
- Nakliye firması kapasite ve uygun günlerini bildirir.
- Belediye tahliye kayıtları ile eşleşme ve taşınma durumlarını izler.
- Harita, örnek konumları gösterir. Rota süresi varsa temsili olduğu açıkça belirtilir.

## Ortak uygulama çerçevesi

- Üst bölüm: ürün adı, aktif rol, bildirim alanı ve profil menüsü.
- Yan gezinme: aktif role göre değişen sayfalar.
- Ana içerik: başlık, kısa açıklama, ana eylem ve durum/özet kartları.
- Durumlar: yükleniyor, boş liste, hata ve başarılı kayıt görünümleri.
- Mobil görünüm: yan gezinme dar ekranda açılır menüye dönüşür.

## Rol akışları

### 1. Hane halkı

`Karşılama → Hane profilini oluştur → İhtiyaç ve bütçe bilgilerini gir → Konut önerilerini incele → Haritada/liste görünümünde karşılaştır → Konut detayını aç → Öneriyi kabul et veya reddet → Eşleşme ve taşınma durumunu izle`

**Ekranlar**

1. **Hane paneli:** profil tamamlama durumu, tahliye tarihi, son öneriler ve mevcut süreç durumu.
2. **Hane profili:** hane büyüklüğü, kira bütçesi, eski konum, okul/iş konumları, erişilebilirlik ihtiyacı ve kabul edilebilir ulaşım süresi.
3. **Konut önerileri:** filtreler, liste/harita geçişi, kira, uygunluk özeti ve temsili ulaşım süresi.
4. **Konut detayı:** konut özellikleri, müsaitlik tarihi, uygunluk gerekçeleri ve kabul/ret eylemleri.
5. **Taşınma takibi:** eşleşme durumu, planlanan tarih, firma ve sonraki adım.

### 2. Konut sahibi

`Konut paneli → Yeni ilan oluştur → Konum, kira, özellik ve müsaitlik gir → Önizle → İlanı kaydet → İlan durumunu ve eşleşme talebini izle`

**Ekranlar**

1. **İlanlarım:** ilan durumu, kira ve müsaitlik özeti.
2. **İlan oluştur/düzenle:** adres/konum, kira bedeli, oda bilgisi, erişilebilirlik özellikleri ve müsaitlik tarihi.
3. **İlan detayı:** ilan bilgileri ve varsa eşleşme önerisi.

### 3. Nakliye firması

`Firma paneli → Firma bilgisi → Günlük kapasite ve uygun günleri gir → Atanan işleri gör → İş durumunu güncelle`

**Ekranlar**

1. **Firma paneli:** bugünkü/ yaklaşan iş sayısı ve kapasite özeti.
2. **Kapasite takvimi:** gün bazında araç/ekip kapasitesi ve uygunluk.
3. **İş planı:** atanmış taşıma işleri, tarih ve durum.

### 4. Belediye

`Belediye paneli → Tahliye kayıtlarını gör → Kayıt/takvim detayını aç → Eşleşme ve taşınma ilerlemesini izle → İlçe özetlerini incele`

**Ekranlar**

1. **Genel bakış:** toplam tahliye kaydı, eşleşme oranı, yaklaşan son tarihler ve taşınma durumu.
2. **Tahliye takvimi:** hane bazında tahliye tarihi, süreç durumu ve filtreler.
3. **Harita ve bölgesel görünüm:** örnek konutlar ve tahliye yoğunluğu.
4. **Kayıt detayı:** ilgili hanenin süreç adımları ve eşleşme/taşınma bilgisi.

## Ön yüz bileşenleri

- Rol seçici/rol gezinmesi
- Özet kartı
- Durum etiketi
- Hane ve konut form alanları
- Filtre paneli
- Konut öneri kartı
- Harita ve harita işaretçisi
- Takvim/kapasite görünümü
- Boş liste, hata ve başarı mesajları

## Harita ve veri gösterimi notları

- Harita işaretçisi konutun yaklaşık konumunu ve seçili durumunu gösterir.
- Liste ve harita seçimi birbirini günceller.
- Rota servisi bağlanana kadar ulaşım süresi “temsili” etiketiyle sunulur.
- Demo kişisel verileri ve konumları kurgusal olmalıdır.

## İlk tasarım kontrol listesi

- [ ] Hane akışında profil → öneri → kabul/ret adımları anlaşılır.
- [ ] Konut kartında kira, müsaitlik, uygunluk gerekçesi ve ulaşım bilgisi görünür.
- [ ] Harita ve liste görünümü aynı seçili konutu gösterir.
- [ ] Konut sahibi ilanı kaydedip kendi ilanlarında görebilir.
- [ ] Nakliye firması günlük kapasitesini ve atanmış işini görebilir.
- [ ] Belediye tahliye ve taşınma durumlarını tek panelde izleyebilir.
- [ ] Boş liste ve hata durumlarında kullanıcıya sonraki adım söylenir.
- [ ] Temsili rota bilgisi gerçek ölçüm gibi sunulmaz.
