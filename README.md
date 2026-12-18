# TASKFLOW

Görev ve proje yönetimi için geliştirilmiş bir REST API. Node.js ve Express.js ile yazıldı; veriler JSON dosyalarında tutulur.

Projenin amacı, senaryosu ve sistem özeti için: [docs/PROJE_TANITIM.md](docs/PROJE_TANITIM.md)

## Gereksinimler

- **Node.js 20.6 veya üzeri** (`--env-file` desteği için; geliştirme Node 24 ile yapıldı)
- **npm**

## Kurulum

1. Projeyi indirin:

   ```bash
   git clone https://github.com/Ekinkaratas/TASKFLOW
   cd TASKFLOW
   ```

2. Bağımlılıkları kurun:

   ```bash
   npm install
   ```

3. Ortam değişkenlerini ayarlayın. `.env.example` dosyasını `.env` adıyla kopyalayıp portu yazın:

   ```bash
   cp .env.example .env
   ```

   ```env
   PORT=3000
   ```

   `PORT` verilmezse sunucu varsayılan olarak **3000** portunda açılır.

## Çalıştırma

| Komut              | Açıklama                                                                   |
| ------------------ | -------------------------------------------------------------------------- |
| `npm run dev`      | Geliştirme modu: `.env` dosyasını yükler, dosya değişince yeniden başlatır |
| `npm start`        | Sunucuyu normal modda başlatır                                             |
| `npm run lint`     | ESLint ile kod kontrolü                                                    |
| `npm run lint:fix` | ESLint hatalarını otomatik düzeltir                                        |
| `npm run format`   | Prettier ile tüm kodu formatlar                                            |

Sunucu açıldığında konsolda şu satır görünür:

```
Sunucu çalışıyor: http://localhost:3000
```

Çalıştığını kontrol etmek için:

```bash
curl http://localhost:3000/health
```

## Endpoint'ler

Tüm görev endpoint'leri `/tasks` altında. Projede login/token olmadığı için `GET /tasks` ve `GET /tasks/filters` dışındaki endpoint'lerde işlemi yapan kullanıcıyı URL'deki `:userId` ile alıyorum; rol bazlı yetki kontrolleri için buna ihtiyacım vardı. Neden böyle yaptığımı [docs/PROJE_TANITIM.md](docs/PROJE_TANITIM.md#3-sistem-özeti) içinde anlattım.

| Method   | Endpoint                         | Açıklama                                                               |
| -------- | -------------------------------- | ---------------------------------------------------------------------- |
| `GET`    | `/health`                        | Sunucu durumu                                                          |
| `POST`   | `/tasks`                         | Yeni görev oluşturur                                                   |
| `GET`    | `/tasks`                         | Sistemdeki tüm görevleri listeler (yetki kontrolü yok)                 |
| `GET`    | `/tasks/filters`                 | Görevleri `status` ve/veya `priority` değerine göre filtreler          |
| `GET`    | `/tasks/:userId`                 | Kullanıcının oluşturduğu veya atandığı görevler                        |
| `GET`    | `/tasks/:userId/:taskId`         | Görev detayı                                                           |
| `PATCH`  | `/tasks/:userId/:taskId`         | Görev bilgilerini günceller (title, description, priority)             |
| `PATCH`  | `/tasks/:userId/:taskId/workers` | Göreve çalışan ekler veya çıkarır                                      |
| `PATCH`  | `/tasks/:userId/:taskId/status`  | Görev durumunu günceller                                               |
| `DELETE` | `/tasks/:userId/:taskId`         | Görevi siler                                                           |
| `GET`    | `/reports/summary`               | Toplam görev sayısı ve duruma göre dağılım                             |
| `GET`    | `/reports/:status`               | Belirli durumdaki görev sayısı (`pending`, `in-progress`, `completed`) |

Rapor endpoint'leri `/reports` altında ve `:userId` almıyor; görevler üzerinde sadece sayım yapıyorlar.

### Örnek istekler

**Görev oluşturma** (`POST /tasks`):

```json
{
  "task": {
    "title": "Login sayfası",
    "description": "Giriş formu ve doğrulama",
    "priority": "medium"
  },
  "createdBy": {
    "creatorId": "7c9e6679-7425-40de-944b-e07fc1f90ae7"
  }
}
```

`priority` değerleri: `low`, `medium`, `high`. Bu alan isteğe bağlıdır; gönderilmezse görev öncelik bilgisi olmadan kaydedilir.

**Görev güncelleme** (`PATCH /tasks/:userId/:taskId`). Sadece gönderilen alanlar değişir:

```json
{ "task": { "priority": "high" } }
```

**Filtreleme** (`GET /tasks/filters`). İki parametre de isteğe bağlıdır, birlikte de kullanılabilir. Parametre verilmezse tüm görevler döner:

```
GET /tasks/filters?status=completed
GET /tasks/filters?priority=high
GET /tasks/filters?status=pending&priority=high
```

**Çalışan ekleme / çıkarma** (`PATCH /tasks/:userId/:taskId/workers`). Çıkarmak için `"isDelete": true` gönderilir:

```json
{ "workerId": ["9b2d5c1e-4f3a-4e7b-8c6d-1a2b3c4d5e6f"], "isDelete": false }
```

**Durum güncelleme** (`PATCH /tasks/:userId/:taskId/status`). Değerler: `pending`, `in-progress`, `completed`:

```json
{ "status": "in-progress" }
```

**Raporlar** (`GET /reports/summary` ve `GET /reports/:status`):

```json
{
  "success": true,
  "data": { "total": 5, "pending": 2, "inProgress": 1, "completed": 2 }
}
```

```json
{ "success": true, "data": { "status": "completed", "count": 2 } }
```

### Yanıt formatı

```json
{ "success": true, "data": {} }
```

```json
{ "success": false, "data": null, "message": "Hata açıklaması" }
```

`DELETE` başarılı olduğunda body olmadan **204 No Content** döner.

## Test kullanıcıları

Kullanıcılar `src/data/users.data.json` dosyasında hazır gelir:

| Rol       | Ad           | id                                     |
| --------- | ------------ | -------------------------------------- |
| `admin`   | Ayşe Yılmaz  | `7c9e6679-7425-40de-944b-e07fc1f90ae7` |
| `manager` | Mehmet Demir | `16fd2706-8baf-433b-82eb-8c7fada847da` |
| `manager` | Zeynep Kaya  | `a3bb189e-8bf9-3888-9912-ace4e6543002` |
| `member`  | Can Öztürk   | `9b2d5c1e-4f3a-4e7b-8c6d-1a2b3c4d5e6f` |
| `member`  | Elif Şahin   | `e4d909c2-90d0-4b9a-b5a1-3f2e1d0c9b8a` |
| `member`  | Burak Arslan | `c56a4180-65aa-42ec-a945-5fd21dec0538` |

Görev oluşturma, güncelleme, çalışan yönetimi ve silme işlemleri **admin** rolü gerektirir. Görev durumunu admin veya göreve atanmış çalışan değiştirebilir.

## Kullanım Kılavuzu

Bu bölüm API'yi bir istemciye (Postman, frontend veya başka bir servis) bağlarken izlenecek adımları, baştan sona tek bir görevin yaşam döngüsü üzerinden anlatıyor.

### 1. Hazırlık

- Sunucuyu `npm run dev` ile başlatın. Adres: `http://localhost:3000`
- `POST` ve `PATCH` isteklerinde `Content-Type: application/json` header'ını mutlaka gönderin. Bu header olmazsa gövde okunmaz ve istek 400 ile döner.
- İşlemi yapan kullanıcının id'si URL'deki `:userId` alanına yazılır. Örneklerde yukarıdaki test kullanıcılarından **Ayşe (admin)** ve **Can (member)** kullanılıyor.

**Postman kullanıyorsanız:** Bir environment oluşturup `baseUrl`, `adminId`, `workerId` ve `taskId` değişkenlerini tanımlayın. İstek adreslerinde `{{baseUrl}}/tasks/{{adminId}}/{{taskId}}` şeklinde kullanabilirsiniz. Görev oluşturduktan sonra yanıttaki `uuid` değerini `taskId` değişkenine kopyalamanız yeterli.

**Terminal kullanıyorsanız:** Aşağıdaki örnekler bash içindir (macOS, Linux, Windows'ta Git Bash). Önce değişkenleri tanımlayın:

```bash
BASE=http://localhost:3000
ADMIN=7c9e6679-7425-40de-944b-e07fc1f90ae7
CAN=9b2d5c1e-4f3a-4e7b-8c6d-1a2b3c4d5e6f
```

> Windows terminallerinde curl ile gönderilen Türkçe karakterler (ı, ş, ğ…) bozulabiliyor. Türkçe içerikli istekleri Postman ile göndermek daha güvenli.

### 2. Adım adım örnek akış

**Adım 1: Admin görev oluşturur**

```bash
curl -X POST $BASE/tasks -H "Content-Type: application/json" \
  -d "{\"task\":{\"title\":\"Login sayfasi\",\"priority\":\"medium\"},\"createdBy\":{\"creatorId\":\"$ADMIN\"}}"
```

Yanıt (**201**):

```json
{
  "success": true,
  "data": {
    "workers": [],
    "status": "pending",
    "createdAt": "2026-11-19T14:47:05.519Z",
    "task": {
      "title": "Login sayfasi",
      "description": "",
      "priority": "medium"
    },
    "createdBy": { "creatorId": "7c9e6679-7425-40de-944b-e07fc1f90ae7" },
    "uuid": "2b4097fd-53af-4b1b-b586-864fdc6b9e5c"
  }
}
```

Sonraki adımlarda kullanmak için `uuid` değerini kaydedin:

```bash
TASK=2b4097fd-53af-4b1b-b586-864fdc6b9e5c
```

**Adım 2: Tüm görevleri listeleyin**

```bash
curl $BASE/tasks
```

**Adım 3: Admin göreve çalışan atar**

```bash
curl -X PATCH $BASE/tasks/$ADMIN/$TASK/workers -H "Content-Type: application/json" \
  -d "{\"workerId\":[\"$CAN\"]}"
```

Yanıttaki `workers` dizisinde artık `{ "workerId": "9b2d…", "workerName": "Can Öztürk" }` görünür.

**Adım 4: Çalışan kendi görevlerini görür**

```bash
curl $BASE/tasks/$CAN
```

**Adım 5: Çalışan görevin durumunu günceller**

```bash
curl -X PATCH $BASE/tasks/$CAN/$TASK/status -H "Content-Type: application/json" \
  -d '{"status":"in-progress"}'
```

İş bitince aynı istek `"completed"` ile tekrar gönderilir. Devam eden görevleri görmek için filtreleme kullanılabilir:

```bash
curl "$BASE/tasks/filters?status=in-progress"
```

Ekipteki genel durumu sayı olarak görmek için raporlar kullanılır:

```bash
curl $BASE/reports/summary
curl $BASE/reports/in-progress
```

**Adım 6: Admin görevin önceliğini değiştirir**

```bash
curl -X PATCH $BASE/tasks/$ADMIN/$TASK -H "Content-Type: application/json" \
  -d '{"task":{"priority":"high"}}'
```

Sadece `priority` değişir; başlık ve açıklama olduğu gibi kalır.

**Adım 7: Admin çalışanı görevden çıkarır**

```bash
curl -X PATCH $BASE/tasks/$ADMIN/$TASK/workers -H "Content-Type: application/json" \
  -d "{\"workerId\":[\"$CAN\"],\"isDelete\":true}"
```

**Adım 8: Admin görevi siler**

```bash
curl -i -X DELETE $BASE/tasks/$ADMIN/$TASK
```

Yanıt **204 No Content** olur ve gövde dönmez.

### 3. Yanıtları kodda işlemek

- Önce HTTP durum koduna, sonra `success` alanına bakın.
- Hata durumunda açıklama `message` alanındadır.
- `204` yanıtında gövde yoktur. Bu yanıtı JSON olarak okumaya çalışırsanız hata alırsınız.

JavaScript ile örnek bir yardımcı fonksiyon:

```js
const BASE_URL = 'http://localhost:3000';

async function api(method, path, body) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null;

  const json = await res.json();
  if (!json.success) {
    const id = res.headers.get('x-correlation-id');
    throw new Error(`${res.status} ${json.message} (correlation-id: ${id})`);
  }
  return json.data;
}

const ADMIN = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

const task = await api('POST', '/tasks', {
  task: { title: 'Rapor ekranı', priority: 'low' },
  createdBy: { creatorId: ADMIN },
});
const allTasks = await api('GET', '/tasks');
const urgentTasks = await api('GET', '/tasks/filters?priority=high');
await api('DELETE', `/tasks/${ADMIN}/${task.uuid}`);
```

### 4. Sık karşılaşılan hatalar

| Yanıt                                                   | Sebep                                                               | Çözüm                                                   |
| ------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------- |
| `400` "task zorunlu ve boş olmayan bir obje olmalı, …"  | `Content-Type: application/json` header'ı gönderilmemiş             | Header'ı ekleyin                                        |
| `400` "Unexpected end of JSON input" gibi bir mesaj     | Gövdedeki JSON bozuk (eksik parantez, tırnak)                       | JSON'u kontrol edin                                     |
| `400` "Geçersiz … formatı. Geçerli bir UUID giriniz."   | URL'deki veya gövdedeki id eksik ya da hatalı yazılmış              | Id'yi test kullanıcıları tablosundan kopyalayın         |
| `400` "priority alanı şu değerlerden biri olmalıdır: …" | `priority` sayı ya da büyük harfle gönderilmiş (örn. `5`, `"HIGH"`) | `low`, `medium` veya `high` kullanın                    |
| `403` "… yetkiniz yok"                                  | İşlemi yapan kullanıcının rolü yetmiyor veya göreve atanmamış       | Admin id'si ile deneyin ya da kullanıcıyı göreve atayın |
| `404` "kullanıcı bulunamadı"                            | `:userId` sistemde yok                                              | `users.data.json` içindeki bir id kullanın              |
| `404` "görev veri tabanında bulunamadı"                 | Görev silinmiş veya `taskId` yanlış                                 | `GET /tasks` ile güncel id'leri kontrol edin            |
| `404` "Route bulunamadı: PUT /tasks/…"                  | Yanlış method veya adres (güncelleme `PUT` değil `PATCH`)           | Endpoint tablosundaki method ve adresi kullanın         |
| `500` "Sunucu kaynaklı bir hata oluştu."                | Sunucu tarafında beklenmeyen bir hata                               | Aşağıdaki adımla logdan hatanın detayına bakın          |

### 5. Bir hatayı loglarda bulmak

Her yanıtın `x-correlation-id` header'ında isteğe özel bir id döner (curl'de `-i` parametresiyle görebilirsiniz). Bu id ile log dosyasında arama yaparak ilgili isteği ve varsa hatanın detayını bulabilirsiniz:

```bash
grep "<correlation-id>" src/data/app.log
```

## Proje yapısı

```
src/
├── app.js                  Express uygulaması, middleware ve router kayıtları
├── server.js               Sunucuyu başlatır
├── route/                  Endpoint tanımları
├── controller/             İstek/yanıt katmanı
├── service/                İş kuralları ve yetki kontrolleri
├── middleware/             Logger, validation ve hata yönetimi
├── utils/                  Dosya işlemleri, yanıt yardımcıları, log yazıcı
├── dto/                    JSDoc tip tanımları (model, istek, yanıt)
└── data/                   JSON veri dosyaları ve app.log
```

## Loglar

Her istek tek satır olarak hem konsola hem `src/data/app.log` dosyasına yazılır:

```
2026-11-17T21:00:42.570Z [764c2f33-...] POST /tasks 201 - 23.5 ms
```

Her yanıtın `x-correlation-id` header'ı, log satırındaki id ile aynıdır. Bu sayede bir isteğe ait loglar kolayca bulunur. `/health` istekleri loglanmaz.

## Postman Test Ekran Görüntüleri

11 endpoint'in hepsini Postman ile tek bir görev üzerinden sırayla test ettim: önce görevi oluşturdum, aynı görevi listeledim, güncelledim, çalışan atadım, durumunu değiştirdim, filtreledim ve raporladım, en son da sildim. Görseller [docs/ekran_goruntuleri](docs/ekran_goruntuleri) klasöründe.

| #   | İşlem                              | İstek                                                   | Sonuç              | Görsel                                                                                                  |
| --- | ---------------------------------- | ------------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------- |
| 1   | Görev oluşturma                    | `POST /tasks`                                           | **201 Created**    | [Gorev_Olusturma.jpg](docs/ekran_goruntuleri/Gorev_Olusturma.jpg)                                       |
| 2   | Tüm görevleri listeleme            | `GET /tasks`                                            | **200 OK**         | [Tum_gorevleri_listeleme.jpg](docs/ekran_goruntuleri/Tum_gorevleri_listeleme.jpg)                       |
| 3   | Kullanıcının görevlerini listeleme | `GET /tasks/:userId`                                    | **200 OK**         | [Kullanicinin_gorevlerini_listeleme.jpg](docs/ekran_goruntuleri/Kullanicinin_gorevlerini_listeleme.jpg) |
| 4   | Görev detayı                       | `GET /tasks/:userId/:taskId`                            | **200 OK**         | [Gorev_detayi.jpg](docs/ekran_goruntuleri/Gorev_detayi.jpg)                                             |
| 5   | Görev güncelleme                   | `PATCH /tasks/:userId/:taskId`                          | **200 OK**         | [Gorev_guncelleme.jpg](docs/ekran_goruntuleri/Gorev_guncelleme.jpg)                                     |
| 6   | Göreve çalışan atama               | `PATCH /tasks/:userId/:taskId/workers`                  | **200 OK**         | [Goreve_calisan_atama.jpg](docs/ekran_goruntuleri/Goreve_calisan_atama.jpg)                             |
| 7   | Durum güncelleme (çalışan olarak)  | `PATCH /tasks/:userId/:taskId/status`                   | **200 OK**         | [Durum_guncelleme(calisan_olarak).jpg](docs/ekran_goruntuleri/Durum_guncelleme%28calisan_olarak%29.jpg) |
| 8   | Filtreleme                         | `GET /tasks/filters?status=in-progress&priority=medium` | **200 OK**         | [Filtreleme.jpg](docs/ekran_goruntuleri/Filtreleme.jpg)                                                 |
| 9   | Genel özet raporu                  | `GET /reports/summary`                                  | **200 OK**         | [Genel_ozet(Reports).jpg](docs/ekran_goruntuleri/Genel_ozet%28Reports%29.jpg)                           |
| 10  | Duruma göre sayım raporu           | `GET /reports/in-progress`                              | **200 OK**         | [Duruma_gore_sayim(Reports).jpg](docs/ekran_goruntuleri/Duruma_gore_sayim%28Reports%29.jpg)             |
| 11  | Görev silme                        | `DELETE /tasks/:userId/:taskId`                         | **204 No Content** | [Gorev_silme.jpg](docs/ekran_goruntuleri/Gorev_silme.jpg)                                               |

7\. istekte URL'deki kullanıcı admin değil, göreve atanmış çalışan (Can Öztürk); bu görsel, çalışanın kendi görevinin durumunu değiştirebildiğini gösteriyor.

Bu isteklerin sunucu tarafındaki log kayıtları: [App_Log.jpg](docs/ekran_goruntuleri/App_Log.jpg). Her satırda zaman, correlation-id, method, adres, durum kodu ve süre görünüyor.

## Yönergeye ek olarak neler var?

Zorunlu CRUD, routing ve logger'ın yanında şunları da ekledim:

- **Rol bazlı yetkilendirme:** admin, manager ve member rolleri; yetkisiz isteklere 403
- **Görev yönetimi:** çalışan atama/çıkarma, durum takibi (`pending` → `in-progress` → `completed`), öncelik (`low`, `medium`, `high`)
- **Filtreleme ve raporlama:** duruma ve önceliğe göre filtre; tamamlanan, devam eden ve bekleyen görev sayıları ile genel özet
- **Validation middleware:** hatalı veride açıklayıcı mesajla 400; fazladan gönderilen alanlar yok sayılır
- **Merkezi hata yönetimi:** tek bir error handler, standart yanıt yapısı, 5xx'te iç detaylar gizli
- **Gelişmiş logger:** durum kodu, süre ve correlation-id ile konsola ve dosyaya log
- **Tip güvenliği ve kod kalitesi:** JSDoc + TypeScript denetimi, ESLint, Prettier

Ayrıntılar: [docs/PROJE_TANITIM.md](docs/PROJE_TANITIM.md) (6. ve 7. bölümler). Tasarım dokümanları `docs/` klasöründe: [ihtiyaç analizi](docs/IHTIYAC_ANALIZI.md), [veri modeli](docs/VERI_MODELI.md), [API tasarımı](docs/API_TASARIMI.md).
