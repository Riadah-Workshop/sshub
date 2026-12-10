# SShub

**منصة تجمع الطموح بالفرص.** منصة تربط المستثمرين السوريين في الداخل والخارج بأصحاب المشاريع والأفكار والخبرات داخل سوريا.
المنصة وسيط تعريف: لا تستلم أموالاً ولا تحوّلها. الاتفاق والتحويل بين الطرفين عبر المصارف المرخّصة.

A platform connecting Syrian investors at home and abroad with projects, ideas and expertise inside Syria.
It introduces parties to each other and never holds funds.

## ما يعمل في هذا الإصدار

- **الحسابات:** مستثمر، صاحب مشروع أو فكرة، شريك جهد أو يد عاملة، مستشار، محامٍ، ومسؤول. تسجيل من أربع خطوات باستبيان لكل نوع، وموافقات تُحفظ مع رقم إصدارها.
- **الحسابات المهنية** (المستشار والمحامي) تبقى بانتظار اعتماد المسؤول.
- **سوق المشاريع:** فلترة حسب المرحلة والمحافظة ونوع الشريك ورأس المال، ونسبة مطابقة لملف المستثمر مع ترتيب حسبها، وحفظ المشاريع.
- **صفحة المشروع:** مراحل صرف التمويل، المخاطر والديون المُفصح عنها، شارات التحقق، أسئلة وأجوبة علنية، إبداء اهتمام غير ملزم، وطلب تعارف (يتطلب توثيق المستوى الأول).
- **صاحب المشروع:** إنشاء مشروع يُرسل للمراجعة، مع التحقق من أن مجموع المراحل يساوي رأس المال، وإلزام المشروع المتعثر بالإفصاح عن ديونه. يرد على الأسئلة من لوحته.
- **المسؤول:** قبول المشاريع أو إعادتها أو رفضها مع ملاحظة، اعتماد الحسابات المهنية، إعدادات الواجهة، وسجل تدقيق لكل إجراء.
- **أربع لغات:** العربية (افتراضية، من اليمين لليسار)، الإنجليزية، التركية، الألمانية.
- **شريط العلم:** علم الجمهورية العربية السورية شريطاً متموجاً خلف تذييل كل الصفحات، يُوقف من «إعدادات الواجهة» في لوحة المسؤول.

## لم يُبنَ بعد

- رفع وثائق التوثيق إلى تخزين ملفات، ومراجعتها (الجداول موجودة: `VerificationDocument`).
- غرفة البيانات واتفاقية السرية الإلكترونية، والرسائل الخاصة.
- دليل الحسابات والجولات التعريفية (المفاتيح موجودة في الإعدادات).
- طلبات الخدمة: الاستشارات والمسرعة والحاضنة والخدمات القانونية (الجدول موجود: `ServiceRequest`).
- الإشعارات بالبريد، واستعادة كلمة المرور.
- صفحات شروط الاستخدام وسياسة الخصوصية وإقرار المخاطر، بعد اعتماد النصوص القانونية.
- مراجعة الترجمة التركية والألمانية من متحدث أصلي.

## Tech stack

Next.js 16 (App Router, Cache Components, Server Actions) · TypeScript · Tailwind CSS 4 · PostgreSQL · Prisma 7 · Zod.
Authentication is built in: scrypt password hashes and database sessions in an httpOnly cookie.

## Run locally

Requires Node.js 20.9+ and PostgreSQL 14+.

```bash
npm install
cp .env.example .env        # set DATABASE_URL and SESSION_SECRET (openssl rand -hex 32)
npm run db:migrate          # create the tables
npm run db:seed             # optional demo data
npm run dev                 # http://localhost:3000
```

The seed creates three demo accounts, all with the password `sshub-demo-2026` (override with `SEED_PASSWORD`):
`admin@sshub.local`, `owner@sshub.local`, `investor@sshub.local`. Never seed a production database.

## Deploy

1. Create a PostgreSQL database and set `DATABASE_URL` and `SESSION_SECRET` in the host's environment.
2. Build with `npm run build` and run migrations with `npm run db:deploy`.
3. Start with `npm start` (or deploy to Vercel, which runs the build for you).
4. Log in as an admin. To create the first admin on an empty database, register normally, then set that user's `role` to `ADMIN` in the database.

## Project layout

```
prisma/schema.prisma        data model (accounts, projects, interest, Q&A, settings, audit log)
src/app/[lang]/             pages, one tree per language
src/lib/actions/            server actions (auth, projects, admin), each checks the user itself
src/lib/auth/               sessions, password hashing, data access layer
src/lib/i18n/dictionaries/  ar, en, tr, de (identical keys; TypeScript enforces it)
src/components/             UI, including flag-band.tsx and hero-map.tsx
```
