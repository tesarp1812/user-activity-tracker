# Panduan Testing Manual (Manual Testing Guide)

Pastikan server berjalan sebelum memulai testing:
```powershell
# Di terminal 1
npm run dev
```

Berikut adalah langkah-langkah untuk mentest API menggunakan PowerShell (atau terminal lain).

## 1. Register Client
Mendaftarkan client baru untuk mendapatkan API Key.

**Request:**
```powershell
$body = @{
    name = "Manual Tester"
    email = "test@manual.com"
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "http://localhost:3000/api/register" -Method Post -Body $body -ContentType "application/json"

# Simpan API Key & Client ID dari response
$apiKey = $response.api_key
$clientId = $response.client_id

Write-Host "API Key: $apiKey"
Write-Host "Client ID: $clientId"
```

## 2. Authenticate (Login)
Tukar API Key dengan JWT Token untuk akses endpoint yang butuh login.

**Request:**
```powershell
$authBody = @{
    api_key = $apiKey
} | ConvertTo-Json

$authResponse = Invoke-RestMethod -Uri "http://localhost:3000/api/auth" -Method Post -Body $authBody -ContentType "application/json"

$token = $authResponse.token
Write-Host "JWT Token: $token"
```

## 3. Kirim Log Activity
Kirim log aktivitas (rate limited, via Redis).

**Request:**
```powershell
$logBody = @{
    api_key = $apiKey
    endpoint = "/home/dashboard"
} | ConvertTo-Json

# Kirim Request
Invoke-RestMethod -Uri "http://localhost:3000/api/logs" -Method Post -Body $logBody -ContentType "application/json"

Write-Host "Log sent successfully!"
```

## 4. Cek Usage (Butuh JWT)
Lihat statistik penggunaan harian. Gunakan Token dari langkah 2.

**Request:**
```powershell
$headers = @{
    Authorization = "Bearer $token"
}

$usage = Invoke-RestMethod -Uri "http://localhost:3000/api/usage/daily" -Method Get -Headers $headers

Write-Host "Usage Data:"
print($usage)
```

---

## Alternative: Menggunakan Script Otomatis
Jika Anda ingin menjalankan semua langkah di atas secara otomatis, gunakan script yang sudah saya buat:

```powershell
# Pastikan .env sudah benar dan prisma generate sukses
npx ts-node verify-refactor.ts
```

## Tutorial: Testing dengan Postman (Langkah demi Langkah)

Saya telah menyediakan file `user-activity-tracker.postman_collection.json` untuk memudahkan testing. File ini berisi script otomatis (Pre-request/Tests) yang akan menyimpan variable seperti API Key dan Token secara otomatis.

### Langkah 1: Import Collection
1. Buka aplikasi **Postman**.
2. Klik tombol **Import** di pojok kiri atas.
3. Drag & drop file `user-activity-tracker.postman_collection.json` ke window import.
4. Anda akan melihat folder "User Activity Tracker" di panel kiri.

### Langkah 2: Setup Environment (Opsional)
Collection ini menggunakan variable `{{base_url}}`. Secara default sudah diset ke `http://localhost:3000`.
- Jika Anda menggunakan Docker dan portnya berbeda, klik titik tiga (...) di nama collection -> **Edit** -> **Variables**, lalu ubah `base_url`.

### Langkah 3: Menjalankan Test Flow

**1. Register Client (Mendaftar)**
*   **Tujuan**: Mendaftarkan user baru untuk mendapatkan `api_key` dan `client_id`.
*   **Cara**: Klik request **"1. Register Client"** -> Klik **Send**.
*   **Otomatisasi**: Script di tab "Tests" akan otomatis mengambil `api_key` dari response dan menyimpannya ke variable Postman. Anda tidak perlu copy-paste manual.

**2. Authenticate (Login/Tukar Key)**
*   **Tujuan**: Menukarkan `api_key` (yang didapat dari langkah 1) dengan `jwt_token`. Token ini dibutuhkan untuk melihat data sensitif (Usage).
*   **Cara**: Klik request **"2. Authenticate"** -> Klik **Send**.
*   **Otomatisasi**: Variable `{{api_key}}` otomatis terisi. Script akan menyimpan `token` dari response ke variable `{{jwt_token}}`.

**3. Send Log Activity (Kirim Log)**
*   **Tujuan**: Mencatat aktivitas user. Endpoint ini dilindungi oleh Rate Limiter (Redis).
*   **Cara**: Klik request **"3. Send Log Activity"** -> Klik **Send**.
*   **Perhatikan**: Request ini menggunakan `{{api_key}}` di body. Jika Anda klik berkali-kali dengan cepat, Anda mungkin akan terkena *Rate Limit* (429 Too Many Requests).

**4. Get Daily Usage (Lihat Statistik)**
*   **Tujuan**: Melihat berapa kali user melakukan hit API hari ini. Endpoint ini butuh JWT Token.
*   **Cara**: Klik request **"4. Get Daily Usage"** -> Klik **Send**.
*   **Otomatisasi**: Header `Authorization` sudah diset otomatis menggunakan `Bearer {{jwt_token}}` yang didapat di langkah 2.
*   **Hasil**: Anda akan melihat JSON berisi `count` usage Anda hari ini.

---
### Troubleshooting
*   **Error "Connection Refused"**: Pastikan server menyala (`npm run dev` atau `docker-compose up`).
*   **Error 401 Unauthorized di langkah 4**: Pastikan Anda sudah menjalankan langkah 2 (Authenticate) dan mendapatkan token baru. Token ada masa berlakunya.
*   **Error 500 saat Register**: Pastikan database sudah di-migrate (`docker-compose exec app npx prisma db push` jika pakai Docker).
