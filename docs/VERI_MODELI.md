# Veri Modeli Tasarımı

**Proje:** TASKFLOW, Görev ve Proje Yönetim Sistemi API'si

Bu dokümanda sistemde tutulacak verileri, alanlarını, kurallarını ve aralarındaki ilişkileri planladım. Gereksinimler için [IHTIYAC_ANALIZI.md](IHTIYAC_ANALIZI.md), endpoint'ler için [API_TASARIMI.md](API_TASARIMI.md) dosyasına bakılabilir.

## 1. Varlıklar

Sistemde iki ana varlık olacak:

- **User (Kullanıcı):** Sistemi kullanan kişi. Önceden tanımlı olacak.
- **Task (Görev):** Yapılacak iş. API üzerinden oluşturulup yönetilecek.

Bunların dışında görevin içinde tutulacak iki küçük yapı var: **Creator** (görevi oluşturan) ve **Worker** (göreve atanan çalışan).

## 2. İlişkiler

```
User 1 ──────────< N  Task        (bir kullanıcı birden fazla görev oluşturabilir)
User N >──────────< N  Task       (bir görevde birden fazla çalışan, bir çalışan birden fazla görevde)
```

- **Oluşturma ilişkisi (1-N):** Her görevin tek bir oluşturanı olacak, `createdBy.creatorId` alanında tutulacak.
- **Atama ilişkisi (N-N):** Görevin çalışanları görevin içinde `workers` dizisi olarak tutulacak. Ayrı bir "atama" tablosu kurmayacağım; veriler JSON dosyasında olduğu için görevle birlikte okumak daha basit.

## 3. User (Kullanıcı)

Dosya: `src/data/users.data.json`

| Alan        | Tip    | Zorunlu | Kural                            |
| ----------- | ------ | ------- | -------------------------------- |
| `id`        | string | Evet    | UUID                             |
| `name`      | string | Evet    | Ad soyad                         |
| `email`     | string | Evet    |                                  |
| `role`      | string | Evet    | `admin`, `manager` veya `member` |
| `createdAt` | string | Evet    | ISO 8601 tarih                   |

Örnek:

```json
{
  "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "name": "Ayşe Yılmaz",
  "email": "ayse.yilmaz@example.com",
  "role": "admin",
  "createdAt": "2026-01-10T09:00:00.000Z"
}
```

## 4. Task (Görev)

Dosya: `src/data/tasks.data.json`

| Alan               | Tip      | Zorunlu | Kim belirler     | Kural                                                                     |
| ------------------ | -------- | ------- | ---------------- | ------------------------------------------------------------------------- |
| `uuid`             | string   | Evet    | Sistem           | Oluşturulurken `crypto.randomUUID()` ile üretilir                         |
| `task.title`       | string   | Evet    | İstemci          | Boş olamaz, en fazla 100 karakter, baştaki ve sondaki boşluklar silinir   |
| `task.description` | string   | Hayır   | İstemci          | En fazla 500 karakter; gönderilmezse `""`                                 |
| `task.priority`    | string   | Hayır   | İstemci          | `low`, `medium` veya `high`; gönderilmezse görevde bu alan hiç olmaz      |
| `status`           | string   | Evet    | Sistem / İstemci | `pending`, `in-progress` veya `completed`; ilk değeri her zaman `pending` |
| `createdBy`        | Creator  | Evet    | İstemci          | Var olan bir admin kullanıcı olmalı                                       |
| `workers`          | Worker[] | Evet    | Sistem           | İlk değeri `[]`; sadece workers endpoint'iyle değişir                     |
| `createdAt`        | string   | Evet    | Sistem           | ISO 8601, oluşturulma anı                                                 |
| `updatedAt`        | string   | Hayır   | Sistem           | ISO 8601, her güncellemede yenilenir                                      |

`title`, `description` ve `priority` alanlarını `task` adında ayrı bir nesnenin içinde tutacağım. Böylece görev güncelleme isteğinde değiştirilebilecek alanlar (`task` içi) ile sistemin yönettiği alanlar (`uuid`, `status`, `workers`, tarihler) birbirinden net şekilde ayrılmış olacak.

### 4.1 Creator

| Alan        | Tip    | Kural                        |
| ----------- | ------ | ---------------------------- |
| `creatorId` | string | UUID, var olan bir kullanıcı |

### 4.2 Worker

| Alan         | Tip    | Kural                                        |
| ------------ | ------ | -------------------------------------------- |
| `workerId`   | string | UUID, var olan bir kullanıcı                 |
| `workerName` | string | Atama anında kullanıcının adından kopyalanır |

`workerName` alanını bilerek görevin içine kopyalayacağım. Böylece görevler listelenirken her çalışanın adını bulmak için ayrıca kullanıcı dosyasını okumak gerekmeyecek. Bunun bedeli şu: bir kullanıcının adı değişirse eski görevlerdeki ad güncellenmez. Kullanıcılar sabit olduğu için bu projede sorun olmayacak.

Aynı çalışan bir göreve iki kez eklenemeyecek.

### 4.3 Örnek Görev

```json
{
  "uuid": "3f1e9a52-7c4b-4d2e-9a1f-6b8c0d2e4f71",
  "task": {
    "title": "Login sayfası",
    "description": "Giriş formu ve doğrulama",
    "priority": "high"
  },
  "status": "in-progress",
  "createdBy": {
    "creatorId": "7c9e6679-7425-40de-944b-e07fc1f90ae7"
  },
  "workers": [
    {
      "workerId": "9b2d5c1e-4f3a-4e7b-8c6d-1a2b3c4d5e6f",
      "workerName": "Can Öztürk"
    }
  ],
  "createdAt": "2026-11-10T09:15:00.000Z",
  "updatedAt": "2026-11-11T14:02:00.000Z"
}
```

## 5. Görev Durumu (Status) Akışı

```
pending  ──→  in-progress  ──→  completed
```

| Durum         | Anlamı                        |
| ------------- | ----------------------------- |
| `pending`     | Görev oluşturuldu, başlanmadı |
| `in-progress` | Üzerinde çalışılıyor          |
| `completed`   | Tamamlandı                    |

Durumlar arasında geçişi zorunlu bir sıraya bağlamayacağım. Örneğin `completed` olan bir görevin yeniden açılması gerekirse tekrar `in-progress` yapılabilecek. Kontrol edilecek tek şey, değerin bu üçünden biri olması.

## 6. Görev Önceliği (Priority)

| Değer    | Anlamı         |
| -------- | -------------- |
| `low`    | Düşük öncelik  |
| `medium` | Normal öncelik |
| `high`   | Yüksek öncelik |

Önceliği sayı yerine üç sabit değerle tutmaya karar verdim. 0-10 gibi bir aralıkta "6 ile 7 arasındaki fark ne?" sorusunun ekip içinde net bir cevabı olmaz; üç seviye herkes için aynı anlama gelir ve filtrelemesi de kolaydır (`?priority=high`).

Öncelik zorunlu olmayacak. Görev oluşturulurken gönderilmezse sistem bir varsayılan değer atamayacak, görev öncelik bilgisi olmadan kaydedilecek. Öncelik daha sonra güncelleme ile eklenebilecek. Öncelik filtresi kullanıldığında önceliği olmayan görevler sonuçta yer almayacak.

## 7. Saklama

- Her varlık kendi JSON dosyasında bir dizi olarak tutulacak.
- Okuma: dosyanın tamamı okunup diziye çevrilecek, gerekirse filtrelenecek.
- Yazma: dizi güncellenip dosyanın tamamı yeniden yazılacak.
- `tasks.data.json` dosyası yoksa sistem bunu "hiç görev yok" olarak kabul edecek ve ilk görev eklendiğinde dosyayı oluşturacak.

## 8. Tip Tanımları

Veri yapıları kodda JSDoc `@typedef` ile tanımlanacak ve TypeScript derleyicisi (`checkJs`) ile denetlenecek:

| Tip                                                                                | Dosya                                  |
| ---------------------------------------------------------------------------------- | -------------------------------------- |
| `User`, `UserRole`                                                                 | `src/dto/users.model.dto.js`           |
| `Tasks`                                                                            | `src/dto/tasks.model.dto.js`           |
| `CommonTaskDto`, `TaskCreatorDto`, `CommonWorkerDto`, `TaskStatus`, `TaskPriority` | `src/dto/common.dto.js`                |
| İstek tipleri                                                                      | `src/dto/request/tasks.request.dto.js` |
| Yanıt tipleri                                                                      | `src/dto/response/baseResponse.dto.js` |
