/** Anonymous public reference catalog, observed 21 November 2026.
 * https://qic.online/api/v2/life/referenceInfo?referenceInfo%5B%5D=occupation&referenceInfo%5B%5D=sourceOfFund
 * Source getOptions filters falsey/null keys, selects localized names, preserves order.
 * No runtime service, user data, or pricing is used.
 */
export type WorkInfoKind = "occupation" | "sourceOfFund";
export type WorkInfoOption = Readonly<{
  value: string;
  title: string;
  searchText: string;
}>;
type SourceOption = Readonly<{
  value: string;
  nameAr: string;
  nameEng: string;
}>;

const OCCUPATION: readonly SourceOption[] = [
  {
    value: "1",
    nameAr: "طالب",
    nameEng: "Student",
  },
  {
    value: "2",
    nameAr: "ربة منزل",
    nameEng: "Housewife",
  },
  {
    value: "3",
    nameAr: "عامل مستقل",
    nameEng: "Self-employed individual",
  },
  {
    value: "5",
    nameAr: "موظف حكومي",
    nameEng: "Government employee",
  },
  {
    value: "6",
    nameAr: "مدير شركة",
    nameEng: "Company director",
  },
  {
    value: "40",
    nameAr: "مالك عقار",
    nameEng: "Landlord",
  },
  {
    value: "104",
    nameAr: "عامل متخصص (لحام، نجار، سباك، بنّاء أو كهربائي)",
    nameEng:
      "Skilled worker (welder, carpenter, plumber, mason, or electrician)",
  },
  {
    value: "19",
    nameAr: "وكيل شحن",
    nameEng: "Freight forwarder",
  },
  {
    value: "23",
    nameAr: "مهندس",
    nameEng: "Engineering professional",
  },
  {
    value: "35",
    nameAr: "عامل تكسير ومحاجر",
    nameEng: "Quarrying and crushing operator",
  },
  {
    value: "41",
    nameAr: "تاجر مجوهرات",
    nameEng: "Jewelry merchant",
  },
  {
    value: "46",
    nameAr: "استشاري / مهندس",
    nameEng: "Consultant or engineer",
  },
  {
    value: "47",
    nameAr: "مهندس مساحة",
    nameEng: "Surveyor",
  },
  {
    value: "52",
    nameAr: "مالك / مطور",
    nameEng: "Owner or developer",
  },
  {
    value: "53",
    nameAr: "مطور رئيسي",
    nameEng: "Master developer",
  },
  {
    value: "54",
    nameAr: "ممرض",
    nameEng: "Nurse",
  },
  {
    value: "55",
    nameAr: "محامي",
    nameEng: "Lawyer",
  },
  {
    value: "56",
    nameAr: "محاسب",
    nameEng: "Accountant",
  },
  {
    value: "57",
    nameAr: "معلم",
    nameEng: "Teacher",
  },
  {
    value: "58",
    nameAr: "طبيب",
    nameEng: "Doctor",
  },
  {
    value: "63",
    nameAr: "عضو طاقم طائرة",
    nameEng: "Cabin crew",
  },
  {
    value: "60",
    nameAr: "فرد من القوات المسلحة",
    nameEng: "Armed forces personnel",
  },
  {
    value: "61",
    nameAr: "ضابط شرطة",
    nameEng: "Police officer",
  },
  {
    value: "62",
    nameAr: "طيار",
    nameEng: "Pilot",
  },
  {
    value: "65",
    nameAr: "عامل في منصة بحرية",
    nameEng: "Offshore worker",
  },
  {
    value: "66",
    nameAr: "منقذ سباحة",
    nameEng: "Lifeguard",
  },
  {
    value: "67",
    nameAr: "حارس شخصي",
    nameEng: "Bodyguard",
  },
  {
    value: "68",
    nameAr: "رياضي محترف",
    nameEng: "Professional athlete",
  },
  {
    value: "69",
    nameAr: "شخصية مشهورة / بارزة",
    nameEng: "Celebrity & high profile individual",
  },
  {
    value: "70",
    nameAr: "رجل إطفاء",
    nameEng: "Firefighter",
  },
  {
    value: "71",
    nameAr: "عامل الرفع",
    nameEng: "Riggers",
  },
  {
    value: "72",
    nameAr: "عامل أفران الصهر",
    nameEng: "Blast furnace workers",
  },
  {
    value: "73",
    nameAr: "مهنة أخرى",
    nameEng: "Other",
  },
];

const SOURCE_OF_FUND: readonly SourceOption[] = [
  {
    value: "01",
    nameAr: "راتب",
    nameEng: "Salary",
  },
  {
    value: "02",
    nameAr: "راتب تقاعدي",
    nameEng: "Pension",
  },
  {
    value: "03",
    nameAr: "استثمار",
    nameEng: "Investment",
  },
  {
    value: "04",
    nameAr: "بيع أصول / ممتلكات",
    nameEng: "Sale of asset",
  },
  {
    value: "05",
    nameAr: "ميراث",
    nameEng: "Inheritance",
  },
  {
    value: "06",
    nameAr: "أخرى",
    nameEng: "Others",
  },
];

export function workInfoOptions(
  kind: WorkInfoKind,
  locale: "ar" | "en"
): readonly WorkInfoOption[] {
  const rows = kind === "occupation" ? OCCUPATION : SOURCE_OF_FUND;
  return rows.map(row => ({
    value: row.value,
    title: locale === "ar" ? row.nameAr : row.nameEng,
    searchText: `${row.nameAr} ${row.nameEng}`,
  }));
}
