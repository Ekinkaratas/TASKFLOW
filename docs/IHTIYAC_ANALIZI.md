# İhtiyaç Analizi ve Sistem Tasarımı

**Proje:** TASKFLOW, Görev ve Proje Yönetim Sistemi API'si

Bu dokümanı kodlamaya başlamadan önce, sistemin ne yapması gerektiğini ve nasıl kurulacağını netleştirmek için hazırladım. Veri yapıları [VERI_MODELI.md](VERI_MODELI.md), endpoint detayları [API_TASARIMI.md](API_TASARIMI.md) dosyasında.

## 1. Giriş

### 1.1 Amaç

Bir yazılım şirketinin ekip içindeki görevleri, bu görevlerin kime atandığını ve hangi durumda olduğunu takip edebileceği bir REST API geliştireceğim. API'nin bir arayüzü olmayacak; Postman gibi bir istemciyle ya da ileride yazılacak bir frontend ile kullanılacak.

### 1.2 Kapsam

Sistem şunları yapabilmeli:

- Görev oluşturma, listeleme, detay görüntüleme, güncelleme ve silme (CRUD)
- Görevleri çalışanlara atama ve atamayı geri alma
- Görevin durumunu takip etme
- Görevlere öncelik verme
- Görevleri duruma ve önceliğe göre filtreleme
- Görev durumlarına göre basit raporlar (sayılar ve genel özet)
- Gelen tüm istekleri kayıt altına alma (logger)

Kullanıcı yönetimi (kayıt, giriş, şifre) bu projenin kapsamında değil. Kullanıcılar sisteme hazır olarak tanımlanmış olacak.

### 1.3 Tanımlar

| Terim      | Anlamı                                                               |
| ---------- | -------------------------------------------------------------------- |
| Görev      | Ekipte yapılacak tek bir iş (başlık, açıklama, öncelik, durum)       |
| Çalışan    | Göreve atanan kullanıcı (worker)                                     |
| Rol        | Kullanıcının yetki seviyesi: `admin`, `manager`, `member`            |
| Endpoint   | API'nin dışarıya açtığı tek bir adres + HTTP method ikilisi          |
| Middleware | İstek controller'a ulaşmadan önce araya giren fonksiyon              |
| UUID       | Kayıtları benzersiz tanımlamak için kullanılan 36 karakterlik kimlik |

## 2. Problem Tanımı

Şirkette görevler şu an dağınık şekilde takip ediliyor: kimin hangi işte çalıştığı, bir işin bitip bitmediği ve hangi işin daha acil olduğu tek bir yerden görülemiyor. Ekibin ihtiyacı, görevlerin tek bir sistemde toplanması ve herkesin kendi işlerini görebilmesi.

## 3. Paydaşlar ve Kullanıcı Rolleri

| Rol         | Kim                           | Sistemde ne yapacak                                                   |
| ----------- | ----------------------------- | --------------------------------------------------------------------- |
| **admin**   | Ekip lideri / proje sorumlusu | Görev oluşturur, düzenler, siler; görevlere çalışan atar veya çıkarır |
| **manager** | Takım yöneticileri            | Kendisine atanan görevleri görür ve durumlarını günceller             |
| **member**  | Geliştiriciler                | Kendisine atanan görevleri görür ve durumlarını günceller             |

Şimdilik `manager` ve `member` aynı yetkilere sahip olacak. Rolleri baştan ayrı tutmamın sebebi, ileride manager'a ek yetkiler (örneğin ekibinin görevlerini düzenleme) verilmek istenirse veri modelini değiştirmeden ekleyebilmek.

## 4. Fonksiyonel Gereksinimler

| Kod   | Gereksinim                                                                                                    | Kim yapabilir                        |
| ----- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| FG-01 | Yeni görev oluşturulabilmeli. Görev başlık, açıklama (isteğe bağlı) ve öncelik (isteğe bağlı) içermeli.       | admin                                |
| FG-02 | Yeni oluşturulan görevin durumu otomatik olarak "bekliyor" (`pending`) olmalı.                                | Sistem                               |
| FG-03 | Sistemdeki tüm görevler listelenebilmeli.                                                                     | Herkes                               |
| FG-04 | Bir kullanıcı, oluşturduğu veya kendisine atanan görevleri listeleyebilmeli.                                  | Herkes (kendi görevleri)             |
| FG-05 | Belirli bir görevin detayı görüntülenebilmeli.                                                                | Görevi oluşturan veya atanan çalışan |
| FG-06 | Görevin başlığı, açıklaması ve önceliği güncellenebilmeli. Sadece gönderilen alanlar değişmeli.               | admin                                |
| FG-07 | Göreve bir veya birden fazla çalışan atanabilmeli, atanmış çalışanlar çıkarılabilmeli.                        | admin                                |
| FG-08 | Görevin durumu `pending` → `in-progress` → `completed` şeklinde güncellenebilmeli.                            | admin veya göreve atanan çalışan     |
| FG-09 | Görev sistemden silinebilmeli.                                                                                | admin                                |
| FG-10 | Görevin önceliği `low`, `medium` veya `high` olarak tutulmalı. Öncelik verilmeden de görev oluşturulabilmeli. | Sistem                               |
| FG-11 | Her görev oluşturulma ve son güncellenme zamanını tutmalı.                                                    | Sistem                               |
| FG-12 | API'ye gelen her istek; zaman, method, adres ve sonuç (durum kodu) ile kayıt altına alınmalı.                 | Sistem                               |
| FG-13 | Görevler duruma, önceliğe veya ikisine birden göre filtrelenebilmeli.                                         | Herkes                               |
| FG-14 | Bekleyen, devam eden ve tamamlanan görev sayıları ayrı ayrı ve toplu bir özet olarak raporlanabilmeli.        | Herkes                               |

## 5. Fonksiyonel Olmayan Gereksinimler

| Kod    | Alan                | Gereksinim                                                                                                                            |
| ------ | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| FOG-01 | Veri doğrulama      | Eksik veya hatalı veri gönderildiğinde istek işlenmemeli; ne yanlış olduğunu açıklayan bir mesajla **400** dönülmeli.                 |
| FOG-02 | Güvenlik            | İstemcinin gönderdiği fazladan alanlar (örneğin `uuid`, `status`, `createdAt`) kayda geçmemeli; sadece izin verilen alanlar alınmalı. |
| FOG-03 | Güvenlik            | Sunucu kaynaklı hatalarda dosya yolu, hata detayı gibi iç bilgiler istemciye gösterilmemeli.                                          |
| FOG-04 | Tutarlılık          | Görev endpoint'lerinin tüm yanıtları aynı JSON yapısında olmalı (`success`, `data`, `message`).                                       |
| FOG-05 | Doğru durum kodları | Başarı ve hata durumları doğru HTTP kodlarıyla belirtilmeli (200, 201, 204, 400, 403, 404, 500).                                      |
| FOG-06 | İzlenebilirlik      | Her isteğe benzersiz bir kimlik (correlation-id) verilmeli; aynı isteğe ait loglar bu kimlikle eşleştirilebilmeli.                    |
| FOG-07 | Kalıcılık           | Loglar sunucu kapandığında kaybolmamalı; konsolun yanında bir dosyaya da yazılmalı.                                                   |
| FOG-08 | Dayanıklılık        | Log dosyasına yazılamaması (disk dolu, izin hatası vb.) API'nin çalışmasını durdurmamalı.                                             |
| FOG-09 | Bakım kolaylığı     | Kod katmanlara ayrılmalı; her katmanın tek bir sorumluluğu olmalı.                                                                    |
| FOG-10 | Kod kalitesi        | Kodda tutarlı bir stil olmalı (ESLint + Prettier) ve veri yapıları JSDoc ile tiplenmeli.                                              |
| FOG-11 | Kurulum             | Proje `npm install` ve tek bir komutla çalıştırılabilmeli; port bir ortam değişkeniyle ayarlanabilmeli.                               |

## 6. Kısıtlar ve Varsayımlar

**Kısıtlar**

- Proje Node.js ve Express.js ile yazılacak.
- Veritabanı kullanılmayacak; veriler JSON dosyalarında saklanacak.
- Kimlik doğrulama (login, token) bu projede yer almayacak.
- Testler Postman ile yapılacak.

**Varsayımlar**

- Kullanıcılar sisteme önceden tanımlı olacak (`users.data.json`). API üzerinden kullanıcı eklenip silinmeyecek.
- Sistemi aynı anda az sayıda kişi kullanacak. JSON dosyasına yazma işlemleri bu yüzden ayrıca kilitlenmeyecek.
- İsteği yapan kullanıcının kimliği, token olmadığı için URL'de `:userId` olarak gönderilecek. Bu kararın detayını [API_TASARIMI.md](API_TASARIMI.md#3-userid-neden-urlde) içinde anlattım.

## 7. Kullanım Senaryoları

**KS-01: Görev oluşturma ve atama**

1. Admin, başlık ve öncelik vererek yeni bir görev oluşturur.
2. Sistem görevi `pending` durumunda kaydeder ve görevin kimliğini döner.
3. Admin bu göreve iki çalışan atar.
4. Sistem çalışanların gerçekten var olduğunu kontrol eder; varsa göreve ekler.

Alternatif akış: Atanmak istenen çalışanlardan biri sistemde yoksa hiçbiri eklenmez ve 404 dönülür.

**KS-02: Çalışanın görevi takip etmesi**

1. Çalışan kendi görev listesini ister; sadece atandığı görevler gelir.
2. Göreve başlayınca durumu `in-progress` yapar.
3. İş bitince durumu `completed` yapar.

Alternatif akış: Göreve atanmamış bir çalışan durumu değiştirmeye çalışırsa 403 dönülür.

**KS-03: Hatalı istek**

1. Admin başlığı boş, önceliği `urgent` olan bir görev göndermeye çalışır.
2. Sistem isteği kaydetmeden 400 döner ve iki hatayı birlikte listeler.

**KS-04: Acil işleri görme**

1. Ekip lideri, henüz başlanmamış ve önceliği yüksek görevleri görmek ister.
2. `status=pending` ve `priority=high` filtresiyle istek atar.
3. Sistem sadece iki koşulu birden sağlayan görevleri döner; eşleşen yoksa boş liste döner.

Alternatif akış: Filtre değeri tanımlı değerlerden biri değilse (örneğin `priority=urgent`) 400 dönülür.

**KS-05: Ekibin genel durumunu görme**

1. Ekip lideri haftalık toplantıdan önce genel özeti ister.
2. Sistem toplam görev sayısını ve bunların kaçının bekleyen, devam eden ve tamamlanan olduğunu döner.
3. Sadece tamamlanan işlerin sayısı lazımsa tek bir durum için rapor ister.

Alternatif akış: Rapor istenen durum tanımlı değerlerden biri değilse (örneğin `/reports/done`) 400 dönülür.

## 8. Sistem Tasarımı

### 8.1 Teknoloji Seçimi

| Teknoloji         | Neden                                                                                                          |
| ----------------- | -------------------------------------------------------------------------------------------------------------- |
| Node.js           | Projenin konusu; asenkron dosya işlemleri için uygun                                                           |
| Express.js 5      | Routing ve middleware yapısı basit. 5. sürümde async fonksiyonlardaki hatalar error handler'a otomatik gidiyor |
| JSON dosyaları    | Kapsam gereği veritabanı yok; okunması ve elle kontrol edilmesi kolay                                          |
| JSDoc + `checkJs` | TypeScript'e geçmeden tip denetimi yapabilmek için                                                             |
| ESLint + Prettier | Kod stilinin tutarlı kalması için                                                                              |
| Postman           | Endpoint testleri için                                                                                         |

### 8.2 Mimari

Katmanlı bir yapı kullanacağım. Bir istek her zaman aynı yönde ilerleyecek:

```
İstek → Logger → JSON parser → Route → Validation → Controller → Service → Veri katmanı
                                                                        ↓
                                     Hata olursa → Global Error Handler → JSON hata yanıtı
```

| Katman            | Sorumluluğu                                                                                        |
| ----------------- | -------------------------------------------------------------------------------------------------- |
| **Logger**        | Her isteğe correlation-id verir, istek bitince tek satırlık kayıt yazar                            |
| **Route**         | Adres ve method'u ilgili middleware zincirine bağlar                                               |
| **Validation**    | Body ve URL parametrelerini kontrol eder; hatalıysa 400 döner, doğruysa temizlenmiş veriyi geçirir |
| **Controller**    | `req`/`res` ile çalışan tek katman; service'i çağırır, HTTP yanıtını oluşturur                     |
| **Service**       | İş kuralları: kullanıcı ve görev var mı (404), kullanıcının yetkisi var mı (403)                   |
| **Veri katmanı**  | JSON dosyalarını okur ve yazar                                                                     |
| **Error Handler** | Bütün hatalar tek noktada yakalanır, loglanır ve uygun yanıta çevrilir                             |

Bu ayrımı yapmamın sebebi: service ve veri katmanı `req`/`res` bilmeyecek, bu yüzden ileride JSON dosyası yerine veritabanına geçildiğinde sadece veri katmanı değişecek.

### 8.3 Klasör Yapısı

```
src/
├── app.js            Express uygulaması, middleware ve router kayıtları
├── server.js         Sunucuyu başlatır
├── route/            Endpoint tanımları
├── controller/       İstek/yanıt katmanı
├── service/          İş kuralları
├── middleware/       Logger, validation, error handler
├── utils/            Dosya işlemleri, yanıt yardımcıları, hata sınıfı, log yazıcı
├── dto/              JSDoc tip tanımları
└── data/             JSON veri dosyaları ve log dosyası
```

### 8.4 Hata Yönetimi

- Hataları her katmanda ayrı ayrı yakalayıp loglamak yerine, katmanlar sadece hatayı fırlatacak. Yakalama ve loglama tek bir global error handler'da yapılacak. Böylece aynı hata birden fazla kez loglanmayacak.
- Beklenen hatalar için (bulunamadı, yetkisiz) `status` alanı olan özel bir `HttpError` sınıfı kullanacağım.
- 4xx hatalarında istemciye açıklayıcı mesaj dönülecek. 5xx hatalarında sabit bir mesaj dönülecek, asıl hata sadece loga yazılacak.

### 8.5 Loglama

- Logger en başta çalışan middleware olacak; böylece bozuk JSON gibi erken düşen istekler de loglanacak.
- Her istek bittiğinde şu formatta tek satır yazılacak:
  `zaman [correlation-id] METHOD /adres durumKodu - süre ms`
- Correlation-id yanıtın `x-correlation-id` header'ında da dönülecek. Kullanıcı bir hata bildirdiğinde bu id ile ilgili log satırı bulunabilecek.
- Loglar konsolun yanında `src/data/app.log` dosyasına da eklenecek. `/health` istekleri loglanmayacak.

## 9. Kapsam Dışı

- Kullanıcı kaydı, giriş ve token tabanlı kimlik doğrulama
- Görev arama, sayfalama ve sıralama
- Veritabanı kullanımı

Bunlar ilk sürüm tamamlandıktan sonra eklenebilecek geliştirmeler olarak düşünülecek.
