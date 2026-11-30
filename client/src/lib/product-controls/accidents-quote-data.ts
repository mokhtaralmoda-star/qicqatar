import type { AccidentsLocale } from "./accidents";
import {
  ACCIDENTS_PLANS,
  accidentsPlanData,
  formatAccidentsPlanPrice,
  type AccidentsPlan,
  type AccidentsPlanPrice,
} from "./accidents-plans-data";

export type { AccidentsPlan, AccidentsPlanPrice };

const QUOTE_SESSION_NAME = Object.freeze({
  ar: "الحد الأقصى لعدد جلسات العلاج لكل حادث",
  en: "Maximum number of sessions per accident",
});

/**
 * QuoteInclusive receives the raw quote rows, not the plan-page 0227 rewrite.
 * The recovered local plan payload carries the same source special row as
 * `name: ...: N, price: null`; restore the quote raw name/price pair here.
 */
export const ACCIDENTS_QUOTE_PLANS = Object.freeze(
  ACCIDENTS_PLANS.map(plan => ({
    ...plan,
    groups: plan.groups.map(group => ({
      ...group,
      benefits: group.benefits.map(benefit =>
        group.index === 6 && benefit.index === 2
          ? {
              ...benefit,
              names: QUOTE_SESSION_NAME,
              limit: plan.price === 200 ? 5 : plan.price === 400 ? 10 : 15,
              limitText: {
                ar: `حدود التأمين: ر.ق‎ ${plan.price === 200 ? 5 : plan.price === 400 ? 10 : 15}`,
                en: `Insurance Limit: ${plan.price === 200 ? 5 : plan.price === 400 ? 10 : 15}`,
              },
            }
          : benefit
      ),
    })),
  }))
);

export const ACCIDENTS_QUOTE_ASSETS = Object.freeze({
  logo: "/qic-product-assets/53dc6041388d14d1218b.svg",
  infoSprite: "/qic-product-assets/51254fe20f3553f6655d.svg#pab",
  methodSprite: "/qic-product-assets/14ac500dd2ea19605c67.svg",
  payImage: "/qic-product-assets/91a36d41911b7050e39b.svg",
  termsPdf: "/pdf/Personal_Accident_Benefit.pdf",
});

export const ACCIDENTS_QUOTE_COPY = Object.freeze({
  en: Object.freeze({
    productName: "Personal Accident Insurance",
    peopleOne: "1 person",
    peopleMany: (counter: number) => `${counter} people`,
    header: "Your Quote",
    inclusiveCovers: "Inclusive Covers",
    insuredPeople: "Insured People",
    policyHolder: "Policy Holder",
    quoteNumber: "Quote Number",
    insuredPeriod: "Insurance period",
    ownerInfo: "Policyholder Information",
    insuranceLimit: "Insurance Limit:",
    qar: "QAR",
    forPerson: "For 1 person",
    forPeople: (counter: number) => `For ${counter} people`,
    paymentSelect: "Select Payment Method",
    paymentAnnual: "Full Payment",
    bankCard: "Credit card",
    naps: "Qatari debit card",
    yourQuote: "Your Quote",
    total: "Total",
    buyNow: "Buy Now",
    acceptanceBefore: "Please confirm that you agree to our ",
    acceptanceLink: "Terms & Conditions",
    paymentAcceptanceText: "Please confirm that you agree to our ",
    paymentAcceptanceLink: "Payment Terms & Conditions",
    paymentTermsTitle: "Payment Terms & Conditions",
    ssl: "All payments on this page are protected by SSL",
    memberQid: "QID Number",
    memberGender: "Gender",
    memberNationality: "Nationality",
    memberPassport: "Passport Number",
    fullName: "Full Name",
    dob: "Date of Birth",
    qid: "QID Number",
    mobile: "Mobile Number",
    email: "Email Address",
    contactUs: "Need Help? Contact Us",
    helpHeader: "We are here to help!",
    helpWhatsAppTitle: "Contact us via WhatsApp",
    helpWhatsApp: "Open WhatsApp Chat",
    helpPhone: "Or let us call you",
    send: "Send",
    helpReminder:
      "All data we collect is protected and help us improve your user experience",
    localBoundary:
      "Local preview: payment and policy issuance are not connected.",
    noPayment: "No payment or policy issuance occurs in this local preview.",
    localReference: "Local preview reference only; not a quote issued by QIC.",
    localReferenceCopied:
      "Local preview reference copied; not an official QIC quote number.",
    copyUnavailable:
      "Clipboard is unavailable; the local preview reference was not copied.",
    noQuoteCreated: "No quote was created locally; nothing was copied.",
    acceptanceRequired: "Please confirm the terms before continuing.",
    helpBoundary:
      "QIC support is not connected to this local copy; no contact request was sent.",
    whatsappBoundary: "WhatsApp is not opened from this local preview.",
    back: "Back",
    close: "Close",
    copied: "Copied!",
    placeholder: "—",
  }),
  ar: Object.freeze({
    productName: "تأمين الحوادث الشخصية",
    peopleOne: "شخص واحد",
    peopleMany: (counter: number) => `${counter} أشخاص`,
    header: "عرض السعر",
    inclusiveCovers: "التغطيات المشمولة",
    insuredPeople: "لائحة الأشخاص المؤمنين",
    policyHolder: "الشخص المؤمن",
    quoteNumber: "رقم عرض السعر",
    insuredPeriod: "مدة التأمين",
    ownerInfo: "بيانات الشخص المؤمن",
    insuranceLimit: "حدود التأمين:",
    qar: "ر.ق‎",
    forPerson: "لشخص واحد",
    forPeople: (counter: number) => `لعدد ${counter} أشخاص`,
    paymentSelect: "إختر طريقة الدفع",
    paymentAnnual: "دفع كامل",
    bankCard: "بطاقة ائتمان",
    naps: "بطاقة خصم قطرية",
    yourQuote: "عرض السعر",
    total: "المجموع",
    buyNow: "إشتر الآن",
    acceptanceBefore: "يرجى تأكيد موافقتك على ",
    acceptanceLink: " الشروط والأحكام",
    paymentAcceptanceText: "يرجى تأكيد موافقتك على",
    paymentAcceptanceLink: "أحكام وسياسة الدفع الخاصة بنا",
    paymentTermsTitle: "الشروط والأحكام",
    ssl: "جميع المدفوعات على هذه الصفحة محمية بواسطة بروتوكول طبقة المنافذ الآمنة",
    memberQid: "رقم البطاقة القطرية",
    memberGender: "الجنس",
    memberNationality: "الجنسية",
    memberPassport: "رقم جواز السفر",
    fullName: "اسمك الكامل",
    dob: "تاريخ الميلاد",
    qid: "رقم البطاقة القطرية",
    mobile: "رقم الجوال",
    email: "البريد الإلكتروني",
    contactUs: "هل تحتاج مساعدة؟ اتصل بنا",
    helpHeader: "نحن هنا لنساعدك!",
    helpWhatsAppTitle: "اتصل بنا عبر الواتساب",
    helpWhatsApp: "ابدأ محادثة واتساب",
    helpPhone: "أو دعنا نتصل بك",
    send: "أرسل",
    helpReminder: "جميع البيانات التي نجمعها محمية وتستعمل فقط لتحسين تجربتك",
    localBoundary: "معاينة محلية: الدفع وإصدار الوثيقة غير متصلين.",
    noPayment: "لا يتم الدفع أو إصدار الوثيقة في هذه المعاينة المحلية.",
    localReference: "مرجع معاينة محلي فقط؛ ليس رقم عرض صادرًا عن QIC.",
    localReferenceCopied:
      "تم نسخ مرجع المعاينة المحلي؛ ليس رقم عرض QIC رسميًا.",
    copyUnavailable: "الحافظة غير متاحة؛ لم يتم نسخ مرجع المعاينة المحلي.",
    noQuoteCreated: "لم يتم إنشاء عرض سعر محلي؛ لا يوجد ما يمكن نسخه.",
    acceptanceRequired: "يرجى تأكيد الشروط قبل المتابعة.",
    helpBoundary:
      "خدمة المساعدة لدى QIC غير متصلة بهذه النسخة المحلية؛ لم يتم إرسال طلب تواصل.",
    whatsappBoundary: "لا يتم فتح واتساب من هذه المعاينة المحلية.",
    back: "رجوع",
    close: "إغلاق",
    copied: "نسخ!",
    placeholder: "—",
  }),
} as const);

export type AccidentsQuoteCopy = (typeof ACCIDENTS_QUOTE_COPY)[AccidentsLocale];

export const ACCIDENTS_QUOTE_TERMS = Object.freeze({
  en: Object.freeze({
    standard:
      "At your request, you are being re-directed to a third party site - Qatar National Bank Payment Site, wherein you can make your payment from a different bank account. Qatar Insurance Company (QIC) does not guarantee or warrant the accuracy or completeness of the information, materials, services or the reliability of any service, advice, opinion, statement or other information displayed or distributed on the third party site. You shall access this site solely for purposes of payment of your policy premium and you understand and acknowledge that availing of any services offered on the site or any reliance on any opinion, advice, statement, memorandum, or information available on the site shall be at your sole risk. Qatar Insurance Company and its affiliates, subsidiaries, employees, officers, directors and agents, expressly disclaim any liability for any deficiency in the services offered by Qatar National Bank whose site you are about to access. Neither Qatar Insurance Company., nor any of its affiliates nor their directors, officers and employees will be liable to or have any responsibility of any kind for any loss that you incur in the event of any deficiency in the services of Qatar National Bank to whom the site belongs, failure or disruption of the site of Qatar National Bank, or resulting from the act or omission of any other party involved in making this site or the data contained therein available to you, or from any other cause relating to your access to, inability to access, or use of the site or these materials.",
    dibsy:
      "Payment processing services for you as a customer of Qatar Insurance Company Q.S.P.C. (“QIC”) are provided by Paywise QFC Branch’s (“Dibsy”). The information being provided is only for the convenience of the customers and does not amount to an offer, advertisement, invitation or promotion of any product or services of Dibsy or any third parties. QIC does not retain or control or share any information related to your use of the payment processing services provided by Dibsy. QIC shall not be responsible and / or incur any liability and/or guarantee or undertake any liability or responsibility for the payment services provided by Dibsy. We request you to read the terms, conditions and disclaimers of Dibsy’s website before accessing services of Dibsy. QIC and its affiliates, subsidiaries, employees, officers, directors and agents, expressly disclaim any liability for any deficiency in the services offered by Dibsy. Neither QIC nor any of its affiliates nor their directors, officers and employees will be liable to or have any responsibility of any kind for any loss that you incur in the event of any deficiency in the services of Dibsy, failure or disruption of the services provided by Dibsy, or resulting from the act or omission of any other party involved in the payment process.",
  }),
  ar: Object.freeze({
    standard:
      "تتم إعادة توجيهك إلى موقع طرف ثالث بناءً على طلبك (موقع الدفع لبنك قطر الوطني) حيث يمكنك السداد من حساب مصرفي آخر. لا تضمن شركة قطر للتأمين (QIC)  صحة أو اكتمال المعلومات أو المواد أو الخدمات أو البيانات المعروضة أو الموزعة على موقع الطرف الثالث. يُسمح لك بالوصول إلى هذا الموقع لأغراض دفع قسط وثيقتك فقط، وبهذا فإنك تُقر بأن الاستفادة من أي خدمات معروضة على الموقع أو الاعتماد على أي رأي أو نصيحة أو بيان أو مذكرة أو معلومات متاحة على الموقع تكون على مسؤوليتك الخاصة. لا تتحمل شركة قطر للتأمين والشركات التابعة وموظفوها ومسؤولوها ومديروها ووكلاؤها المسؤولية عن أي نقص في الخدمات التي يقدمها بنك قطر الوطني الذي أنت على وشك الوصول إلى موقعه. لا تتحمل شركة قطر للتأمين والشركات التابعة وموظفوها ومسؤولوها ومديروها ووكلاوها أية مسؤولية من أي نوع عن أية خسارة تتكبدها في حالة حدوث أي نقص في خدمات بنك قطر الوطني، أو جراء فشل أو تعطيل موقع بنك قطر الوطني، أو جراء أي فعل أو إغفال من قبل أي طرف آخر معني بجعل هذا الموقع أو البيانات الواردة فيه متاحة لك، أو بأي سبب آخر يتعلق بوصولك للموقع، أو عدم قدرتك على الوصول للموقع، أو استخدامه.",
    dibsy:
      "خدمات معالجة المدفوعات لعملاء شركة قطر للتأمين مقدمة من شركة (Paywise QFC Branch (Dibsy. جميع المعلومات المقدمة هي لتعزيز تجربة العملاء ولا ترقى إلى مستوى عرض ترويجي، أو إعلان، أو دعوة، أو ترويج لأي منتج أو خدمة من Dibsy أو أي طرف ثالث. لا تحتفظ شركة قطر للتأمين، ولا تتحكم، ولا تشارك أية معلومات تتعلق باستخدامك لخدمات معالجة المدفوعات التي تقدمها شركة Dibsy. شركة قطر للتأمين غير مسؤولة ولا ولن تتحمل أي التزام، أو ضمانات، أو مسؤولية عن خدمات الدفع المقدمة من شركة Dibsy. الرجاء قراءة الشروط والأحكام والتنازلات الخاصة بموقع شركة Dibsy قبل الوصول إلى خدماتها. لا تتحمل شركة قطر للتأمين والشركات التابعة وموظفوها ومسؤولوها ومديروها ووكلاؤها أية مسؤولية من أي نوع عن أية خسارة تتكبدها في حالة حدوث أي نقص في خدمات شركة Dibsy، أو جراء فشل أو تعطيل خدمات شركة Dibsy،أو جراء أي فعل أو إغفال من قبل أي طرف آخر معني بعملية الدفع.",
  }),
} as const);

export function accidentsQuoteCopy(
  locale: AccidentsLocale
): AccidentsQuoteCopy {
  return ACCIDENTS_QUOTE_COPY[locale];
}

export function accidentsQuotePlan(price: AccidentsPlanPrice): AccidentsPlan {
  return (
    ACCIDENTS_QUOTE_PLANS.find(plan => plan.price === price) ??
    ACCIDENTS_QUOTE_PLANS.find(plan => plan.price === 700) ??
    accidentsPlanData(700)
  );
}

export function accidentsQuotePrice(price: number): string {
  return formatAccidentsPlanPrice(price);
}

export function accidentsQuoteTerms(
  locale: AccidentsLocale,
  dibsy: boolean
): string {
  return ACCIDENTS_QUOTE_TERMS[locale][dibsy ? "dibsy" : "standard"];
}
