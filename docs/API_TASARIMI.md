# API Tasarım Dokümanı

**Proje:** TASKFLOW, Görev ve Proje Yönetim Sistemi API'si

Bu dokümanda API'nin endpoint'lerini, istek ve yanıt biçimlerini, doğrulama kurallarını ve hata durumlarını planladım. Veri alanlarının ayrıntısı [VERI_MODELI.md](VERI_MODELI.md) dosyasında.

## 1. Genel Kurallar

- **Adres:** `http://localhost:<PORT>` (varsayılan port 3000)
- **Veri biçimi:** İstek ve yanıt gövdeleri JSON olacak (`Content-Type: application/json`).
- **Kimlikler:** Kullanıcı ve görev kimlikleri UUID olacak. URL'de UUID formatına uymayan bir kimlik gelirse istek 400 ile reddedilecek.
- **Güncelleme:** Kısmi güncelleme yapılacağı için `PUT` yerine `PATCH` kullanacağım. `PATCH` sadece gönderilen alanları değiştirir.
- **Fazladan alanlar:** Body'de beklenmeyen alanlar gelirse hata verilmeyecek, sadece yok sayılacak.

## 2. Yanıt Yapısı

Görev endpoint'lerinin ve hata yanıtlarının hepsi aynı yapıda olacak. Başarılı yanıtta `message` alanı olmayacak; başarıyı HTTP durum kodu ve `success: true` belirtecek. `message` sadece hatalarda dönecek. İki istisna var: `DELETE` başarılı olduğunda gövde dönmeyecek (204), `/health` ise sadece `{ "status": "ok" }` dönecek çünkü bir görev kaynağı değil, sunucunun ayakta olup olmadığını kontrol etmek için var.

**Başarılı:**

```json
{ "success": true, "data": {} }
```

**Hatalı:**

```json
{ "success": false, "data": null, "message": "Hatanın açıklaması" }
```

**Durum kodları:**

| Kod | Ne zaman kullanılacak                                          |
| --- | -------------------------------------------------------------- |
| 200 | Okuma ve güncelleme başarılı                                   |
| 201 | Görev oluşturuldu                                              |
| 204 | Görev silindi (yanıt gövdesi yok)                              |
| 400 | Eksik veya hatalı veri, bozuk JSON, geçersiz UUID              |
| 403 | Kullanıcı var ama bu işlem için yetkisi yok                    |
| 404 | Kullanıcı, görev, çalışan veya adres bulunamadı                |
| 500 | Sunucu kaynaklı beklenmeyen hata (detay istemciye gösterilmez) |

## 3. `userId` Neden URL'de?

Projede login veya token olmayacak, ama yetki kontrolleri işlemi kimin yaptığını bilmemi gerektiriyor (görevi sadece admin silebilecek, durumu sadece atanan çalışan değiştirebilecek gibi). Token olmadan bu bilgiyi taşımanın en sade yolu olarak kullanıcıyı URL'de `:userId` ile almaya karar verdim. REST'te `/tasks/:id` normalde görevin kimliği için kullanılır, bunun farkındayım. Kimlik doğrulama eklenirse `userId` token'dan okunacak ve adresler `/tasks` ile `/tasks/:taskId` şeklinde sadeleşecek.

## 4. Endpoint Listesi

| Method   | Endpoint                         | Açıklama                         | Yetki                         | Başarı |
| -------- | -------------------------------- | -------------------------------- | ----------------------------- | ------ |
| `GET`    | `/health`                        | Sunucu ayakta mı                 | Herkes                        | 200    |
| `POST`   | `/tasks`                         | Görev oluştur                    | admin                         | 201    |
| `GET`    | `/tasks`                         | Tüm görevleri listele            | Herkes                        | 200    |
| `GET`    | `/tasks/filters`                 | Duruma / önceliğe göre filtrele  | Herkes                        | 200    |
| `GET`    | `/tasks/:userId`                 | Kullanıcının görevlerini listele | Herkes                        | 200    |
| `GET`    | `/tasks/:userId/:taskId`         | Görev detayı                     | Oluşturan veya atanan çalışan | 200    |
| `PATCH`  | `/tasks/:userId/:taskId`         | Görev bilgilerini güncelle       | admin                         | 200    |
| `PATCH`  | `/tasks/:userId/:taskId/workers` | Çalışan ekle / çıkar             | admin                         | 200    |
| `PATCH`  | `/tasks/:userId/:taskId/status`  | Durumu güncelle                  | admin veya atanan çalışan     | 200    |
| `DELETE` | `/tasks/:userId/:taskId`         | Görevi sil                       | admin                         | 204    |
| `GET`    | `/reports/summary`               | Genel özet                       | Herkes                        | 200    |
| `GET`    | `/reports/:status`               | Tek bir durumdaki görev sayısı   | Herkes                        | 200    |

Çalışanlar ve durum, görevin alt kaynakları olarak `/workers` ve `/status` adreslerinde olacak. Görev bilgisini güncellemek ile çalışan atamanın ve durum değiştirmenin yetki kuralları farklı olduğu için bunları tek bir endpoint'te birleştirmeyeceğim.

## 5. Endpoint Detayları

### 5.1 `POST /tasks`: Görev oluştur

**Body:**

```json
{
  "task": {
    "title": "Login sayfası",
    "description": "Giriş formu ve doğrulama",
    "priority": "medium"
  },
  "createdBy": { "creatorId": "7c9e6679-7425-40de-944b-e07fc1f90ae7" }
}
```

**Doğrulama:**

| Alan                  | Kural                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------- |
| `task`                | Zorunlu, nesne olmalı                                                                             |
| `task.title`          | Zorunlu, boş olmayan metin, en fazla 100 karakter                                                 |
| `task.description`    | İsteğe bağlı, metin, en fazla 500 karakter                                                        |
| `task.priority`       | İsteğe bağlı; `low`, `medium` veya `high`. Gönderilmezse görev öncelik bilgisi olmadan kaydedilir |
| `createdBy`           | Zorunlu, nesne olmalı                                                                             |
| `createdBy.creatorId` | Zorunlu, UUID formatında                                                                          |

**Yanıtlar:**

| Kod | Durum                                                 |
| --- | ----------------------------------------------------- |
| 201 | Görev oluşturuldu; `status: "pending"`, `workers: []` |
| 400 | Doğrulama hatası (tüm hatalar tek mesajda listelenir) |
| 404 | `creatorId` ile kullanıcı bulunamadı                  |
| 403 | Kullanıcı admin değil                                 |

### 5.2 `GET /tasks`: Tüm görevler

Parametre almaz. Sistemdeki bütün görevleri döner; görev yoksa `data: []`. Yönergedeki "tüm görevler görüntülenebilmelidir" maddesi için bu endpoint'te bilerek yetki kontrolü yapmayacağım.

### 5.3 `GET /tasks/filters`: Görev filtreleme

Görevleri query parametrelerine göre filtreler. İki parametre de isteğe bağlı; birlikte gönderilirse iki koşulu birden sağlayan görevler döner.

| Parametre  | Değerler                              |
| ---------- | ------------------------------------- |
| `status`   | `pending`, `in-progress`, `completed` |
| `priority` | `low`, `medium`, `high`               |

```
GET /tasks/filters?status=completed
GET /tasks/filters?priority=high
GET /tasks/filters?status=pending&priority=high
```

| Kod | Durum                                                                                            |
| --- | ------------------------------------------------------------------------------------------------ |
| 200 | Eşleşen görevler; eşleşen yoksa `[]`. Parametre yoksa tüm görevler döner                         |
| 400 | Parametre değeri tanımlı değerlerden biri değil veya aynı parametre birden fazla kez gönderilmiş |

`GET /tasks` gibi bu endpoint de yetki kontrolü yapmayacak. Önceliği olmayan görevler, öncelik filtresi kullanıldığında sonuçta yer almayacak.

### 5.4 `GET /tasks/:userId`: Kullanıcının görevleri

Kullanıcının oluşturduğu veya çalışan olarak atandığı görevleri döner.

| Kod | Durum                                     |
| --- | ----------------------------------------- |
| 200 | Görevler listelendi; hiç görev yoksa `[]` |
| 400 | `userId` UUID formatında değil            |

### 5.5 `GET /tasks/:userId/:taskId`: Görev detayı

| Kod | Durum                                                     |
| --- | --------------------------------------------------------- |
| 200 | Görev bulundu                                             |
| 400 | `userId` veya `taskId` UUID formatında değil              |
| 404 | Görev bulunamadı                                          |
| 403 | Kullanıcı görevi oluşturan veya göreve atanmış biri değil |

Önce görevin varlığını, sonra yetkiyi kontrol edeceğim. Böylece "görev yok" (404) ile "görmeye yetkin yok" (403) durumları birbirine karışmayacak.

### 5.6 `PATCH /tasks/:userId/:taskId`: Görev güncelle

Sadece gönderilen alanlar değişecek. En az bir alan gönderilmeli.

```json
{ "task": { "priority": "high" } }
```

**Doğrulama:** `task` nesne olmalı. İçindeki `title`, `description`, `priority` alanları gönderilirse oluşturmadaki kurallara uymalı (`priority` için `low`, `medium` veya `high`). Geçerli hiçbir alan yoksa 400 dönülecek.

| Kod | Durum                                        |
| --- | -------------------------------------------- |
| 200 | Güncellendi, `updatedAt` yenilendi           |
| 400 | Doğrulama hatası veya güncellenecek alan yok |
| 404 | Kullanıcı veya görev bulunamadı              |
| 403 | Kullanıcı admin değil                        |

`status`, `workers`, `uuid` gibi alanlar bu endpoint'le değiştirilemeyecek; gönderilseler de yok sayılacak.

### 5.7 `PATCH /tasks/:userId/:taskId/workers`: Çalışan ekle / çıkar

```json
{ "workerId": ["9b2d5c1e-4f3a-4e7b-8c6d-1a2b3c4d5e6f"], "isDelete": false }
```

| Alan       | Kural                                                   |
| ---------- | ------------------------------------------------------- |
| `workerId` | Zorunlu, en az bir eleman, her eleman UUID              |
| `isDelete` | İsteğe bağlı, boolean; `true` ise çıkarma, yoksa ekleme |

**Kurallar:**

- Aynı id listede birden fazla geçerse bir kez sayılacak.
- Eklemede, listedeki kullanıcılardan biri bile yoksa **hiçbiri eklenmeyecek** ve bulunamayan id'ler mesajda listelenecek.
- Zaten atanmış bir çalışan tekrar eklenmeyecek.
- Çıkarmada, göreve atanmamış bir id gönderilirse hata verilmeyecek.

| Kod | Durum                                              |
| --- | -------------------------------------------------- |
| 200 | Güncel çalışan listesiyle görev döner              |
| 400 | Doğrulama hatası                                   |
| 404 | Kullanıcı, görev veya eklenecek çalışan bulunamadı |
| 403 | Kullanıcı admin değil                              |

### 5.8 `PATCH /tasks/:userId/:taskId/status`: Durum güncelle

```json
{ "status": "in-progress" }
```

`status` değeri `pending`, `in-progress` veya `completed` olmalı.

| Kod | Durum                                            |
| --- | ------------------------------------------------ |
| 200 | Durum güncellendi                                |
| 400 | Geçersiz veya eksik `status`                     |
| 404 | Kullanıcı veya görev bulunamadı                  |
| 403 | Kullanıcı admin değil ve göreve atanmış da değil |

### 5.9 `DELETE /tasks/:userId/:taskId`: Görev sil

| Kod | Durum                           |
| --- | ------------------------------- |
| 204 | Silindi (yanıt gövdesi yok)     |
| 400 | Geçersiz UUID                   |
| 404 | Kullanıcı veya görev bulunamadı |
| 403 | Kullanıcı admin değil           |

### 5.10 `GET /reports/summary`: Genel özet

Parametre almaz. Toplam görev sayısını ve görevlerin duruma göre dağılımını döner:

```json
{
  "success": true,
  "data": { "total": 5, "pending": 2, "inProgress": 1, "completed": 2 }
}
```

Hiç görevi olmayan bir durum `0` olarak dönecek. Yanıtta `in-progress` yerine `inProgress` anahtarını kullanacağım; tireli bir anahtara JavaScript'te `data.in-progress` şeklinde erişilemiyor, istemci tarafında kullanımı zorlaşıyor. Durumun kendi değeri ise `in-progress` olarak kalıyor.

### 5.11 `GET /reports/:status`: Duruma göre görev sayısı

`:status` değeri `pending`, `in-progress` veya `completed` olmalı.

```json
{ "success": true, "data": { "status": "completed", "count": 2 } }
```

| Kod | Durum                                            |
| --- | ------------------------------------------------ |
| 200 | Sayım başarılı; o durumda görev yoksa `count: 0` |
| 400 | `:status` tanımlı değerlerden biri değil         |

Üç durum raporu aynı işi yaptığı için ayrı ayrı yazmak yerine tek bir `/:status` route'u ve onu kontrol eden bir validation middleware'i kullanacağım. `summary` farklı biçimde veri döndüğü için ayrı bir route olacak. Route dosyasında `/summary` tanımı `/:status` tanımından önce gelmeli; aksi halde `summary` kelimesi bir durum değeri gibi yorumlanıp 400 ile reddedilir.

## 6. Genel Hata Durumları

| Durum                     | Kod | Mesaj                              |
| ------------------------- | --- | ---------------------------------- |
| Bozuk JSON gövdesi        | 400 | JSON parser'ın hata mesajı         |
| Tanımsız adres            | 404 | `Route bulunamadı: GET /ornek`     |
| Beklenmeyen sunucu hatası | 500 | `Sunucu kaynaklı bir hata oluştu.` |

## 7. Loglama ve İzleme

- Her yanıtta `x-correlation-id` header'ı olacak.
- Her istek için konsola ve `src/data/app.log` dosyasına şu biçimde bir satır yazılacak:

```
2026-11-17T21:00:42.570Z [764c2f33-...] POST /tasks 201 - 23.5 ms
```

- 500 hatalarında hatanın detayı (stack trace) aynı correlation-id ile loga yazılacak, istemciye gösterilmeyecek.
