# Akıllı Nesne Tespit & Sayım Aracı

Yüklenen görseldeki nesneleri **Ultralytics YOLO26** ile tespit eden, sınırlayıcı kutuları
görselin üzerine çizen ve nesneleri sınıflarına göre sayan tam yığın (full-stack) web uygulaması.

[![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.141-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![YOLO26](https://img.shields.io/badge/Ultralytics-YOLO26s-0B23A9)](https://docs.ultralytics.com/)
[![Lisans](https://img.shields.io/badge/Lisans-AGPL--3.0-blue)](#lisans)

🇬🇧 **[English README](README.md)**

![Uygulama ekran görüntüsü](docs/screenshot.png)

**FastAPI** backend + **React (Vite)** frontend. Veritabanı yoktur; uygulama tamamen
**stateless** çalışır — yüklenen görsel yalnızca istek süresince bellekte tutulur,
diske yazılmaz ve hiçbir sonuç saklanmaz.

<sub>[Özellikler](#özellikler) · [Teknik detaylar](#öne-çıkan-teknik-detaylar) · [Kurulum](#hızlı-başlangıç) · [API](#api) · [Yapılandırma](#yapılandırma) · [Klasör yapısı](#klasör-yapısı) · [Lisans](#lisans)</sub>

---

## Özellikler

| | |
|---|---|
| **Sürükle-bırak yükleme** | Dosya seçme butonu, anlık önizleme, istemci tarafında tür/boyut doğrulama |
| **Canvas görselleştirme** | Kutular görselin üzerine çizilir; her kutunun üstünde `etiket %skor` yazar |
| **Sınıfa özel renkler** | Renk `class_id` üzerinden seçilir, yani her sınıf her görselde aynı renkte görünür |
| **Güven eşiği slider'ı** | %1'lik adımlarla 0–100; **debounce** (400 ms) sayesinde yalnızca kullanıcı durduğunda istek atılır |
| **Sınıf bazlı sayım** | Toplam tespit sayısı + sınıf başına renkli rozet (`⑦ car`, `② person`) |
| **Sınıf filtresi** | Checkbox listesi; filtreleme tamamen istemcide yapılır, backend'e yeni istek gitmez |
| **Loading & hata yönetimi** | Spinner, anlaşılır hata mesajları, "tekrar dene", backend durum rozeti ve otomatik yeniden bağlanma |
| **PNG indirme** | Kutuları çizilmiş sonuç görselini tam çözünürlükte indirir |
| **Duyarlı tasarım** | Tek/çift sütun yerleşim, koyu tema desteği |

---

## Öne çıkan teknik detaylar

**Model yalnızca bir kez yüklenir.** Ağırlıklar FastAPI `lifespan` içinde belleğe alınır,
`/predict` sadece inference çalıştırır. Açılışta bir "ısınma" turu atılır, böylece ilk
gerçek istek de hızlıdır (~100 ms).

**Event loop bloke edilmez.** Ultralytics `predict` bloklayıcı ve thread-safe değildir;
çağrı bir kilit altında `asyncio.to_thread` ile ayrı bir thread'de çalıştırılır.

**Etiket çakışma çözümü.** Birbirine yakın kutuların etiketleri üst üste binmesin diye
her etiket için tercih sırasına göre aday konumlar üretilir (kutunun üstü → iç-üst kenar →
kutu içinde kademeli aşağı → kutunun altı) ve yerleşmiş etiketlerle çakışmayan ilk aday
seçilir. Hiçbiri boş değilse en az örtüşen aday kullanılır. Mantık, test edilebilir saf bir
fonksiyon olarak `utils/labelLayout.js` içinde durur.

**Koordinat hizası garantisi.** Kutular görselle *aynı bitmap'in içine*, aynı ölçek
katsayısıyla çizilir; CSS'te yalnızca `width` verilir ve yükseklik en-boy oranından gelir.
Tarayıcı bitmap'i tek düzgün bir katsayıyla ölçeklediği için kutular görselden asla kaymaz —
çalışma anında `scaleX`/`scaleY` hesaplamaya gerek kalmaz.

**Eski yanıtlar üste yazamaz.** Slider hızlı oynatıldığında devam eden istek
`AbortController` ile iptal edilir; geç dönen eski yanıt yenisinin üzerine yazamaz.

**Katmanlı yapı.** Backend'de `routers` yalnızca HTTP ile, `services` iş mantığıyla
ilgilenir; frontend'de `api` / `hooks` / `components` / `utils` ayrımı vardır.

**EXIF yönü uygulanır**, böylece telefonla çekilmiş görsellerde kutular kaymaz.

---

## Neden YOLO26s?

- **Hazır (pretrained) model:** COCO veri seti üzerinde eğitilmiş, 80 sınıf tanır
  (person, car, dog, bus, chair …). Eğitim gerekmez.
- **`s` (small) varyantı:** doğruluk/hız dengesinin en makul olduğu nokta. `n` daha hızlı
  ama daha isabetsiz, `m`/`l` daha isabetli ama CPU'da belirgin şekilde yavaş.
  `s` CPU'da bile görsel başına ~100 ms sürer.
- **Tek satırlık API:** `YOLO("yolo26s.pt")` — ağırlıklar ilk çalıştırmada otomatik iner.
- Farklı bir varyant denemek için `backend/.env` içinde `MODEL_NAME=yolo26m.pt` yazmanız yeterli.

> [!NOTE]
> `yolo26s.pt` ağırlık dosyası (~20 MB) ilk açılışta Ultralytics tarafından otomatik
> indirilir ve `backend/models/` klasörüne konur. Bu yüzden ilk başlatma birkaç saniye
> uzun sürer ve internet bağlantısı gerektirir. Sonraki açılışlar ~2 saniyedir.

---

## Hızlı başlangıç

**Gereksinimler:** Python 3.10+ · Node.js 18+

```bash
git clone https://github.com/ismailbilalakbulut/object-detection-counter.git
cd object-detection-counter
```

İki ayrı terminale ihtiyacınız var: biri backend, biri frontend.

### 1) Backend — Terminal 1

```powershell
# Sanal ortamı oluşturun ve aktive edin (proje kökünden)
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# Bağımlılıklar
cd backend
pip install -r requirements.txt

# Sunucuyu başlatın
uvicorn main:app --reload
```

<details>
<summary>Linux / macOS</summary>

```bash
python3 -m venv .venv
source .venv/bin/activate
cd backend && pip install -r requirements.txt
uvicorn main:app --reload
```
</details>

Backend → **http://localhost:8000** · İnteraktif API dokümanı → **http://localhost:8000/docs**

Konsolda `Model hazir (... 80 sinif, cihaz=cpu)` satırını gördüğünüzde API hazırdır.

### 2) Frontend — Terminal 2

```powershell
cd frontend
npm install
copy .env.example .env    # Linux/macOS: cp .env.example .env
npm run dev
```

Frontend → **http://localhost:5173**

Tarayıcıda bu adresi açın. Sağ üstteki rozet **"Bağlı"** yazıyorsa backend'e ulaşılıyor demektir.

---

## Kullanım

1. Bir görseli sürükleyip bırakın ya da **Dosya seç** ile yükleyin.
2. Tespitler otomatik olarak (varsayılan **%70** eşikle) çalışır ve kutular çizilir.
3. **Güven eşiği** slider'ını oynatın — bıraktıktan ~0,4 sn sonra yeni istek atılır.
   Eşiği düşürmek daha çok, yükseltmek daha güvenilir tespit gösterir.
4. **Sınıf filtresi**ndeki kutucuklarla hangi sınıfların çizileceğini seçin (anında, istek atmadan).
5. **PNG indir** ile sonucu kaydedin.

---

## API

### `POST /predict`

| | |
|---|---|
| Gövde | `multipart/form-data`, alan adı: `file` |
| Query | `confidence_threshold` — float, `0.0–1.0`, varsayılan `0.7` |

```bash
curl -X POST "http://localhost:8000/predict?confidence_threshold=0.7" \
     -F "file=@gorsel.jpg"
```

```jsonc
{
  "detections": [
    {
      "label": "car",
      "score": 0.9435,
      "box": { "xmin": 667.65, "ymin": 395.18, "xmax": 809.66, "ymax": 880.56 },
      "class_id": 2
    }
  ],
  "counts": { "car": 7, "person": 2, "traffic light": 2 },
  "total": 11,
  "confidence_threshold": 0.7,
  "model_name": "yolo26s.pt",
  "inference_ms": 186.54,
  "image": { "filename": "gorsel.jpg", "width": 740, "height": 493 }
}
```

Kutu koordinatları **orijinal görselin piksel uzayındadır**; ölçekleme frontend tarafında yapılır.

### Hata kodları

| Kod | Durum |
|---|---|
| `400` | Boş dosya, bozuk/okunamayan görsel |
| `413` | Dosya 10 MB sınırını aşıyor veya çözünürlük çok yüksek |
| `415` | Desteklenmeyen dosya türü (JPG, PNG, WEBP, BMP kabul edilir) |
| `422` | `confidence_threshold` 0–1 aralığı dışında |
| `500` | Model inference hatası |
| `503` | Model henüz yüklenmedi |

### Diğer endpoint'ler

| Endpoint | Açıklama |
|---|---|
| `GET /health` | Servis ve model durumu (`status`, `device`, `num_classes`) |
| `GET /classes` | Modelin tanıdığı 80 sınıfın listesi |
| `GET /docs` | Swagger arayüzü |

---

## Yapılandırma

Her iki taraf da ortam değişkenleriyle ayarlanır, hiçbir adres kod içine gömülmemiştir.

**`backend/.env`** (opsiyonel — `.env.example`'a bakın)

| Değişken | Varsayılan | Açıklama |
|---|---|---|
| `MODEL_NAME` | `yolo26s.pt` | Kullanılacak ağırlık (`yolo26n/s/m/l`) |
| `DEVICE` | otomatik | `cpu`, `cuda`, `0` … |
| `DEFAULT_CONFIDENCE_THRESHOLD` | `0.7` | Varsayılan eşik |
| `MAX_UPLOAD_BYTES` | `10485760` | Yükleme üst sınırı (10 MB) |
| `CORS_ORIGINS` | `["http://localhost:5173", …]` | İzin verilen frontend adresleri |

**`frontend/.env`**

| Değişken | Varsayılan | Açıklama |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8000` | Backend kök adresi |

> [!TIP]
> Frontend'i başka bir porta taşırsanız, o adresi `backend/.env` içindeki `CORS_ORIGINS`
> listesine de eklemeyi unutmayın.

---

## Klasör yapısı

```
objectCounter/
├── backend/
│   ├── main.py                   # FastAPI giriş noktası, CORS, lifespan
│   ├── requirements.txt
│   ├── .env.example
│   ├── models/                   # İndirilen YOLO ağırlıkları (otomatik oluşur)
│   └── app/
│       ├── config.py             # Ayarlar (pydantic-settings, .env ile override)
│       ├── schemas.py            # İstek/yanıt modelleri
│       ├── routers/
│       │   ├── predict.py        # POST /predict
│       │   └── health.py         # GET /health, GET /classes
│       └── services/
│           ├── detector.py       # YOLO sarmalayıcı (model bir kez yüklenir)
│           └── image_loader.py   # Dosya doğrulama + PIL'e çevirme
├── frontend/
│   ├── .env.example              # VITE_API_BASE_URL
│   └── src/
│       ├── App.jsx               # Durum yönetimi ve yerleşim
│       ├── config.js             # API adresi ve istemci ayarları
│       ├── api/detectionApi.js   # fetch sarmalayıcı + hata tipleri
│       ├── hooks/                # useDebouncedValue, useObjectDetection, useBackendHealth
│       ├── utils/                # labelLayout (etiket yerleşimi), renk paleti, biçimlendirme
│       └── components/           # ImageUploader, DetectionCanvas, ConfidenceSlider,
│                                 # CountsPanel, ClassFilter, Spinner, ErrorBanner, Header
└── docs/                         # README görselleri
```

---

## Sık karşılaşılan sorunlar

| Belirti | Çözüm |
|---|---|
| Rozet **"Backend kapalı"** | Terminal 1'de `uvicorn main:app --reload` çalışıyor mu, port 8000 boş mu? Backend açılınca rozet kendiliğinden düzelir. |
| Tarayıcı konsolunda **CORS** hatası | Frontend'in adresi `backend/.env` → `CORS_ORIGINS` içinde olmalı |
| İlk açılış çok uzun sürüyor | Ağırlıklar indiriliyor (~20 MB); bir kereye mahsustur |
| **"Nesne bulunamadı"** | Güven eşiğini düşürün; model yalnızca 80 COCO sınıfını tanır |
| Vite 5173 yerine **5174**'te açılıyor | Önceki bir dev server hâlâ çalışıyor: `Get-NetTCPConnection -State Listen -LocalPort 5173` ile bulup kapatın |
| `.env` okunmuyor | Dosya **BOM'suz UTF-8** olmalı; PowerShell'de `Set-Content -Encoding utf8` BOM ekler |

---

## Teknoloji yığını

**Backend:** FastAPI 0.141 · Uvicorn · Ultralytics 8.4 (YOLO26s) · Pillow · pydantic-settings
**Frontend:** React 19 · Vite 8 · CSS Modules · oxlint

---

## Lisans

Bu proje **GNU Affero General Public License v3.0 (AGPL-3.0)** ile lisanslanmıştır.

Bu keyfi bir seçim değil: [Ultralytics YOLO](https://github.com/ultralytics/ultralytics) ve
hazır ağırlıkları AGPL-3.0 lisanslı. AGPL güçlü copyleft bir lisanstır ve "network clause"u
gereği, yazılımla ağ üzerinden etkileşen herkesin kaynak koda erişebilmesi gerekir.
Ultralytics bunu, modellerine bağlanan her projeyi kapsayacak şekilde yorumluyor; dolayısıyla
YOLO üzerine kurulu bu proje de AGPL-3.0 ile yayınlanmıştır. YOLO'yu kapalı kaynak veya ticari
bir üründe kullanmak ise ücretli bir
[Ultralytics Enterprise License](https://www.ultralytics.com/license) gerektirir.
