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
- الإشعارات بالبريد عن المشاريع والأسئلة (رسائل الحساب تعمل: تأكيد البريد واستعادة كلمة المرور وتنبيه تغييرها).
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

## Deploy with Coolify

The repo ships a `Dockerfile`. On every start the container applies pending database migrations, then starts the server on port 3000. `GET /api/health` reports whether the app can reach its database.

1. **Database:** in your Coolify project, add a PostgreSQL resource and start it. Copy its **internal** connection URL.
2. **App:** add a new resource from the GitHub repository `Riadah-Workshop/sshub`, branch `main`, build pack **Dockerfile**, exposed port **3000**.
3. **Environment variables:**
   - `DATABASE_URL`: the internal URL from step 1
   - `SESSION_SECRET`: 64 random characters (`openssl rand -hex 32`)
   - `APP_URL`: the site's public address, for example `https://www.ss-hub.tech`. Links in emails use it.
   - `MAIL_PROVIDER` (`resend` or `postmark`), `MAIL_API_KEY` and `MAIL_FROM` (for example `SShub <no-reply@ss-hub.tech>`): sends account emails (confirm email address, reset password, password changed). Verify the sending domain with the provider first (it gives you DNS records: SPF, DKIM). Without these, production logs an error and sends nothing, so nobody can reset a password.
   - `TRUSTED_PROXY_COUNT` (optional, default `1`): how many reverse proxies sit in front of the app. Coolify's Traefik is one, so leave it unset unless you add another proxy in front of Traefik. The sign-in and sign-up rate limits use it to find the visitor's real IP address.
4. **Domain:** set it, for example `https://sshub.com`. Coolify issues the SSL certificate. Log-in cookies are HTTPS-only in production, so use the domain, not the server's IP over plain HTTP.
5. **Deploy.** Every push to `main` can redeploy automatically if you enable it in Coolify.
6. **First admin:** register on the site, then run this in the PostgreSQL resource's terminal in Coolify (replace the email):
   `psql -U postgres -d postgres -c "UPDATE \"User\" SET role='ADMIN', status='ACTIVE' WHERE email='you@example.com';"`
   If your database or user isn't named `postgres`, use the names from the connection URL.

Building needs about 2 GB of free memory. On a small server shared with other apps, add swap before the first build.

Set `SKIP_MIGRATIONS=1` to start without migrating, for example when running more than one copy.

## Other hosts

Any host that runs a Docker image works the same way. Without Docker: `npm ci`, `npm run build`, `npm run db:deploy`, then `npm start`, with `DATABASE_URL` and `SESSION_SECRET` set.

## Project layout

```
prisma/schema.prisma        data model (accounts, projects, interest, Q&A, settings, audit log)
src/app/[lang]/             pages, one tree per language
src/lib/actions/            server actions (auth, projects, admin), each checks the user itself
src/lib/auth/               sessions, password hashing, data access layer
src/lib/i18n/dictionaries/  ar, en, tr, de (identical keys; TypeScript enforces it)
src/components/             UI, including flag-band.tsx and hero-map.tsx
```

## Project advisor

Project owners answer a short questionnaire about their project. The platform computes an indicative valuation and the partner's share in code (`src/lib/advisor/valuation.ts`, unit tested). Claude then writes the report in the owner's language:

- an assessment and a readiness score;
- the valuation explained;
- the recommended partnership (Musharaka, Mudaraba, equity, profit or revenue share, debt to equity) and the partner's share;
- a first feasibility study with scenarios;
- the market and competitors;
- a draft partnership agreement;
- a plan with phases and weeks, and what to do and avoid.

After that:

- Owners follow the plan step by step, mark progress and ask the advisor about any step.
- They can share the report with investors who showed interest in their project.
- They can ask one of the platform's approved lawyers to review the agreement. The lawyer replies with notes, on the website or in the app.
- Reports are private to the owner until shared.

Settings, in Coolify under Environment Variables (runtime only):

- `ANTHROPIC_API_KEY` is required. Without it, the advisor shows as not switched on.
- `ADVISOR_MODEL` is optional; the default is `claude-sonnet-5-5`.
- `ADVISOR_REPORTS_PER_DAY` is optional (default 3 per owner).
- `ADVISOR_QUESTIONS_PER_DAY` is optional (default 30 per owner).

A report takes one to three minutes to write and costs roughly $0.10–0.30 at Sonnet prices. Every report says it is a guide, not a certified valuation or legal advice.

## Mobile app

The iOS and Android app lives in [`mobile/`](mobile/README.md). It is native (React Native with Expo) and uses the mobile API under `src/app/api/v1`:

- Log-in returns a bearer token (90 days). The app sends it as `Authorization: Bearer <token>`. Tokens are stored hashed in the `Session` table, like web sessions.
- The website's server actions and the API share the same rules in `src/lib/services/`, so both behave the same way.
- Log-in is rate limited: 10 attempts per email and 30 per client every 15 minutes.
- Account emails (`src/lib/mail.ts`, `src/lib/account-mail.ts`) use an HTTP email API through `fetch`. In development, with `MAIL_PROVIDER` unset, each email is printed in the server log, links included.
- Emailed links (`AuthToken`) are single use and stored hashed: password reset works for 1 hour, email confirmation for 48 hours. A reset ends every session on every device. Signing in with an unconfirmed address re-sends the confirmation link at most every 3 days.
- Account settings (`/[lang]/account` on the website; `POST /api/v1/me/profile`, `/me/email`, `/me/password`, `/me/sessions`, `/me/delete` and `GET /me/export` for the app; Account tab in the app): edit username, phone, country and city; change email (confirmed from the new address, the old one is told); change password (needs the current one, signs out other devices, sends a notice); sign out of other devices; download my data (JSON); delete account.
- Deleting an account needs the password and a confirmation, and removes the user with everything linked to it: profile, consents, projects (with their milestones, questions and the interest others registered in them), interest, questions, introduction requests, saved projects, sessions. Audit log entries stay without the person. Admin accounts can't delete themselves.
- New passwords (sign-up, reset, change) need 10 to 200 characters and are refused when they are common, one repeated pattern, or contain the username or the email's name part (`src/lib/password-policy.ts`).
- Website log-in has "Keep me logged in" (ticked by default: a 30-day cookie; unticked: the cookie ends with the browser and the session after a day). Password fields on the website and in the app have a Show / Hide button.
- When the server stops accepting the app's saved session (expired, password changed, other devices signed out, account deleted), the app signs out and says why.
- `npm test` runs the unit tests in `tests/` with plain Node (no database).

In Coolify, you can stop app-only changes from rebuilding the website. Under the application's **Watch paths**, add:

```
!mobile/**
```
