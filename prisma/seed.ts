// Demo data for local development. Do not run against production.
// Usage: npx prisma db seed
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/auth/password";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
const PASSWORD = process.env.SEED_PASSWORD ?? "sshub-demo-2026";

async function user(email: string, username: string, role: "ADMIN" | "INVESTOR" | "OWNER", extra: object = {}) {
  return db.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      username,
      role,
      phone: "+963 900 000 000",
      passwordHash: await hashPassword(PASSWORD),
      country: role === "INVESTOR" ? "Germany" : "Syria",
      city: role === "INVESTOR" ? "Berlin" : "Hama",
      verificationLevel: role === "OWNER" ? 2 : 1,
      emailVerifiedAt: new Date(),
      consents: { create: [{ kind: "TERMS" }, { kind: "PRIVACY" }, { kind: "SANCTIONS_AND_FUNDS" }, { kind: "NON_CIRCUMVENTION" }] },
      ...extra,
    },
  });
}

async function main() {
  await db.siteSettings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });

  const admin = await user("admin@sshub.local", "admin", "ADMIN");
  const owner = await user("owner@sshub.local", "demo_owner", "OWNER", {
    ownerProfile: {
      create: { stage: "EXISTING", legalForm: "company", field: "صناعات غذائية", experienceYears: "gt5", governorate: "hama", hasLicense: true },
    },
  });
  const investor = await user("investor@sshub.local", "demo_investor", "INVESTOR", {
    investorProfile: {
      create: {
        investorType: "individual",
        budgetMin: 10000,
        budgetMax: 50000,
        experience: "few",
        sectors: ["food", "industry", "agriculture"],
        governorates: [],
        stages: ["EXISTING", "EARLY"],
        partnerTypes: ["FUNDING_PARTNER", "CAPITAL_ONLY"],
        horizon: "mid",
        riskTolerance: "medium",
        fundsSource: "salary",
      },
    },
  });

  if ((await db.project.count()) > 0) {
    console.log("Projects already seeded.");
    return;
  }

  const now = new Date();
  const demo = [
    {
      title: "معمل ألبان وأجبان",
      summary: "معمل عامل يطلب تمويل خط تعبئة جديد لتلبية طلب موزعين في ثلاث محافظات.",
      sector: "food", governorate: "hama", stage: "EXISTING", capitalRequired: 85000, partnerType: "FUNDING_PARTNER", dealForm: "MUSHARAKA",
      badges: ["FIELD_VISIT", "LEAD_INVESTOR"], pledged: 51000,
      milestones: [
        { title: "خط التعبئة", amount: 40000, condition: "بعد توقيع العقد" },
        { title: "برّاد تخزين", amount: 25000, condition: "بعد تركيب الخط وتقرير الزيارة" },
        { title: "سيارة توزيع", amount: 20000, condition: "بعد أول تقرير فصلي" },
      ],
    },
    {
      title: "ورشة ألبسة أطفال",
      summary: "ورشة متوقفة جزئياً بآلات جاهزة، تحتاج سيولة تشغيل وإدارة مبيعات.",
      sector: "textile", governorate: "aleppo", stage: "STRUGGLING", capitalRequired: 40000, partnerType: "FUNDING_PARTNER", dealForm: "PROFIT_SHARE",
      badges: ["DEBTS_DISCLOSED"], pledged: 9000, debtsDisclosure: "دين مورّد قماش بقيمة 6,000 $ بجدول سداد شهري.",
    },
    {
      title: "تطبيق يربط المزارع بالتاجر",
      summary: "فكرة بختم زمني، يبحث صاحبها عن شريك تقني ورأس مال أولي.",
      sector: "technology", governorate: "damascus", stage: "IDEA", capitalRequired: 25000, partnerType: "EFFORT_PARTNER", dealForm: "EQUITY",
      badges: ["FROM_INCUBATOR"], pledged: 4000,
    },
    {
      title: "مزرعة فستق حلبي",
      summary: "أرض مملوكة ودراسة جدوى جاهزة، المطلوب تمويل الغراس وشبكة الري.",
      sector: "agriculture", governorate: "idlib", stage: "FEASIBILITY", capitalRequired: 120000, partnerType: "CAPITAL_ONLY", dealForm: "MUSHARAKA",
      badges: ["FEASIBILITY_APPROVED"], pledged: 30000,
    },
    {
      title: "معمل صابون غار",
      summary: "منتج تقليدي قائم يطلب شريكاً خبيراً في التصدير والتعبئة.",
      sector: "industry", governorate: "aleppo", stage: "EXISTING", capitalRequired: 60000, partnerType: "EXPERTISE_PARTNER", dealForm: "PROFIT_SHARE",
      badges: ["REVENUE_VERIFIED", "FIELD_VISIT"], pledged: 42000,
    },
    {
      title: "مركز ألواح شمسية",
      summary: "فريق فنيين جاهز ومقر مستأجر، ينقصه مخزون أولي من المعدات.",
      sector: "energy", governorate: "homs", stage: "EARLY", capitalRequired: 35000, partnerType: "CAPITAL_ONLY", dealForm: "MUDARABA",
      badges: ["FROM_ACCELERATOR"], pledged: 12000,
    },
  ] as const;

  for (const d of demo) {
    const p = await db.project.create({
      data: {
        ownerId: owner.id,
        title: d.title,
        summary: d.summary,
        description: `${d.summary}\n\n[بيانات تجريبية للعرض]`,
        sector: d.sector,
        governorate: d.governorate,
        stage: d.stage,
        status: "PUBLISHED",
        capitalRequired: d.capitalRequired,
        partnerType: d.partnerType,
        dealForm: d.dealForm,
        offerText: "[النسبة] من صافي الأرباح لمدة [المدة]، مع تقرير فصلي إلزامي.",
        exitPlan: "يعيد المالك شراء الحصة بعد [المدة] بتقييم مدقق.",
        risksText: "تقلّب سعر الصرف وكلفة الطاقة.",
        debtsDisclosure: "debtsDisclosure" in d ? d.debtsDisclosure : null,
        licensed: d.stage === "EXISTING",
        publishedAt: now,
        badges: { create: d.badges.map((kind) => ({ kind })) },
        milestones: "milestones" in d ? { create: d.milestones.map((m, i) => ({ ...m, order: i + 1 })) } : undefined,
      },
    });
    // One aggregated demo interest per project so the progress bars have data.
    await db.interest.create({ data: { projectId: p.id, investorId: admin.id, amount: d.pledged } });
    if (d.title === "معمل ألبان وأجبان") {
      await db.question.create({
        data: {
          projectId: p.id,
          askerId: investor.id,
          body: "هل يملك المعمل مولّدة تكفي خط التعبئة الجديد؟",
          answer: "نعم، مولّدة تغطي الخطين معاً، وكلفة الوقود محسوبة في دراسة الجدوى.",
          answeredAt: now,
        },
      });
    }
  }

  // One project waiting for review, so the admin queue isn't empty.
  await db.project.create({
    data: {
      ownerId: owner.id,
      title: "مطبعة تغليف كرتون",
      summary: "مطبعة متوقفة تحتاج تمويل حبر وقطع غيار لتعود للعمل.",
      description: "[بيانات تجريبية للعرض]",
      sector: "industry",
      governorate: "aleppo",
      stage: "STRUGGLING",
      status: "PENDING_REVIEW",
      capitalRequired: 70000,
      partnerType: "FUNDING_PARTNER",
      dealForm: "PROFIT_SHARE",
      offerText: "[النسبة] من الأرباح.",
      risksText: "ديون سابقة ومنافسة المستورد.",
      debtsDisclosure: "دين للمورّد بقيمة 12,000 $.",
      badges: { create: [{ kind: "DEBTS_DISCLOSED" }] },
    },
  });

  console.log(`Seeded. Demo accounts (password: ${PASSWORD}): admin@sshub.local, owner@sshub.local, investor@sshub.local`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
