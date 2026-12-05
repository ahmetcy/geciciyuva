# GeçiciYuvam ön yüz prototipi

Hane, konut sahibi, nakliye firması ve belediye akışlarının ilk React/Vite taslağıdır. Sol üstteki demo rol seçicisinden dört görünüm arasında geçilebilir. Hane tarafında genel bakış, profil formu, konut öneri listesi/haritası, detay ve taşınma adımları; konut sahibi tarafında ilan özeti, ilan listesi/formu ve başvurular; nakliye tarafında kapasite takvimi ve iş planı; belediye tarafında tahliye özeti, kayıt takvimi ve şematik mahalle görünümü bulunur.

## Geliştirme ortamında çalıştırma

Node.js ve npm kurulduktan sonra:

```powershell
cd frontend
npm install
npm run dev
```

## Mevcut durum

- Arayüz durumu tarayıcı belleğinde tutulur; sayfa yenilenince demo değişiklikleri sıfırlanır.
- Konut, profil ve tarih bilgileri kurgusaldır.
- Harita OpenStreetMap kutucuklarını kullanır; konut koordinatları örnek amaçlıdır.
- Ulaşım süreleri temsili gösterilir; gerçek rota veya toplu taşıma hesabı yapılmaz.
- Nakliye kapasitesi ve belediye tahliye kayıtları yalnızca arayüz demosudur; gerçek atama, dışa aktarma veya belediye entegrasyonu yapılmaz.
- API bağlantısı henüz eklenmemiştir.

## Sonraki entegrasyon noktaları

- `GET /households/{id}` ve `PUT /households/{id}`: hane profili
- `GET /housing/recommendations?household_id={id}`: konut önerileri
- `POST /matches/{id}/decision`: kabul/ret kararı
- `GET /households/{id}/move-status`: taşınma zaman çizelgesi

Bu uç noktalar arkadaşınla API sözleşmesini kararlaştırmak için başlangıç önerisidir; kesinleştirilmiş backend gereksinimi değildir.
