# GeçiciYuva

GeçiciYuva, kentsel dönüşüm nedeniyle evini tahliye edecek hanelerin geçici konut bulmasına ve son tarihe kadar taşınma planlamasına yardımcı olan bir karar destek platformudur. IND 496 projesinin bu reposu, Kadıköy örneği üzerinden dört paydaşın aynı süreçte nasıl çalıştığını gösteren bir demo sunar.

## Proje nasıl çalışır?

| Paydaş | Uygulamadaki görevi |
| --- | --- |
| Hane | Hesap açar, kira bütçesini, ulaşım sınırını ve erişilebilirlik ihtiyaçlarını kaydeder. Uygun ilanları inceler, konut talebi gönderir ve taşınmayı takip eder. |
| Konut sahibi | Geçici konut ilanı oluşturur, kira bedelini ve müsaitlik tarihini girer, hane taleplerine yanıt verir. |
| Nakliye firması | Günlük iş kapasitesini bildirir, atanan taşınmayı onaylar ve tamamlandığında durumunu günceller. |
| Belediye | Tahliye son tarihlerini kaydeder ve hanelerin eşleşme ve taşınma durumlarını izler. |

Backend, yayındaki ilanları hanenin bütçesi, erişilebilirlik ihtiyaçları, temsili ulaşım süresi ve tahliye tarihine göre eler. Kalan ilanları kira ve ulaşım ölçütlerine göre sıralar. Konut sahibi bir talebi kabul ettiğinde sistem, ilan müsait olduktan sonra ve tahliye son tarihine kadar kapasitesi olan bir firma ve gün seçer. Hane, konut onayı ve taşınma durumundaki değişiklikleri bildirimlerde görür.

Demo sentetik hane, konut ve kapasite verileriyle başlar. Konumlar ve ulaşım süreleri temsili olarak kullanılır. Arayüz React ile, API FastAPI ile çalışır. PostgreSQL/PostGIS kayıtları ve konum sorgularını, Redis ise istek limitlerini ve konut önerisi önbelleğini yönetir.

## Gerekenler

- **Python 3.11 veya üstü** ve sanal Python ortamı oluşturmak için `venv`.
- **Node.js 22** ve beraberindeki **npm**. WSL kullanıyorsanız bu araçları WSL içinde çalıştırın. [Windows kurulumu](https://learn.microsoft.com/windows/dev-environment/javascript/nodejs-on-windows) · [WSL kurulumu](https://learn.microsoft.com/windows/dev-environment/javascript/react-on-wsl)
- **PostgreSQL/PostGIS ile çalıştırmak için** Docker ve Docker Compose. Uygulamayı Docker olmadan denemek için [SQLite seçeneğini](#docker-olmadan-sqlite-ile-çalıştırma) kullanabilirsiniz.

Her yeni terminali bu README'nin bulunduğu **repo kökünde** açın. Backend ve ön yüz terminalleri demo boyunca açık kalır.

Ubuntu veya Ubuntu WSL'de Python sanal ortamı eksikse paketleri kurun.

```sh
sudo apt update
sudo apt install python3 python3-venv
```

## 1. Ortam ayarlarını hazırlayın ve servisleri başlatın

Repo kökünde `.env.example` kopyasından `.env` oluşturun. `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, `JWT_SECRET` ve `DEMO_PASSWORD` alanlarına ayrı değerler verin. JWT imza anahtarı en az 32 bayt olmalı. Rastgele bir değer üretmek için `python3 -c "import secrets; print(secrets.token_urlsafe(48))"` komutunu kullanabilirsiniz. `.env` Git dışında tutulur.

Docker Desktop veya Docker Engine çalışırken repo kökünde aşağıdaki komutu çalıştırın. Komut veritabanı sağlıklı duruma gelene kadar bekler. [Docker Compose belgeleri](https://docs.docker.com/reference/cli/docker/compose/up/#options)

```sh
docker compose up -d --wait db redis
docker compose ps
```

`db` ve `redis` servisleri sırasıyla `127.0.0.1:5432` ve `127.0.0.1:6379` adreslerinde çalışır. Backend, Compose ile aynı `.env` dosyasını okur. Var olan PostgreSQL disk biriminde parola değiştirirken veritabanındaki rol parolasını da güncelleyin. Veritabanı tabloları, PostGIS uzantısı ve GiST indeksi backend ilk açıldığında hazırlanır.

## 2. FastAPI'yi başlatın

Repo kökünden yeni bir terminal açın. İlk kurulumda sanal ortamı oluşturup bağımlılıkları yükleyin. Sonraki çalıştırmalarda `cd backend` komutunun ardından son satır yeterlidir.

**WSL, Linux veya macOS**

```sh
cd backend
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn app.main:app --reload
```

**Windows PowerShell**

```powershell
Set-Location backend
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

Sisteminizde Python'u `python` komutu açıyorsa ilk kurulum satırındaki `py -3` yerine `python` yazın. Sanal ortamı ayrıca etkinleştirmeniz gerekmez.

Backend hazır olduğunda [Swagger UI](http://127.0.0.1:8000/docs) açılır ve [sağlık uç noktası](http://127.0.0.1:8000/api/v1/health) `"status": "ok"` döndürür. Demo verileriyle ilk açılışta yanıtın `planning_date` alanı `2026-12-06` olur.

## 3. React arayüzünü başlatın

Repo kökünden bir terminal daha açın. Bu komutlar Bash ve PowerShell'de aynıdır.

```sh
cd frontend
npm ci
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

[GeçiciYuva'yı açın](http://127.0.0.1:5173). `npm ci` ilk kurulumda ve bağımlılık kilit dosyası değiştiğinde gerekir. Arayüz aynı origin üzerindeki `/api/v1` adresini kullanır. Vite bu istekleri varsayılan olarak `http://127.0.0.1:8000` adresine iletir.

## Docker olmadan SQLite ile çalıştırma

Ortam ayarlarını hazırlayın ve Docker komutunu atlayın. [2. adımdaki](#2-fastapiyi-başlatın) komutları Uvicorn satırına kadar çalıştırarak sanal ortamı ve Python bağımlılıklarını hazırlayın. `backend/` dizininde FastAPI'yi aşağıdaki komutla başlatın. Ardından [3. adımla](#3-react-arayüzünü-başlatın) arayüzü açın.

**WSL, Linux veya macOS**

```sh
REDIS_ENABLED=0 DATABASE_URL=sqlite:///./demo.sqlite3 .venv/bin/python -m uvicorn app.main:app --reload
```

**Windows PowerShell**

```powershell
$env:REDIS_ENABLED = "0"
$env:DATABASE_URL = "sqlite:///./demo.sqlite3"
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

Veriler `backend/demo.sqlite3` dosyasında kalır. PostgreSQL ve Redis’e geri dönerken yeni bir terminal açın. Docker’sız çalışmada istek sınırları tek backend işleminin belleğinde tutulur.

## Dört rolle demoyu deneyin

Demo hesaplarının parolası `.env` dosyasındaki `DEMO_PASSWORD` değeridir. Hesaplar ilk açılışta oluşturulur. Role geçmek için sol alttaki **Çıkış yap** düğmesine basın, çıkışı onaylayın ve ilgili kullanıcı adıyla yeniden giriş yapın.

1. **Hane halkı** (`hane`) olarak giriş yapıp **Konut önerileri** ekranını açın. Kozyatağı'ndaki **Aydınlık 2+1 daire** için **Detayı gör**, ardından **Öneriyi kabul et** düğmesine basın.
2. **Konut sahibi** (`konut`) olarak giriş yapın. **Hane başvuruları** ekranında Ayşe Demir'in talebini kabul edin.
3. **Nakliye firması** (`nakliye`) olarak giriş yapın. **İş planım** ekranında Mavi Nakliyat'a atanan işi kabul edin ve **Tamamlandı olarak kaydet** düğmesine basın.
4. **Belediye** (`belediye`) hesabında **Tahliye takvimi** ekranını kontrol edin. Hane hesabında, **Taşınma sürecim** ekranında tamamlanan taşıma ve üstteki zil simgesinden süreç bildirimleri görünür.

Bu senaryo yeni demo verisiyle başlar. Mevcut kayıtlar her açılışta korunur. İlk senaryoyu yeniden denemek için SQLite ile başlatırken `demo.sqlite3` yerine `demo-ikinci.sqlite3` gibi yeni bir dosya adı seçebilirsiniz. Önceki deneme dosyası korunur.

Giriş ekranındaki **Hane hesabı oluştur** bağlantısı yeni bir hane profili açar ve oturum başlatır. Yeni haneye konut önerilebilmesi için belediyenin bir tahliye kaydı eklemesi gerekir. Hesap parolaları veritabanında Argon2id hash’i olarak saklanır.

## Ortam değişkenleri

| Değişken | Nerede kullanılır | Varsayılan |
| --- | --- | --- |
| `DATABASE_URL` | FastAPI veritabanı bağlantısı | Compose'taki yerel PostgreSQL |
| `SEED_DEMO` | `0` ile ilk veri yüklemesini kapatır | `1` |
| `DEMO_TODAY` | Planlama için kullanılan tarihi `YYYY-MM-DD` biçiminde değiştirir | Demo açıkken `2026-12-06` |
| `CORS_ORIGINS` | FastAPI'nin kabul ettiği ön yüz adresleri, virgülle ayrılır | `http://localhost:5173,http://127.0.0.1:5173` |
| `VITE_API_URL` | Arayüzün API yolu | `/api/v1` |
| `API_PROXY_TARGET` | Vite’ın API isteklerini ilettiği adres | `http://127.0.0.1:8000` |
| `JWT_ACCESS_SECONDS` / `JWT_REFRESH_SECONDS` | Access ve refresh token süreleri | 900 / 604800 saniye |
| `RATE_REGISTER_PER_MINUTE` | Kayıt için IP ve kullanıcı adı başına istek sınırı | 5 |
| `REDIS_ENABLED` | Redis rate limiting ve önbellek bağlantısı | `1` |
| `RECOMMENDATION_CACHE_SECONDS` | Redis’te öneri önbelleği süresi | 90 saniye |

Değerleri ilgili servisi başlatmadan önce terminalde ayarlayın. Servis çalışıyorsa değişikliğin uygulanması için yeniden başlatın.

## Test ve derleme

**API testleri** geçici SQLite veritabanlarıyla çalışır.

```sh
cd backend
.venv/bin/python -m pip install -r requirements-dev.txt
.venv/bin/python -m unittest discover -s tests -v
```

PowerShell'de `.venv/bin/python` yerine `.\.venv\Scripts\python.exe` kullanın. PostgreSQL/PostGIS üzerinde test etmek için [backend test yönergesine](backend/README.md#doğrulama) bakın.

**Ön yüz derlemesi** için repo kökünden şu komutları çalıştırın.

```sh
cd frontend
npm ci
npm run build
```

Derleme `frontend/dist/` dizinine yazılır.

## Sık karşılaşılan sorunlar

| Belirti | Kontrol |
| --- | --- |
| `docker compose` çalışmıyor veya Docker motoruna bağlanamıyor | Docker Desktop veya Docker Engine'i başlatın. Sadece yerel demo için SQLite bölümüyle devam edebilirsiniz. |
| FastAPI PostgreSQL'e bağlanamıyor | Repo kökünde `docker compose ps` ve `docker compose logs db` ile veritabanının durumuna bakın. `5432` başka bir servise aitse Compose'daki dış port ve `DATABASE_URL` aynı değeri kullanmalı. |
| Ubuntu'da `venv` veya `ensurepip` eksik | `python3-venv` paketini kurup sanal ortamı yeniden oluşturun. |
| WSL'de `node: command not found` veya `npm` Windows dizininden geliyor | WSL içinde `command -v node` ve `command -v npm` ile kullanılan araçları kontrol edin. [WSL için Node.js kurulum adımları](https://learn.microsoft.com/windows/dev-environment/javascript/react-on-wsl#prerequisites) |
| FastAPI `app` modülünü bulamıyor | Uvicorn komutunu `backend/` dizininde çalıştırın. |
| Arayüz API bağlantısı hatası gösteriyor | Önce [sağlık uç noktasını](http://127.0.0.1:8000/api/v1/health) açın. Backend veya ön yüz portunu değiştirdiyseniz `VITE_API_URL` ve `CORS_ORIGINS` değerlerini kontrol edin. |

## Durdurma ve Git

Ön yüz ve backend terminallerinde `Ctrl+C` kullanın. PostgreSQL'i de durdurmak için repo kökünde `docker compose stop db redis` çalıştırın. Compose veritabanı verilerini kendi disk biriminde saklar.

Repo kökündeki `.codex`, `.aws` ve `.agents` yolları, sanal ortam, bağımlılıklar ve yerel demo veritabanı [Git dışında tutulur](.gitignore).

Mimari ve uç nokta tablosu [backend README'sinde](backend/README.md), arayüz ayarları [ön yüz README'sinde](frontend/README.md) bulunur.
