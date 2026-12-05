# Hane Halkı — İlk Ekran Taslağı

Bu taslak, React arayüzüne aktarılmadan önce hane kullanıcısının temel akışını netleştirir. İsimler, tarihler, adresler ve fiyatlar yalnızca arayüz örneği için kurgusaldır.

## Hedef akış

`Genel bakış → Profil bilgilerini tamamla → Konut önerilerini incele → Bir önerinin ayrıntısını gör → Kabul/ret kararı ver → Taşınma sürecini izle`

## Ekran 1: Hane genel bakışı

```text
┌─────────────────────────────────────────────────────────────────────┐
│ GeçiciYuvam                         Bildirimler     Hane hesabı     │
├──────────────────┬──────────────────────────────────────────────────┤
│ Genel Bakış      │ Merhaba, Ayşe                                     │
│ Hane Profilim    │ Tahliye sürecindeki adımları buradan takip edin.  │
│ Konut Önerileri  │                                                  │
│ Taşınma Sürecim  │ [Tahliye tarihi] [Aylık bütçe] [Profil tamamlığı] │
│                  │                                                  │
│                  │ Profiliniz eksik             [Profili tamamla →] │
│                  │                                                  │
│                  │ Size uygun konut önerileri    [Tümünü gör →]     │
│                  │ ┌──────────────────────┐ ┌─────────────────────┐ │
│                  │ │ Konut kartı          │ │ Konut kartı         │ │
│                  │ │ Kira, özellik, skor  │ │ Kira, özellik, skor │ │
│                  │ └──────────────────────┘ └─────────────────────┘ │
│                  │                                                  │
│                  │ Süreç durumu: Profil tamamlanıyor → Öneri bekliyor│
└──────────────────┴──────────────────────────────────────────────────┘
```

### Görsel öncelik

- İlk bakışta tahliye tarihi ve bir sonraki yapılacak iş anlaşılmalı.
- Profil tamamlanmadıysa konut önerilerinden önce profil tamamlama çağrısı öne çıkmalı.
- Konut önerisi yoksa boş ekran yerine neden öneri bulunmadığı ve profil/tarih kontrolü gösterilmeli.

## Ekran 2: Hane profili

Formu tek uzun sayfa yerine üç bölümde sun:

### A. Hane bilgileri

| Alan | Tür | Gerekli mi? | Not |
|---|---|---:|---|
| Hane kişi sayısı | Sayı | Evet | En az 1 |
| Özel erişilebilirlik ihtiyacı | Seçim/çoklu seçim | Evet | Yok, asansör gerekli, giriş katı tercih edilir, diğer |
| İhtiyaç açıklaması | Kısa metin | Hayır | Yalnızca “diğer” seçilince gösterilebilir |

### B. Konum ve ulaşım

| Alan | Tür | Gerekli mi? | Not |
|---|---|---:|---|
| Mevcut mahalle/ilçe | Metin veya konum seçici | Evet | Demo için ilçe/mahalle yeterli |
| İş konumu | Metin veya konum seçici | Hayır | Birden fazla iş konumu ileride ele alınabilir |
| Okul konumu | Metin veya konum seçici | Hayır | Birden fazla okul konumu ileride ele alınabilir |
| Kabul edilebilir en uzun ulaşım süresi | Dakika | Evet | Varsayılan değer raporda 60 dakika |

### C. Bütçe ve tahliye

| Alan | Tür | Gerekli mi? | Not |
|---|---|---:|---|
| Aylık kira bütçesi | Para | Evet | Pozitif değer |
| Tahliye son tarihi | Tarih | Evet | Demo verisinde kurgusal tarih |
| Taşınma için tercih edilen dönem | Tarih aralığı | Hayır | Planlayıcıya yardımcı bilgi |

**Eylemler:** `Geri`, `Taslağı kaydet`, `Profili tamamla`.

**Doğrulama:** Zorunlu alanı boş bırakınca alan yanında açıklama göster; hatada kullanıcının girdiği değerleri koru. Kira bütçesi ve dakika alanlarında sıfır/negatif değer kabul etme.

## Ekran 3: Konut önerileri

```text
┌─────────────────────────────────────────────────────────────────────┐
│ Konut önerileri                         [Liste] [Harita]             │
│ Profil koşullarınıza uyan seçenekler                                 │
├───────────────────────────────┬─────────────────────────────────────┤
│ Filtreler                     │ Harita veya öneri listesi           │
│ Kira üst sınırı               │                                     │
│ Ulaşım süresi üst sınırı      │ ┌─────────────────────────────────┐ │
│ Erişilebilirlik               │ │ Konut kartı                      │ │
│ Müsaitlik tarihi              │ │ 18.500 TL/ay · Örnek Mahalle     │ │
│                               │ │ Uygunluk 86/100                  │ │
│ [Filtreleri temizle]          │ │ 42 dk ulaşım · Temsili süre      │ │
│                               │ │ Asansörlü · 1+1 · Müsait         │ │
│                               │ │ [Detayı incele]                  │ │
│                               │ └─────────────────────────────────┘ │
└───────────────────────────────┴─────────────────────────────────────┘
```

Her öneri kartında gösterilecek bilgiler:

- Aylık kira ve yaklaşık konum
- Oda/konut özellikleri
- Müsaitlik tarihi
- Uygunluk skoru
- Uygunluk gerekçelerinden en fazla üçü
- Ulaşım süresi ve bunun gerçek/temsili olduğuna dair etiket
- `Detayı incele` eylemi

Skor tek başına açıklama sayılmamalı. Örnek gerekçeler: `Bütçenize uyuyor`, `Asansör ihtiyacınızı karşılıyor`, `Ulaşım sınırınız içinde`.

## Ekran 4: Konut ayrıntısı ve karar

- Kira, oda bilgisi, müsaitlik tarihi ve konut özellikleri
- Harita üzerinde yaklaşık konum
- İş/okul ulaşım süreleri; temsiliyse görünür bir etiket
- Bu önerinin neden uygun bulunduğu
- `Öneriyi kabul et` ve `Uygun değil` eylemleri
- Ret durumunda isteğe bağlı kısa neden: bütçe, konum, erişilebilirlik, tarih, diğer

Kullanıcı onay vermeden kira sözleşmesi veya kesin rezervasyon oluştuğu izlenimi verilmemeli. İlk prototipte kabul eylemi yalnızca öneri durumunu `hane onayı bekleniyor / kabul edildi / reddedildi` olarak günceller.

## Ekran 5: Taşınma sürecim

Zaman çizelgesi:

1. Profil tamamlandı
2. Konut önerildi
3. Hane kararı
4. Konut sahibi onayı
5. Nakliye firması ve tarih planlandı
6. Taşınma tamamlandı

Her adım için durum, tarih ve sonraki beklenen eylem gösterilir. Henüz eşleşme yoksa kullanıcıya konut önerilerine dönme bağlantısı sunulur.

## Hane arayüzü için örnek durumlar

- **İlk ziyaret:** profil yok; `Profil oluştur` ana eylemi görünür.
- **Eksik profil:** tamamlanma göstergesi ve eksik bölüm bağlantısı görünür.
- **Öneri yok:** filtreleri ve profil koşullarını kontrol etme önerisi çıkar; yeni ilan bekleme durumu açıklanır.
- **Öneri mevcut:** liste ve harita görünümü seçilebilir.
- **API/bağlantı hatası:** tekrar deneme eylemi çıkar; form verileri korunur.
- **Kabul sonrası:** öneri kartı durum değiştirir ve taşınma süreci sayfasına bağlantı verir.

## Arkadaşınla API sözleşmesi için hane alanları

İlk taslak veri nesnesi:

```json
{
  "household_size": 3,
  "monthly_budget": 20000,
  "current_location": "Örnek Mahalle",
  "work_location": "Örnek İş Merkezi",
  "school_location": "Örnek Okul",
  "max_travel_minutes": 60,
  "accessibility_needs": ["elevator"],
  "evacuation_deadline": "2027-02-15"
}
```

Bu yalnızca arayüz ve API görüşmesi için taslaktır; kesin alan adları ve veri biçimleri arkadaşınla birlikte kararlaştırılmalı.

## React bileşenlerine ilk bölünme

- `HouseholdLayout`: başlık ve rol gezinmesi
- `HouseholdOverviewPage`: özet ve sonraki eylem
- `HouseholdProfileForm`: profil bölümleri ve doğrulama
- `HousingRecommendationsPage`: filtreler, liste/harita görünümü
- `HousingCard`: tek konut önerisi
- `HousingDetailPanel`: konut ayrıntısı ve kabul/ret
- `MoveTimeline`: taşınma sürecinin adımları
- `MapView`: Leaflet haritası; veri yokken yer tutucu görünüm
