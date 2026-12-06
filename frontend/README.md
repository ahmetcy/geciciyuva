# GeçiciYuva demo arayüzü

React ve Vite arayüzü hane halkı, konut sahibi, nakliye firması ve belediye ekranlarını sunar. Önce [FastAPI backend'ini başlatın](../backend/README.md), ardından bu dizinde:

```sh
npm ci
npm run dev
```

Vite varsayılan olarak [localhost:5173](http://localhost:5173) adresinde çalışır. Ön yüz varsayılan olarak aynı origin üzerindeki `/api/v1` yolunu kullanır. Vite geliştirme ve önizlemede API isteklerini `127.0.0.1:8000` adresine iletir. Farklı bir API adresi için Vite'ı başlatmadan önce `VITE_API_URL` ayarlayın. Ön yüz farklı bir origin üzerinde çalışıyorsa backend'deki `CORS_ORIGINS` ortam değişkenine bu adresi ekleyin. Üretim derlemesi için `npm run build` çalıştırın.

## Sayfa adresleri

Tarayıcının geri ve ileri düğmeleri sayfalar ve demo rolleri arasında çalışır. Sayfalar doğrudan açılabilir ve yenilenebilir. Rol başlangıçları `/hane`, `/konut-sahibi`, `/nakliye` ve `/belediye` adreslerindedir. Konut detayları ile ilan ve tahliye düzenleme sayfalarının da kendi adresleri vardır.

Derlenmiş ön yüzü statik bir sunucuda yayınlarken ön yüz sayfa adreslerinin `index.html` dosyasına yönlendirilmesini sağlayın. Vite geliştirme ve önizleme sunucuları bu davranışı sağlar.

## Uçtan uca demo

Demo hesaplarının ilk parolası repo kökündeki `.env` dosyasındaki `DEMO_PASSWORD` değeridir. Sol alttaki **Çıkış yap** düğmesine basıp çıkışı onaylayarak diğer hesaplara geçebilirsiniz. Giriş ekranındaki **Hane hesabı oluştur** bağlantısı yeni bir hane hesabı açar.

1. `hane` hesabında **Konut önerileri** bölümünü açın. Kozyatağı'ndaki **Aydınlık 2+1 daire** için **Öneriyi kabul et** düğmesini kullanın.
2. `konut` hesabına giriş yapın. **Hane başvuruları** bölümünde Ayşe Demir'in talebini kabul edin.
3. `nakliye` hesabında **İş planım** bölümünü açın. Mavi Nakliyat'a atanan işi kabul edin ve tamamlayın.
4. `hane` hesabındaki **Taşınma sürecim** ve `belediye` hesabındaki **Tahliye takvimi** aynı tamamlanma durumunu gösterir. Zil simgesi, hesabınıza gelen bildirimleri açar ve gördüğünüz bildirimleri okundu olarak işaretler. Bildirim silme işlemi onay ister.

Harita örnek koordinatlar ve OpenStreetMap kutucukları kullanır. Süreler kurgusaldır. Profil, ilan, tahliye, kapasite, karar ve iş durumları backend veritabanında saklanır.
