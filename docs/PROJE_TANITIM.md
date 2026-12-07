# TASKFLOW: Proje Tanıtım Dokümanı

**Görev ve Proje Yönetim Sistemi API'si**
Node.js ile Backend Programlama, Bitirme Projesi

## 1. Amaç

TASKFLOW, bir yazılım ekibinin görevlerini ve çalışanlarının sorumluluklarını takip edebileceği bir **REST API**'dir. Proje; Node.js, Express.js, routing, middleware, CRUD operasyonları ve JSON tabanlı veri yönetimi konularının uygulamalı olarak gösterilmesi amacıyla geliştirilmiştir.

## 2. Senaryo

Bir yazılım şirketi ekip içindeki görevleri tek bir sistem üzerinden yönetmek istemektedir. Sistemde üç rol vardır:

- **Admin**: Görev oluşturur, düzenler, siler ve görevlere çalışan atar.
- **Manager / Member**: Kendilerine atanan görevleri görür ve bu görevlerin durumunu günceller.

Tipik bir akış:

1. Admin yeni bir görev oluşturur. Görev `pending` durumunda başlar.
2. Admin göreve bir veya daha fazla çalışan atar.
3. Çalışan görevi listesinde görür, üzerinde çalışmaya başlayınca durumu `in-progress` yapar.
4. İş bitince çalışan durumu `completed` olarak işaretler.
5. Gerekirse admin görevin önceliğini, başlığını veya açıklamasını günceller ya da görevi siler.
6. Ekip lideri raporlardan kaç görevin beklediğini, devam ettiğini ve tamamlandığını görür.

## 3. Sistem Özeti

| Özellik          | Karşılığı                                                                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------------------------ |
| Görev oluşturma  | `POST /tasks`                                                                                                      |
| Görev listeleme  | `GET /tasks`: tüm görevler · `GET /tasks/:userId`: kullanıcının oluşturduğu ve atandığı görevler                   |
| Filtreleme       | `GET /tasks/filters?status=...&priority=...`: duruma ve/veya önceliğe göre görevler                                |
| Görev detayı     | `GET /tasks/:userId/:taskId`                                                                                       |
| Görev güncelleme | `PATCH /tasks/:userId/:taskId`                                                                                     |
| Görev silme      | `DELETE /tasks/:userId/:taskId`                                                                                    |
| Çalışana atama   | `PATCH /tasks/:userId/:taskId/workers`                                                                             |
| Durum takibi     | `PATCH /tasks/:userId/:taskId/status` (`pending` → `in-progress` → `completed`)                                    |
| Öncelik yönetimi | `priority` alanı: `low`, `medium` veya `high` (isteğe bağlı)                                                       |
| Raporlama        | `GET /reports/summary`: toplam ve duruma göre dağılım · `GET /reports/:status`: tek bir durumdaki görev sayısı     |
| Logger           | Her istek; zaman damgası, method, endpoint, durum kodu ve süre ile konsola ve `src/data/app.log` dosyasına yazılır |

**`userId`'yi URL'de kullanma sebebim:** Yönergede login veya token gibi bir kimlik doğrulama istenmiyordu, ben de projeye eklemedim. Ama projede rollere göre yetki kontrolü yapıyorum: görevi sadece admin silebiliyor, görevin durumunu sadece göreve atanmış çalışan değiştirebiliyor. Bu kontrolleri yapabilmem için her istekte işlemi kimin yaptığını bilmem gerekiyordu. Token olmadığı için bu bilgiyi URL'den `:userId` olarak almaya karar verdim, `GET /tasks` ve `GET /tasks/filters` dışındaki endpoint'lerin `/tasks/:userId/...` şeklinde olmasının sebebi bu. Biliyorum ki REST'te normalde böyle yazılmıyor. İleride kimlik doğrulama eklersem `userId`'yi token'dan okuyacağım ve yollar `/tasks` ile `/tasks/:taskId` olarak sadeleşecek.

**Görev listeleme hakkında:** Listelemeyi iki şekilde yaptım. Yönergedeki "Tüm görevler görüntülenebilmelidir" maddesi için `GET /tasks` ekledim; sistemdeki bütün görevleri döndürüyor ve bilerek yetki kontrolü yapmıyor. Yetkiye göre listeleme için de `GET /tasks/:userId` var: burada her kullanıcı sadece kendi oluşturduğu veya kendisine atanan görevleri görüyor.

### Yetki tablosu

| İşlem                             | Yetkili                                      |
| --------------------------------- | -------------------------------------------- |
| Görev oluşturma                   | admin                                        |
| Tüm görevleri listeleme           | Herkes (yetki kontrolü yok)                  |
| Görev filtreleme                  | Herkes (yetki kontrolü yok)                  |
| Raporlar                          | Herkes (yetki kontrolü yok)                  |
| Kullanıcı bazlı listeleme / detay | Görevi oluşturan veya göreve atanmış çalışan |
| Görev güncelleme                  | admin                                        |
| Çalışan ekleme/çıkarma            | admin                                        |
| Durum güncelleme                  | admin veya göreve atanmış çalışan            |
| Görev silme                       | admin                                        |

## 4. Mimari

İstek, katmanlar boyunca tek yönde ilerler. Her katmanın tek bir sorumluluğu vardır:

```
İstek → Logger → JSON parser → Route → Validation → Controller → Service → Veri katmanı (fsModule)
                                                                        ↓
                                     Hata olursa → Global Error Handler → JSON hata yanıtı
```

| Katman            | Sorumluluk                                                                                               |
| ----------------- | -------------------------------------------------------------------------------------------------------- |
| **Route**         | URL ve HTTP method'unu doğru middleware zincirine bağlar                                                 |
| **Validation**    | Gelen veriyi doğrular, geçersizse 400 döner, sadece izin verilen alanları geçirir                        |
| **Controller**    | `req`/`res` ile çalışır, service'i çağırır, HTTP yanıtını oluşturur                                      |
| **Service**       | İş kuralları: kullanıcı/görev var mı (404), rol yetkisi (403)                                            |
| **fsModule**      | JSON dosyalarını okur ve yazar; silme işleminde görev bulunamazsa 404 hatasını doğrudan fırlatır         |
| **Error Handler** | Tüm hataları tek noktada yakalar; 4xx için açıklayıcı mesaj, 5xx için genel mesaj döner ve hatayı loglar |

## 5. Veri Modeli

**Görev (Task)**

| Alan               | Tip                                       | Açıklama                            |
| ------------------ | ----------------------------------------- | ----------------------------------- |
| `uuid`             | string                                    | Otomatik üretilir                   |
| `task.title`       | string                                    | Zorunlu, en fazla 100 karakter      |
| `task.description` | string                                    | İsteğe bağlı, en fazla 500 karakter |
| `task.priority`    | `low` \| `medium` \| `high`               | İsteğe bağlı                        |
| `status`           | `pending` \| `in-progress` \| `completed` | Varsayılan: `pending`               |
| `createdBy`        | `{ creatorId }`                           | Görevi oluşturan kullanıcı          |
| `workers`          | `{ workerId, workerName }[]`              | Göreve atanan çalışanlar            |
| `createdAt`        | string (ISO tarih)                        | Oluşturulma zamanı                  |
| `updatedAt`        | string (ISO tarih)                        | Son güncelleme zamanı               |

**Kullanıcı (User)**: `id`, `name`, `email`, `role` (`admin` \| `manager` \| `member`), `createdAt`

## 6. Yönergeye Ek Olarak Yaptıklarım

Yönergenin zorunlu kısmı CRUD işlemleri, routing ve basit bir logger'dan oluşuyordu. Bunları tamamladıktan sonra yönergede hiç geçmeyen şu eklemeleri yaptım. İsteğe bağlı pratiklerden hangilerini yaptığım 7. bölümde.

| Ekleme                      | Ne işe yarıyor                                                                                                                                                                                                                                                                                                                                                   |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Rol bazlı yetkilendirme** | `admin`, `manager` ve `member` rolleri var. Görev oluşturma, düzenleme, çalışan atama ve silme sadece admin'e açık; görevin durumunu göreve atanmış çalışan da değiştirebiliyor. Yetkisi olmayan istek **403** alıyor. Kurallar yukarıdaki yetki tablosunda.                                                                                                     |
| **Merkezi hata yönetimi**   | Katmanlar hatayı sadece fırlatıyor, yakalama ve yanıt verme tek bir global error handler'da yapılıyor. Beklenen hatalar için `status` alanı taşıyan bir `HttpError` sınıfı yazdım. Sunucu kaynaklı (5xx) hatalarda dosya yolu gibi iç detaylar istemciye gösterilmiyor, sadece loga yazılıyor. Tanımsız adresler de aynı yapıda **404** dönüyor.                 |
| **Standart yanıt yapısı**   | Görev ve rapor endpoint'lerinin başarılı yanıtları `{ success: true, data }`, bütün hata yanıtları `{ success: false, data: null, message }` biçiminde. İstemci her yanıtı aynı şekilde işleyebiliyor. (İstisnalar: silme işlemi gövdesiz 204, `/health` ise sadece `{ status: "ok" }` dönüyor.)                                                                 |
| **Gelişmiş logger**         | Yönergede istenen method, endpoint ve zaman damgasına ek olarak durum kodu ve isteğin süresi de yazılıyor. Loglar hem konsola hem `src/data/app.log` dosyasına gidiyor. Log dosyasına yazılamazsa (disk dolu, izin hatası) sunucu çalışmaya devam ediyor. `/health` istekleri log kalabalığı yapmasın diye loglanmıyor.                                          |
| **Correlation-id**          | Her isteğe benzersiz bir id veriliyor ve yanıtın `x-correlation-id` header'ında dönüyor. Id, `AsyncLocalStorage` ile isteğin tüm katmanlarına taşınıyor; bir hata olduğunda istek logu ile hata logu aynı id ile eşleşiyor.                                                                                                                                      |
| **Güvenli veri alma**       | Validation sadece izin verilen alanları içeri alıyor; istemcinin gönderdiği `uuid`, `status`, `createdAt` gibi alanlar yok sayılıyor. Metinlerin baştaki ve sondaki boşlukları siliniyor, URL'deki ve gövdedeki id'lerin UUID formatı kontrol ediliyor. Aynı çalışan bir göreve iki kez eklenemiyor; eklenecek çalışanlardan biri bile yoksa hiçbiri eklenmiyor. |
| **Sağlık kontrolü**         | `GET /health` ile sunucunun ayakta olup olmadığı kontrol edilebiliyor.                                                                                                                                                                                                                                                                                           |
| **Tip güvenliği**           | Projeyi JavaScript ile yazdım ama veri yapılarını JSDoc ile tipledim ve TypeScript derleyicisiyle (`checkJs`) denetledim. Böylece yanlış alan adı veya yanlış tip gibi hatalar kod çalışmadan önce editörde görünüyor.                                                                                                                                           |
| **Kod kalitesi araçları**   | ESLint ve Prettier kurulu; VS Code'da dosya kaydedilirken kod otomatik formatlanıyor ve ESLint düzeltmeleri uygulanıyor.                                                                                                                                                                                                                                         |
| **Kolay kurulum**           | `npm run dev` portu `.env` dosyasından okuyor (`.env.example` örnek olarak repoda) ve dosya değiştikçe sunucuyu yeniden başlatıyor. Port verilmezse 3000 kullanılıyor. Test için 3 farklı rolde 6 hazır kullanıcı var.                                                                                                                                           |

## 7. Kapsam

| Yönergedeki bölüm                                           | Durum                                                                                                                      |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Aşama 1: ihtiyaç analizi, veri modeli, API tasarımı         | Tamamlandı: [IHTIYAC_ANALIZI.md](IHTIYAC_ANALIZI.md), [VERI_MODELI.md](VERI_MODELI.md), [API_TASARIMI.md](API_TASARIMI.md) |
| CRUD (ekleme, listeleme, detay, güncelleme, silme)          | Tamamlandı (listeleme: `GET /tasks`)                                                                                       |
| Routing yapısı                                              | Tamamlandı                                                                                                                 |
| Logger middleware                                           | Tamamlandı (konsol + dosya)                                                                                                |
| Pratik 1 (isteğe bağlı): kullanıcı bazlı listeleme          | Tamamlandı (`GET /tasks/:userId`)                                                                                          |
| Pratik 1 (isteğe bağlı): duruma ve önceliğe göre filtreleme | Tamamlandı (`GET /tasks/filters`)                                                                                          |
| Pratik 1 (isteğe bağlı): arama, sayfalama, sıralama         | Yapılmadı                                                                                                                  |
| Pratik 2 (isteğe bağlı): validation middleware              | Tamamlandı: `title`, `description`, `priority` ve çalışan (`workerId`) alanları; ayrıca id formatı ve durum değerleri      |
| Pratik 3 (isteğe bağlı): raporlama servisleri               | Tamamlandı: yönergedeki `completed`, `pending` ve `summary` raporlarına ek olarak `in-progress` raporu                     |
| Pratik 4 (isteğe bağlı): API dokümantasyonu                 | Tamamlandı: [API_TASARIMI.md](API_TASARIMI.md) (her endpoint için istek, yanıt ve hata kodları)                            |
| Pratik 4 (isteğe bağlı): kullanım kılavuzu                  | Tamamlandı: README içindeki "Kullanım Kılavuzu" bölümü                                                                     |
| Pratik 4 (isteğe bağlı): test dokümantasyonu                | Yapılmadı                                                                                                                  |

Kurulum ve çalıştırma adımları için: [README.md](../README.md)
