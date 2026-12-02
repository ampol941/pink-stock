# คู่มือเปิดเทสออนไลน์ (เข้าจากนอกแลน)

คู่มือนี้ใช้เปิดให้คนภายนอกเข้าเว็บ Pink Stock ที่รันอยู่บนเครื่องนี้ ผ่าน **Cloudflare Quick Tunnel**
ไม่ต้องตั้งค่าเราเตอร์ ไม่ต้องเปิดพอร์ต และไม่ต้องมีโดเมน

> เหมาะกับ **การทดสอบชั่วคราว** เท่านั้น — ลิงก์เปลี่ยนทุกครั้งที่เปิดใหม่ และใช้ได้เฉพาะตอนที่เครื่องนี้เปิดอยู่

---

## ก่อนเริ่ม (ทำครั้งเดียว)

- ระบบต้องรันด้วย Docker ได้แล้ว (ดู [DOCKER.md](DOCKER.md))
- มีโปรแกรม `cloudflared` บนเครื่อง ตรวจด้วย:
  ```bash
  ~/.local/bin/cloudflared --version
  ```
  ถ้ายังไม่มี (Linux):
  ```bash
  mkdir -p ~/.local/bin
  curl -L -o ~/.local/bin/cloudflared https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64
  chmod +x ~/.local/bin/cloudflared
  ```
  Windows: ดาวน์โหลด `cloudflared-windows-amd64.exe` จาก https://github.com/cloudflare/cloudflared/releases
  เปลี่ยนชื่อเป็น `cloudflared.exe` แล้วใช้คำสั่งในคู่มือนี้โดยเปลี่ยน `~/.local/bin/cloudflared` เป็น path ของไฟล์นั้น
- **เปลี่ยนรหัสผ่านบัญชีทดสอบก่อน** ถ้าจะส่งลิงก์ให้คนอื่น เพราะบัญชี `admin` / `staff` รหัส `password123` ใครได้ลิงก์ก็เข้าได้
  (คำสั่งเปลี่ยนรหัสอยู่ใน [DOCKER.md ข้อ 6.8](DOCKER.md#68-เปลี่ยนรหัสผ่านผู้ใช้))

---

## ขั้นที่ 1 — เปิดระบบ Docker

```bash
cd "/home/ampol/Documents/work/Management System"
docker compose up -d
docker compose ps
```

รอจนบรรทัด `app` ขึ้นว่า **(healthy)** แล้วลองเปิด http://localhost:8090 บนเครื่องนี้ให้ได้ก่อน

> ถ้าตั้ง `APP_PORT` เป็นเลขอื่นในไฟล์ `.env` ให้เปลี่ยน `8090` ในทุกคำสั่งของคู่มือนี้ให้ตรงกัน

---

## ขั้นที่ 2 — เปิดลิงก์ออนไลน์

เลือกแบบใดแบบหนึ่ง

### แบบ A: เปิดค้างไว้ในหน้าต่าง terminal (ง่ายที่สุด)

```bash
~/.local/bin/cloudflared tunnel --no-autoupdate --url http://127.0.0.1:8090
```

รอประมาณ 5–10 วินาที จะเห็นกรอบข้อความประมาณนี้:

```
+--------------------------------------------------------------------------------------------+
|  Your quick Tunnel has been created! Visit it at (it may take some time to be reachable):  |
|  https://xxxx-xxxx-xxxx.trycloudflare.com                                                  |
+--------------------------------------------------------------------------------------------+
```

คัดลอกลิงก์ `https://....trycloudflare.com` ไปเปิดหรือส่งให้คนอื่นได้เลย

- **ต้องเปิดหน้าต่างนี้ค้างไว้** ปิดหน้าต่าง = ลิงก์ใช้ไม่ได้
- ปิดลิงก์: กด **Ctrl+C** ในหน้าต่างนั้น

### แบบ B: รันเบื้องหลัง (ปิดหน้าต่าง terminal ได้)

```bash
nohup ~/.local/bin/cloudflared tunnel --no-autoupdate --url http://127.0.0.1:8090 > ~/pinkstock-tunnel.log 2>&1 &
sleep 8
grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' ~/pinkstock-tunnel.log
```

บรรทัดสุดท้ายจะแสดงลิงก์ ถ้ายังไม่ขึ้นให้รออีกนิดแล้วรันบรรทัด `grep` ซ้ำ

ดูลิงก์อีกครั้งภายหลัง:
```bash
grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' ~/pinkstock-tunnel.log
```

---

## ขั้นที่ 3 — ทดสอบ

1. เปิดลิงก์ในมือถือ (ปิด Wi-Fi ใช้เน็ตมือถือ จะเห็นผลแบบคนนอกจริง)
2. ล็อกอิน → ลองดูแดชบอร์ด ปรับสต็อก เปิดหน้าสินค้า และเมนู **รีวิวเว็บไซต์**
3. ลองสแกน QR: เมนู **พิมพ์ QR** บนคอม แล้วสแกนด้วยกล้องมือถือ

> QR ที่แสดงจะชี้ไปลิงก์ที่กำลังใช้อยู่ — **อย่าพิมพ์ฉลาก QR ไปติดสินค้าจริง** ตอนใช้ลิงก์ชั่วคราวนี้ เพราะเปิดใหม่ลิงก์จะเปลี่ยนและ QR จะใช้ไม่ได้

---

## ขั้นที่ 4 — ปิด

### ปิดเฉพาะลิงก์ออนไลน์ (ระบบยังใช้ได้บนเครื่องนี้)

- แบบ A: กด **Ctrl+C** ในหน้าต่างที่รันอยู่
- แบบ B:
  ```bash
  kill $(pgrep -f '[c]loudflared tunnel --no-autoupdate --url http://127.0.0.1:8090')
  ```
  > ตัว `[c]` ทำให้คำสั่งไม่ไปจับตัวเอง — ถ้าใช้ `pkill -f "cloudflared ..."` ตรง ๆ อาจปิดหน้าต่าง terminal ของตัวเองไปด้วย

### ปิดระบบทั้งหมด

ปิดลิงก์ตามข้างบนก่อน แล้ว:
```bash
cd "/home/ampol/Documents/work/Management System"
docker compose stop
```
ข้อมูลไม่หาย เปิดใหม่ด้วย `docker compose up -d`

> ⚠️ ห้ามใช้ `docker compose down -v` — จะลบฐานข้อมูลและรูปทั้งหมด

---

## ตรวจสถานะ

```bash
pgrep -af '[c]loudflared'                                     # tunnel รันอยู่ไหม
docker compose ps                                              # ระบบรันอยู่ไหม (ในโฟลเดอร์โปรเจกต์)
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8090/login   # 200 = เว็บบนเครื่องปกติ
```

---

## ปัญหาที่พบบ่อย

| อาการ | วิธีแก้ |
|---|---|
| เปิดลิงก์แล้วขึ้น **530** หรือ *Cloudflare Tunnel error* | tunnel ปิดไปแล้ว หรือเพิ่งเปิดยังไม่พร้อม — รอ 10–20 วินาที ถ้ายังไม่ได้ให้เปิด tunnel ใหม่ (จะได้ลิงก์ใหม่) |
| ขึ้น **502 Bad Gateway** | Docker ไม่ได้รัน หรือ `app` ยังไม่ healthy — `docker compose ps` แล้ว `docker compose up -d` |
| ลิงก์เก่าใช้ไม่ได้ | ปกติของ Quick Tunnel — ลิงก์เปลี่ยนทุกครั้งที่เปิดใหม่ ให้ส่งลิงก์ใหม่ |
| `cloudflared: command not found` / `No such file` | ยังไม่ได้ติดตั้ง — ดูหัวข้อ "ก่อนเริ่ม" |
| `grep` ไม่แสดงลิงก์ (แบบ B) | รอเพิ่มแล้วรันซ้ำ หรือดู error ใน `cat ~/pinkstock-tunnel.log` (มักเป็นเน็ตหลุด) |
| **419 Page Expired** ตอนล็อกอิน | รีเฟรชหน้าแล้วล็อกอินใหม่ (มักเกิดเมื่อเปิดลิงก์เก่าค้างไว้) |
| คนนอกช้ามาก | Quick Tunnel ไม่รับประกันความเร็ว เหมาะแค่ทดสอบ |

---

## ถ้าจะใช้งานจริงระยะยาว

Quick Tunnel ไม่เหมาะกับการใช้งานจริง ควรทำอย่างใดอย่างหนึ่ง:
- **Cloudflare Named Tunnel + โดเมนของตัวเอง** — ได้ลิงก์ถาวร (เช่น `stock.example.com`) ต้องมีบัญชี Cloudflare และโดเมน
- **เช่า server (VPS)** แล้วรันด้วย Docker ตาม DOCKER.md พร้อมโดเมนและ HTTPS

เมื่อมีโดเมนถาวรแล้ว ค่อยพิมพ์ฉลาก QR ไปใช้จริง และตั้ง `APP_URL` ใน `.env` ให้ตรงกับโดเมน
