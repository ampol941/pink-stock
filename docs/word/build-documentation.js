const fs = require('fs');
const {
    Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType,
    AlignmentType, HeadingLevel, LevelFormat, BorderStyle, Footer, Header, PageNumber, PageBreak,
} = require('docx');

const OUT = process.argv[2];
const FONT = { ascii: 'Noto Sans', hAnsi: 'Noto Sans', cs: 'Noto Sans Thai', eastAsia: 'Noto Sans' };
const MONO = { ascii: 'Consolas', hAnsi: 'Consolas', cs: 'Noto Sans Thai', eastAsia: 'Consolas' };
const PINK = 'DB2777';
const PINK_LIGHT = 'FCE7F3';
const PINK_BORDER = 'F9A8D4';
const W = 9026; // A4 content width (11906 - 2*1440)

// ---------- helpers ----------
// Inline markup: **bold**, `code`
function runs(text, base = {}) {
    const out = [];
    const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
    let last = 0, m;
    while ((m = re.exec(text))) {
        if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), ...base }));
        const t = m[0];
        if (t.startsWith('**')) out.push(new TextRun({ text: t.slice(2, -2), bold: true, ...base }));
        else out.push(new TextRun({ text: t.slice(1, -1), font: MONO, color: 'BE185D', ...base }));
        last = m.index + t.length;
    }
    if (last < text.length) out.push(new TextRun({ text: text.slice(last), ...base }));
    return out;
}
const p = (text, opts = {}) => new Paragraph({ children: runs(text), spacing: { after: 120 }, ...opts });
const h1 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(text)] });
const h2 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(text)] });
const h3 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(text)] });
const bullet = (text, level = 0) => new Paragraph({ numbering: { reference: 'bullets', level }, children: runs(text), spacing: { after: 60 } });
const num = (text, ref = 'steps') => new Paragraph({ numbering: { reference: ref, level: 0 }, children: runs(text), spacing: { after: 60 } });
const pageBreak = () => new Paragraph({ children: [new PageBreak()] });

function code(lines) {
    return lines.map((l, i) => new Paragraph({
        children: [new TextRun({ text: l === '' ? ' ' : l, font: MONO, size: 18 })],
        shading: { type: ShadingType.CLEAR, fill: 'FDF2F8', color: 'auto' },
        border: {
            left: { style: BorderStyle.SINGLE, size: 12, color: PINK_BORDER, space: 6 },
            ...(i === 0 ? { top: { style: BorderStyle.SINGLE, size: 2, color: 'FBCFE8', space: 2 } } : {}),
            ...(i === lines.length - 1 ? { bottom: { style: BorderStyle.SINGLE, size: 2, color: 'FBCFE8', space: 2 } } : {}),
        },
        spacing: { after: i === lines.length - 1 ? 160 : 0, line: 260 },
        indent: { left: 120 },
    }));
}

function note(text) {
    return new Paragraph({
        children: runs(text),
        shading: { type: ShadingType.CLEAR, fill: 'FFF7ED', color: 'auto' },
        border: { left: { style: BorderStyle.SINGLE, size: 18, color: 'FB923C', space: 8 } },
        spacing: { before: 60, after: 160 },
        indent: { left: 160, right: 160 },
    });
}

const cellBorder = { style: BorderStyle.SINGLE, size: 4, color: PINK_BORDER };
function table(headers, rows, widths) {
    const sum = widths.reduce((a, b) => a + b, 0);
    if (sum !== W) widths = widths.map((w, i) => (i === widths.length - 1 ? W - widths.slice(0, -1).reduce((a, b) => a + b, 0) : w));
    const mk = (text, i, header) => new TableCell({
        width: { size: widths[i], type: WidthType.DXA },
        borders: { top: cellBorder, bottom: cellBorder, left: cellBorder, right: cellBorder },
        shading: header ? { type: ShadingType.CLEAR, fill: PINK_LIGHT, color: 'auto' } : undefined,
        margins: { top: 60, bottom: 60, left: 100, right: 100 },
        children: String(text).split('\n').map((line) => new Paragraph({
            children: header ? [new TextRun({ text: line, bold: true, color: '9D174D', size: 20 })] : runs(line, { size: 20 }),
        })),
    });
    return new Table({
        width: { size: W, type: WidthType.DXA },
        columnWidths: widths,
        rows: [
            new TableRow({ tableHeader: true, children: headers.map((h, i) => mk(h, i, true)) }),
            ...rows.map((r) => new TableRow({ cantSplit: true, children: r.map((c, i) => mk(c, i, false)) })),
        ],
    });
}
const gap = () => new Paragraph({ children: [], spacing: { after: 80 } });

function qa(q, answerParas) {
    return [
        new Paragraph({ keepNext: true, spacing: { before: 160, after: 60 }, children: [new TextRun({ text: 'ถาม: ', bold: true, color: PINK }), ...runs(q, { bold: true })] }),
        ...answerParas.map((a, i) => new Paragraph({
            spacing: { after: 60 }, indent: { left: 360 },
            children: i === 0 ? [new TextRun({ text: 'ตอบ: ', bold: true, color: '059669' }), ...runs(a)] : runs(a),
        })),
    ];
}

// ---------- content ----------
const c = [];

// Cover
c.push(
    new Paragraph({ spacing: { before: 2400, after: 360, line: 960, lineRule: 'atLeast' }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'PinkStock', size: 72, bold: true, color: PINK })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240 }, children: [new TextRun({ text: 'ระบบจัดการสต็อกสินค้า (Stock Management System)', size: 36, bold: true })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 }, children: [new TextRun({ text: 'เอกสารประกอบระบบ: เทคโนโลยีที่ใช้ การออกแบบฐานข้อมูล', size: 26, color: '6B7280' })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 1200 }, children: [new TextRun({ text: 'หลักการทำงาน และแนวทางการตอบคำถาม', size: 26, color: '6B7280' })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Laravel 12  ·  React 19  ·  Inertia.js  ·  TypeScript  ·  Tailwind CSS  ·  SQLite  ·  Docker', size: 22, color: PINK })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 1600 }, children: [new TextRun({ text: 'ที่ตั้งโปรเจกต์: /home/ampol/Documents/work/Management System', size: 20, color: '6B7280' })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'GitHub (private): github.com/ampol941/pink-stock', size: 20, color: '6B7280' })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'จัดทำเมื่อ 12 พฤศจิกายน 2569 · ปรับปรุงล่าสุด 29 พฤศจิกายน 2569', size: 20, color: '6B7280' })] }),
    pageBreak(),
);

// Contents (static list)
c.push(h1('สารบัญ'));
[
    '1. ภาพรวมของระบบ',
    '2. ภาษาและเทคโนโลยีที่ใช้',
    '3. สถาปัตยกรรมและการไหลของข้อมูล',
    '4. โครงสร้างโฟลเดอร์และไฟล์สำคัญ',
    '5. การออกแบบฐานข้อมูล',
    '6. ระบบยืนยันตัวตนและสิทธิ์ผู้ใช้',
    '7. หลักการทำงานของฟีเจอร์หลัก',
    '8. ความปลอดภัย',
    '9. การทดสอบระบบ',
    '10. วิธีติดตั้งและรันระบบ (แบบไม่ใช้ Docker)',
    '11. การรันระบบด้วย Docker',
    '12. คำถามที่อาจถูกถาม พร้อมแนวทางตอบ',
    '13. ข้อจำกัดและแนวทางพัฒนาต่อ',
].forEach((t) => c.push(p(t, { spacing: { after: 60 }, indent: { left: 360 } })));
c.push(pageBreak());

// 1 Overview
c.push(h1('1. ภาพรวมของระบบ'));
c.push(p('PinkStock เป็นเว็บแอปพลิเคชันแบบ Full-stack สำหรับจัดการสต็อกสินค้า ใช้ติดตามจำนวนสินค้าคงเหลือ บันทึกการรับเข้าและเบิกออก แจ้งเตือนสินค้าใกล้หมด และเก็บประวัติการเคลื่อนไหวทุกรายการ พร้อมแยกสิทธิ์ผู้ใช้ 2 ระดับ คือ **Admin** และ **Staff**'));
c.push(h3('ความสามารถหลัก'));
[
    '**Dashboard:** การ์ดสรุป 4 ใบ ได้แก่ จำนวนสินค้าทั้งหมด มูลค่าสต็อกรวม จำนวนหมวดหมู่ และจำนวนสินค้าใกล้หมด/หมด',
    '**จัดการสินค้า (CRUD):** เพิ่ม แก้ไข ลบสินค้า พร้อมอัปโหลดรูปภาพ',
    '**ป้ายสถานะอัตโนมัติ:** สีแดง "สินค้าหมด" · สีส้ม "ใกล้หมด" · สีเขียว "ปกติ"',
    '**ปรับสต็อกด่วน:** ปุ่ม [+] รับเข้า (IN) และ [-] เบิกออก (OUT) ในทุกแถว ระบบไม่ยอมให้สต็อกติดลบ',
    '**จัดการหมวดหมู่:** เพิ่ม แก้ไข ลบ (Admin เท่านั้น)',
    '**ประวัติสต็อก:** แสดงทุกการเคลื่อนไหว (IN / OUT / EDIT) ว่าใครทำ เมื่อไร กี่ชิ้น',
    '**ค้นหาและกรอง:** ค้นหาชื่อหรือ SKU แบบ Real-time กรองตามหมวดหมู่และสถานะ',
    '**Export CSV:** ดาวน์โหลดข้อมูลสินค้าทั้งหมด เปิดใน Excel แล้วภาษาไทยไม่เพี้ยน',
    '**QR Code ประจำสินค้า:** สินค้าทุกชิ้นมี QR ที่สแกนแล้วเปิดหน้าสินค้านั้นทันที พร้อมหน้าพิมพ์ฉลาก QR',
    '**รีวิวเว็บไซต์:** ผู้ใช้ให้คะแนนความพึงพอใจต่อเว็บไซต์ 1–5 ดาว พร้อมแสดงความคิดเห็น (คนละ 1 รีวิว แก้ไขได้)',
    '**รองรับมือถือ:** เมนู Hamburger การ์ดเรียงตามขนาดจอ และตารางเลื่อนซ้ายขวาได้',
    '**รันด้วย Docker:** เปิดระบบได้ด้วยคำสั่งเดียวบน Windows / macOS / Linux พร้อมสคริปต์สำรองและกู้คืนข้อมูล',
].forEach((t) => c.push(bullet(t)));
c.push(h3('ตัวเลขของโปรเจกต์'));
c.push(table(['รายการ', 'จำนวน'], [
    ['ตารางหลักในฐานข้อมูล', '5 ตาราง (users, categories, products, stock_logs, site_reviews)'],
    ['หน้าจอ (Pages)', '7 หน้า (Login, Dashboard, หน้าสินค้า, พิมพ์ QR, หมวดหมู่, ประวัติสต็อก, รีวิวเว็บไซต์)'],
    ['เส้นทาง (Routes)', '19 เส้นทาง'],
    ['ชุดทดสอบอัตโนมัติ', '21 tests / 198 assertions (ผ่านทั้งหมด)'],
    ['โค้ดที่เขียนเอง', 'ประมาณ 3,000 บรรทัด (PHP + TypeScript/React) + ไฟล์ Docker'],
    ['คอนเทนเนอร์ Docker', '2 ตัว (app = PHP-FPM, web = Nginx) + volume ข้อมูล 2 ก้อน'],
], [4000, 5026]));

// 2 Tech stack
c.push(pageBreak(), h1('2. ภาษาและเทคโนโลยีที่ใช้'));
c.push(h2('2.1 ภาษาโปรแกรม'));
c.push(table(['ภาษา', 'ใช้ทำอะไร', 'ตัวอย่างไฟล์'], [
    ['PHP 8.3', 'ฝั่ง Backend: Controller, Model, Middleware, Migration, Seeder, Test', 'app/Http/Controllers/ProductController.php'],
    ['TypeScript', 'ฝั่ง Frontend: หน้าจอ React ทั้งหมด มีการกำหนดชนิดข้อมูล (type) ชัดเจน', 'resources/js/Pages/Dashboard.tsx'],
    ['TSX / JSX', 'ไวยากรณ์เขียน HTML ปนใน TypeScript สำหรับสร้าง UI ของ React', 'resources/js/Components/Modal.tsx'],
    ['SQL', 'Laravel แปลง Eloquent เป็น SQL ให้อัตโนมัติ และมี SQL ดิบบางจุด เช่น SUM(price * quantity)', 'DashboardController.php'],
    ['Blade (HTML)', 'แม่แบบ HTML หน้าเดียวที่ใช้โหลดแอป React', 'resources/views/app.blade.php'],
    ['CSS (Tailwind)', 'จัดหน้าตาด้วย utility class เช่น bg-pink-500', 'resources/css/app.css'],
    ['Dockerfile / YAML', 'กำหนดวิธี build image และบริการต่าง ๆ ของ Docker', 'Dockerfile, compose.yaml'],
    ['Shell script (sh)', 'สคริปต์เริ่มระบบและสำรอง/กู้คืนข้อมูลในคอนเทนเนอร์', 'docker/entrypoint.sh, docker/bin/*'],
], [1700, 4300, 3026]));
c.push(gap(), h2('2.2 เฟรมเวิร์กและเครื่องมือ (เวอร์ชันที่ติดตั้งจริง)'));
c.push(table(['เทคโนโลยี', 'เวอร์ชัน', 'หน้าที่', 'เหตุผลที่เลือก'], [
    ['Laravel', '12.72', 'Backend framework: routing, ORM, validation, auth', 'ครบเครื่อง ปลอดภัยโดยค่าเริ่มต้น ชุมชนใหญ่'],
    ['Inertia.js', 'Laravel 2.0 / React 2.3', 'เชื่อม Laravel กับ React โดยไม่ต้องทำ REST API', 'ได้ SPA แต่ใช้ routing และ auth ของ Laravel ได้เลย'],
    ['React', '19.3', 'สร้าง UI แบบ Component', 'เป็นมาตรฐานอุตสาหกรรม แยกส่วน UI นำกลับมาใช้ซ้ำได้'],
    ['TypeScript', '7.0', 'ตรวจชนิดข้อมูลก่อนรัน', 'จับ bug ได้ตั้งแต่ตอนเขียนโค้ด'],
    ['Tailwind CSS', '4.3', 'จัดสไตล์ด้วย utility class', 'เขียนเร็ว คุมธีมชมพู-ขาวง่าย ทำ responsive สะดวก'],
    ['Vite', '7.3', 'Build tool / dev server', 'เร็วมาก รองรับ Hot Reload'],
    ['SQLite', '3.45', 'ฐานข้อมูลแบบไฟล์เดียว', 'ไม่ต้องติดตั้ง server ฐานข้อมูล เหมาะกับโปรเจกต์ขนาดเล็กถึงกลาง'],
    ['PHPUnit', '11.5', 'ทดสอบอัตโนมัติ', 'มากับ Laravel'],
    ['qrcode (npm)', '1.5', 'สร้างภาพ QR Code ในเบราว์เซอร์', 'เบา ไม่ต้องพึ่งบริการภายนอก'],
    ['Docker + Compose', '29.1 / 2.40', 'รันระบบในคอนเทนเนอร์', 'ติดตั้งเหมือนกันทุกเครื่อง ไม่ต้องลง PHP/Node เอง'],
    ['Nginx', '1.29 (unprivileged)', 'Web server ใน Docker', 'เร็ว ส่งไฟล์ static เอง และรันแบบไม่ใช่ root'],
    ['Cloudflare Tunnel', '2026.10', 'เปิดให้เข้าจากนอกเครือข่าย (ทดสอบ)', 'ไม่ต้องตั้งค่า router หรือเปิด port'],
], [1700, 1600, 2900, 2826]));
c.push(gap(), note('**สรุปสั้น ๆ เวลาถูกถาม:** "ฝั่งหลังบ้านใช้ PHP กับ Laravel 12 ฝั่งหน้าบ้านใช้ React 19 เขียนด้วย TypeScript เชื่อมกันด้วย Inertia.js ทำให้เป็น SPA ไม่ต้องแยก API ตกแต่งด้วย Tailwind CSS และเก็บข้อมูลใน SQLite ทั้งหมดรันใน Docker ได้ด้วยคำสั่งเดียว"'));

// 3 Architecture
c.push(pageBreak(), h1('3. สถาปัตยกรรมและการไหลของข้อมูล'));
c.push(p('ระบบใช้รูปแบบ **MVC (Model–View–Controller)** ของ Laravel โดยส่วน View เปลี่ยนจาก Blade เป็น React ผ่าน Inertia.js'));
c.push(table(['ชั้น (Layer)', 'อยู่ที่', 'หน้าที่'], [
    ['Model', 'app/Models', 'แทนตารางในฐานข้อมูล กำหนดความสัมพันธ์และกฎทางธุรกิจ เช่น การคำนวณสถานะสต็อก'],
    ['Controller', 'app/Http/Controllers', 'รับ request ตรวจสอบข้อมูล เรียก Model แล้วส่งข้อมูลไปหน้าจอ'],
    ['Middleware', 'app/Http/Middleware', 'ด่านตรวจก่อนถึง Controller เช่น ต้องล็อกอินก่อน หรือต้องเป็น Admin'],
    ['View (React)', 'resources/js/Pages', 'แสดงผลและรับการกระทำของผู้ใช้'],
    ['Routes', 'routes/web.php', 'จับคู่ URL กับ Controller และกำหนดสิทธิ์'],
], [1800, 2400, 4826]));
c.push(h2('3.1 Inertia.js ทำงานอย่างไร'));
c.push(p('Inertia ทำให้ได้ประสบการณ์แบบ SPA (เปลี่ยนหน้าโดยไม่รีโหลดทั้งหน้า) โดยไม่ต้องสร้าง REST API แยก'));
c.push(num('**เข้าเว็บครั้งแรก:** Laravel ส่ง HTML จาก `app.blade.php` ที่ฝังข้อมูลหน้าแรกเป็น JSON ไว้ใน attribute `data-page` แล้ว React สร้างหน้าจอจาก JSON นั้น', 'flow'));
c.push(num('**คลิกลิงก์หรือส่งฟอร์มครั้งถัดไป:** Inertia ส่ง request แบบ XHR พร้อม header `X-Inertia: true`', 'flow'));
c.push(num('**Laravel ตอบกลับ:** ส่งแค่ JSON ชื่อ component + props เช่น `{ component: "Dashboard", props: {...} }`', 'flow'));
c.push(num('**React สลับหน้า:** เปลี่ยนเฉพาะส่วนที่ต้องเปลี่ยน ไม่รีโหลดทั้งหน้า', 'flow'));
c.push(h2('3.2 ตัวอย่างการไหลของข้อมูล: กดปุ่ม [-] เบิกสินค้า'));
c.push(...code([
    'ผู้ใช้กด [-] → เปิด AdjustStockModal → กรอกจำนวน → กดยืนยัน',
    '   │  useForm().post("/products/5/adjust", { type:"OUT", amount:3, note:"..." })',
    '   ▼',
    'routes/web.php           → Route::post("/products/{product}/adjust")',
    'Middleware               → auth (ต้องล็อกอิน)',
    'ProductController@adjust → validate → DB::transaction { lock แถว → เช็กสต็อก',
    '                           → ลด quantity → บันทึก stock_logs }',
    '   ▼',
    'redirect back + flash("เบิกออก ... 3 ชิ้น")',
    '   ▼',
    'Inertia โหลด props ใหม่ → ตารางและการ์ดอัปเดต → แสดง Toast สีชมพู',
]));

// 4 Folder structure
c.push(pageBreak(), h1('4. โครงสร้างโฟลเดอร์และไฟล์สำคัญ'));
c.push(table(['ไฟล์ / โฟลเดอร์', 'หน้าที่'], [
    ['routes/web.php', 'กำหนด URL ทั้งหมด และแยกกลุ่มเส้นทางของ Admin ด้วย middleware role:admin'],
    ['bootstrap/app.php', 'ลงทะเบียน middleware (Inertia, role) และ trustProxies'],
    ['app/Models/User.php', 'ผู้ใช้ มี isAdmin() และความสัมพันธ์ stockLogs()'],
    ['app/Models/Category.php', 'หมวดหมู่ มีความสัมพันธ์ products()'],
    ['app/Models/Product.php', 'สินค้า คำนวณ stock_status และ image_url มี scope ค้นหาและกรอง'],
    ['app/Models/StockLog.php', 'ประวัติสต็อก เชื่อมกับ product() และ user()'],
    ['app/Models/SiteReview.php', 'รีวิวเว็บไซต์ (คะแนน 1–5 + ความคิดเห็น) เชื่อมกับ user()'],
    ['app/Http/Middleware/EnsureUserHasRole.php', 'ตรวจ role ถ้าไม่ตรงตอบ 403'],
    ['app/Http/Middleware/HandleInertiaRequests.php', 'ส่งข้อมูลกลาง (ผู้ใช้ที่ล็อกอิน, flash message) ให้ทุกหน้า'],
    ['app/Http/Controllers/Auth/AuthController.php', 'Login / Logout + Rate limit'],
    ['app/Http/Controllers/DashboardController.php', 'การ์ดสรุป + รายการสินค้า + ค้นหา/กรอง'],
    ['app/Http/Controllers/ProductController.php', 'เพิ่ม/แก้/ลบสินค้า, หน้าสินค้า (ปลายทาง QR), หน้าพิมพ์ QR, ปรับสต็อก, Export CSV'],
    ['app/Http/Controllers/SiteReviewController.php', 'หน้ารีวิวเว็บไซต์: สรุปคะแนน, ส่ง/แก้ไขรีวิว, ลบรีวิว'],
    ['app/Http/Controllers/CategoryController.php', 'จัดการหมวดหมู่'],
    ['app/Http/Controllers/StockLogController.php', 'หน้าประวัติสต็อก'],
    ['app/Providers/AppServiceProvider.php', 'กำหนด Gate "admin" (ด่านตรวจสิทธิ์ชั้นที่ 2) และ Gate "delete-site-review"'],
    ['database/migrations/', 'สคริปต์สร้างตาราง'],
    ['database/seeders/DatabaseSeeder.php', 'ข้อมูลตัวอย่าง + บัญชีทดสอบ'],
    ['database/database.sqlite', 'ไฟล์ฐานข้อมูลจริง'],
    ['resources/views/app.blade.php', 'HTML หลักที่โหลด React'],
    ['resources/js/app.tsx', 'จุดเริ่มต้นของ React / Inertia'],
    ['resources/js/Pages/', 'หน้าจอ: Auth/Login, Dashboard, Products/Show, Products/QrLabels, Categories/Index, History/Index, Feedback/Index'],
    ['resources/js/Components/', 'ชิ้นส่วน UI: Modal, ปุ่ม, Badge, ตาราง, Pagination, Toast, ฟอร์มสินค้า, QrCode, StarRating'],
    ['resources/js/Layouts/AppLayout.tsx', 'แถบเมนูด้านบน (รวมเมนูมือถือ)'],
    ['resources/js/types/index.ts', 'กำหนด Type ของข้อมูล เช่น Product, StockLog'],
    ['resources/js/lib/format.ts', 'จัดรูปแบบเงิน ตัวเลข และวันที่ภาษาไทย'],
    ['storage/app/public/products/', 'ที่เก็บรูปสินค้าที่อัปโหลด'],
    ['tests/Feature/', 'ชุดทดสอบอัตโนมัติ: StockSystemTest.php, SiteReviewAndQrTest.php'],
    ['Dockerfile', 'สูตร build image แบบ multi-stage (PHP, Node build หน้าเว็บ, Nginx)'],
    ['compose.yaml', 'กำหนดบริการ app / web, พอร์ต, volume และ healthcheck'],
    ['.env.docker.example', 'ไฟล์ตั้งค่าตัวอย่างสำหรับ Docker (คัดลอกเป็น .env)'],
    ['docker/', 'entrypoint.sh, ค่า PHP, ค่า Nginx และสคริปต์ backup-db / restore-db / backup-uploads / restore-uploads'],
    ['docs/DOCKER.md', 'คู่มือ Docker ภาษาไทยแบบทีละขั้น'],
], [4200, 4826]));

// 5 Database
c.push(pageBreak(), h1('5. การออกแบบฐานข้อมูล'));
c.push(p('ใช้ฐานข้อมูล **SQLite** (ไฟล์ `database/database.sqlite`) ตารางสร้างผ่าน **Migration** ของ Laravel จึงสร้างใหม่ได้ด้วยคำสั่งเดียว และย้ายไป MySQL/PostgreSQL ได้โดยไม่ต้องแก้โค้ด'));
c.push(h2('5.1 แผนภาพความสัมพันธ์ (ER Diagram)'));
c.push(p('มี 5 ตารางหลัก: 4 ตารางของระบบสต็อก และตาราง site_reviews สำหรับรีวิวเว็บไซต์ (ผูกกับผู้ใช้เท่านั้น ไม่ผูกกับสินค้า)'));
c.push(...code([
    '┌────────────┐     ┌────────────┐     ┌────────────┐     ┌────────────┐',
    '│ categories │1──N<│  products  │1──N<│ stock_logs │>N──1│   users    │',
    '└────────────┘     └────────────┘     └────────────┘     └────────────┘',
    ' id PK              id PK              id PK              id PK',
    ' name               sku UQ             product_id FK      name',
    ' description        name               user_id FK         username UQ',
    '                    category_id FK     action_type        email UQ',
    '                    price              amount             password',
    '                    quantity           note               role',
    '                    min_stock',
    '                    image_path',
    '',
    '┌────────────┐ 1         0..1 ┌──────────────┐',
    '│   users    │──────────────<│ site_reviews │',
    '└────────────┘                └──────────────┘',
    '                               id PK',
    '                               user_id FK UQ',
    '                               rating',
    '                               comment',
    '',
    '(PK = Primary Key, FK = Foreign Key, UQ = Unique)',
]));
c.push(table(['ความสัมพันธ์', 'ชนิด', 'ความหมาย', 'Eloquent'], [
    ['categories → products', '1 : N', 'หนึ่งหมวดหมู่มีสินค้าได้หลายรายการ', 'Category::products() / Product::category()'],
    ['products → stock_logs', '1 : N', 'สินค้าหนึ่งชิ้นมีประวัติได้หลายรายการ', 'Product::stockLogs() / StockLog::product()'],
    ['users → stock_logs', '1 : N', 'ผู้ใช้หนึ่งคนทำรายการได้หลายครั้ง', 'User::stockLogs() / StockLog::user()'],
    ['users → site_reviews', '1 : 0..1', 'ผู้ใช้หนึ่งคนรีวิวเว็บไซต์ได้ไม่เกิน 1 รีวิว', 'User::siteReview() / SiteReview::user()'],
], [2300, 900, 2900, 2926]));
c.push(p('ตาราง **stock_logs** ทำหน้าที่เป็นตารางกลางที่บันทึกว่า "ใคร" ทำอะไรกับ "สินค้าไหน" เมื่อไร', { spacing: { before: 120, after: 120 } }));

const colHead = ['คอลัมน์', 'ชนิดข้อมูล', 'ข้อกำหนด', 'คำอธิบาย'];
const colW = [1700, 1900, 2500, 2926];
c.push(h2('5.2 ตาราง users (ผู้ใช้)'));
c.push(table(colHead, [
    ['id', 'BIGINT', 'PK, Auto Increment', 'รหัสผู้ใช้'],
    ['name', 'VARCHAR(255)', 'NOT NULL', 'ชื่อที่แสดง'],
    ['username', 'VARCHAR(255)', 'UNIQUE, NOT NULL', 'ใช้ล็อกอิน'],
    ['email', 'VARCHAR(255)', 'UNIQUE, NULL ได้', 'ใช้ล็อกอินแทน username ได้'],
    ['password', 'VARCHAR(255)', 'NOT NULL', 'เก็บเป็นค่า hash (bcrypt) ไม่ใช่รหัสจริง'],
    ['role', "ENUM('admin','staff')", "DEFAULT 'staff'", 'ระดับสิทธิ์'],
    ['remember_token', 'VARCHAR(100)', 'NULL ได้', 'ใช้กับ "จดจำการเข้าสู่ระบบ"'],
    ['email_verified_at', 'TIMESTAMP', 'NULL ได้', 'ค่ามาตรฐานของ Laravel (ยังไม่ได้ใช้)'],
    ['created_at / updated_at', 'TIMESTAMP', '', 'เวลาสร้าง / แก้ไขล่าสุด'],
], colW));
c.push(h2('5.3 ตาราง categories (หมวดหมู่)'));
c.push(table(colHead, [
    ['id', 'BIGINT', 'PK', 'รหัสหมวดหมู่'],
    ['name', 'VARCHAR(255)', 'NOT NULL (ห้ามซ้ำ: ตรวจในขั้น validation)', 'ชื่อหมวดหมู่'],
    ['description', 'TEXT', 'NULL ได้', 'คำอธิบาย'],
    ['created_at / updated_at', 'TIMESTAMP', '', ''],
], colW));
c.push(h2('5.4 ตาราง products (สินค้า)'));
c.push(table(colHead, [
    ['id', 'BIGINT', 'PK', 'รหัสภายในระบบ'],
    ['sku', 'VARCHAR(255)', 'UNIQUE, NOT NULL', 'รหัสสินค้า เช่น IT-001'],
    ['name', 'VARCHAR(255)', 'NOT NULL', 'ชื่อสินค้า'],
    ['category_id', 'BIGINT', 'FK → categories.id\nON DELETE CASCADE', 'หมวดหมู่ของสินค้า'],
    ['price', 'DECIMAL(10,2)', 'NOT NULL', 'ราคาต่อหน่วย (สูงสุด 99,999,999.99)'],
    ['quantity', 'INTEGER', 'DEFAULT 0', 'จำนวนคงเหลือ'],
    ['min_stock', 'INTEGER', 'DEFAULT 5', 'จุดสั่งซื้อ: เมื่อเหลือเท่านี้หรือน้อยกว่า ถือว่าใกล้หมด'],
    ['image_path', 'VARCHAR(255)', 'NULL ได้', 'path รูป เช่น products/abc.png'],
    ['created_at / updated_at', 'TIMESTAMP', '', 'updated_at ใช้แสดง "อัปเดตล่าสุด"'],
], colW));
c.push(h2('5.5 ตาราง stock_logs (ประวัติการเคลื่อนไหว)'));
c.push(table(colHead, [
    ['id', 'BIGINT', 'PK', ''],
    ['product_id', 'BIGINT', 'FK → products.id\nON DELETE CASCADE', 'สินค้าที่ถูกปรับ'],
    ['user_id', 'BIGINT', 'FK → users.id\n(ไม่ cascade)', 'ผู้ทำรายการ'],
    ['action_type', "ENUM('IN','OUT','EDIT')", 'NOT NULL', 'IN = รับเข้า, OUT = เบิกออก, EDIT = แก้ไขจำนวนโดยตรง'],
    ['amount', 'INTEGER', 'NOT NULL', 'IN/OUT เป็นค่าบวกเสมอ ส่วน EDIT เป็นส่วนต่าง (+/-)'],
    ['note', 'VARCHAR(255)', 'NULL ได้', 'หมายเหตุ'],
    ['created_at / updated_at', 'TIMESTAMP', 'INDEX(created_at)', 'เวลาที่ทำรายการ (มี index เพื่อเรียงลำดับได้เร็ว)'],
], colW));
c.push(h2('5.6 ตาราง site_reviews (รีวิวเว็บไซต์)'));
c.push(table(colHead, [
    ['id', 'BIGINT', 'PK', ''],
    ['user_id', 'BIGINT', 'FK → users.id\nUNIQUE, ON DELETE CASCADE', 'ผู้รีวิว (UNIQUE = คนละ 1 รีวิว)'],
    ['rating', 'TINYINT UNSIGNED', 'NOT NULL (ตรวจ 1–5 ใน validation)', 'จำนวนดาว'],
    ['comment', 'TEXT', 'NULL ได้ (ไม่เกิน 1,000 ตัวอักษร)', 'ความคิดเห็น / ข้อเสนอแนะ'],
    ['created_at / updated_at', 'TIMESTAMP', '', 'updated_at ใช้เรียงรีวิวล่าสุด'],
], colW));
c.push(note('**ประวัติการเปลี่ยนแปลง:** เดิมระบบเคยมีตาราง reviews สำหรับให้คะแนน "สินค้า" (ผูกกับ product_id) ต่อมาเปลี่ยนเป็นการให้คะแนน "เว็บไซต์" ตามความต้องการใหม่ โดยเพิ่ม migration `2026_11_17_000002_replace_product_reviews_with_site_reviews` ที่ลบตาราง reviews และสร้าง site_reviews แทน ข้อมูลส่วนอื่นไม่กระทบ'));
c.push(p('นอกจาก 5 ตารางหลัก Laravel ยังสร้างตารางระบบให้อัตโนมัติ ได้แก่ `sessions` (เก็บ session ผู้ใช้), `cache`, `jobs`, `password_reset_tokens` และ `migrations`', { spacing: { before: 160 } }));

c.push(h2('5.7 เหตุผลของการออกแบบ (มักถูกถาม)'));
c.push(table(['การตัดสินใจ', 'เหตุผล'], [
    ['price ใช้ DECIMAL(10,2) ไม่ใช้ FLOAT', 'FLOAT เก็บทศนิยมไม่แม่นยำ เช่น 0.1 + 0.2 ≠ 0.3 เรื่องเงินต้องใช้ DECIMAL ที่เก็บค่าแน่นอน'],
    ['sku และ username เป็น UNIQUE', 'ป้องกันข้อมูลซ้ำที่ระดับฐานข้อมูล แม้โค้ดจะพลาดก็ยังกันได้'],
    ['stock_status ไม่เก็บในตาราง', 'เป็นค่าที่คำนวณได้ (Derived attribute) จาก quantity และ min_stock ถ้าเก็บไว้อาจไม่ตรงกับจำนวนจริง จึงคำนวณใหม่ทุกครั้งใน Product::getStockStatusAttribute()'],
    ['เก็บ quantity ไว้ใน products ทั้งที่รวมจาก stock_logs ได้', 'อ่านจำนวนคงเหลือได้ทันทีโดยไม่ต้อง SUM ประวัติทุกครั้ง และใช้ transaction รับประกันว่า quantity กับ log อัปเดตพร้อมกันเสมอ'],
    ['ลบหมวดหมู่ → ลบสินค้า (CASCADE)', 'ตามข้อกำหนด ระบบแสดงคำเตือนจำนวนสินค้าที่จะถูกลบก่อนยืนยัน และลบไฟล์รูปให้ด้วย'],
    ['ลบสินค้า → ลบประวัติ (CASCADE)', 'ไม่ให้มี log ที่ชี้ไปหาสินค้าที่ไม่มีอยู่ (Orphan record)'],
    ['stock_logs.user_id ไม่ CASCADE', 'ถ้าผู้ใช้มีประวัติอยู่ จะลบผู้ใช้ไม่ได้ ประวัติจึงไม่หายและตรวจสอบย้อนหลังได้'],
    ['role ใช้ ENUM', 'จำกัดค่าให้เป็น admin/staff เท่านั้น (ใน SQLite จะสร้างเป็น CHECK constraint)'],
    ['ใช้ Foreign Key', 'รับประกัน Referential Integrity เช่น เพิ่มสินค้าที่อ้างหมวดหมู่ที่ไม่มีอยู่ไม่ได้'],
    ['site_reviews.user_id เป็น UNIQUE', 'บังคับคนละ 1 รีวิวที่ระดับฐานข้อมูล ส่งซ้ำจะเป็นการแก้ไขรีวิวเดิม (updateOrCreate) คะแนนเฉลี่ยจึงไม่ถูกปั่น'],
    ['ลบผู้ใช้ → ลบรีวิวของผู้ใช้ (CASCADE)', 'รีวิวเป็นความเห็นส่วนตัว ไม่ใช่ประวัติที่ต้องเก็บไว้ตรวจสอบเหมือน stock_logs'],
], [3200, 5826]));
c.push(gap(), note('**Normalization:** ฐานข้อมูลอยู่ในรูป **3NF** แต่ละตารางเก็บข้อมูลเรื่องเดียว ชื่อหมวดหมู่เก็บที่เดียว (products อ้างด้วย category_id) จึงไม่มีข้อมูลซ้ำซ้อน ข้อยกเว้นที่ตั้งใจไว้คือ products.quantity ซึ่งเก็บไว้เพื่อความเร็วในการอ่าน (ดูตารางด้านบน)'));

c.push(h2('5.8 ข้อมูลตัวอย่าง (Seeder)'));
c.push(table(['SKU', 'สินค้า', 'คงเหลือ / ขั้นต่ำ', 'สถานะ'], [
    ['STA-001', 'ปากกาเจลสีชมพู 0.5 มม.', '120 / 20', 'ปกติ (เขียว)'],
    ['STA-002', 'สมุดโน้ต A5 ปกแข็ง', '8 / 10', 'ใกล้หมด (ส้ม)'],
    ['IT-001', 'เมาส์ไร้สาย Silent Click', '35 / 5', 'ปกติ (เขียว)'],
    ['IT-002', 'สาย USB-C to USB-C 1 เมตร', '0 / 10', 'สินค้าหมด (แดง)'],
    ['IT-003', 'คีย์บอร์ดบลูทูธ Mini', '3 / 5', 'ใกล้หมด (ส้ม)'],
    ['BEV-001', 'กาแฟดริปคั่วกลาง (10 ซอง)', '48 / 12', 'ปกติ (เขียว)'],
    ['BEV-002', 'ชาเขียวมัทฉะผง 100 กรัม', '0 / 5', 'สินค้าหมด (แดง)'],
    ['HOM-001', 'น้ำยาล้างจาน กลิ่นพีช 500 มล.', '60 / 15', 'ปกติ (เขียว)'],
], [1300, 3700, 1900, 2126]));
c.push(p('หมวดหมู่ตัวอย่าง 4 หมวด: เครื่องเขียน · อุปกรณ์ไอที · เครื่องดื่ม · ของใช้ในบ้าน และประวัติตัวอย่าง 16 รายการ (สินค้าละ 1 IN + 1 OUT) และรีวิวเว็บไซต์ตัวอย่าง 2 รายการ (admin 5 ดาว, staff 4 ดาว)', { spacing: { before: 120 } }));

// 6 Auth & roles
c.push(pageBreak(), h1('6. ระบบยืนยันตัวตนและสิทธิ์ผู้ใช้'));
c.push(h2('6.1 การเข้าสู่ระบบ'));
c.push(bullet('ช่องเดียวรับได้ทั้ง **username** และ **email** ถ้าข้อความเป็นรูปแบบอีเมล ระบบจะค้นจากคอลัมน์ email ถ้าไม่ใช่จะค้นจาก username'));
c.push(bullet('ใช้ `Auth::attempt()` ของ Laravel ตรวจรหัสผ่านกับค่า hash'));
c.push(bullet('**Rate limit:** ผิดได้ 5 ครั้งต่อนาที (ต่อ username + IP) ป้องกันการเดารหัส (Brute force)'));
c.push(bullet('เมื่อล็อกอินสำเร็จจะสร้าง session ID ใหม่ ป้องกัน Session fixation และเมื่อ Logout จะล้าง session และ CSRF token'));
c.push(...code([
    '$field = filter_var($data["login"], FILTER_VALIDATE_EMAIL) ? "email" : "username";',
    'Auth::attempt([$field => $data["login"], "password" => $data["password"]], $remember);',
]));
c.push(h2('6.2 ตารางสิทธิ์'));
c.push(table(['ความสามารถ', 'Admin', 'Staff'], [
    ['ดู Dashboard / ค้นหา / กรองสินค้า', '✔', '✔'],
    ['ปรับสต็อกด่วน IN / OUT', '✔', '✔'],
    ['เปิดหน้าสินค้า / สแกน QR / พิมพ์ฉลาก QR', '✔', '✔'],
    ['ให้คะแนนและแสดงความคิดเห็นเว็บไซต์', '✔', '✔'],
    ['ลบรีวิวเว็บไซต์', '✔ (ทุกรีวิว)', '✔ (เฉพาะของตัวเอง)'],
    ['เพิ่ม / แก้ไขสินค้า', '✔', '✘'],
    ['ลบสินค้า', '✔', '✘ (ซ่อนปุ่ม + Backend ตอบ 403)'],
    ['จัดการหมวดหมู่ (เพิ่ม/แก้/ลบ)', '✔', '✘'],
    ['ดูประวัติสต็อกทั้งหมด', '✔', '✘'],
    ['Export CSV', '✔', '✘'],
], [4500, 1800, 2726]));
c.push(h2('6.3 การป้องกัน 3 ชั้น'));
c.push(num('**ชั้น UI (React):** ใช้ `useAuth().isAdmin` ซ่อนปุ่มลบ แก้ไข เพิ่ม Export และเมนูที่ไม่มีสิทธิ์ (เพื่อความสะดวกของผู้ใช้เท่านั้น ไม่ใช่ความปลอดภัย)', 'layers'));
c.push(num('**ชั้น Route (Middleware):** เส้นทางของ Admin อยู่ในกลุ่ม `middleware("role:admin")` ถ้า role ไม่ตรงจะตอบ **403 Forbidden** ทันที', 'layers'));
c.push(num('**ชั้น Controller (Gate):** ทุก method ของ Admin เรียก `Gate::authorize("admin")` ซ้ำอีกครั้ง แม้จะมีคนลืมใส่ middleware ใน route ก็ยังกันได้', 'layers'));
c.push(note('**ประเด็นสำคัญ:** การซ่อนปุ่มอย่างเดียวไม่ปลอดภัย เพราะผู้ใช้ยิง request ตรงด้วยเครื่องมืออย่าง curl หรือ Postman ได้ จึงต้องตรวจที่ Backend เสมอ ซึ่งชุดทดสอบได้ยืนยันแล้วว่า Staff ถูกบล็อกทุกเส้นทางของ Admin'));

// 7 Features
c.push(pageBreak(), h1('7. หลักการทำงานของฟีเจอร์หลัก'));
c.push(h2('7.1 การ์ดสรุปบน Dashboard'));
c.push(table(['การ์ด', 'วิธีคำนวณ (SQL)'], [
    ['จำนวนสินค้าทั้งหมด', 'SELECT COUNT(*) FROM products'],
    ['มูลค่าสต็อกรวม', 'SELECT COALESCE(SUM(price * quantity), 0) FROM products'],
    ['จำนวนหมวดหมู่', 'SELECT COUNT(*) FROM categories'],
    ['ใกล้หมด / หมดสต็อก', 'SELECT COUNT(*) FROM products WHERE quantity <= min_stock'],
], [2800, 6226]));
c.push(p('`COALESCE(..., 0)` ใช้ในกรณีที่ไม่มีสินค้าเลย เพราะ SUM จะคืนค่า NULL จึงต้องแปลงเป็น 0 ด้วยข้อมูลตัวอย่าง มูลค่ารวมคือ **฿32,092.00**', { spacing: { before: 120 } }));

c.push(h2('7.2 ป้ายสถานะสต็อก'));
c.push(...code([
    'if (quantity <= 0)              → "สินค้าหมด"  (แดง)',
    'else if (quantity <= min_stock) → "ใกล้หมด"   (ส้ม)',
    'else                            → "ปกติ"      (เขียว)',
]));
c.push(p('ต้องเช็ก "หมด" ก่อน เพราะ quantity = 0 ก็ถือว่า <= min_stock ด้วย ตรรกะนี้อยู่ที่ Model จุดเดียว (`Product::getStockStatusAttribute`) ทั้งตารางและไฟล์ CSV จึงแสดงผลตรงกันเสมอ'));

c.push(h2('7.3 ปรับสต็อกด่วน (หัวใจของระบบ)'));
c.push(...code([
    'DB::transaction(function () {',
    '    $p = Product::lockForUpdate()->findOrFail($id);   // ล็อกแถว กันคนอื่นแก้พร้อมกัน',
    '    if ($type === "OUT" && $p->quantity < $amount)',
    '        throw ValidationException(...);                // ยกเลิกทั้งหมด (rollback)',
    '    $p->quantity += ($type === "IN") ? $amount : -$amount;',
    '    $p->save();',
    '    $p->stockLogs()->create([...]);                    // บันทึกประวัติ',
    '});',
]));
c.push(bullet('**Transaction:** การอัปเดต quantity และการบันทึก log ต้องสำเร็จทั้งคู่หรือไม่เกิดขึ้นเลย (Atomicity) จึงไม่มีกรณีที่สต็อกเปลี่ยนแต่ไม่มีประวัติ'));
c.push(bullet('**lockForUpdate():** ถ้าสองคนเบิกสินค้าชิ้นเดียวกันพร้อมกัน คนที่สองต้องรอจนคนแรกเสร็จ แล้วจึงเห็นยอดล่าสุด ป้องกัน Race condition'));
c.push(bullet('**ห้ามติดลบ:** ตรวจ 2 ชั้น ฝั่งหน้าจอปิดปุ่มยืนยันเมื่อยอดหลังทำรายการติดลบ และฝั่ง Backend ตรวจซ้ำภายใน transaction แล้วแจ้ง "จำนวนคงเหลือไม่พอ"'));
c.push(bullet('**Validation:** amount ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป และ type ต้องเป็น IN หรือ OUT เท่านั้น'));

c.push(h2('7.4 ประวัติประเภท EDIT'));
c.push(p('เมื่อ Admin แก้ "จำนวนคงเหลือ" ผ่านฟอร์มแก้ไขสินค้าโดยตรง ระบบบันทึก log ประเภท **EDIT** อัตโนมัติ โดย amount = ยอดใหม่ − ยอดเดิม (ติดลบได้) และ note = "แก้ไขจำนวนจาก X เป็น Y" ทุกการเปลี่ยนแปลงสต็อกจึงตรวจสอบย้อนหลังได้ ส่วนการเพิ่มสินค้าใหม่ที่มีจำนวนเริ่มต้นจะบันทึกเป็น IN "สต็อกเริ่มต้นเมื่อเพิ่มสินค้า"'));

c.push(h2('7.5 อัปโหลดรูปภาพ'));
c.push(bullet('ฟอร์มใช้ `useForm` ของ Inertia ส่งแบบ `multipart/form-data` (`forceFormData: true`) พร้อมแถบแสดงความคืบหน้า'));
c.push(bullet('รับเฉพาะ jpg, jpeg, png, webp, gif ขนาดไม่เกิน 2 MB'));
c.push(bullet('เก็บไฟล์ใน `storage/app/public/products` และบันทึกเฉพาะ path ลงฐานข้อมูล'));
c.push(bullet('`php artisan storage:link` สร้าง symbolic link `public/storage → storage/app/public` เพื่อให้เว็บเบราว์เซอร์เข้าถึงรูปได้'));
c.push(bullet('**การแก้ไขสินค้าที่มีไฟล์:** PHP อ่าน multipart จาก request แบบ PUT ไม่ได้ จึงส่งเป็น POST พร้อม `_method=put` (Method spoofing) แล้ว Laravel จะมองเป็น PUT'));
c.push(bullet('เมื่อเปลี่ยนหรือลบรูป ระบบลบไฟล์เก่าทิ้งหลังบันทึกฐานข้อมูลสำเร็จ จึงไม่มีไฟล์ขยะค้าง'));
c.push(bullet('ถ้าไม่มีรูป จะแสดง Placeholder สีชมพูอ่อนพร้อมไอคอน'));

c.push(h2('7.6 ค้นหาแบบ Real-time และตัวกรอง'));
c.push(bullet('**Debounce 300 ms:** รอให้ผู้ใช้หยุดพิมพ์ 0.3 วินาทีก่อนส่งคำค้น ไม่ยิง request ทุกตัวอักษร'));
c.push(bullet('ส่งด้วย `router.get("/", { search, category, status }, { preserveState: true, replace: true })` หน้าจอจึงไม่กระพริบ ช่องค้นหาไม่หลุดโฟกัส และค่าตัวกรองอยู่ใน URL (แชร์ลิงก์หรือรีเฟรชได้)'));
c.push(bullet('ฝั่ง Backend ค้นด้วย `WHERE (name LIKE "%คำค้น%" OR sku LIKE "%คำค้น%")` ผ่าน Eloquent ซึ่งใช้ parameter binding จึงปลอดภัยจาก SQL Injection'));
c.push(bullet('ตัวกรองสถานะ: low = `quantity <= min_stock`, out = `quantity <= 0`, normal = `quantity > min_stock`'));
c.push(bullet('แบ่งหน้า 10 รายการต่อหน้า (ประวัติ 20 รายการต่อหน้า) ด้วย `paginate()->withQueryString()`'));

c.push(h2('7.7 Export CSV'));
c.push(...code([
    'fwrite($out, chr(0xEF).chr(0xBB).chr(0xBF));   // UTF-8 BOM',
    'fputcsv($out, ["SKU","ชื่อสินค้า","หมวดหมู่", ...]);',
    'Product::with("category")->chunk(500, fn ($rows) => /* fputcsv แต่ละแถว */);',
]));
c.push(bullet('**ทำไมต้องใส่ BOM:** Excel บน Windows จะเดาว่าไฟล์ CSV เป็นภาษาเครื่อง (เช่น TIS-620/ANSI) ภาษาไทยจึงกลายเป็นตัวอักษรต่างดาว BOM 3 ไบต์ (EF BB BF) ที่หัวไฟล์บอก Excel ว่าไฟล์นี้เป็น UTF-8'));
c.push(bullet('ใช้ `streamDownload` และ `chunk(500)` ส่งข้อมูลทีละส่วน ไม่ต้องโหลดสินค้าทั้งหมดเข้าหน่วยความจำ จึงรองรับข้อมูลจำนวนมากได้'));
c.push(bullet('`fputcsv` ใส่เครื่องหมายคำพูดครอบข้อความที่มีจุลภาคให้อัตโนมัติ'));
c.push(bullet('คอลัมน์: SKU, ชื่อสินค้า, หมวดหมู่, ราคา, จำนวนคงเหลือ, สต็อกขั้นต่ำ, มูลค่ารวม, สถานะ, อัปเดตล่าสุด'));

c.push(h2('7.8 วันที่และตัวเลขภาษาไทย'));
c.push(p('ใช้ `Intl` API ของเบราว์เซอร์ (locale th-TH) แสดงวันที่เป็นปีพุทธศักราชอัตโนมัติ เช่น "12 พ.ย. 2569 14:30" และเวลาสัมพัทธ์ เช่น "2 ชั่วโมงที่แล้ว" ส่วนเงินแสดงเป็น "฿32,092.00" เขตเวลาของระบบตั้งเป็น Asia/Bangkok'));

c.push(h2('7.9 การออกแบบ UI (ธีมชมพู-ขาว)'));
c.push(table(['องค์ประกอบ', 'Tailwind class'], [
    ['พื้นหลังหลัก', 'bg-pink-50/40'],
    ['การ์ด / ตาราง / Modal', 'bg-white border border-pink-100 rounded-xl shadow-sm'],
    ['ปุ่มหลัก / เมนูที่เลือก', 'bg-pink-500 hover:bg-pink-600 text-white'],
    ['ป้ายหมวดหมู่', 'bg-pink-100 text-pink-700'],
    ['การ์ด 4 ใบ (Responsive)', 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'],
    ['ตารางบนมือถือ', 'overflow-x-auto (เลื่อนซ้ายขวาได้)'],
    ['ฟอนต์', 'Noto Sans Thai (Google Fonts)'],
], [3400, 5626]));

c.push(h2('7.10 QR Code ประจำสินค้า'));
c.push(bullet('สินค้าทุกชิ้นมีหน้าของตัวเองที่ `/products/{id}` แสดงรูป ราคา จำนวนคงเหลือ มูลค่ารวม และปุ่มรับเข้า/เบิกออก'));
c.push(bullet('QR สร้างในเบราว์เซอร์ด้วยไลบรารี `qrcode` จาก URL `window.location.origin + "/products/" + id` จึงชี้ไปโดเมนที่กำลังใช้งานอยู่เสมอ ดาวน์โหลดเป็นไฟล์ PNG ได้'));
c.push(bullet('หน้า **พิมพ์ QR** (`/qr-labels`) แสดงฉลาก QR ของสินค้าทั้งหมด (หรือเลือกเฉพาะชิ้น) จัดรูปแบบสำหรับสั่งพิมพ์ด้วย CSS print'));
c.push(bullet('ถ้าสแกนตอนยังไม่ล็อกอิน ระบบพาไปหน้า Login แล้วกลับมาหน้าสินค้านั้นเองหลังล็อกอิน (`redirect()->intended()`)'));
c.push(bullet('route หน้าสินค้าใช้ `whereNumber("product")` เพื่อไม่ให้ชนกับ `/products/export`'));
c.push(note('**ข้อควรระวัง:** QR เก็บ URL เต็มรวมโดเมน ถ้าพิมพ์ฉลากตอนใช้ลิงก์ชั่วคราว (trycloudflare.com) แล้วลิงก์เปลี่ยน ฉลากจะใช้ไม่ได้ ก่อนพิมพ์ใช้จริงควรมีโดเมนถาวร'));

c.push(h2('7.11 รีวิวเว็บไซต์ (ให้คะแนน 1–5 ดาว + ความคิดเห็น)'));
c.push(bullet('อยู่ที่เมนู **รีวิวเว็บไซต์** (`/feedback`) ทั้ง Admin และ Staff ใช้ได้ ต้องล็อกอินก่อน'));
c.push(bullet('แสดงคะแนนเฉลี่ย จำนวนรีวิว กราฟแท่งจำนวนรีวิวแต่ละระดับดาว (5 → 1) และรายการความคิดเห็นทั้งหมด แบ่งหน้าละ 10 รายการ'));
c.push(bullet('ส่งรีวิวด้วย `SiteReview::updateOrCreate(["user_id" => ...], [...])` คนเดิมส่งซ้ำจะเป็นการแก้ไข ไม่เกิดรีวิวซ้ำ'));
c.push(bullet('Validation: rating ต้องเป็นจำนวนเต็ม 1–5, comment ไม่บังคับ ยาวไม่เกิน 1,000 ตัวอักษร และตัดช่องว่างหัวท้ายให้'));
c.push(bullet('ลบรีวิวผ่าน Gate `delete-site-review`: เจ้าของรีวิวลบของตัวเองได้ Admin ลบได้ทุกรีวิว คนอื่นได้ 403'));
c.push(bullet('ปุ่มดาวมี hover preview และคำอธิบาย เช่น "5 ดาว · พอใจมาก" รองรับคีย์บอร์ด (role="radiogroup")'));

// 8 Security
c.push(pageBreak(), h1('8. ความปลอดภัย'));
c.push(table(['ภัยคุกคาม', 'วิธีป้องกันในระบบนี้'], [
    ['SQL Injection', 'ใช้ Eloquent / Query Builder ที่ใช้ Prepared statement และ parameter binding ทุกจุด'],
    ['XSS (ฝังสคริปต์)', 'React escape ข้อความทุกอย่างก่อนแสดงผลอัตโนมัติ ไม่มีการใช้ dangerouslySetInnerHTML'],
    ['CSRF (ปลอม request)', 'Laravel ตรวจ CSRF token ทุก request ที่เป็น POST/PUT/DELETE โดย Inertia (axios) แนบ XSRF-TOKEN ให้อัตโนมัติ'],
    ['รหัสผ่านรั่ว', 'เก็บเป็น bcrypt hash (cast "hashed" ใน Model) ไม่มีการเก็บรหัสจริง'],
    ['Brute force login', 'Rate limit 5 ครั้งต่อนาที'],
    ['Session hijacking', 'สร้าง session ID ใหม่เมื่อล็อกอิน และล้าง session เมื่อออกจากระบบ'],
    ['ข้ามสิทธิ์ (Privilege escalation)', 'Middleware role:admin + Gate ใน Controller (2 ชั้นที่ Backend)'],
    ['Mass assignment', 'Model กำหนด $fillable เฉพาะฟิลด์ที่อนุญาต ผู้ใช้ส่ง role มาเองไม่ได้'],
    ['อัปโหลดไฟล์อันตราย', 'Validation รับเฉพาะไฟล์ภาพ ≤ 2 MB และ Laravel ตั้งชื่อไฟล์ใหม่แบบสุ่ม'],
    ['ข้อมูลไม่ถูกต้อง', 'Validation ทุก input เช่น ราคา ≥ 0, จำนวนเป็นจำนวนเต็ม, SKU ห้ามซ้ำ, หมวดหมู่ต้องมีอยู่จริง'],
    ['เปิดเผยข้อมูลระบบ', 'ตั้ง APP_DEBUG=false ไว้แล้ว หน้า error จะไม่แสดงโค้ดหรือค่าตั้งค่าให้คนนอกเห็น'],
    ['คอนเทนเนอร์ถูกเจาะ (Docker)', 'PHP-FPM รันด้วย www-data และ Nginx รันด้วย nginx (ไม่ใช่ root) โค้ดเป็นแบบอ่านอย่างเดียว เขียนได้เฉพาะโฟลเดอร์ข้อมูล'],
    ['คีย์/รหัสผ่านหลุดไปกับโค้ด', 'ค่าลับอยู่ในไฟล์ .env ซึ่งอยู่ใน .gitignore และ .dockerignore ไม่ถูก commit และไม่ถูกฝังใน image'],
    ['รันไฟล์ PHP ที่อัปโหลด', 'Nginx ส่งเฉพาะ index.php ไปให้ PHP โฟลเดอร์ /storage/ ส่งได้แค่ไฟล์ static'],
], [2800, 6226]));

// 9 Testing
c.push(h1('9. การทดสอบระบบ'));
c.push(p('มีชุดทดสอบอัตโนมัติ (Feature test) 2 ไฟล์ คือ `tests/Feature/StockSystemTest.php` (12 tests) และ `tests/Feature/SiteReviewAndQrTest.php` (9 tests) รันด้วย `php artisan test` ใช้ฐานข้อมูลในหน่วยความจำ (`:memory:`) และ Storage จำลอง จึงไม่กระทบข้อมูลจริง'));
c.push(table(['#', 'สิ่งที่ทดสอบ'], [
    ['1', 'ผู้ที่ยังไม่ล็อกอินถูกส่งไปหน้า Login'],
    ['2', 'ล็อกอินได้ทั้งด้วย username และ email และ Logout ได้'],
    ['3', 'รหัสผ่านผิดเข้าระบบไม่ได้'],
    ['4', 'ค่าการ์ด Dashboard ถูกต้อง และการค้นหา/กรองได้ผลถูกต้อง'],
    ['5', 'ป้ายสถานะ หมด / ใกล้หมด / ปกติ ถูกต้อง'],
    ['6', 'Staff ปรับสต็อก IN/OUT ได้ และมีการบันทึก log'],
    ['7', 'เบิกเกินจำนวนคงเหลือไม่ได้ สต็อกไม่ติดลบ และไม่มี log เกิดขึ้น'],
    ['8', 'Staff ถูกบล็อก (403) ทุกการกระทำของ Admin ทั้ง 8 เส้นทาง'],
    ['9', 'Admin เพิ่ม/แก้/ลบสินค้าพร้อมรูปได้ รูปเก่าถูกลบ และเกิด log EDIT'],
    ['10', 'Admin จัดการหมวดหมู่ได้ และลบหมวดหมู่แล้วสินค้าและรูปถูกลบตาม (Cascade)'],
    ['11', 'หน้าประวัติแสดงชื่อสินค้าและผู้ทำรายการ'],
    ['12', 'ไฟล์ CSV มี UTF-8 BOM และภาษาไทยถูกต้อง'],
    ['13', 'ผู้ที่ไม่ได้ล็อกอินดูหรือส่งรีวิวเว็บไซต์ไม่ได้'],
    ['14', 'หน้ารีวิวแสดงคะแนนเฉลี่ย การกระจายของดาว และรีวิวของตัวเองถูกต้อง'],
    ['15', 'ให้คะแนนแล้วแก้ไขได้ แต่มีได้คนละ 1 รีวิว'],
    ['16', 'คะแนนต้องอยู่ระหว่าง 1–5 และความคิดเห็นยาวไม่เกิน 1,000 ตัวอักษร'],
    ['17', 'สิทธิ์ลบรีวิว: ลบของคนอื่นไม่ได้ (403) ลบของตัวเองได้ Admin ลบได้ทุกรีวิว'],
    ['18', 'ระบบให้คะแนนสินค้าแบบเดิมถูกถอดออกครบ (ไม่มีตาราง reviews และ route เดิม)'],
    ['19', 'สแกน QR ตอนยังไม่ล็อกอิน → ล็อกอิน → กลับมาหน้าสินค้าเดิม'],
    ['20', 'หน้าพิมพ์ QR แสดงสินค้าครบ'],
    ['21', 'route /products/export ไม่ถูกแย่งโดย route หน้าสินค้า'],
], [700, 8326]));
c.push(p('ผลล่าสุด: **21 passed (198 assertions)** นอกจากนี้ `npm run build` ตรวจ TypeScript (`tsc`) ก่อน build ทุกครั้ง และผ่านโดยไม่มี Error', { spacing: { before: 120 } }));
c.push(p('ส่วน Docker ทดสอบจริงแล้วว่า build ผ่าน, ติดตั้งใหม่ตามคู่มือได้, เพิ่มสินค้า/อัปโหลดรูป/รีวิวได้, ปิด-เปิดและ build ใหม่แล้วข้อมูลยังอยู่, สำรอง/กู้คืนได้ และไฟล์ที่มีบรรทัดแบบ Windows (CRLF) ยังใช้งานได้ (ยังไม่ได้ทดสอบบนเครื่อง Windows จริง)'));

// 10 Run
c.push(pageBreak(), h1('10. วิธีติดตั้งและรันระบบ (แบบไม่ใช้ Docker)'));
c.push(note('วิธีนี้ต้องติดตั้ง PHP 8.3, Composer และ Node.js บนเครื่องเอง ถ้าเครื่องมี Docker แนะนำให้ใช้วิธีในหัวข้อ 11 ซึ่งง่ายกว่าและเหมือนกันทุกเครื่อง'));
c.push(h3('ติดตั้งครั้งแรก (เครื่องใหม่)'));
c.push(...code([
    'composer install',
    'npm install',
    'cp .env.example .env && php artisan key:generate',
    'touch database/database.sqlite',
    'php artisan migrate:fresh --seed     # สร้างตาราง + ข้อมูลตัวอย่าง',
    'php artisan storage:link             # ให้เว็บเข้าถึงรูปได้',
    'npm run build                        # ตรวจ TypeScript + build ไฟล์หน้าเว็บ',
]));
c.push(h3('รันใช้งานบนเครื่องนี้'));
c.push(...code([
    'cd "/home/ampol/Documents/work/Management System"',
    'php artisan serve --port=8010        # เปิด http://127.0.0.1:8010',
]));
c.push(p('ใช้ port 8010 เพราะ port 8000 ในเครื่องนี้มีแอปอื่นใช้อยู่ ระหว่างพัฒนาให้รัน `npm run dev` ควบคู่ไปด้วยเพื่อให้หน้าเว็บอัปเดตอัตโนมัติ'));
c.push(h3('เปิดให้เข้าจากนอกเครือข่าย (Cloudflare Tunnel)'));
c.push(...code(['~/.local/bin/cloudflared tunnel --url http://127.0.0.1:8010']));
c.push(p('จะได้ลิงก์ https://xxxx.trycloudflare.com ซึ่งเปลี่ยนทุกครั้งที่เปิดใหม่ และใช้ได้เฉพาะตอนที่เครื่องเปิดอยู่ ปิดด้วย `pkill -f "cloudflared tunnel"`'));
c.push(h3('บัญชีทดสอบ'));
c.push(table(['Username', 'Email', 'Password', 'Role'], [
    ['admin', 'admin@example.com', 'password123', 'Admin'],
    ['staff', 'staff@example.com', 'password123', 'Staff'],
], [2000, 3000, 2200, 1826]));
c.push(h3('คำสั่งอื่นที่ควรรู้'));
c.push(table(['คำสั่ง', 'ใช้ทำอะไร'], [
    ['php artisan test', 'รันชุดทดสอบ'],
    ['php artisan migrate:fresh --seed', 'ล้างฐานข้อมูลแล้วสร้างใหม่พร้อมข้อมูลตัวอย่าง (ข้อมูลเดิมหายหมด)'],
    ['php artisan route:list --except-vendor', 'ดูรายการ URL ทั้งหมด'],
    ['php artisan tinker', 'คอนโซลสำหรับทดลองคำสั่งกับฐานข้อมูล'],
    ['npx tsc', 'ตรวจ TypeScript อย่างเดียว'],
], [4000, 5026]));

// 11 Docker
c.push(pageBreak(), h1('11. การรันระบบด้วย Docker'));
c.push(p('Docker คือเครื่องมือที่ห่อโปรแกรมพร้อมทุกอย่างที่ต้องใช้ (PHP, ส่วนเสริม, Nginx, ไฟล์หน้าเว็บที่ build แล้ว) ไว้ใน **image** แล้วรันเป็น **container** ที่แยกจากเครื่องหลัก ทุกเครื่องจึงได้สภาพแวดล้อมเหมือนกัน ไม่ต้องติดตั้ง PHP หรือ Node.js เอง คู่มือแบบทีละขั้นสำหรับคนที่ไม่เคยใช้ Docker อยู่ที่ไฟล์ `docs/DOCKER.md`'));

c.push(h2('11.1 โครงสร้างระบบใน Docker'));
c.push(...code([
    ' Browser',
    '    │  http://localhost:8090   (port = APP_PORT)',
    '    ▼',
    '┌──────────────────────┐  FastCGI :9000  ┌──────────────────────────┐',
    '│ web  (Nginx)         │ ──────────────> │ app  (PHP-FPM + Laravel) │',
    '│ static files, images │                 │ app logic + SQLite       │',
    '└──────────┬───────────┘                 └─────┬──────────────┬─────┘',
    '           │ read-only                         │ read/write   │',
    '           ▼                                   │              ▼',
    '  [volume: uploads] <──────────────────────────┘      [volume: db-data]',
    '   product images                                      database.sqlite',
]));
c.push(p('web รับ request จากเบราว์เซอร์ ส่งไฟล์หน้าเว็บและรูปเอง ส่วน request ที่ต้องประมวลผลจะส่งต่อให้ app ทาง FastCGI ข้อมูลถาวรทั้งหมดอยู่ใน volume 2 ก้อน'));
c.push(table(['ส่วนประกอบ', 'รายละเอียด'], [
    ['บริการ app', 'PHP 8.3 FPM (Alpine) รัน Laravel ด้วยผู้ใช้ www-data ไม่เปิดพอร์ตออกนอก Docker'],
    ['บริการ web', 'Nginx 1.29 แบบ unprivileged รันด้วยผู้ใช้ nginx เปิดพอร์ต ${APP_PORT:-8090} บนเครื่อง และรอจน app ผ่าน healthcheck ก่อนเริ่ม'],
    ['volume db-data', 'เก็บไฟล์ฐานข้อมูล /var/www/data/database.sqlite'],
    ['volume uploads', 'เก็บรูปสินค้า (storage/app/public) ใช้ร่วมกันทั้ง app (เขียน) และ web (อ่าน)'],
    ['restart', 'ทุกบริการตั้ง unless-stopped เปิดเครื่องใหม่ระบบจะกลับมาเอง'],
    ['ฐานข้อมูลแยก', 'ไม่มี เพราะใช้ SQLite ซึ่งเป็นไฟล์ในเครื่อง app จึงไม่มี container ฐานข้อมูลและไม่ต้องตั้งรหัสผ่านฐานข้อมูล'],
    ['queue / งานตามเวลา', 'ไม่มี เพราะระบบไม่มี job หรือ scheduler'],
], [2400, 6626]));

c.push(h2('11.2 Dockerfile แบบ multi-stage'));
c.push(p('Dockerfile แบ่ง build เป็นหลายขั้น แต่ละขั้นใช้ image ที่ระบุเวอร์ชันชัดเจน (ไม่ใช้ :latest) และ image สุดท้ายมีเฉพาะสิ่งที่ต้องใช้ตอนรัน'));
c.push(table(['Stage', 'Image', 'ทำอะไร'], [
    ['php-base', 'php:8.3.36-fpm-alpine3.24', 'ติดตั้งส่วนเสริม PHP: gd (รูป), intl, zip, bcmath, opcache (pdo_sqlite มีในตัว)'],
    ['vendor', 'php-base + composer:2.11.3', 'composer install --no-dev แล้ว dump-autoload แบบ optimize'],
    ['frontend', 'node:22.23.5-alpine3.24', 'npm ci แล้ว npm run build (ตรวจ TypeScript + Vite build)'],
    ['app', 'php-base', 'รวมโค้ด + vendor + ไฟล์ build ตั้งสิทธิ์โฟลเดอร์ แล้วรันด้วย USER www-data'],
    ['web', 'nginxinc/nginx-unprivileged:1.29.3-alpine', 'คัดลอกโฟลเดอร์ public และค่า Nginx'],
], [1400, 3200, 4426]));
c.push(p('Node.js และ Composer ใช้แค่ตอน build ไม่ได้อยู่ใน image ที่รันจริง image จึงเล็ก (app ประมาณ 206 MB, web ประมาณ 81 MB)', { spacing: { before: 120 } }));

c.push(h2('11.3 สิ่งที่เกิดขึ้นตอนเปิด app (entrypoint.sh)'));
c.push(num('ตรวจว่ามี `APP_KEY` ถ้าว่างจะหยุดพร้อมบอกวิธีสร้างคีย์', 'dsteps'));
c.push(num('สร้างไฟล์ฐานข้อมูลถ้ายังไม่มี แล้วรัน `php artisan migrate --force` (อัปเดตโครงสร้างตารางอัตโนมัติ)', 'dsteps'));
c.push(num('ถ้าฐานข้อมูลยังไม่มีผู้ใช้ และตั้ง `SEED_DEMO_DATA=true` จะใส่ข้อมูลตัวอย่างให้ (ถ้าใส่ไม่สำเร็จจะล้างฐานข้อมูลที่ยังว่างแล้วลองใหม่รอบหน้า)', 'dsteps'));
c.push(num('`php artisan optimize` cache ค่าตั้งค่า route และ view ให้เร็วขึ้น', 'dsteps'));
c.push(num('สร้างไฟล์บอกว่าพร้อม แล้วเริ่ม PHP-FPM — healthcheck จึงผ่าน และ web เริ่มทำงานต่อ', 'dsteps'));

c.push(h2('11.4 การตั้งค่า (.env)'));
c.push(p('ค่าที่ต่างกันในแต่ละเครื่องและค่าลับอยู่ในไฟล์ `.env` เท่านั้น (คัดลอกจาก `.env.docker.example`) ไม่มีค่าจริงอยู่ในโค้ด, Dockerfile หรือ compose.yaml'));
c.push(table(['ค่า', 'ความหมาย'], [
    ['APP_KEY', 'คีย์เข้ารหัส session/cookie ต้องมี สร้างด้วย docker compose run --rm --no-deps -T app php artisan key:generate --show'],
    ['APP_PORT', 'พอร์ตบนเครื่อง ค่าเริ่มต้น 8090 (เครื่องนี้พอร์ต 8080 มีระบบอื่นใช้อยู่)'],
    ['APP_URL', 'ที่อยู่เว็บ เช่น http://localhost:8090'],
    ['APP_DEBUG', 'false ตอนใช้งานจริง'],
    ['SEED_DEMO_DATA', 'true = ใส่ข้อมูลตัวอย่างเมื่อฐานข้อมูลว่าง / false = ไม่ใส่ (ใช้ตอนจะนำข้อมูลเดิมเข้า)'],
], [2200, 6826]));
c.push(p('ค่าที่ผูกกับโครงสร้างคอนเทนเนอร์ (ไม่ใช่ค่าลับ) กำหนดใน compose.yaml เช่น APP_ENV=production, DB_DATABASE=/var/www/data/database.sqlite, LOG_CHANNEL=stderr', { spacing: { before: 120 } }));

c.push(h2('11.5 คำสั่งที่ใช้บ่อย'));
c.push(table(['คำสั่ง', 'ใช้ทำอะไร'], [
    ['docker compose up -d --build', 'build (ถ้าจำเป็น) และเปิดระบบเบื้องหลัง'],
    ['docker compose ps', 'ดูสถานะ (app ต้องเป็น healthy)'],
    ['docker compose logs -f app', 'ดู log ของระบบ'],
    ['docker compose stop / down', 'ปิดระบบ (ข้อมูลใน volume ไม่หาย)'],
    ['git pull && docker compose up -d --build', 'อัปเดตโค้ดเวอร์ชันใหม่'],
    ['docker compose exec -T app backup-db > backups/db.sqlite', 'สำรองฐานข้อมูล (สำเนาสมบูรณ์แม้ระบบทำงานอยู่ ใช้ VACUUM INTO)'],
    ['docker compose exec -T app backup-uploads > backups/uploads.tar', 'สำรองรูปสินค้า'],
    ['docker compose exec -T app restore-db < ไฟล์.sqlite', 'กู้คืนฐานข้อมูล (ตรวจก่อนว่าเป็นไฟล์ SQLite จริง) แล้วสั่ง docker compose restart app'],
    ['docker compose exec -T app restore-uploads < ไฟล์.tar', 'กู้คืนรูปสินค้า'],
], [4700, 4326]));
c.push(note('**ห้ามใช้** `docker compose down -v` **หรือ** `docker system prune --volumes` **เพราะ**จะลบ volume ซึ่งก็คือฐานข้อมูลและรูปทั้งหมดอย่างถาวร'));

c.push(h2('11.6 การย้ายไปเครื่องใหม่ (รวมถึง Windows)'));
c.push(num('เครื่องใหม่ติดตั้ง Docker Desktop (WSL 2) และ Git for Windows แล้วใช้ **Git Bash** พิมพ์คำสั่ง (PowerShell ใช้เครื่องหมาย < นำไฟล์เข้าไม่ได้)', 'move'));
c.push(num('ดึงโค้ด: `git clone https://github.com/ampol941/pink-stock.git` (repo เป็น private ต้องล็อกอิน GitHub) — ไม่ใช้วิธีดาวน์โหลด zip', 'move'));
c.push(num('`cp .env.docker.example .env` สร้าง APP_KEY และตั้ง `SEED_DEMO_DATA=false`', 'move'));
c.push(num('เครื่องเดิมสำรองด้วย backup-db / backup-uploads แล้วคัดลอกโฟลเดอร์ `backups/` ไปเครื่องใหม่ (มีรหัสผ่านแบบ hash อยู่ในไฟล์ อย่าส่งผ่านช่องทางสาธารณะ)', 'move'));
c.push(num('เครื่องใหม่: `docker compose up -d --build` → restore-db → restore-uploads → `docker compose restart app`', 'move'));
c.push(p('ขั้นตอนละเอียดอยู่ใน docs/DOCKER.md หัวข้อ 5.1', { spacing: { before: 120 } }));

c.push(h2('11.7 การรองรับ Windows'));
c.push(bullet('Windows ใช้รูปแบบขึ้นบรรทัดใหม่แบบ CRLF ถ้าสคริปต์ .sh มี \\r ติดไป คอนเทนเนอร์จะหยุดพร้อมข้อความ "exec ... no such file or directory"'));
c.push(bullet('ป้องกัน 2 ชั้น: ไฟล์ `.gitattributes` บังคับไฟล์ข้อความเป็น `eol=lf` ตอน clone และ Dockerfile สั่ง `sed -i "s/\\r$//"` ลบ \\r ออกจากสคริปต์และไฟล์ตั้งค่าทุกไฟล์ที่คัดลอกเข้าไป'));
c.push(bullet('สคริปต์ backup/restore รับส่งข้อมูลผ่าน stdin/stdout จึงไม่ต้องพิมพ์ path ในคอนเทนเนอร์ เลี่ยงปัญหา Git Bash แปลง path ที่ขึ้นต้นด้วย / อัตโนมัติ'));

c.push(h2('11.8 ปัญหาที่เคยพบระหว่างทำ และวิธีแก้'));
c.push(table(['ปัญหา', 'สาเหตุและวิธีแก้'], [
    ['อัปโหลดรูปไม่ได้ (Unable to create a directory)', 'volume uploads ถูกใช้ร่วม 2 คอนเทนเนอร์ ความเป็นเจ้าของโฟลเดอร์มาจากคอนเทนเนอร์ที่ mount ก่อน ซึ่งใน image ของ web เป็น root แก้โดยให้โฟลเดอร์ใน image ของ web เป็นของ uid 82 (www-data) เหมือนกัน'],
    ['ข้อมูลตัวอย่างใส่ไม่ครบ', 'seeder ล้มกลางทาง คอนเทนเนอร์รีสตาร์ทแล้วเห็นว่ามีผู้ใช้แล้วจึงไม่ seed ซ้ำ แก้โดยถ้า seed ล้มขณะที่ฐานข้อมูลยังไม่มีผู้ใช้ จะล้างฐานข้อมูลนั้นแล้วลองใหม่'],
    ['พอร์ต 8080 ชน', 'เครื่องนี้มีระบบอื่นใช้ 8080 อยู่ จึงตั้งค่าเริ่มต้นเป็น 8090 และเปลี่ยนได้ด้วย APP_PORT'],
], [3000, 6026]));

c.push(h2('11.9 เปิดให้เข้าจากนอกเครือข่าย'));
c.push(...code(['~/.local/bin/cloudflared tunnel --no-autoupdate --url http://127.0.0.1:8090']));
c.push(p('ได้ลิงก์ https://xxxx.trycloudflare.com ชั่วคราว (เปลี่ยนทุกครั้งที่เปิดใหม่) ปิดด้วย `pkill -f "cloudflared tunnel --no-autoupdate --url http://127.0.0.1:8090"` ระบบ Docker ยังทำงานต่อ'));

// 11 Q&A
c.push(pageBreak(), h1('12. คำถามที่อาจถูกถาม พร้อมแนวทางตอบ'));
c.push(h2('ด้านเทคโนโลยี'));
c.push(...qa('ระบบนี้ใช้ภาษาอะไรบ้าง', ['Backend ใช้ PHP 8.3 กับ Laravel 12 Frontend ใช้ TypeScript กับ React 19 เชื่อมกันด้วย Inertia.js ใช้ Tailwind CSS ตกแต่งหน้าตา และใช้ SQLite เป็นฐานข้อมูล']));
c.push(...qa('Inertia.js คืออะไร ทำไมไม่ทำ REST API แยกกับ React', ['Inertia เป็นตัวเชื่อมที่ให้ Controller ของ Laravel ส่งข้อมูลไปเป็น props ของหน้า React ได้โดยตรง จึงได้ SPA ที่เปลี่ยนหน้าไม่รีโหลด', 'ข้อดีคือไม่ต้องเขียน API ซ้ำซ้อน ไม่ต้องทำระบบ token และใช้ session, validation และ routing ของ Laravel ได้เลย โค้ดจึงน้อยลงและปลอดภัยกว่า เหมาะกับเว็บที่ไม่ต้องมีแอปมือถือแยก']));
c.push(...qa('ทำไมใช้ TypeScript แทน JavaScript', ['TypeScript ตรวจชนิดข้อมูลตั้งแต่ตอนเขียน เช่น ถ้าพิมพ์ชื่อฟิลด์ผิด (product.qty แทน product.quantity) จะแจ้ง error ทันที ไม่ต้องรอไปเจอตอนรัน และ editor แนะนำโค้ดได้แม่นยำกว่า']));
c.push(...qa('ทำไมเลือก SQLite มีข้อจำกัดอะไร', ['ไม่ต้องติดตั้ง database server ฐานข้อมูลทั้งหมดเป็นไฟล์เดียว สำรองหรือย้ายง่าย เหมาะกับร้านค้าหรือองค์กรขนาดเล็ก', 'ข้อจำกัดคือเขียนข้อมูลพร้อมกันได้ทีละรายการ (ล็อกทั้งฐานข้อมูล) ถ้าผู้ใช้พร้อมกันจำนวนมากควรย้ายไป MySQL หรือ PostgreSQL ซึ่งทำได้โดยแก้ DB_CONNECTION ในไฟล์ .env แล้วรัน migrate ไม่ต้องแก้โค้ด เพราะใช้ Migration และ Eloquent']));
c.push(...qa('Tailwind CSS ต่างจาก CSS ปกติยังไง', ['Tailwind ใช้ class สำเร็จรูปขนาดเล็กใส่ใน HTML โดยตรง เช่น bg-pink-500 rounded-xl ไม่ต้องตั้งชื่อ class และเขียนไฟล์ CSS แยก ทำ responsive ได้ด้วย prefix เช่น sm: lg: และตอน build จะเหลือเฉพาะ class ที่ใช้จริง ไฟล์จึงเล็ก']));
c.push(h2('ด้านฐานข้อมูล'));
c.push(...qa('อธิบายความสัมพันธ์ของตาราง', ['categories กับ products เป็น 1:N (หมวดหนึ่งมีหลายสินค้า), products กับ stock_logs เป็น 1:N และ users กับ stock_logs เป็น 1:N stock_logs จึงเป็นตัวบันทึกว่าใครทำอะไรกับสินค้าไหน']));
c.push(...qa('ทำไมราคาใช้ DECIMAL ไม่ใช้ FLOAT', ['FLOAT เก็บทศนิยมแบบประมาณค่า อาจคลาดเคลื่อน เช่น 0.1 + 0.2 = 0.30000000000000004 ส่วน DECIMAL(10,2) เก็บค่าแน่นอน 2 ตำแหน่ง เหมาะกับเงิน']));
c.push(...qa('ทำไมไม่เก็บสถานะ (ปกติ/ใกล้หมด/หมด) ไว้ในตาราง', ['สถานะคำนวณได้จาก quantity และ min_stock ถ้าเก็บแยกจะต้องคอยอัปเดตทุกครั้งที่จำนวนเปลี่ยน และเสี่ยงที่ข้อมูลจะไม่ตรงกัน จึงคำนวณใหม่ทุกครั้งที่ Model']));
c.push(...qa('ถ้าลบหมวดหมู่ สินค้าจะเป็นอย่างไร', ['สินค้าในหมวดนั้นถูกลบตาม (ON DELETE CASCADE) และประวัติของสินค้าเหล่านั้นก็ถูกลบต่อเป็นทอด ระบบลบไฟล์รูปให้ด้วย และหน้าจอแจ้งเตือนจำนวนสินค้าที่จะถูกลบก่อนยืนยัน']));
c.push(...qa('ทำไมลบผู้ใช้ที่มีประวัติไม่ได้', ['stock_logs.user_id เป็น Foreign Key แบบไม่ cascade เพื่อรักษาประวัติไว้ ถ้าลบผู้ใช้ได้ ประวัติจะหายหรือไม่รู้ว่าใครทำ ซึ่งผิดหลักการตรวจสอบย้อนหลัง (Audit trail)']));
c.push(...qa('ทำไมเก็บ quantity ในตาราง products ทั้งที่รวมจาก stock_logs ได้', ['เพื่อความเร็ว แสดงจำนวนคงเหลือได้ทันทีโดยไม่ต้อง SUM ประวัติทุกครั้ง และใช้ DB::transaction ทำให้ quantity กับ log อัปเดตพร้อมกันเสมอ จึงไม่มีทางไม่ตรงกัน']));
c.push(h2('ด้านการทำงาน'));
c.push(...qa('ป้องกันสต็อกติดลบอย่างไร', ['ตรวจ 2 ชั้น ฝั่งหน้าจอคำนวณยอดหลังทำรายการและปิดปุ่มถ้าติดลบ ส่วนฝั่ง Backend ตรวจซ้ำภายใน transaction ถ้าเบิกเกินจะ throw ValidationException ทำให้ rollback ทั้งหมดและแจ้ง "จำนวนคงเหลือไม่พอ"']));
c.push(...qa('ถ้ามี 2 คนเบิกสินค้าชิ้นเดียวกันพร้อมกันจะเกิดอะไร', ['ใช้ lockForUpdate() ภายใน transaction คนที่สองต้องรอจนคนแรกบันทึกเสร็จ แล้วจึงอ่านยอดล่าสุดมาตรวจ จึงไม่เกิดกรณีที่ทั้งคู่เห็นยอดเดิมแล้วเบิกจนติดลบ (Race condition)']));
c.push(...qa('DB::transaction คืออะไร ทำไมต้องใช้', ['เป็นการรวมหลายคำสั่งให้เป็นหน่วยเดียว ถ้าสำเร็จทั้งหมดจึง commit ถ้าคำสั่งใดล้มเหลวจะ rollback ทั้งหมด ในระบบนี้ใช้เพื่อให้การลด quantity และการบันทึก stock_logs เกิดขึ้นพร้อมกันเสมอ (หลัก ACID ข้อ Atomicity)']));
c.push(...qa('ค้นหาแบบ Real-time ทำอย่างไร ไม่หนักเซิร์ฟเวอร์หรือ', ['ใช้ Debounce รอผู้ใช้หยุดพิมพ์ 300 ms แล้วจึงส่ง request ครั้งเดียว Inertia ดึงเฉพาะข้อมูล JSON และมีการแบ่งหน้าทีละ 10 รายการ จึงเบา']));
c.push(...qa('ทำไมไฟล์ CSV ต้องใส่ BOM', ['Excel บน Windows ไม่รู้ว่า CSV เป็น UTF-8 จะอ่านเป็นภาษาเครื่อง ทำให้ภาษาไทยเพี้ยน การใส่ 3 ไบต์ EF BB BF ไว้หัวไฟล์จะบอก Excel ว่าเป็น UTF-8']));
c.push(...qa('ทำไมแก้ไขสินค้าแล้วส่งเป็น POST ไม่ใช่ PUT', ['เพราะมีการอัปโหลดไฟล์ PHP อ่านข้อมูล multipart/form-data จาก request แบบ PUT ไม่ได้ จึงส่งเป็น POST แล้วแนบ _method=put ให้ Laravel ถือว่าเป็น PUT (Method spoofing)']));
c.push(...qa('รูปสินค้าเก็บที่ไหน storage:link คืออะไร', ['ไฟล์เก็บใน storage/app/public/products และฐานข้อมูลเก็บเฉพาะ path ส่วน storage:link สร้าง shortcut จาก public/storage ไปยังโฟลเดอร์นั้น ให้เบราว์เซอร์เปิดรูปผ่าน URL /storage/products/... ได้ โดยไม่ต้องเปิดโฟลเดอร์ storage ทั้งหมดสู่ภายนอก']));
c.push(...qa('QR Code ของสินค้าทำงานอย่างไร', ['แต่ละ QR เก็บ URL ของหน้าสินค้า เช่น https://โดเมน/products/5 สร้างในเบราว์เซอร์ด้วยไลบรารี qrcode สแกนด้วยกล้องมือถือแล้วจะเปิดหน้าสินค้านั้น ถ้ายังไม่ล็อกอินระบบจะพาไปล็อกอินก่อนแล้วกลับมาหน้าเดิมด้วย redirect()->intended()']));
c.push(...qa('ทำไมเปลี่ยนจากให้คะแนนสินค้าเป็นให้คะแนนเว็บไซต์', ['ตามความต้องการใหม่ที่อยากเก็บความพึงพอใจต่อตัวระบบ จึงสร้างตาราง site_reviews ที่ผูกกับผู้ใช้อย่างเดียว (user_id UNIQUE) และใช้ migration ใหม่ลบตาราง reviews เดิม โดยไม่ต้องล้างฐานข้อมูลทั้งหมด ข้อมูลสินค้าและประวัติจึงไม่หาย']));
c.push(...qa('กันคนเดียวรีวิวหลายครั้งเพื่อปั่นคะแนนอย่างไร', ['บังคับที่ฐานข้อมูลด้วย UNIQUE(user_id) และฝั่งโค้ดใช้ updateOrCreate คนเดิมส่งซ้ำจึงเป็นการแก้ไขรีวิวเดิม ไม่เพิ่มแถวใหม่']));
c.push(h2('ด้าน Docker'));
c.push(...qa('ทำไมใช้ Docker', ['ทำให้ทุกเครื่องรันได้เหมือนกันโดยไม่ต้องติดตั้ง PHP, ส่วนเสริม หรือ Node.js เอง เปิดระบบด้วยคำสั่งเดียว ย้ายเครื่องง่าย และแยกระบบออกจากโปรแกรมอื่นในเครื่อง']));
c.push(...qa('Image กับ Container ต่างกันอย่างไร', ['Image คือแม่แบบที่ build แล้ว (โค้ด + โปรแกรมที่ต้องใช้) แก้ไขไม่ได้ ส่วน Container คือตัวที่รันจริงจาก image ลบแล้วสร้างใหม่ได้ตลอด ข้อมูลที่ต้องเก็บถาวรจึงต้องอยู่ใน volume']));
c.push(...qa('ปิดระบบหรือ build ใหม่แล้วข้อมูลหายไหม', ['ไม่หาย เพราะฐานข้อมูลและรูปอยู่ใน named volume (db-data และ uploads) ซึ่งแยกจาก container ได้ทดสอบแล้วทั้ง down/up และ build ใหม่ ข้อมูลยังอยู่ครบ จะหายก็ต่อเมื่อสั่งลบ volume เอง เช่น docker compose down -v']));
c.push(...qa('Multi-stage build คืออะไร มีประโยชน์อย่างไร', ['แบ่ง Dockerfile เป็นหลายขั้น ขั้นที่ใช้ Node.js build หน้าเว็บ และขั้นที่ใช้ Composer ติดตั้งไลบรารี แล้วคัดลอกเฉพาะผลลัพธ์ไป image สุดท้าย image ที่รันจริงจึงเล็กและไม่มีเครื่องมือที่ไม่จำเป็น ลดช่องโหว่']));
c.push(...qa('ทำไมแยก Nginx กับ PHP เป็น 2 container', ['แต่ละ container ทำหน้าที่เดียว Nginx เก่งเรื่องส่งไฟล์ static (CSS, JS, รูป) เร็ว ส่วน PHP-FPM ประมวลผลเฉพาะ request ที่ต้องใช้ Laravel ดูแลและอัปเดตแยกกันได้']));
c.push(...qa('ทำไมไม่มี container ฐานข้อมูล', ['เพราะใช้ SQLite ซึ่งเป็นไฟล์ จึงเก็บไว้ใน volume ของ app ได้เลย ไม่ต้องมี database server ไม่ต้องตั้งรหัสผ่าน และไม่ต้องเปิดพอร์ตฐานข้อมูล ถ้าอนาคตผู้ใช้เยอะค่อยเพิ่ม container MySQL พร้อม healthcheck']));
c.push(...qa('ทำไมไม่รันด้วย root', ['ถ้าระบบถูกเจาะ ผู้โจมตีจะได้สิทธิ์แค่ผู้ใช้ธรรมดาในคอนเทนเนอร์ (www-data / nginx) ไม่ใช่ root และโค้ดเป็นแบบอ่านอย่างเดียว แก้ไฟล์ระบบไม่ได้']));
c.push(...qa('healthcheck กับ depends_on ใช้ทำอะไร', ['app รายงานว่าพร้อมเมื่อ migrate เสร็จและ PHP-FPM รับงานได้ ส่วน web ตั้ง depends_on: condition: service_healthy จึงรอจน app พร้อมก่อนเริ่ม ผู้ใช้จะไม่เจอหน้า 502 ตอนระบบกำลังเริ่ม']));
c.push(...qa('เก็บคีย์และรหัสผ่านอย่างไรไม่ให้หลุด', ['อยู่ในไฟล์ .env เท่านั้น ซึ่งอยู่ใน .gitignore (ไม่ขึ้น GitHub) และ .dockerignore (ไม่ถูกฝังใน image) ค่าจะถูกส่งเข้า container ตอนรันผ่าน env_file แต่ละเครื่องสร้าง APP_KEY ของตัวเอง']));
c.push(h2('ด้านความปลอดภัยและสิทธิ์'));
c.push(...qa('ถ้า Staff รู้ URL ของ Admin แล้วยิง request ตรงจะเป็นอย่างไร', ['ถูกปฏิเสธด้วย 403 Forbidden เพราะตรวจสิทธิ์ที่ Backend 2 ชั้น (Middleware role:admin และ Gate ใน Controller) การซ่อนปุ่มเป็นแค่เรื่องความสะดวก และมีชุดทดสอบยืนยันทั้ง 8 เส้นทาง']));
c.push(...qa('รหัสผ่านเก็บอย่างไร', ['เก็บเป็นค่า hash ด้วย bcrypt ผ่าน cast "hashed" ของ Laravel ไม่สามารถถอดกลับเป็นรหัสจริงได้ ตอนล็อกอินระบบนำรหัสที่กรอกไป hash แล้วเปรียบเทียบ']));
c.push(...qa('ป้องกัน SQL Injection และ XSS อย่างไร', ['SQL Injection: Eloquent ใช้ prepared statement ค่าที่ผู้ใช้กรอกจะไม่ถูกนำไปต่อเป็นคำสั่ง SQL โดยตรง', 'XSS: React escape ข้อความก่อนแสดงผลเสมอ ถ้ามีคนพิมพ์ <script> ลงในชื่อสินค้าจะแสดงเป็นตัวอักษรธรรมดา']));
c.push(...qa('CSRF คืออะไร ป้องกันอย่างไร', ['CSRF คือการหลอกให้เบราว์เซอร์ของผู้ใช้ที่ล็อกอินอยู่ส่งคำสั่งไปยังเว็บโดยไม่รู้ตัว Laravel ป้องกันด้วย token ลับที่ต้องแนบมากับทุก request ที่เปลี่ยนข้อมูล Inertia แนบ token ให้อัตโนมัติผ่าน cookie XSRF-TOKEN']));
c.push(h2('ด้านการทดสอบและการนำไปใช้'));
c.push(...qa('ทดสอบระบบอย่างไร', ['มี Feature test 21 ชุด (198 assertions) ครอบคลุมการล็อกอิน สิทธิ์ การปรับสต็อก การห้ามติดลบ การอัปโหลดรูป cascade, CSV, QR และรีวิวเว็บไซต์ ทดสอบบนฐานข้อมูลในหน่วยความจำจึงไม่กระทบข้อมูลจริง และตรวจ TypeScript ทุกครั้งที่ build']));
c.push(...qa('รองรับมือถืออย่างไร', ['ใช้ responsive class ของ Tailwind การ์ดเรียง 1/2/4 คอลัมน์ตามขนาดจอ เมนูยุบเป็น hamburger บนจอเล็ก ตารางใช้ overflow-x-auto ให้เลื่อนซ้ายขวาได้ และ Modal ขยายเต็มความกว้างบนมือถือ']));
c.push(...qa('ถ้าจะนำไปใช้จริงต้องทำอะไรเพิ่ม', ['เปลี่ยนรหัสผ่านบัญชีตัวอย่าง นำ Docker ไปรันบน server ที่มีโดเมนและ HTTPS ถาวร (ระบบมี Nginx + PHP-FPM และ APP_ENV=production อยู่แล้ว) พิจารณาย้ายไป MySQL ถ้าผู้ใช้เยอะ และตั้งเวลาสำรองข้อมูลอัตโนมัติด้วย backup-db / backup-uploads']));

// 12 Limitations
c.push(pageBreak(), h1('13. ข้อจำกัดและแนวทางพัฒนาต่อ'));
c.push(h3('ข้อจำกัดปัจจุบัน'));
[
    'ยังไม่มีหน้าจัดการผู้ใช้ (เพิ่ม/แก้ไขผู้ใช้ต้องทำผ่าน Seeder หรือ tinker)',
    'ยังไม่มีระบบลืมรหัสผ่านหรือรีเซ็ตรหัสผ่านทางอีเมล',
    'เมื่อลบสินค้า ประวัติของสินค้านั้นจะหายตาม (ตามข้อกำหนด cascade)',
    'SQLite รองรับการเขียนพร้อมกันได้จำกัด',
    'ลิงก์ Cloudflare Tunnel แบบ Quick เป็นลิงก์ชั่วคราว ไม่เหมาะกับการใช้งานจริง และ QR ที่พิมพ์ตอนใช้ลิงก์นี้จะใช้ไม่ได้เมื่อลิงก์เปลี่ยน',
    'ยังไม่มีการสำรองข้อมูลอัตโนมัติตามเวลา (ต้องสั่ง backup-db / backup-uploads เอง)',
    'Docker ยังไม่ได้ทดสอบบนเครื่อง Windows จริง (ทดสอบบน Linux และจำลองไฟล์แบบ Windows แล้ว)',
].forEach((t) => c.push(bullet(t)));
c.push(h3('แนวทางพัฒนาต่อ'));
[
    'หน้าจัดการผู้ใช้และสิทธิ์สำหรับ Admin',
    'Soft delete สินค้า (ลบแบบซ่อน) เพื่อเก็บประวัติไว้ครบ',
    'แจ้งเตือนสินค้าใกล้หมดทางอีเมลหรือ LINE',
    'โดเมนถาวร + HTTPS เพื่อให้ฉลาก QR ใช้ได้ตลอด',
    'สแกนบาร์โค้ดของผู้ผลิตด้วยกล้องในหน้าเว็บเพื่อรับเข้า/เบิกออกได้เร็วขึ้น',
    'ตั้งเวลาสำรองข้อมูลอัตโนมัติ (cron) และเก็บไฟล์สำรองไว้นอกเครื่อง',
    'กราฟสรุปการเคลื่อนไหวสต็อกรายวัน/รายเดือน',
    'Export ประวัติเป็น CSV/Excel และนำเข้าสินค้าจากไฟล์ (Import)',
    'ระบบหลายคลังสินค้า (Multi-warehouse)',
].forEach((t) => c.push(bullet(t)));

// ---------- document ----------
const doc = new Document({
    creator: 'PinkStock',
    title: 'เอกสารประกอบระบบจัดการสต็อกสินค้า PinkStock',
    styles: {
        default: { document: { run: { font: FONT, size: 22 }, paragraph: { spacing: { line: 300 } } } },
        paragraphStyles: [
            { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
                run: { font: FONT, size: 34, bold: true, color: PINK },
                paragraph: { spacing: { before: 240, after: 160 }, keepNext: true, outlineLevel: 0,
                    border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: PINK_BORDER, space: 4 } } } },
            { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
                run: { font: FONT, size: 28, bold: true, color: '9D174D' },
                paragraph: { spacing: { before: 240, after: 120 }, keepNext: true, outlineLevel: 1 } },
            { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true,
                run: { font: FONT, size: 24, bold: true, color: '374151' },
                paragraph: { spacing: { before: 180, after: 80 }, keepNext: true, outlineLevel: 2 } },
        ],
    },
    numbering: {
        config: [
            { reference: 'bullets', levels: [
                { level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } },
                { level: 1, format: LevelFormat.BULLET, text: '◦', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1080, hanging: 270 } } } },
            ] },
            ...['steps', 'flow', 'layers', 'dsteps', 'move'].map((ref) => ({ reference: ref, levels: [
                { level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 360 } } } },
            ] })),
        ],
    },
    sections: [{
        properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } }, titlePage: true },
        headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'PinkStock · เอกสารประกอบระบบจัดการสต็อกสินค้า', size: 16, color: '9CA3AF' })] })] }) },
        footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'หน้า ', size: 18, color: '9CA3AF' }), new TextRun({ children: [PageNumber.CURRENT], size: 18, color: '9CA3AF' })] })] }) },
        children: c,
    }],
});

Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(OUT, buf); console.log('written', OUT); });
