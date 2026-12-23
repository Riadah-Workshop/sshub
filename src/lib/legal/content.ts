import type { Locale } from "@/lib/i18n/config";

// Privacy policy and terms of use.
// DRAFT wording written from what the platform actually does (see the code); a lawyer must review it.
// Arabic and English only: Turkish and German visitors get the English text until it is translated.

export type LegalDoc = { updated: string; intro: string; sections: { title: string; body: string[] }[] };
type Kind = "privacy" | "terms";

const UPDATED = "2026-12-23";

const en: Record<Kind, LegalDoc> = {
  privacy: {
    updated: UPDATED,
    intro:
      "SShub (the Syrian Development and Investment Community) introduces investors to project owners inside Syria. This policy explains what we collect in the website and the mobile app, why, and what you can do about it.",
    sections: [
      {
        title: "What we collect",
        body: [
          "Account details you give us: email address, username, phone number, country, city, language and a password (stored only as a one-way hash).",
          "Profile details by account type: an investor's preferred sectors, regions and budget range; a project owner's field and skills; a consultant's or lawyer's specialty and bar details.",
          "What you publish or send: projects and their figures, questions and answers, interest amounts, introduction requests, saved projects, reports you file and the people you block.",
          "Project advisor: your answers to the advisor's questions, the reports written for you and your follow-up questions.",
          "Technical records: log-in sessions, the agreements you accepted and when, and a log of important actions. Your IP address is used briefly to limit repeated log-in attempts and is not stored with your account.",
          "In the app, Face ID or fingerprint data never leaves your phone. The app stores only a log-in token in the phone's secure storage.",
        ],
      },
      {
        title: "What we do not collect",
        body: ["We do not use advertising, tracking or analytics tools, we do not read your contacts, photos or location, and we do not sell personal data."],
      },
      {
        title: "How we use it",
        body: [
          "To run your account, show projects to investors, match investors with projects, pass on introduction requests, review projects and professional accounts, send account emails (confirm your email, reset your password) and keep the platform safe.",
          "The platform only introduces people. It does not receive, hold or transfer money.",
        ],
      },
      {
        title: "Who can see it",
        body: [
          "Published projects, questions and answers are public, with your username and country. Your email and phone number are not shown publicly.",
          "Administrators see what they need to review projects, accounts and reports.",
          "An advisor report is private to the project owner, who chooses the investors or the lawyer it is shared with.",
        ],
      },
      {
        title: "Service providers and AI",
        body: [
          "Hosting: the platform and its database run on a server we rent from a hosting provider.",
          "Email: account emails are sent through an email delivery provider, which receives your email address and the message.",
          "AI: the project advisor is written by Claude, an AI service from Anthropic. Only when you agree in the advisor, we send your project details and your answers to it. We do not send your name, email or phone number, so avoid typing them into the answers.",
          "We may disclose data when the law requires it.",
        ],
      },
      {
        title: "How long we keep it",
        body: [
          "We keep your data while your account exists. Deleting your account removes your profile, projects, questions, interest, introduction requests, saved projects, advisor answers and reports. A log entry that an account was deleted stays, without your personal details.",
        ],
      },
      {
        title: "Your choices",
        body: [
          "You can edit your profile, change your email and password, log out of other devices, download a copy of your data and delete your account from the Account page in the app or on the website.",
          "You can also ask us by email to correct, export or delete your data, or to withdraw your agreement to AI processing.",
        ],
      },
      { title: "Age", body: ["The platform is for people aged 18 or over."] },
      { title: "Changes", body: ["If this policy changes we update the date above, and we tell you in the app or by email when the change is important."] },
    ],
  },
  terms: {
    updated: UPDATED,
    intro: "These terms apply when you use the SShub website or mobile app. By creating an account you accept them.",
    sections: [
      {
        title: "What the platform is",
        body: [
          "SShub introduces investors to owners of projects inside Syria and offers tools that help them prepare. It is not a bank, a broker, an investment fund or a crowdfunding service.",
          "The platform never receives, holds or transfers money, and no payment is made inside the app. Any agreement is made directly between the parties, outside the platform, and is their responsibility.",
        ],
      },
      {
        title: "No advice and no guarantee",
        body: [
          "Nothing on the platform is financial, legal or tax advice. Reviewing or publishing a project does not mean we guarantee it or its figures.",
          "Investing can lose all of the capital. Check every project yourself and consult an accountant and a lawyer before any decision or signature.",
        ],
      },
      {
        title: "Your account",
        body: [
          "You must be 18 or over, give true details and keep your password private. One person, one account.",
          "Consultant and lawyer accounts work after an administrator approves them. Contacting a project owner needs identity verification.",
        ],
      },
      {
        title: "What you publish",
        body: [
          "You are responsible for your projects, figures, questions and answers, and you confirm you have the right to publish them. You let us show them on the platform.",
          "Not allowed: false or misleading information, fraud, requests to send money, offensive or hateful content, harassment, advertising unrelated to the project, and anything illegal. There is no tolerance for such content or for abusive users.",
          "Anyone signed in can report a project or a question and block its author. Administrators review reports within 24 hours and may remove content or suspend the account.",
        ],
      },
      {
        title: "Your commitments",
        body: [
          "You confirm you are not on a sanctions list and that your funds come from a lawful source, and you follow the laws that apply to you, including the rules on moving money to and from Syria.",
          "You tell the platform when you contract with someone you met through it.",
        ],
      },
      {
        title: "Project advisor",
        body: [
          "The advisor's report is written by AI from the figures you enter. It is a guide, not a certified valuation, and the draft agreement must be reviewed by a lawyer before anyone signs it.",
        ],
      },
      {
        title: "Ending and liability",
        body: [
          "You can delete your account at any time. We may suspend or close an account that breaks these terms.",
          "The platform is provided as it is. To the extent the law allows, we are not responsible for losses from deals between users or from relying on content published by users.",
        ],
      },
      { title: "Changes", body: ["We may update these terms. We change the date above and tell you when the change is important. Using the platform after that means you accept the new terms."] },
    ],
  },
};

const ar: Record<Kind, LegalDoc> = {
  privacy: {
    updated: UPDATED,
    intro: "SShub (مجتمع التنمية والاستثمار السوري) منصة تعرّف المستثمرين بأصحاب المشاريع داخل سوريا. توضح هذه السياسة ما نجمعه في الموقع وتطبيق الجوال، ولماذا، وما الذي تستطيع فعله حياله.",
    sections: [
      {
        title: "ما الذي نجمعه",
        body: [
          "بيانات الحساب التي تدخلها: البريد الإلكتروني، اسم المستخدم، رقم الهاتف، البلد، المدينة، اللغة، وكلمة المرور (تُحفظ مشفّرة باتجاه واحد فقط).",
          "بيانات الملف حسب نوع الحساب: القطاعات والمحافظات ونطاق الميزانية للمستثمر، المجال والمهارات لصاحب المشروع، والاختصاص وبيانات النقابة للمستشار أو المحامي.",
          "ما تنشره أو ترسله: المشاريع وأرقامها، الأسئلة والأجوبة، مبالغ الاهتمام، طلبات التعريف، المشاريع المحفوظة، البلاغات التي تقدمها ومن تحظرهم.",
          "مستشار المشروع: إجاباتك عن أسئلة المستشار، والتقارير المكتوبة لك، وأسئلتك اللاحقة.",
          "سجلات تقنية: جلسات الدخول، الإقرارات التي وافقت عليها وتاريخها، وسجل بالإجراءات المهمة. يُستخدم عنوان IP لوقت قصير للحد من محاولات الدخول المتكررة ولا يُحفظ مع حسابك.",
          "في التطبيق، بيانات Face ID أو البصمة لا تغادر هاتفك. يحفظ التطبيق رمز الدخول فقط في التخزين الآمن للهاتف.",
        ],
      },
      { title: "ما لا نجمعه", body: ["لا نستخدم أدوات إعلانات أو تتبع أو تحليلات، ولا نقرأ جهات اتصالك أو صورك أو موقعك، ولا نبيع البيانات الشخصية."] },
      {
        title: "كيف نستخدمها",
        body: [
          "لتشغيل حسابك، وعرض المشاريع على المستثمرين، ومطابقة المستثمرين بالمشاريع، وإيصال طلبات التعريف، ومراجعة المشاريع والحسابات المهنية، وإرسال رسائل الحساب (تأكيد البريد، استعادة كلمة المرور)، وحماية المنصة.",
          "المنصة تعرّف الأطراف ببعضهم فقط. لا تستلم أموالاً ولا تحتفظ بها ولا تحوّلها.",
        ],
      },
      {
        title: "من يطّلع عليها",
        body: [
          "المشاريع المنشورة والأسئلة والأجوبة علنية، مع اسم المستخدم والبلد. بريدك ورقم هاتفك لا يظهران للعموم.",
          "يطّلع المسؤولون على ما يلزم لمراجعة المشاريع والحسابات والبلاغات.",
          "تقرير المستشار خاص بصاحب المشروع، وهو من يختار المستثمرين أو المحامي الذين يشاركه معهم.",
        ],
      },
      {
        title: "مزودو الخدمة والذكاء الاصطناعي",
        body: [
          "الاستضافة: تعمل المنصة وقاعدة بياناتها على خادم نستأجره من مزود استضافة.",
          "البريد: تُرسل رسائل الحساب عبر مزود خدمة بريد يستلم عنوان بريدك ونص الرسالة.",
          "الذكاء الاصطناعي: يكتب مستشار المشروع Claude، وهو خدمة ذكاء اصطناعي من شركة Anthropic. بعد موافقتك داخل المستشار فقط، نرسل إليه بيانات مشروعك وإجاباتك. لا نرسل اسمك ولا بريدك ولا هاتفك، فتجنّب كتابتها في الإجابات.",
          "قد نفصح عن بيانات إذا ألزمنا القانون بذلك.",
        ],
      },
      {
        title: "مدة الاحتفاظ",
        body: ["نحتفظ ببياناتك ما دام حسابك قائماً. حذف الحساب يزيل ملفك ومشاريعك وأسئلتك واهتمامك وطلبات التعريف والمشاريع المحفوظة وإجابات المستشار وتقاريره. يبقى قيد في السجل بأن حساباً حُذف، دون بياناتك الشخصية."],
      },
      {
        title: "خياراتك",
        body: [
          "تستطيع من صفحة الحساب في التطبيق أو الموقع تعديل ملفك، وتغيير بريدك وكلمة المرور، وتسجيل الخروج من الأجهزة الأخرى، وتنزيل نسخة من بياناتك، وحذف حسابك.",
          "ويمكنك أن تطلب منا بالبريد تصحيح بياناتك أو تصديرها أو حذفها، أو سحب موافقتك على المعالجة بالذكاء الاصطناعي.",
        ],
      },
      { title: "العمر", body: ["المنصة لمن أتمّ 18 عاماً."] },
      { title: "التعديلات", body: ["إذا تغيّرت هذه السياسة نحدّث التاريخ أعلاه، ونخبرك داخل التطبيق أو بالبريد إذا كان التغيير مهماً."] },
    ],
  },
  terms: {
    updated: UPDATED,
    intro: "تسري هذه الشروط عند استخدامك موقع SShub أو تطبيقه. بإنشاء حساب أنت توافق عليها.",
    sections: [
      {
        title: "ما هي المنصة",
        body: [
          "SShub تعرّف المستثمرين بأصحاب المشاريع داخل سوريا وتقدّم أدوات تساعدهم على الاستعداد. ليست مصرفاً ولا وسيطاً مالياً ولا صندوق استثمار ولا خدمة تمويل جماعي.",
          "المنصة لا تستلم أموالاً ولا تحتفظ بها ولا تحوّلها، ولا يجري أي دفع داخل التطبيق. أي اتفاق يتم مباشرة بين الأطراف خارج المنصة وعلى مسؤوليتهم.",
        ],
      },
      {
        title: "لا استشارة ولا ضمان",
        body: [
          "لا يُعد أي شيء في المنصة استشارة مالية أو قانونية أو ضريبية. مراجعة المشروع أو نشره لا تعني أننا نضمنه أو نضمن أرقامه.",
          "الاستثمار قد يخسر رأس المال كله. تحقق من كل مشروع بنفسك واستشر محاسباً ومحامياً قبل أي قرار أو توقيع.",
        ],
      },
      {
        title: "حسابك",
        body: [
          "يجب أن تكون قد أتممت 18 عاماً، وأن تدخل بيانات صحيحة، وأن تحافظ على سرية كلمة المرور. لكل شخص حساب واحد.",
          "حسابات المستشارين والمحامين تعمل بعد موافقة المسؤول. التواصل مع صاحب مشروع يتطلب توثيق الهوية.",
        ],
      },
      {
        title: "ما تنشره",
        body: [
          "أنت مسؤول عن مشاريعك وأرقامك وأسئلتك وأجوبتك، وتؤكد أن لك حق نشرها، وتسمح لنا بعرضها في المنصة.",
          "غير مسموح: المعلومات الكاذبة أو المضللة، الاحتيال، طلب إرسال الأموال، المحتوى المسيء أو المحرّض على الكراهية، المضايقة، الإعلانات التي لا علاقة لها بالمشروع، وكل ما يخالف القانون. لا تسامح مع هذا المحتوى ولا مع المستخدمين المسيئين.",
          "يستطيع كل من سجّل دخوله التبليغ عن مشروع أو سؤال وحظر صاحبه. يراجع المسؤولون البلاغات خلال 24 ساعة، ولهم إزالة المحتوى أو تعليق الحساب.",
        ],
      },
      {
        title: "التزاماتك",
        body: [
          "تؤكد أنك غير مدرج على أي قائمة عقوبات وأن أموالك من مصدر مشروع، وتلتزم بالقوانين السارية عليك، ومنها قواعد تحويل الأموال من سوريا وإليها.",
          "تخبر المنصة عند تعاقدك مع من تعرّفت عليه عبرها.",
        ],
      },
      { title: "مستشار المشروع", body: ["تقرير المستشار يكتبه ذكاء اصطناعي اعتماداً على الأرقام التي تدخلها. هو دليل استرشادي وليس تقييماً معتمداً، ومسودة الاتفاقية يجب أن يراجعها محامٍ قبل أي توقيع."] },
      {
        title: "الإنهاء والمسؤولية",
        body: [
          "تستطيع حذف حسابك في أي وقت. ولنا تعليق أو إغلاق أي حساب يخالف هذه الشروط.",
          "تُقدَّم المنصة كما هي. في حدود ما يسمح به القانون، لا نتحمل مسؤولية الخسائر الناتجة عن صفقات بين المستخدمين أو عن الاعتماد على محتوى نشره المستخدمون.",
        ],
      },
      { title: "التعديلات", body: ["قد نحدّث هذه الشروط. نغيّر التاريخ أعلاه ونخبرك إذا كان التغيير مهماً. استمرارك في استخدام المنصة بعد ذلك يعني قبولك للشروط الجديدة."] },
    ],
  },
};

export function legalDoc(kind: Kind, lang: Locale): { doc: LegalDoc; lang: "ar" | "en" } {
  return lang === "ar" ? { doc: ar[kind], lang: "ar" } : { doc: en[kind], lang: "en" };
}
