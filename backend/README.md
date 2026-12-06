# GeçiciYuva backend

FastAPI ve PostgreSQL/PostGIS tabanlı yerel demo. Başlangıç verileri sentetiktir. Arayüz JWT ile oturum açan demo hesaplarını kullanır. Windows ve WSL komutlarıyla tüm uygulamayı başlatmak için [ana kurulum rehberine](../README.md) bakın.

## Çalıştırma

Repo kökünde veritabanını başlatın.

```sh
docker compose up -d --wait db redis
```

Backend için ayrı bir terminal kullanın. Python 3.11 veya üstü gerekir.

```sh
cd backend
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn app.main:app --reload
```

Windows PowerShell'de `python` ve `.venv\Scripts\python.exe` kullanın. Swagger UI için [localhost:8000/docs](http://localhost:8000/docs) adresini açın. Arayüzü [ön yüz talimatlarıyla](../frontend/README.md) ayrı terminalde başlatın.

Varsayılan PostgreSQL bağlantısı repo kökündeki `.env` dosyasının `POSTGRES_*` değerlerinden oluşturulur. Farklı bir bağlantı için sunucuyu başlatmadan önce `DATABASE_URL` ayarlayın. İlk açılışta tablolar, PostGIS uzantısı ve GiST indeksi oluşturulur. Demo yeniden başladığında var olan düzenlemeler korunur.

Docker olmadan yerel demo çalıştırmak için `cd backend` sonrasında aşağıdaki komutu kullanın.

```sh
REDIS_ENABLED=0 DATABASE_URL=sqlite:///./demo.sqlite3 .venv/bin/python -m uvicorn app.main:app --reload
```

`SEED_DEMO=0` başlangıç verisini kapatır. Demo planlama tarihi varsayılan olarak 6 Aralık 2026'dır ve `DEMO_TODAY=YYYY-MM-DD` ile değiştirilebilir. SQLite seçeneği ayrı bir dosyada kalıcı kayıt ve yakınlık araması sunar. GiST karşılaştırması PostgreSQL/PostGIS gerektirir.

## Mimari ve demo kuralları

- `app/domain` iş varlıklarını, uygunluk ve kapasite seçimi kurallarını içerir. FastAPI veya SQLAlchemy'ye bağımlılığı yoktur.
- `app/application` onay, kayıt ve taşınma kullanım senaryolarını yürütür. Veriye depo arayüzü üzerinden erişir.
- `app/infrastructure` ilişkisel şema, PostGIS sorguları, işlem sınırları için kullanılan depo adaptörü ve sentetik veriyi içerir.
- `app/api` HTTP sözleşmesi ve girdi doğrulamasını, `app/main.py` bileşenlerin bağlanmasını sağlar.

Yalnızca yayındaki ilanlar önerilir. Kira, temsili ulaşım, tüm seçili erişilebilirlik koşulları ve tarihler uygun olduğunda bütçe ve ulaşım sınırlarındaki boşluğa eşit ağırlıkla 0–100 skor verilir. Tarih sınırları dahildir. Tahliye kaydını belediye yönetir. Sentetik ulaşım süresi ilan düzeyindedir.

Hane kabulü konut sahibine talep açar. Konut sahibi onayı ilanı haneye ayırır ve uygun en erken güne, o gün birden çok seçenek varsa fiyatı en düşük firmaya iş atar. Açık kapasite yoksa onay kaydedilir ve plan yeniden istenebilir. Yazma işlemleri demo ölçeğinde veritabanında sıralanır. Profil, ilan ve kapasite kuralları aynı işlem içinde doğrulanır. Demo, basit konut sıralaması ve konut sahibi onayından sonra ilk uygun kapasiteyle taşınma planlar.

## Oturum, rate limiting ve Redis

Hane kaydı ve giriş işlemleri access JWT döndürür. Refresh JWT, `/api/v1/auth` kapsamındaki HttpOnly ve SameSite=Strict cookie ile gönderilir. Yenileme sırasında refresh token değiştirilir. Çıkış veritabanındaki oturumu kapatır. API, JWT'deki kullanıcıyı kayıtlı rolle ve ilgili kaydın sahibiyle doğrular. Parolalar Argon2id hash’i olarak saklanır. Normal oturum doğrulaması hash sütununu okumaz ve API yanıtları parola veya hash alanı içermez.

Varsayılan dakika başına sınırlar genel API'de IP için 300, girişte IP ve kullanıcı adı için 8, kayıtta IP ve kullanıcı adı için 5, yenilemede IP ve hesap için 30, önerilerde hesap için 30 ve taşınma planlamasında hesap için 8 istektir. Sınıra ulaşıldığında API `429` ve `Retry-After` döndürür. Sınırlar `.env` dosyasındaki `RATE_*` değerleriyle ayarlanır. Redis açıkken sayaçlar backend işlemleri arasında paylaşılır.

Konut önerileri Redis'te kısa süre saklanır. Hane, ilan, tahliye veya eşleşme değiştiğinde veritabanındaki önbellek sürümü aynı işlem içinde ilerletilir ve sonraki sorgu yeni veriyi kullanır. Profil ve bildirim kayıtları PostgreSQL'de saklanır.

## API sözleşmesi

Uç noktalar `/api/v1` altında çalışır. Swagger, sistem, haneler, konutlar, nakliye firmaları, tahliyeler, eşleşmeler ve taşınmalar için ayrı gruplar gösterir. Sürüme ait router dosyaları [app/api/v1](app/api/v1) dizinindedir.

| İşlem | Uç nokta |
| --- | --- |
| Hane hesabı oluştur | `POST /api/v1/auth/register` |
| Giriş, yenileme, çıkış, hesap | `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me` |
| Konut sahibi, firma ve belediye profili | `GET /api/v1/profiles/me`, `PUT /api/v1/profiles/me` |
| Bildirimler | `GET /api/v1/notifications`, `POST /api/v1/notifications/read`, `DELETE /api/v1/notifications/{notification_id}` |
| Servis sağlığı | `GET /api/v1/health` |
| Hane oluştur, listele, oku ve güncelle | `GET /api/v1/households`, `POST /api/v1/households`, `GET /api/v1/households/{id}`, `PUT /api/v1/households/{id}` |
| İlan listele, oluştur, düzenle | `GET /api/v1/housing?owner_id=owner-1`, `POST /api/v1/housing`, `PUT /api/v1/housing/{id}` |
| Konuma göre ilan listele | `GET /api/v1/housing?latitude=40.9689&longitude=29.1018&radius_m=200` |
| Firma ve günlük kapasite | `GET /api/v1/carriers`, `POST /api/v1/carriers`, `GET /api/v1/carriers/{id}/capacity`, `PUT /api/v1/carriers/{id}/capacity` |
| Tahliye kaydı ekle, listele ve güncelle | `POST /api/v1/evacuations`, `GET /api/v1/evacuations`, `PUT /api/v1/evacuations/{household_id}` |
| Konut önerilerini al | `GET /api/v1/housing/recommendations?household_id=household-1` |
| Hane kararı ve ev sahibi talepleri | `POST /api/v1/matches`, `GET /api/v1/matches?owner_id=owner-1`, `POST /api/v1/matches/{id}/decision` |
| Taşınma planı ve iş durumu | `GET /api/v1/households/{id}/move-status`, `POST /api/v1/matches/{id}/schedule`, `GET /api/v1/carriers/{id}/moves`, `PATCH /api/v1/moves/{match_id}` |

Örnek hane kararı. Swagger'da önce `POST /api/v1/auth/login` ile giriş yapın ve dönen access token'ı **Authorize** alanına girin.

```sh
curl http://localhost:8000/api/v1/matches \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer ${ACCESS_TOKEN}" \
  -d '{"household_id":"household-1","listing_id":"home-1","decision":"accept"}'
```

Yanıtta `id`, `household_id`, `listing_id`, `score` ve `status: "pending_owner"` gelir. Konut sahibi dönen eşleşme kimliğine `{"owner_id":"owner-1","decision":"accept"}` gönderir. Geçersiz alanlar HTTP 422, bulunamayan kayıtlar 404, mevcut durum veya kapasiteyle çakışan işlemler 409 döndürür.

## Doğrulama

```sh
cd backend
.venv/bin/python -m pip install -r requirements-dev.txt
.venv/bin/python -m unittest discover -s tests -v
```

Testler varsayılan olarak geçici SQLite dosyaları kullanır. Test veritabanına erişim yetkiniz varsa `TEST_DATABASE_URL` ile aynı senaryoları PostgreSQL/PostGIS üzerinde çalıştırabilirsiniz. Bu durumda testler, bağlantının açtığı veritabanında geçici test şemaları oluşturup kaldırır.
