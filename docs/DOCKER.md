# คู่มือรัน Pink Stock ด้วย Docker

คู่มือนี้เขียนสำหรับคนที่ไม่เคยใช้ Docker มาก่อน ทำตามทีละขั้นได้เลย

## ภาพรวม

ระบบประกอบด้วย 2 คอนเทนเนอร์ (เปรียบเหมือนเครื่องเล็ก ๆ 2 เครื่องที่ Docker จำลองให้)

| ชื่อ | หน้าที่ |
|---|---|
| `web` | Nginx — รับคำขอจากเบราว์เซอร์ ส่งไฟล์หน้าเว็บ/รูปภาพ แล้วส่งต่อให้ `app` |
| `app` | PHP 8.3 (Laravel) — ประมวลผลระบบ และเก็บฐานข้อมูล SQLite |

ข้อมูลถาวรเก็บใน **volume** 2 ก้อน (พื้นที่เก็บข้อมูลของ Docker ที่ไม่หายเมื่อปิดหรือ build ใหม่)

| volume | เก็บอะไร |
|---|---|
| `pink-stock_db-data` | ฐานข้อมูล (`database.sqlite`) |
| `pink-stock_uploads` | รูปสินค้าที่อัปโหลด |

> ระบบนี้ไม่มี queue หรืองานตามเวลา จึงไม่ต้องมีคอนเทนเนอร์อื่นเพิ่ม และฐานข้อมูลเป็นไฟล์ SQLite ไม่ต้องตั้งรหัสผ่านฐานข้อมูล

---

## 1. ติดตั้งโปรแกรม

### Windows
1. ติดตั้ง **Git for Windows** จาก https://git-scm.com/download/win (จะได้โปรแกรม **Git Bash** มาด้วย)
2. ติดตั้ง **Docker Desktop** จาก https://www.docker.com/products/docker-desktop/
   - ตอนติดตั้งให้เลือก **Use WSL 2** (ค่าเริ่มต้น)
   - ติดตั้งเสร็จให้รีสตาร์ทเครื่อง แล้วเปิด Docker Desktop รอจนมุมล่างซ้ายขึ้น **Engine running**
3. **คำสั่งทั้งหมดในคู่มือนี้ให้พิมพ์ใน Git Bash** (คลิกขวาในโฟลเดอร์ → *Open Git Bash here*)
   - ห้ามใช้ PowerShell หรือ CMD เพราะคำสั่งนำเข้า/สำรองข้อมูลใช้เครื่องหมาย `<` และ `>` ซึ่ง PowerShell ทำงานต่างออกไปและทำให้ไฟล์เสีย

### macOS
ติดตั้ง Docker Desktop (เลือกรุ่น Apple Chip หรือ Intel ให้ตรงเครื่อง) แล้วใช้โปรแกรม Terminal

### Linux (Ubuntu)
ติดตั้ง Docker Engine และ Compose plugin ตาม https://docs.docker.com/engine/install/ubuntu/
แล้วเพิ่มตัวเองเข้ากลุ่ม docker: `sudo usermod -aG docker $USER` (ออกจากระบบแล้วเข้าใหม่)

### ตรวจว่าติดตั้งสำเร็จ
```bash
docker --version
docker compose version
```
ต้องขึ้นเลขเวอร์ชันทั้งสองบรรทัด

---

## 2. ดึงโค้ด

ใช้ `git clone` เท่านั้น **อย่าดาวน์โหลดเป็นไฟล์ zip** (zip บน Windows อาจเปลี่ยนรูปแบบบรรทัดของสคริปต์ ทำให้คอนเทนเนอร์เปิดไม่ขึ้น)

```bash
git clone https://github.com/ampol941/pink-stock.git pink-stock
cd pink-stock
```
repository นี้เป็นแบบ **private** — ครั้งแรกที่ clone จะมีหน้าต่างให้ล็อกอิน GitHub (บน Windows เป็นหน้าต่างของ Git Credential Manager ให้เลือก *Sign in with your browser*) บัญชีที่ใช้ต้องเป็นเจ้าของ repo หรือได้รับเชิญเป็น collaborator แล้ว

---

## 3. ตั้งค่า

### 3.1 สร้างไฟล์ตั้งค่า
```bash
cp .env.docker.example .env
```
ไฟล์ `.env` คือไฟล์ตั้งค่าจริงของเครื่องนี้ **ห้ามส่งให้คนอื่นหรือ commit ขึ้น git** (มีอยู่ใน `.gitignore` แล้ว)

### 3.2 สร้างคีย์เข้ารหัส (APP_KEY)
คำสั่งนี้จะ build ระบบครั้งแรก (ใช้เวลาประมาณ 5–10 นาที ขึ้นกับความเร็วเน็ต) แล้วใส่คีย์ลงไฟล์ `.env` ให้อัตโนมัติ:
```bash
KEY=$(docker compose run --rm --no-deps -T app php artisan key:generate --show) && sed -i "s|^APP_KEY=.*|APP_KEY=$KEY|" .env && grep APP_KEY .env
```
บรรทัดสุดท้ายต้องขึ้น `APP_KEY=base64:...` (ตัวอักษรยาว ๆ)

### 3.3 ค่าในไฟล์ `.env` ทีละช่อง
เปิดไฟล์ `.env` ด้วย Notepad / VS Code แล้วตรวจค่าต่อไปนี้

| ช่อง | ใส่อะไร | ตัวอย่าง |
|---|---|---|
| `APP_NAME` | ชื่อระบบที่แสดงบนหน้าเว็บ | `"Pink Stock"` |
| `APP_KEY` | คีย์จากข้อ 3.2 — **ห้ามว่าง** ห้ามแก้หลังใช้งานจริงแล้ว | `base64:AbC...=` |
| `APP_PORT` | พอร์ตบนเครื่องที่ใช้เปิดเว็บ ถ้าพอร์ตชนกับโปรแกรมอื่นให้เปลี่ยน | `8090` |
| `APP_URL` | ที่อยู่เว็บ ให้ตรงกับพอร์ตด้านบน (หรือโดเมนจริงถ้ามี) | `http://localhost:8090` |
| `APP_DEBUG` | `false` ตอนใช้งานจริง / `true` เฉพาะตอนแก้ปัญหา (จะแสดงรายละเอียด error) | `false` |
| `APP_LOCALE` | ภาษาของระบบ | `th` |
| `APP_TIMEZONE` | เขตเวลา | `Asia/Bangkok` |
| `SEED_DEMO_DATA` | `true` = เปิดครั้งแรกจะใส่ข้อมูลตัวอย่างให้ (ผู้ใช้ `admin`/`staff` รหัส `password123`, สินค้า 8 รายการ) / `false` = ฐานข้อมูลว่าง (ใช้เมื่อจะนำข้อมูลเดิมเข้า ดูข้อ 5) | `true` |
| `SESSION_LIFETIME` | นาทีที่ล็อกอินค้างไว้ได้เมื่อไม่ใช้งาน | `120` |
| `LOG_LEVEL` | ระดับ log (`debug`, `info`, `warning`, `error`) | `info` |

ช่องอื่น (`SESSION_DRIVER`, `CACHE_STORE`, `QUEUE_CONNECTION`, `BCRYPT_ROUNDS`) ไม่ต้องแก้

> ที่ตั้งฐานข้อมูลและการเก็บไฟล์ถูกกำหนดไว้ใน `compose.yaml` แล้ว ไม่ต้องตั้งเอง

---

## 4. เปิดระบบ

```bash
docker compose up -d --build
```
- `-d` = รันอยู่เบื้องหลัง (ปิดหน้าต่าง Git Bash ได้)
- `--build` = build ใหม่ถ้าโค้ดเปลี่ยน

ตรวจสถานะ:
```bash
docker compose ps
```
ต้องเห็น `app` เป็น **Up (healthy)** และ `web` เป็น **Up** (ครั้งแรกอาจใช้เวลา 10–30 วินาที)

### เปิดหน้าเว็บ
เปิดเบราว์เซอร์ไปที่ **http://localhost:8090** (หรือพอร์ตที่ตั้งใน `APP_PORT`)

- จากเครื่องอื่นในวงแลนเดียวกัน: `http://<IP ของเครื่องนี้>:8090` (ดู IP ด้วย `ipconfig` บน Windows / `ip addr` บน Linux และอาจต้องอนุญาตพอร์ตใน Firewall)
- ถ้าใช้ข้อมูลตัวอย่าง ล็อกอินด้วย `admin` / `password123` แล้ว **เปลี่ยนรหัสผ่านทันที** (ดูข้อ 6.8)

> ระบบจะเปิดเองอัตโนมัติเมื่อเปิดเครื่อง/เปิด Docker Desktop (ตั้ง `restart: unless-stopped` ไว้) ยกเว้นตอนที่สั่งปิดเองด้วย `docker compose stop` หรือ `down`

---

## 5. นำข้อมูลเดิมเข้า

เลือกตามแหล่งข้อมูลที่มี:
- **5.1** ย้ายจากเครื่องที่รันด้วย Docker อยู่แล้ว (มีไฟล์สำรอง `database-*.sqlite` และ `uploads-*.tar`) ← กรณีย้ายเครื่องตามปกติ
- **5.2** ย้ายจากระบบเดิมที่ไม่ได้ใช้ Docker (รันด้วย `php artisan serve`)

### 5.1 ย้ายจากเครื่องที่ใช้ Docker อยู่แล้ว (ย้ายเครื่อง)

**บนเครื่องเดิม** (ในโฟลเดอร์โปรเจกต์):
```bash
mkdir -p backups
docker compose exec -T app backup-db > backups/database-$(date +%Y%m%d-%H%M).sqlite
docker compose exec -T app backup-uploads > backups/uploads-$(date +%Y%m%d-%H%M).tar
ls backups
```
จะได้ 2 ไฟล์ เช่น `database-20261129-2020.sqlite` และ `uploads-20261129-2020.tar`
คัดลอกโฟลเดอร์ `backups/` ไปเครื่องใหม่ผ่าน USB หรือที่เก็บไฟล์ส่วนตัว (ในไฟล์ฐานข้อมูลมีรหัสผ่านผู้ใช้แบบเข้ารหัสอยู่ — อย่าส่งผ่านช่องทางสาธารณะ)
> ถ้าต้องการให้ผู้ใช้ไม่ต้องล็อกอินใหม่ ให้คัดลอกค่า `APP_KEY` จาก `.env` ของเครื่องเดิมไปด้วย (ไม่บังคับ)

**บนเครื่องใหม่:**
1. ทำข้อ 1–3 ให้เสร็จ (ติดตั้ง, `git clone`, สร้าง `.env` และ `APP_KEY` — หรือใส่ `APP_KEY` เดิม)
2. ใน `.env` ตั้ง `SEED_DEMO_DATA=false`
3. วางโฟลเดอร์ `backups/` ที่คัดลอกมาไว้ในโฟลเดอร์โปรเจกต์ (ระดับเดียวกับ `compose.yaml`)
4. เปิดระบบแล้วนำเข้า (เปลี่ยนชื่อไฟล์ให้ตรงกับที่มี):
   ```bash
   docker compose up -d --build
   docker compose exec -T app restore-db < backups/database-20261129-2020.sqlite
   docker compose exec -T app restore-uploads < backups/uploads-20261129-2020.tar
   docker compose restart app
   ```
5. เปิด http://localhost:8090 แล้วล็อกอินด้วยบัญชีเดิม ตรวจว่าจำนวนสินค้าและรูปครบ
6. เมื่อเครื่องใหม่ใช้งานได้แล้ว ค่อยปิดเครื่องเดิมด้วย `docker compose down` (อย่าใส่ `-v` จนกว่าจะแน่ใจว่าไม่ต้องใช้ข้อมูลบนเครื่องเดิมอีก)

### 5.2 ย้ายจากระบบเดิมที่ไม่ได้ใช้ Docker

ข้อมูลของระบบเดิมมี 2 ส่วน:
- ฐานข้อมูล: ไฟล์ `database/database.sqlite`
- รูปที่อัปโหลด: โฟลเดอร์ `storage/app/public` (ข้างในมีโฟลเดอร์ `products`)

ขั้นตอน (ทำในโฟลเดอร์โปรเจกต์ที่มี `compose.yaml`):

1. คัดลอกไฟล์จากเครื่องเดิมมาวางไว้ในโฟลเดอร์ `backups/` ของโปรเจกต์ (สร้างโฟลเดอร์ก่อนด้วย `mkdir -p backups`)
   - `backups/database.sqlite`
   - `backups/public/` (ทั้งโฟลเดอร์ `storage/app/public` จากเครื่องเดิม เปลี่ยนชื่อเป็น `public`)
2. ใน `.env` ตั้ง `SEED_DEMO_DATA=false` (ไม่จำเป็น แต่ช่วยไม่ให้มีรูปตัวอย่างค้าง)
3. ถ้าต้องการให้ผู้ใช้ไม่ต้องล็อกอินใหม่ ให้ใช้ `APP_KEY` เดิมจากไฟล์ `.env` ของเครื่องเดิม (ไม่บังคับ)
4. เปิดระบบ แล้วนำเข้า:
   ```bash
   docker compose up -d
   docker compose exec -T app restore-db < backups/database.sqlite
   tar -C backups/public -cf - . | docker compose exec -T app restore-uploads
   docker compose restart app
   ```
5. รีเฟรชหน้าเว็บ แล้วล็อกอินด้วยบัญชีเดิม

หมายเหตุ:
- `restore-db` จะตรวจก่อนว่าไฟล์เป็น SQLite จริง ถ้าไม่ใช่จะไม่เปลี่ยนอะไรเลย
- ฐานข้อมูลก่อนนำเข้าจะถูกเก็บสำรองไว้ในคอนเทนเนอร์ที่ `database.sqlite.before-restore` (ถูกเขียนทับเมื่อนำเข้าครั้งถัดไป)
- โครงสร้างตารางจะถูกอัปเดตอัตโนมัติ (`migrate`) ตอน `restart app`
- **ห้ามใช้คำสั่งเหล่านี้ใน PowerShell** — ให้ใช้ Git Bash

---

## 6. คำสั่งที่ใช้บ่อย

ทุกคำสั่งต้องรันในโฟลเดอร์ที่มีไฟล์ `compose.yaml`

### 6.1 ดูสถานะ
```bash
docker compose ps
```

### 6.2 ดู log
```bash
docker compose logs -f app        # log ของระบบ (กด Ctrl+C เพื่อออก)
docker compose logs --tail=100 web   # 100 บรรทัดล่าสุดของ Nginx
```

### 6.3 ปิดระบบ (ข้อมูลไม่หาย)
```bash
docker compose stop      # หยุดชั่วคราว
docker compose down      # หยุดและลบคอนเทนเนอร์ (volume ข้อมูลยังอยู่)
```
> ⚠️ **ห้ามใช้ `docker compose down -v`** — ตัว `-v` จะ **ลบฐานข้อมูลและรูปทั้งหมดถาวร**
> ⚠️ ห้ามใช้ `docker system prune --volumes` ด้วยเหตุผลเดียวกัน

### 6.4 เปิดระบบ
```bash
docker compose up -d
```

### 6.5 อัปเดตโค้ด (เมื่อมีเวอร์ชันใหม่)
```bash
docker compose exec -T app backup-db > backups/before-update-$(date +%Y%m%d).sqlite   # สำรองก่อน
git pull
docker compose up -d --build
```
ระบบจะ build ใหม่และอัปเดตโครงสร้างฐานข้อมูลให้อัตโนมัติ ข้อมูลเดิมยังอยู่

### 6.6 สำรองข้อมูล
```bash
mkdir -p backups
docker compose exec -T app backup-db > backups/database-$(date +%Y%m%d-%H%M).sqlite
docker compose exec -T app backup-uploads > backups/uploads-$(date +%Y%m%d-%H%M).tar
```
- `backup-db` สร้างสำเนาที่สมบูรณ์ แม้ระบบกำลังใช้งานอยู่
- เก็บไฟล์ในโฟลเดอร์ `backups/` ไว้ที่อื่นด้วย (เช่น Google Drive / USB) — โฟลเดอร์นี้อยู่ใน `.gitignore` แล้ว ไม่ถูก commit

### 6.7 กู้คืนจากไฟล์สำรอง
```bash
docker compose exec -T app restore-db < backups/database-20261129-1200.sqlite
docker compose exec -T app restore-uploads < backups/uploads-20261129-1200.tar
docker compose restart app
```
(เปลี่ยนชื่อไฟล์ให้ตรงกับไฟล์สำรองที่มี)

### 6.8 เปลี่ยนรหัสผ่านผู้ใช้
```bash
docker compose exec -T app php artisan tinker --execute="App\Models\User::where('username','admin')->first()->update(['password' => 'รหัสใหม่ที่ยาวพอ']);"
```
เปลี่ยน `admin` เป็นชื่อผู้ใช้ที่ต้องการ และใส่รหัสใหม่แทน `รหัสใหม่ที่ยาวพอ` (ระบบเข้ารหัสให้เอง)

### 6.9 คำสั่งอื่น
```bash
docker compose restart                 # รีสตาร์ททั้งระบบ
docker compose up -d --force-recreate  # ใช้หลังแก้ไฟล์ .env
docker compose exec app sh             # เข้าไปในคอนเทนเนอร์ (พิมพ์ exit เพื่อออก)
```

### 6.10 เปิดให้คนนอกแลนเข้าทดสอบ
ดูคู่มือแยก [ONLINE-TEST.md](ONLINE-TEST.md) (ใช้ Cloudflare Quick Tunnel ได้ลิงก์ชั่วคราว)

---

## 7. ปัญหาที่พบบ่อยและวิธีแก้

| อาการ | สาเหตุ / วิธีแก้ |
|---|---|
| `Cannot connect to the Docker daemon` หรือ `open //./pipe/dockerDesktopLinuxEngine` | Docker Desktop ยังไม่เปิด — เปิดโปรแกรมแล้วรอจนขึ้น *Engine running* |
| `Bind for 0.0.0.0:8090 failed: port is already allocated` | พอร์ตชนกับโปรแกรมอื่น — แก้ `APP_PORT` (และ `APP_URL`) ใน `.env` เป็นเลขอื่น เช่น `8095` แล้ว `docker compose up -d` |
| `app` ขึ้น **Restarting** และ log มี `APP_KEY ว่างอยู่` | ยังไม่ได้สร้างคีย์ — ทำข้อ 3.2 แล้ว `docker compose up -d --force-recreate` |
| `env file .../.env not found` | ยังไม่ได้สร้างไฟล์ `.env` — ทำข้อ 3.1 |
| คอนเทนเนอร์หยุดพร้อม `exec ... no such file or directory` | สคริปต์มีรูปแบบบรรทัดแบบ Windows (CRLF) มักเกิดจากดาวน์โหลด zip — ให้ `git clone` ใหม่ แล้ว `docker compose build --no-cache && docker compose up -d` |
| แก้ `.env` แล้วไม่มีผล | ต้องสร้างคอนเทนเนอร์ใหม่: `docker compose up -d --force-recreate` |
| หน้าเว็บขึ้น **502 Bad Gateway** | `app` ยังเริ่มไม่เสร็จหรือหยุดไป — รอ 30 วินาที แล้วดู `docker compose ps` และ `docker compose logs app` |
| หน้าเว็บขึ้น **500 Server Error** | ดูสาเหตุใน `docker compose logs app` หรือตั้ง `APP_DEBUG=true` ชั่วคราว แล้ว `docker compose up -d --force-recreate` (แก้เสร็จต้องตั้งกลับเป็น `false`) |
| **419 Page Expired** ตอนกดบันทึก | เซสชันหมดอายุ — รีเฟรชหน้าแล้วทำใหม่ ถ้าเป็นตลอดให้ลบ cookie ของเว็บนี้ |
| รูปสินค้าไม่แสดง (รูปแตก) | ยังไม่ได้นำเข้าโฟลเดอร์รูป — ทำขั้นตอน restore-uploads ในข้อ 5.1 หรือ 5.2 |
| อัปโหลดรูปไม่ได้ / log มี `Unable to create a directory` | สิทธิ์โฟลเดอร์ใน volume ผิด — แก้ด้วย `MSYS_NO_PATHCONV=1 docker compose exec -u root app chown -R www-data:www-data /var/www/html/storage/app/public /var/www/data` |
| ใน Git Bash คำสั่งที่มี path ขึ้นต้นด้วย `/` ทำงานผิด (path กลายเป็น `C:/Program Files/Git/...`) | Git Bash แปลง path ให้อัตโนมัติ — ใส่ `MSYS_NO_PATHCONV=1` นำหน้าคำสั่ง (คำสั่งในคู่มือนี้ส่วนใหญ่ไม่มี path จึงไม่เจอปัญหานี้) |
| `the input device is not a TTY` | ใช้ `-T` ในคำสั่ง `docker compose exec -T ...` ตามในคู่มือ หรือใช้ `winpty docker compose exec app sh` สำหรับเข้าไปพิมพ์คำสั่ง |
| build ล้มเหลวด้วย `curl error`, `network`, `TLS handshake timeout` | เน็ตหลุดระหว่างดาวน์โหลด — สั่ง `docker compose build` ใหม่อีกครั้ง |
| Windows แจ้ง `WSL 2 installation is incomplete` / Virtualization | เปิด Virtualization ใน BIOS และติดตั้ง WSL ด้วย `wsl --install` (ใน PowerShell แบบ Administrator) แล้วรีสตาร์ท |
| เครื่องอื่นในแลนเปิดไม่ได้ | อนุญาตพอร์ต (เช่น 8090) ใน Windows Defender Firewall / `ufw` |

---

## 8. ข้อมูลทางเทคนิค (สำหรับผู้ดูแล)

- Image ที่ใช้ (ระบุเวอร์ชันชัดเจน): `php:8.3.36-fpm-alpine3.24`, `node:22.23.5-alpine3.24` (ใช้แค่ตอน build), `composer:2.11.3` (ใช้แค่ตอน build), `nginxinc/nginx-unprivileged:1.29.3-alpine`
- `Dockerfile` เป็น multi-stage: `php-base` → `vendor` (composer install --no-dev) → `frontend` (npm ci + npm run build) → `app` / `web`
- `app` รัน PHP-FPM ด้วยผู้ใช้ `www-data`, `web` รัน Nginx ด้วยผู้ใช้ `nginx` (ไม่ใช่ root ทั้งคู่) โค้ดเป็นของ root (อ่านอย่างเดียว) เขียนได้เฉพาะ `storage/`, `bootstrap/cache/` และ `/var/www/data`
- ตอนเริ่ม `app` (ไฟล์ `docker/entrypoint.sh`): ตรวจ `APP_KEY` → สร้างไฟล์ฐานข้อมูลถ้ายังไม่มี → `migrate --force` → seed ถ้าฐานข้อมูลยังไม่มีผู้ใช้และ `SEED_DEMO_DATA=true` → `optimize` (cache config/route/view) → เริ่ม PHP-FPM
- `web` รอจน `app` ผ่าน healthcheck ก่อนเริ่ม (`depends_on: condition: service_healthy`)
- ฐานข้อมูลไม่เปิดพอร์ตออกนอก Docker (เป็นไฟล์ใน volume) มีแค่ `web` ที่เปิดพอร์ต `${APP_PORT:-8090}`
- สคริปต์ช่วย (`docker/bin/`): `backup-db`, `restore-db`, `backup-uploads`, `restore-uploads` — รับ/ส่งข้อมูลผ่าน stdin/stdout จึงไม่ต้องพิมพ์ path ในคอนเทนเนอร์
- ไฟล์ตั้งค่าจริง (`.env`) และไฟล์ข้อมูลที่ส่งออก (`*.sqlite`, `*.sql`, `backups/`, `*.tar`) อยู่ใน `.gitignore` และ `.dockerignore`
