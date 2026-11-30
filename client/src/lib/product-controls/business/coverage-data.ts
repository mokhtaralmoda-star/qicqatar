export type BusinessCoverageLocale = "ar" | "en";

export type BusinessCoverageLine = {
  ar: string;
  en: string;
  optional: boolean;
};

export type BusinessCoverageDetails = {
  value:
    | "shops"
    | "restaurants"
    | "offices"
    | "contractors"
    | "schools"
    | "garages"
    | "saloons"
    | "gyms"
    | "clinics";
  title: { ar: string; en: string };
  description: { ar: string; en: string };
  popular: boolean;
  coverages: readonly BusinessCoverageLine[];
  addons: readonly { ar: string; en: string }[];
};

/**
 * Static public-template recovery from OfferBusinessShield's `de` array and
 * the nine observed BasePopup states. The order is source order; there are no
 * prices, quote totals, customer values, or runtime catalog values here.
 */
export const BUSINESS_COVERAGE_DETAILS: readonly BusinessCoverageDetails[] = [
  {
    value: "shops",
    title: { ar: "المتاجر", en: "Shops" },
    description: {
      ar: "نضمن حماية متجرك من مخاطر السرقة والحرائق وغيرها من المخاطر",
      en: "Keep your retail establishment secure. From theft to fire, we've got you covered",
    },
    popular: false,
    coverages: [
      { ar: "تأمين العقار", en: "Property All Risk", optional: false },
      { ar: "توقف الأعمال", en: "Business Interruption", optional: true },
      { ar: "التأمين ضد الغير", en: "Third party liability", optional: false },
      { ar: "تعويضات العمال", en: "Workmen Compensation", optional: false },
      {
        ar: "تغطية الخزينة ونقل الأموال",
        en: "Money in Safe & Transit",
        optional: true,
      },
      { ar: "تغطية خيانة الأمانة", en: "Fidelity Guarantee", optional: true },
      {
        ar: "الحوادث الشخصية الجماعية",
        en: "Group Personal Accident",
        optional: true,
      },
      { ar: "تعطل الآلات", en: "Machinery Breakdown", optional: true },
      {
        ar: "تعطل الآلات الكهربائية",
        en: "Electronic Equipment Breakdown",
        optional: true,
      },
    ],
    addons: [
      { ar: "تغطية الدراجات الهوائية", en: "Pedal Cycle Cover" },
      { ar: "تغطية تدهور المخزون", en: "Deterioration of Stock Cover" },
    ],
  },
  {
    value: "restaurants",
    title: { ar: "المطاعم", en: "Restaurants" },
    description: {
      ar: "نضمن حماية مطعمك ضد المخاطر غير المتوقعة ونساعدك على تحقيق التميز في خدمة عملائك",
      en: "Safeguard your restaurant against unforeseen events, ensuring that you can continue serving your customers",
    },
    popular: true,
    coverages: [
      { ar: "تأمين العقار", en: "Property All Risk", optional: false },
      { ar: "توقف الأعمال", en: "Business Interruption", optional: true },
      { ar: "التأمين ضد الغير", en: "Third party liability", optional: false },
      { ar: "تعويضات العمال", en: "Workmen Compensation", optional: false },
      {
        ar: "تغطية الخزينة ونقل الأموال",
        en: "Money in Safe & Transit",
        optional: true,
      },
      { ar: "تغطية خيانة الأمانة", en: "Fidelity Guarantee", optional: true },
      {
        ar: "الحوادث الشخصية الجماعية",
        en: "Group Personal Accident",
        optional: true,
      },
      { ar: "تعطل الآلات", en: "Machinery Breakdown", optional: true },
      {
        ar: "تعطل الآلات الكهربائية",
        en: "Electronic Equipment Breakdown",
        optional: true,
      },
    ],
    addons: [
      { ar: "المسؤولية عن التسمم الغذائي", en: "Food Poisoning Liability" },
      { ar: "تغطية تدهور المخزون", en: "Deterioration of Stock Cover" },
      { ar: "تغطية المشروبات الروحية", en: "Liquor Liability" },
      { ar: "تغطية أخطار حرائق المطبخ", en: "Hibachi Style Cooking Liability" },
      { ar: "تغطية العروض الترفيهية", en: "Entertainment Liability" },
    ],
  },
  {
    value: "offices",
    title: { ar: "المكاتب", en: "Offices" },
    description: {
      ar: "نضمن الحماية التامة لمكتبكم والسير السلس والفعال لأعمالكم التجارية",
      en: "Our office insurance package offers protection for your professional workspace",
    },
    popular: true,
    coverages: [
      { ar: "تأمين العقار", en: "Property All Risk", optional: false },
      { ar: "توقف الأعمال", en: "Business Interruption", optional: true },
      { ar: "التأمين ضد الغير", en: "Third party liability", optional: false },
      { ar: "تعويضات العمال", en: "Workmen Compensation", optional: false },
      {
        ar: "تغطية الخزينة ونقل الأموال",
        en: "Money in Safe & Transit",
        optional: true,
      },
      { ar: "تغطية خيانة الأمانة", en: "Fidelity Guarantee", optional: true },
      {
        ar: "الحوادث الشخصية الجماعية",
        en: "Group Personal Accident",
        optional: true,
      },
      { ar: "تعطل الآلات", en: "Machinery Breakdown", optional: true },
      {
        ar: "تعطل الآلات الكهربائية",
        en: "Electronic Equipment Breakdown",
        optional: true,
      },
      { ar: "التعويض المهني", en: "Professional Indemnity", optional: true },
    ],
    addons: [
      { ar: "تغطية المعدات المحمولة", en: "Portable Equipment Cover" },
      {
        ar: "تغطية المتعلقات الشخصية للموظفين",
        en: "Employees Personal Effects Cover",
      },
      {
        ar: "تغطية الأدوات قيد الصيانة والتحفظ والمراقبة",
        en: "Items Under Care, Custody & Control & Cover",
      },
    ],
  },
  {
    value: "contractors",
    title: { ar: "المقاولات", en: "Contractors" },
    description: {
      ar: "نضمن أفضل التغطيات للمقاولين مع تأمين متكامل يحميهم ويحمي مشاريعهم",
      en: "Contractors, we've got your back. Our coverage safeguards your business against liabilities in your line of work",
    },
    popular: false,
    coverages: [
      { ar: "تأمين العقار", en: "Property All Risk", optional: false },
      { ar: "توقف الأعمال", en: "Business Interruption", optional: true },
      { ar: "التأمين ضد الغير", en: "Third party liability", optional: false },
      { ar: "تعويضات العمال", en: "Workmen Compensation", optional: false },
      {
        ar: "تغطية الخزينة ونقل الأموال",
        en: "Money in Safe & Transit",
        optional: true,
      },
      { ar: "تغطية خيانة الأمانة", en: "Fidelity Guarantee", optional: true },
      {
        ar: "الحوادث الشخصية الجماعية",
        en: "Group Personal Accident",
        optional: true,
      },
      { ar: "تعطل الآلات", en: "Machinery Breakdown", optional: true },
      {
        ar: "تعطل الآلات الكهربائية",
        en: "Electronic Equipment Breakdown",
        optional: true,
      },
      {
        ar: "تأمين معدات وأدوات المقاولين",
        en: "Contractors Plant & Equipment",
        optional: true,
      },
    ],
    addons: [
      { ar: "تغطية المعدات خارج الحدود", en: "Offshore Equipment Cover" },
      { ar: "تعويضات العمال خارج الحدود", en: "Offshore Workmen Cover" },
      { ar: "تغطية المسؤولية خارج الحدود", en: "Offshore Liability Cover" },
      {
        ar: "تغطية الممتلكات داخل موقع العمل",
        en: "Principals Existing Property Cover",
      },
      { ar: "تغطية المسؤولية عن المعدات", en: "Equipment Liability Cover" },
    ],
  },
  {
    value: "schools",
    title: { ar: "المدارس", en: "Schools" },
    description: {
      ar: "نضمن سلامة واستمرارية مؤسستك التعليمية مع تغطيتنا التأمينية للمدارس",
      en: "Ensure the safety and continuity of your educational institution with our Schools insurance coverage",
    },
    popular: false,
    coverages: [
      { ar: "تأمين العقار", en: "Property All Risk", optional: false },
      { ar: "توقف الأعمال", en: "Business Interruption", optional: true },
      { ar: "التأمين ضد الغير", en: "Third party liability", optional: false },
      { ar: "تعويضات العمال", en: "Workmen Compensation", optional: false },
      {
        ar: "تغطية الخزينة ونقل الأموال",
        en: "Money in Safe & Transit",
        optional: true,
      },
      { ar: "تغطية خيانة الأمانة", en: "Fidelity Guarantee", optional: true },
      {
        ar: "الحوادث الشخصية الجماعية",
        en: "Group Personal Accident",
        optional: true,
      },
      { ar: "تعطل الآلات", en: "Machinery Breakdown", optional: true },
      {
        ar: "تعطل الآلات الكهربائية",
        en: "Electronic Equipment Breakdown",
        optional: true,
      },
      { ar: "التعويض المهني", en: "Professional Indemnity", optional: true },
    ],
    addons: [
      { ar: "تغطية المعدات المحمولة", en: "Portable Equipment Cover" },
      { ar: "تغطية المسؤولية تجاه الطلاب", en: "Students Liability Cover" },
      {
        ar: "تغطية الحوادث الشخصية لرحلات الطلاب",
        en: "Students Trip Personal Accident Cover",
      },
      { ar: "تغطية المسؤولية الإعلامية", en: "Media Liability Cover" },
    ],
  },
  {
    value: "garages",
    title: { ar: "الكراجات", en: "Garages" },
    description: {
      ar: "نضمن راحة بالكم واستعدادكم التام لتقديم الأفضل لكل عميل من عملائكم",
      en: "From auto repair shops to parking, our Garages insurance provides peace of mind for your business",
    },
    popular: false,
    coverages: [
      { ar: "تأمين العقار", en: "Property All Risk", optional: false },
      { ar: "التأمين ضد الغير", en: "Third party liability", optional: false },
      { ar: "تعويضات العمال", en: "Workmen Compensation", optional: false },
    ],
    addons: [
      {
        ar: "تغطية المركبات قيد الصيانة والتحفظ والمراقبة",
        en: "Vehicle Under Care, Custody & Control Cover",
      },
    ],
  },
  {
    value: "saloons",
    title: { ar: "الصالونات", en: "Saloons" },
    description: {
      ar: "نضمن الحماية المثالية لمشروعكم ونساعدكم على العمل بكل ثقة لتحقيق النمو",
      en: "Beauty and wellness businesses also need protection. Our Saloons package ensures safety of your saloon or spa",
    },
    popular: false,
    coverages: [
      { ar: "تأمين العقار", en: "Property All Risk", optional: false },
      { ar: "توقف الأعمال", en: "Business Interruption", optional: true },
      { ar: "التأمين ضد الغير", en: "Third party liability", optional: false },
      { ar: "تعويضات العمال", en: "Workmen Compensation", optional: false },
      {
        ar: "تغطية الخزينة ونقل الأموال",
        en: "Money in Safe & Transit",
        optional: true,
      },
      { ar: "تغطية خيانة الأمانة", en: "Fidelity Guarantee", optional: true },
      {
        ar: "الحوادث الشخصية الجماعية",
        en: "Group Personal Accident",
        optional: true,
      },
    ],
    addons: [],
  },
  {
    value: "gyms",
    title: { ar: "الصالات الرياضية", en: "Gyms" },
    description: {
      ar: "نضمن حماية صالتك الرياضية ونساعدك على جعل صحة الناس أفضل",
      en: "Our insurance coverage ensures your gym is protected so you can help others stay fit",
    },
    popular: false,
    coverages: [
      { ar: "تأمين العقار", en: "Property All Risk", optional: false },
      { ar: "توقف الأعمال", en: "Business Interruption", optional: true },
      { ar: "التأمين ضد الغير", en: "Third party liability", optional: false },
      { ar: "تعويضات العمال", en: "Workmen Compensation", optional: false },
      {
        ar: "تغطية الخزينة ونقل الأموال",
        en: "Money in Safe & Transit",
        optional: true,
      },
      { ar: "تغطية خيانة الأمانة", en: "Fidelity Guarantee", optional: true },
      {
        ar: "الحوادث الشخصية الجماعية",
        en: "Group Personal Accident",
        optional: true,
      },
    ],
    addons: [],
  },
  {
    value: "clinics",
    title: { ar: "العيادات", en: "Clinics" },
    description: {
      ar: "نضمن لك كافة الظروف لتوفير رعاية صحية مثالية مع تغطيات تأمينية متكاملة",
      en: "Medical practices deserve comprehensive insurance. Our Clinics package ensures you can focus on healing",
    },
    popular: false,
    coverages: [
      { ar: "تأمين العقار", en: "Property All Risk", optional: false },
      { ar: "توقف الأعمال", en: "Business Interruption", optional: true },
      { ar: "التأمين ضد الغير", en: "Third party liability", optional: false },
      { ar: "تعويضات العمال", en: "Workmen Compensation", optional: false },
      {
        ar: "تغطية الخزينة ونقل الأموال",
        en: "Money in Safe & Transit",
        optional: true,
      },
      { ar: "تغطية خيانة الأمانة", en: "Fidelity Guarantee", optional: true },
      {
        ar: "الحوادث الشخصية الجماعية",
        en: "Group Personal Accident",
        optional: true,
      },
      { ar: "تعطل الآلات", en: "Machinery Breakdown", optional: true },
      {
        ar: "تعطل الآلات الكهربائية",
        en: "Electronic Equipment Breakdown",
        optional: true,
      },
    ],
    addons: [],
  },
] as const;

export function businessCoverageDetails(
  value: string
): BusinessCoverageDetails | undefined {
  return BUSINESS_COVERAGE_DETAILS.find(item => item.value === value);
}
