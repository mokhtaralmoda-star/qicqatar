import type { AccidentsLocale } from "./accidents";

export type AccidentsPlanPrice = 700 | 400 | 200;
export type AccidentsPlanLimit = number | null;

export type AccidentsPlanBenefit = {
  readonly index: number;
  readonly names: Readonly<Record<AccidentsLocale, string>>;
  readonly limit: AccidentsPlanLimit;
  readonly limitText: Readonly<Record<AccidentsLocale, string>> | null;
};

export type AccidentsPlanGroup = {
  readonly index: number;
  readonly names: Readonly<Record<AccidentsLocale, string>>;
  readonly minimum: number;
  readonly minimumText: Readonly<Record<AccidentsLocale, string>>;
  readonly benefits: readonly AccidentsPlanBenefit[];
  readonly sourceStatus: "source-render-verified-reference";
  readonly translationStatus: "source-render-verified-reference";
};

export type AccidentsPlan = {
  readonly price: AccidentsPlanPrice;
  readonly groups: readonly AccidentsPlanGroup[];
};

export type AccidentsPlanOption = {
  readonly id: string;
  readonly index: number;
  readonly label: string;
  readonly localReference: `local-reference-${AccidentsPlanPrice}`;
  readonly price: AccidentsPlanPrice;
  readonly sourceStatus: "source-render-verified-reference";
  readonly detailsStatus: "source-render-verified-reference";
};

/** Exact source-rendered option order: 200, 400, 700; 700 is checked by default. */
export const ACCIDENTS_PLAN_OPTIONS = Object.freeze([
  Object.freeze({
    id: "0-scheme",
    index: 0,
    label: "‎200",
    localReference: "local-reference-200",
    price: 200,
    sourceStatus: "source-render-verified-reference",
    detailsStatus: "source-render-verified-reference",
  }),
  Object.freeze({
    id: "1-scheme",
    index: 1,
    label: "‎400",
    localReference: "local-reference-400",
    price: 400,
    sourceStatus: "source-render-verified-reference",
    detailsStatus: "source-render-verified-reference",
  }),
  Object.freeze({
    id: "2-scheme",
    index: 2,
    label: "‎700",
    localReference: "local-reference-700",
    price: 700,
    sourceStatus: "source-render-verified-reference",
    detailsStatus: "source-render-verified-reference",
  }),
] as const satisfies readonly AccidentsPlanOption[]);

/** Complete paired AR/EN source-rendered payload; no plan is linearly inferred. */
export const ACCIDENTS_PLANS: readonly AccidentsPlan[] = Object.freeze([
  Object.freeze({
    price: 200,
    groups: Object.freeze([
      Object.freeze({
        index: 0,
        names: Object.freeze({
          ar: "الوفاة جراء حادث",
          en: "Accidental death",
        }),
        minimum: 150000,
        minimumText: Object.freeze({
          ar: "من ‎150,000 ر.ق",
          en: "from QAR 150,000",
        }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "الوفاة جراء حادث",
              en: "Accidental death",
            }),
            limit: 150000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 150,000",
              en: "Insurance Limit: QAR 150,000",
            }),
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
      Object.freeze({
        index: 1,
        names: Object.freeze({ ar: "الشلل", en: "Paralysis" }),
        minimum: 75000,
        minimumText: Object.freeze({
          ar: "من ‎75,000 ر.ق",
          en: "from QAR 75,000",
        }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "الشلل الرباعي (شلل الذراعين والساقين)",
              en: "Quadriplegia (Paralysis of both arms and both legs)",
            }),
            limit: 150000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 150,000",
              en: "Insurance Limit: QAR 150,000",
            }),
          }),
          Object.freeze({
            index: 1,
            names: Object.freeze({
              ar: "الشلل النصفي (شلل النصف السفلي من الجسم)",
              en: "Paraplegia (Paralysis of the lower half of the body)",
            }),
            limit: 75000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 75,000",
              en: "Insurance Limit: QAR 75,000",
            }),
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
      Object.freeze({
        index: 2,
        names: Object.freeze({
          ar: "العجز الكلي الدائم",
          en: "Permanent total disablement",
        }),
        minimum: 45000,
        minimumText: Object.freeze({
          ar: "من ‎45,000 ر.ق",
          en: "from QAR 45,000",
        }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "العجز الكلي الدائم",
              en: "Permanent total disablement",
            }),
            limit: 45000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 45,000",
              en: "Insurance Limit: QAR 45,000",
            }),
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
      Object.freeze({
        index: 3,
        names: Object.freeze({
          ar: "فقدان أعضاء الجسم / أجزاء من الجسم",
          en: "Loss of specific organs/body parts",
        }),
        minimum: 3750,
        minimumText: Object.freeze({
          ar: "من ‎3,750 ر.ق",
          en: "from QAR 3,750",
        }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "فقدان الأطراف: طرفان أو أكثر",
              en: "Loss of limb: Two or more",
            }),
            limit: 75000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 75,000",
              en: "Insurance Limit: QAR 75,000",
            }),
          }),
          Object.freeze({
            index: 1,
            names: Object.freeze({
              ar: "فقدان الأطراف: طرف واحد",
              en: "Loss of limb: One",
            }),
            limit: 37500,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 37,500",
              en: "Insurance Limit: QAR 37,500",
            }),
          }),
          Object.freeze({
            index: 2,
            names: Object.freeze({
              ar: "فقدان البصر: كلتا العينين",
              en: "Loss of sight: Both eyes",
            }),
            limit: 75000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 75,000",
              en: "Insurance Limit: QAR 75,000",
            }),
          }),
          Object.freeze({
            index: 3,
            names: Object.freeze({
              ar: "فقدان البصر: عين واحدة",
              en: "Loss of sight: One eye",
            }),
            limit: 37500,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 37,500",
              en: "Insurance Limit: QAR 37,500",
            }),
          }),
          Object.freeze({
            index: 4,
            names: Object.freeze({
              ar: "فقدان السمع: كلا الأذنين",
              en: "Loss of hearing: Both ears",
            }),
            limit: 22500,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 22,500",
              en: "Insurance Limit: QAR 22,500",
            }),
          }),
          Object.freeze({
            index: 5,
            names: Object.freeze({
              ar: "فقدان السمع: أذن واحدة",
              en: "Loss of hearing: One ear",
            }),
            limit: 11250,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 11,250",
              en: "Insurance Limit: QAR 11,250",
            }),
          }),
          Object.freeze({
            index: 6,
            names: Object.freeze({
              ar: "فقدان الكتف أو الكوع أو الورك أو الركبة أو الرسغ أو الكاحل بالكامل",
              en: "Loss of an entire shoulder, elbow, hip, knee, wrist or ankle",
            }),
            limit: 18750,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 18,750",
              en: "Insurance Limit: QAR 18,750",
            }),
          }),
          Object.freeze({
            index: 7,
            names: Object.freeze({
              ar: "فقدان إبهام كامل",
              en: "Loss of one entire thumb",
            }),
            limit: 15000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 15,000",
              en: "Insurance Limit: QAR 15,000",
            }),
          }),
          Object.freeze({
            index: 8,
            names: Object.freeze({
              ar: "فقدان سبابة كاملة",
              en: "Loss of one entire forefinger",
            }),
            limit: 7500,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 7,500",
              en: "Insurance Limit: QAR 7,500",
            }),
          }),
          Object.freeze({
            index: 9,
            names: Object.freeze({
              ar: "فقدان أي إصبع آخر بالكامل أو إصبع كبير",
              en: "Loss of any other entire finger or one big toe",
            }),
            limit: 3750,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 3,750",
              en: "Insurance Limit: QAR 3,750",
            }),
          }),
          Object.freeze({
            index: 10,
            names: Object.freeze({
              ar: "فقدان أي إصبع آخر كامل",
              en: "Loss of any other entire toe",
            }),
            limit: 3750,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 3,750",
              en: "Insurance Limit: QAR 3,750",
            }),
          }),
          Object.freeze({
            index: 11,
            names: Object.freeze({
              ar: "فقدان العمود الفقري بالكامل (العمود الفقري) دون إصابة الحبل الشوكي",
              en: "Loss of the entire spine (vertebral column) with no injury to the spinal cord",
            }),
            limit: 15000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 15,000",
              en: "Insurance Limit: QAR 15,000",
            }),
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
      Object.freeze({
        index: 4,
        names: Object.freeze({
          ar: "الحروق من الدرجة الثالثة",
          en: "Full thickness Burns",
        }),
        minimum: 11250,
        minimumText: Object.freeze({
          ar: "من ‎11,250 ر.ق",
          en: "from QAR 11,250",
        }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "حروق من الدرجة الثالثة تغطي 27٪ أو أكثر من سطح الجسم",
              en: "Full thickness burns which cover 27% or more of the body surface",
            }),
            limit: 45000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 45,000",
              en: "Insurance Limit: QAR 45,000",
            }),
          }),
          Object.freeze({
            index: 1,
            names: Object.freeze({
              ar: "حروق من الدرجة الثالثة تغطي 18 إلى 26٪ من سطح الجسم",
              en: "Full thickness burns which cover 18-26% of the body surface",
            }),
            limit: 22500,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 22,500",
              en: "Insurance Limit: QAR 22,500",
            }),
          }),
          Object.freeze({
            index: 2,
            names: Object.freeze({
              ar: "حروق من الدرجة الثالثة تغطي 9 إلى 17٪ من سطح الجسم",
              en: "Full thickness burns which cover 9-17% of the body surface",
            }),
            limit: 18000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 18,000",
              en: "Insurance Limit: QAR 18,000",
            }),
          }),
          Object.freeze({
            index: 3,
            names: Object.freeze({
              ar: "حروق من الدرجة الثالثة تغطي 4.6 إلى 8٪ من سطح الجسم",
              en: "Full thickness burns which cover 4.6-8% of the body surface",
            }),
            limit: 11250,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 11,250",
              en: "Insurance Limit: QAR 11,250",
            }),
          }),
          Object.freeze({
            index: 4,
            names: Object.freeze({
              ar: "حروق من الدرجة الثالثة تغطي 4.5٪",
              en: "Full thickness burns which cover up to 4.5%",
            }),
            limit: 11250,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 11,250",
              en: "Insurance Limit: QAR 11,250",
            }),
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
      Object.freeze({
        index: 5,
        names: Object.freeze({
          ar: "الكسور وخلع الأطراف",
          en: "Fractures & Dislocations",
        }),
        minimum: 1250,
        minimumText: Object.freeze({
          ar: "من ‎1,250 ر.ق",
          en: "from QAR 1,250",
        }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "كسر في عظمة واحدة أو أكثر من عظام الساق أسفل مفصل الورك إلى مفصل الكاحل (عظم الفخذ والرضفة والساق وعظام الشظية)",
              en: "A fracture to one or more bones of the leg below the hip joint to the ankle joint (femur, patella, tibia and fibula bones)",
            }),
            limit: 7500,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 7,500",
              en: "Insurance Limit: QAR 7,500",
            }),
          }),
          Object.freeze({
            index: 1,
            names: Object.freeze({
              ar: "كسر في عظمة واحدة أو أكثر من عظام الذراع أسفل مفصل الكتف في مفصل الرسغ (عظم العضد والكعبرة وعظام الزند)",
              en: "A fracture to one or more bones of the arm below the shoulder joint to the wrist joint (humerus, radius and ulna bones)",
            }),
            limit: 4500,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 4,500",
              en: "Insurance Limit: QAR 4,500",
            }),
          }),
          Object.freeze({
            index: 2,
            names: Object.freeze({
              ar: "خلع في الورك / الركبة / الرسغ / الكوع / الكاحل / الكتف / الإصبع أو الإبهام (مفصل أو أكثر من الإصبع أو الإبهام / إصبع القدم (مفصل واحد أو أكثر) الفك (التكلفة القصوى لجميع الجلسات)",
              en: "Dislocation of a hip/knee/wrist/elbow/ankle/shoulder/ finger or thumb (one or more joints of a finger or thumb/ toe (one or more joints) jaw (Maximum cost of all sessions)",
            }),
            limit: 1250,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 1,250",
              en: "Insurance Limit: QAR 1,250",
            }),
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
      Object.freeze({
        index: 6,
        names: Object.freeze({ ar: "العلاج الطبيعي", en: "Physiotherapy" }),
        minimum: 150,
        minimumText: Object.freeze({ ar: "من ‎150 ر.ق", en: "from QAR 150" }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "العلاج الطبيعي الذي يعتبره الطبيب ضروريا من الناحية الطبية بعد مطالبة صحيحة بموجب البنود 12 أو 13 في غضون 10 أسابيع من حدوث الكسر أو الخلع",
              en: "Physiotherapy considered medically necessary by a doctor following a valid claim under items 12 or 13 within 10 weeks of the fracture or dislocation",
            }),
            limit: 1250,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 1,250",
              en: "Insurance Limit: QAR 1,250",
            }),
          }),
          Object.freeze({
            index: 1,
            names: Object.freeze({
              ar: "التكلفة القصوى لكل جلسة",
              en: "Maximum cost of each session",
            }),
            limit: 150,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 150",
              en: "Insurance Limit: QAR 150",
            }),
          }),
          Object.freeze({
            index: 2,
            names: Object.freeze({
              ar: "الحد الأقصى لعدد جلسات العلاج لكل حادث: 5",
              en: "Maximum number of sessions per accident: 5",
            }),
            limit: null,
            limitText: null,
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
      Object.freeze({
        index: 7,
        names: Object.freeze({
          ar: "العلاج داخل المستشفى",
          en: "Hospitalization as an inpatient",
        }),
        minimum: 200,
        minimumText: Object.freeze({ ar: "من ‎200 ر.ق", en: "from QAR 200" }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "الاستشفاء كمريض داخلي (تُدفع لمدة تصل إلى 10 أسابيع بعد وقوع حادث). المبلغ في اليوم",
              en: "Hospitalization as an inpatient (payable for up to 10 weeks following an accident). Amount per day",
            }),
            limit: 200,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 200",
              en: "Insurance Limit: QAR 200",
            }),
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
    ]),
  }),
  Object.freeze({
    price: 400,
    groups: Object.freeze([
      Object.freeze({
        index: 0,
        names: Object.freeze({
          ar: "الوفاة جراء حادث",
          en: "Accidental death",
        }),
        minimum: 300000,
        minimumText: Object.freeze({
          ar: "من ‎300,000 ر.ق",
          en: "from QAR 300,000",
        }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "الوفاة جراء حادث",
              en: "Accidental death",
            }),
            limit: 300000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 300,000",
              en: "Insurance Limit: QAR 300,000",
            }),
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
      Object.freeze({
        index: 1,
        names: Object.freeze({ ar: "الشلل", en: "Paralysis" }),
        minimum: 150000,
        minimumText: Object.freeze({
          ar: "من ‎150,000 ر.ق",
          en: "from QAR 150,000",
        }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "الشلل الرباعي (شلل الذراعين والساقين)",
              en: "Quadriplegia (Paralysis of both arms and both legs)",
            }),
            limit: 300000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 300,000",
              en: "Insurance Limit: QAR 300,000",
            }),
          }),
          Object.freeze({
            index: 1,
            names: Object.freeze({
              ar: "الشلل النصفي (شلل النصف السفلي من الجسم)",
              en: "Paraplegia (Paralysis of the lower half of the body)",
            }),
            limit: 150000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 150,000",
              en: "Insurance Limit: QAR 150,000",
            }),
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
      Object.freeze({
        index: 2,
        names: Object.freeze({
          ar: "العجز الكلي الدائم",
          en: "Permanent total disablement",
        }),
        minimum: 90000,
        minimumText: Object.freeze({
          ar: "من ‎90,000 ر.ق",
          en: "from QAR 90,000",
        }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "العجز الكلي الدائم",
              en: "Permanent total disablement",
            }),
            limit: 90000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 90,000",
              en: "Insurance Limit: QAR 90,000",
            }),
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
      Object.freeze({
        index: 3,
        names: Object.freeze({
          ar: "فقدان أعضاء الجسم / أجزاء من الجسم",
          en: "Loss of specific organs/body parts",
        }),
        minimum: 7500,
        minimumText: Object.freeze({
          ar: "من ‎7,500 ر.ق",
          en: "from QAR 7,500",
        }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "فقدان الأطراف: طرفان أو أكثر",
              en: "Loss of limb: Two or more",
            }),
            limit: 150000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 150,000",
              en: "Insurance Limit: QAR 150,000",
            }),
          }),
          Object.freeze({
            index: 1,
            names: Object.freeze({
              ar: "فقدان الأطراف: طرف واحد",
              en: "Loss of limb: One",
            }),
            limit: 75000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 75,000",
              en: "Insurance Limit: QAR 75,000",
            }),
          }),
          Object.freeze({
            index: 2,
            names: Object.freeze({
              ar: "فقدان البصر: كلتا العينين",
              en: "Loss of sight: Both eyes",
            }),
            limit: 150000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 150,000",
              en: "Insurance Limit: QAR 150,000",
            }),
          }),
          Object.freeze({
            index: 3,
            names: Object.freeze({
              ar: "فقدان البصر: عين واحدة",
              en: "Loss of sight: One eye",
            }),
            limit: 75000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 75,000",
              en: "Insurance Limit: QAR 75,000",
            }),
          }),
          Object.freeze({
            index: 4,
            names: Object.freeze({
              ar: "فقدان السمع: كلا الأذنين",
              en: "Loss of hearing: Both ears",
            }),
            limit: 75000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 75,000",
              en: "Insurance Limit: QAR 75,000",
            }),
          }),
          Object.freeze({
            index: 5,
            names: Object.freeze({
              ar: "فقدان السمع: أذن واحدة",
              en: "Loss of hearing: One ear",
            }),
            limit: 37500,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 37,500",
              en: "Insurance Limit: QAR 37,500",
            }),
          }),
          Object.freeze({
            index: 6,
            names: Object.freeze({
              ar: "فقدان الكتف أو الكوع أو الورك أو الركبة أو الرسغ أو الكاحل بالكامل",
              en: "Loss of an entire shoulder, elbow, hip, knee, wrist or ankle",
            }),
            limit: 22500,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 22,500",
              en: "Insurance Limit: QAR 22,500",
            }),
          }),
          Object.freeze({
            index: 7,
            names: Object.freeze({
              ar: "فقدان إبهام كامل",
              en: "Loss of one entire thumb",
            }),
            limit: 30000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 30,000",
              en: "Insurance Limit: QAR 30,000",
            }),
          }),
          Object.freeze({
            index: 8,
            names: Object.freeze({
              ar: "فقدان سبابة كاملة",
              en: "Loss of one entire forefinger",
            }),
            limit: 15000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 15,000",
              en: "Insurance Limit: QAR 15,000",
            }),
          }),
          Object.freeze({
            index: 9,
            names: Object.freeze({
              ar: "فقدان أي إصبع آخر بالكامل أو إصبع كبير",
              en: "Loss of any other entire finger or one big toe",
            }),
            limit: 7500,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 7,500",
              en: "Insurance Limit: QAR 7,500",
            }),
          }),
          Object.freeze({
            index: 10,
            names: Object.freeze({
              ar: "فقدان أي إصبع آخر كامل",
              en: "Loss of any other entire toe",
            }),
            limit: 7500,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 7,500",
              en: "Insurance Limit: QAR 7,500",
            }),
          }),
          Object.freeze({
            index: 11,
            names: Object.freeze({
              ar: "فقدان العمود الفقري بالكامل (العمود الفقري) دون إصابة الحبل الشوكي",
              en: "Loss of the entire spine (vertebral column) with no injury to the spinal cord",
            }),
            limit: 30000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 30,000",
              en: "Insurance Limit: QAR 30,000",
            }),
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
      Object.freeze({
        index: 4,
        names: Object.freeze({
          ar: "الحروق من الدرجة الثالثة",
          en: "Full thickness Burns",
        }),
        minimum: 18000,
        minimumText: Object.freeze({
          ar: "من ‎18,000 ر.ق",
          en: "from QAR 18,000",
        }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "حروق من الدرجة الثالثة تغطي 27٪ أو أكثر من سطح الجسم",
              en: "Full thickness burns which cover 27% or more of the body surface",
            }),
            limit: 90000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 90,000",
              en: "Insurance Limit: QAR 90,000",
            }),
          }),
          Object.freeze({
            index: 1,
            names: Object.freeze({
              ar: "حروق من الدرجة الثالثة تغطي 18 إلى 26٪ من سطح الجسم",
              en: "Full thickness burns which cover 18-26% of the body surface",
            }),
            limit: 45000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 45,000",
              en: "Insurance Limit: QAR 45,000",
            }),
          }),
          Object.freeze({
            index: 2,
            names: Object.freeze({
              ar: "حروق من الدرجة الثالثة تغطي 9 إلى 17٪ من سطح الجسم",
              en: "Full thickness burns which cover 9-17% of the body surface",
            }),
            limit: 18000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 18,000",
              en: "Insurance Limit: QAR 18,000",
            }),
          }),
          Object.freeze({
            index: 3,
            names: Object.freeze({
              ar: "حروق من الدرجة الثالثة تغطي 4.6 إلى 8٪ من سطح الجسم",
              en: "Full thickness burns which cover 4.6-8% of the body surface",
            }),
            limit: 22500,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 22,500",
              en: "Insurance Limit: QAR 22,500",
            }),
          }),
          Object.freeze({
            index: 4,
            names: Object.freeze({
              ar: "حروق من الدرجة الثالثة تغطي 4.5٪",
              en: "Full thickness burns which cover up to 4.5%",
            }),
            limit: 22500,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 22,500",
              en: "Insurance Limit: QAR 22,500",
            }),
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
      Object.freeze({
        index: 5,
        names: Object.freeze({
          ar: "الكسور وخلع الأطراف",
          en: "Fractures & Dislocations",
        }),
        minimum: 2500,
        minimumText: Object.freeze({
          ar: "من ‎2,500 ر.ق",
          en: "from QAR 2,500",
        }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "كسر في عظمة واحدة أو أكثر من عظام الساق أسفل مفصل الورك إلى مفصل الكاحل (عظم الفخذ والرضفة والساق وعظام الشظية)",
              en: "A fracture to one or more bones of the leg below the hip joint to the ankle joint (femur, patella, tibia and fibula bones)",
            }),
            limit: 15000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 15,000",
              en: "Insurance Limit: QAR 15,000",
            }),
          }),
          Object.freeze({
            index: 1,
            names: Object.freeze({
              ar: "كسر في عظمة واحدة أو أكثر من عظام الذراع أسفل مفصل الكتف في مفصل الرسغ (عظم العضد والكعبرة وعظام الزند)",
              en: "A fracture to one or more bones of the arm below the shoulder joint to the wrist joint (humerus, radius and ulna bones)",
            }),
            limit: 9000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 9,000",
              en: "Insurance Limit: QAR 9,000",
            }),
          }),
          Object.freeze({
            index: 2,
            names: Object.freeze({
              ar: "خلع في الورك / الركبة / الرسغ / الكوع / الكاحل / الكتف / الإصبع أو الإبهام (مفصل أو أكثر من الإصبع أو الإبهام / إصبع القدم (مفصل واحد أو أكثر) الفك (التكلفة القصوى لجميع الجلسات)",
              en: "Dislocation of a hip/knee/wrist/elbow/ankle/shoulder/ finger or thumb (one or more joints of a finger or thumb/ toe (one or more joints) jaw (Maximum cost of all sessions)",
            }),
            limit: 2500,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 2,500",
              en: "Insurance Limit: QAR 2,500",
            }),
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
      Object.freeze({
        index: 6,
        names: Object.freeze({ ar: "العلاج الطبيعي", en: "Physiotherapy" }),
        minimum: 300,
        minimumText: Object.freeze({ ar: "من ‎300 ر.ق", en: "from QAR 300" }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "العلاج الطبيعي الذي يعتبره الطبيب ضروريا من الناحية الطبية بعد مطالبة صحيحة بموجب البنود 12 أو 13 في غضون 10 أسابيع من حدوث الكسر أو الخلع",
              en: "Physiotherapy considered medically necessary by a doctor following a valid claim under items 12 or 13 within 10 weeks of the fracture or dislocation",
            }),
            limit: 2500,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 2,500",
              en: "Insurance Limit: QAR 2,500",
            }),
          }),
          Object.freeze({
            index: 1,
            names: Object.freeze({
              ar: "التكلفة القصوى لكل جلسة",
              en: "Maximum cost of each session",
            }),
            limit: 300,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 300",
              en: "Insurance Limit: QAR 300",
            }),
          }),
          Object.freeze({
            index: 2,
            names: Object.freeze({
              ar: "الحد الأقصى لعدد جلسات العلاج لكل حادث: 10",
              en: "Maximum number of sessions per accident: 10",
            }),
            limit: null,
            limitText: null,
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
      Object.freeze({
        index: 7,
        names: Object.freeze({
          ar: "العلاج داخل المستشفى",
          en: "Hospitalization as an inpatient",
        }),
        minimum: 300,
        minimumText: Object.freeze({ ar: "من ‎300 ر.ق", en: "from QAR 300" }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "الاستشفاء كمريض داخلي (تُدفع لمدة تصل إلى 10 أسابيع بعد وقوع حادث). المبلغ في اليوم",
              en: "Hospitalization as an inpatient (payable for up to 10 weeks following an accident). Amount per day",
            }),
            limit: 300,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 300",
              en: "Insurance Limit: QAR 300",
            }),
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
    ]),
  }),
  Object.freeze({
    price: 700,
    groups: Object.freeze([
      Object.freeze({
        index: 0,
        names: Object.freeze({
          ar: "الوفاة جراء حادث",
          en: "Accidental death",
        }),
        minimum: 500000,
        minimumText: Object.freeze({
          ar: "من ‎500,000 ر.ق",
          en: "from QAR 500,000",
        }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "الوفاة جراء حادث",
              en: "Accidental death",
            }),
            limit: 500000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 500,000",
              en: "Insurance Limit: QAR 500,000",
            }),
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
      Object.freeze({
        index: 1,
        names: Object.freeze({ ar: "الشلل", en: "Paralysis" }),
        minimum: 250000,
        minimumText: Object.freeze({
          ar: "من ‎250,000 ر.ق",
          en: "from QAR 250,000",
        }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "الشلل الرباعي (شلل الذراعين والساقين)",
              en: "Quadriplegia (Paralysis of both arms and both legs)",
            }),
            limit: 500000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 500,000",
              en: "Insurance Limit: QAR 500,000",
            }),
          }),
          Object.freeze({
            index: 1,
            names: Object.freeze({
              ar: "الشلل النصفي (شلل النصف السفلي من الجسم)",
              en: "Paraplegia (Paralysis of the lower half of the body)",
            }),
            limit: 250000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 250,000",
              en: "Insurance Limit: QAR 250,000",
            }),
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
      Object.freeze({
        index: 2,
        names: Object.freeze({
          ar: "العجز الكلي الدائم",
          en: "Permanent total disablement",
        }),
        minimum: 150000,
        minimumText: Object.freeze({
          ar: "من ‎150,000 ر.ق",
          en: "from QAR 150,000",
        }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "العجز الكلي الدائم",
              en: "Permanent total disablement",
            }),
            limit: 150000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 150,000",
              en: "Insurance Limit: QAR 150,000",
            }),
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
      Object.freeze({
        index: 3,
        names: Object.freeze({
          ar: "فقدان أعضاء الجسم / أجزاء من الجسم",
          en: "Loss of specific organs/body parts",
        }),
        minimum: 12500,
        minimumText: Object.freeze({
          ar: "من ‎12,500 ر.ق",
          en: "from QAR 12,500",
        }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "فقدان الأطراف: طرفان أو أكثر",
              en: "Loss of limb: Two or more",
            }),
            limit: 250000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 250,000",
              en: "Insurance Limit: QAR 250,000",
            }),
          }),
          Object.freeze({
            index: 1,
            names: Object.freeze({
              ar: "فقدان الأطراف: طرف واحد",
              en: "Loss of limb: One",
            }),
            limit: 125000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 125,000",
              en: "Insurance Limit: QAR 125,000",
            }),
          }),
          Object.freeze({
            index: 2,
            names: Object.freeze({
              ar: "فقدان البصر: كلتا العينين",
              en: "Loss of sight: Both eyes",
            }),
            limit: 250000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 250,000",
              en: "Insurance Limit: QAR 250,000",
            }),
          }),
          Object.freeze({
            index: 3,
            names: Object.freeze({
              ar: "فقدان البصر: عين واحدة",
              en: "Loss of sight: One eye",
            }),
            limit: 125000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 125,000",
              en: "Insurance Limit: QAR 125,000",
            }),
          }),
          Object.freeze({
            index: 4,
            names: Object.freeze({
              ar: "فقدان السمع: كلا الأذنين",
              en: "Loss of hearing: Both ears",
            }),
            limit: 125000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 125,000",
              en: "Insurance Limit: QAR 125,000",
            }),
          }),
          Object.freeze({
            index: 5,
            names: Object.freeze({
              ar: "فقدان السمع: أذن واحدة",
              en: "Loss of hearing: One ear",
            }),
            limit: 62500,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 62,500",
              en: "Insurance Limit: QAR 62,500",
            }),
          }),
          Object.freeze({
            index: 6,
            names: Object.freeze({
              ar: "فقدان الكتف أو الكوع أو الورك أو الركبة أو الرسغ أو الكاحل بالكامل",
              en: "Loss of an entire shoulder, elbow, hip, knee, wrist or ankle",
            }),
            limit: 37500,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 37,500",
              en: "Insurance Limit: QAR 37,500",
            }),
          }),
          Object.freeze({
            index: 7,
            names: Object.freeze({
              ar: "فقدان إبهام كامل",
              en: "Loss of one entire thumb",
            }),
            limit: 50000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 50,000",
              en: "Insurance Limit: QAR 50,000",
            }),
          }),
          Object.freeze({
            index: 8,
            names: Object.freeze({
              ar: "فقدان سبابة كاملة",
              en: "Loss of one entire forefinger",
            }),
            limit: 25000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 25,000",
              en: "Insurance Limit: QAR 25,000",
            }),
          }),
          Object.freeze({
            index: 9,
            names: Object.freeze({
              ar: "فقدان أي إصبع آخر بالكامل أو إصبع كبير",
              en: "Loss of any other entire finger or one big toe",
            }),
            limit: 12500,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 12,500",
              en: "Insurance Limit: QAR 12,500",
            }),
          }),
          Object.freeze({
            index: 10,
            names: Object.freeze({
              ar: "فقدان أي إصبع آخر كامل",
              en: "Loss of any other entire toe",
            }),
            limit: 12500,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 12,500",
              en: "Insurance Limit: QAR 12,500",
            }),
          }),
          Object.freeze({
            index: 11,
            names: Object.freeze({
              ar: "فقدان العمود الفقري بالكامل (العمود الفقري) دون إصابة الحبل الشوكي",
              en: "Loss of the entire spine (vertebral column) with no injury to the spinal cord",
            }),
            limit: 50000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 50,000",
              en: "Insurance Limit: QAR 50,000",
            }),
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
      Object.freeze({
        index: 4,
        names: Object.freeze({
          ar: "الحروق من الدرجة الثالثة",
          en: "Full thickness Burns",
        }),
        minimum: 30000,
        minimumText: Object.freeze({
          ar: "من ‎30,000 ر.ق",
          en: "from QAR 30,000",
        }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "حروق من الدرجة الثالثة تغطي 27٪ أو أكثر من سطح الجسم",
              en: "Full thickness burns which cover 27% or more of the body surface",
            }),
            limit: 150000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 150,000",
              en: "Insurance Limit: QAR 150,000",
            }),
          }),
          Object.freeze({
            index: 1,
            names: Object.freeze({
              ar: "حروق من الدرجة الثالثة تغطي 18 إلى 26٪ من سطح الجسم",
              en: "Full thickness burns which cover 18-26% of the body surface",
            }),
            limit: 75000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 75,000",
              en: "Insurance Limit: QAR 75,000",
            }),
          }),
          Object.freeze({
            index: 2,
            names: Object.freeze({
              ar: "حروق من الدرجة الثالثة تغطي 9 إلى 17٪ من سطح الجسم",
              en: "Full thickness burns which cover 9-17% of the body surface",
            }),
            limit: 30000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 30,000",
              en: "Insurance Limit: QAR 30,000",
            }),
          }),
          Object.freeze({
            index: 3,
            names: Object.freeze({
              ar: "حروق من الدرجة الثالثة تغطي 4.6 إلى 8٪ من سطح الجسم",
              en: "Full thickness burns which cover 4.6-8% of the body surface",
            }),
            limit: 37500,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 37,500",
              en: "Insurance Limit: QAR 37,500",
            }),
          }),
          Object.freeze({
            index: 4,
            names: Object.freeze({
              ar: "حروق من الدرجة الثالثة تغطي 4.5٪",
              en: "Full thickness burns which cover up to 4.5%",
            }),
            limit: 37500,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 37,500",
              en: "Insurance Limit: QAR 37,500",
            }),
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
      Object.freeze({
        index: 5,
        names: Object.freeze({
          ar: "الكسور وخلع الأطراف",
          en: "Fractures & Dislocations",
        }),
        minimum: 5000,
        minimumText: Object.freeze({
          ar: "من ‎5,000 ر.ق",
          en: "from QAR 5,000",
        }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "كسر في عظمة واحدة أو أكثر من عظام الساق أسفل مفصل الورك إلى مفصل الكاحل (عظم الفخذ والرضفة والساق وعظام الشظية)",
              en: "A fracture to one or more bones of the leg below the hip joint to the ankle joint (femur, patella, tibia and fibula bones)",
            }),
            limit: 25000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 25,000",
              en: "Insurance Limit: QAR 25,000",
            }),
          }),
          Object.freeze({
            index: 1,
            names: Object.freeze({
              ar: "كسر في عظمة واحدة أو أكثر من عظام الذراع أسفل مفصل الكتف في مفصل الرسغ (عظم العضد والكعبرة وعظام الزند)",
              en: "A fracture to one or more bones of the arm below the shoulder joint to the wrist joint (humerus, radius and ulna bones)",
            }),
            limit: 15000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 15,000",
              en: "Insurance Limit: QAR 15,000",
            }),
          }),
          Object.freeze({
            index: 2,
            names: Object.freeze({
              ar: "خلع في الورك / الركبة / الرسغ / الكوع / الكاحل / الكتف / الإصبع أو الإبهام (مفصل أو أكثر من الإصبع أو الإبهام / إصبع القدم (مفصل واحد أو أكثر) الفك (التكلفة القصوى لجميع الجلسات)",
              en: "Dislocation of a hip/knee/wrist/elbow/ankle/shoulder/ finger or thumb (one or more joints of a finger or thumb/ toe (one or more joints) jaw (Maximum cost of all sessions)",
            }),
            limit: 5000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 5,000",
              en: "Insurance Limit: QAR 5,000",
            }),
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
      Object.freeze({
        index: 6,
        names: Object.freeze({ ar: "العلاج الطبيعي", en: "Physiotherapy" }),
        minimum: 600,
        minimumText: Object.freeze({ ar: "من ‎600 ر.ق", en: "from QAR 600" }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "العلاج الطبيعي الذي يعتبره الطبيب ضروريا من الناحية الطبية بعد مطالبة صحيحة بموجب البنود 12 أو 13 في غضون 10 أسابيع من حدوث الكسر أو الخلع",
              en: "Physiotherapy considered medically necessary by a doctor following a valid claim under items 12 or 13 within 10 weeks of the fracture or dislocation",
            }),
            limit: 5000,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 5,000",
              en: "Insurance Limit: QAR 5,000",
            }),
          }),
          Object.freeze({
            index: 1,
            names: Object.freeze({
              ar: "التكلفة القصوى لكل جلسة",
              en: "Maximum cost of each session",
            }),
            limit: 600,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 600",
              en: "Insurance Limit: QAR 600",
            }),
          }),
          Object.freeze({
            index: 2,
            names: Object.freeze({
              ar: "الحد الأقصى لعدد جلسات العلاج لكل حادث: 15",
              en: "Maximum number of sessions per accident: 15",
            }),
            limit: null,
            limitText: null,
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
      Object.freeze({
        index: 7,
        names: Object.freeze({
          ar: "العلاج داخل المستشفى",
          en: "Hospitalization as an inpatient",
        }),
        minimum: 500,
        minimumText: Object.freeze({ ar: "من ‎500 ر.ق", en: "from QAR 500" }),
        benefits: Object.freeze([
          Object.freeze({
            index: 0,
            names: Object.freeze({
              ar: "الاستشفاء كمريض داخلي (تُدفع لمدة تصل إلى 10 أسابيع بعد وقوع حادث). المبلغ في اليوم",
              en: "Hospitalization as an inpatient (payable for up to 10 weeks following an accident). Amount per day",
            }),
            limit: 500,
            limitText: Object.freeze({
              ar: "حدود التأمين: ر.ق‎ 500",
              en: "Insurance Limit: QAR 500",
            }),
          }),
        ]),
        sourceStatus: "source-render-verified-reference",
        translationStatus: "source-render-verified-reference",
      }),
    ]),
  }),
] as const satisfies readonly AccidentsPlan[]);

export const ACCIDENTS_PLAN_DATA = ACCIDENTS_PLANS;
export const ACCIDENTS_PLAN_700 = ACCIDENTS_PLANS.find(
  plan => plan.price === 700
)!;
export const ACCIDENTS_PLAN_700_GROUPS = ACCIDENTS_PLAN_700.groups;

export function accidentsPlanData(price: AccidentsPlanPrice): AccidentsPlan {
  return (
    ACCIDENTS_PLANS.find(plan => plan.price === price) ?? ACCIDENTS_PLAN_700
  );
}

export const ACCIDENTS_PLANS_COPY = Object.freeze({
  ar: Object.freeze({
    selectPlanHeader: "اختر خطة التأمين",
    policyPrice: "سعر الوثيقة ، ر.ق",
    fixedPayment: "دفعة ثابتة",
    inclusiveCovers: "التغطيات المشمولة",
    insuranceLimit: "حدود التأمين",
    fromQar: "من ‎{price} ر.ق",
    qar: "ر.ق‎",
    insuranceLimitLabel: "حدود التأمين:",
    proceed: "متابعة",
    quoteBoundary:
      "لم يتم ربط الانتقال إلى عرض السعر؛ لم يحدث طلب أو إنشاء عرض.",
    helpBoundary:
      "خدمة المساعدة لدى QIC غير متصلة بهذه النسخة المحلية؛ لم يتم إرسال طلب تواصل.",
    back: "رجوع",
  }),
  en: Object.freeze({
    selectPlanHeader: "Select Plan",
    policyPrice: "Policy Price, QAR",
    fixedPayment: "Fixed payment",
    inclusiveCovers: "Inclusive Covers",
    insuranceLimit: "Insurance Limit",
    fromQar: "from QAR {price}",
    qar: "QAR",
    insuranceLimitLabel: "Insurance Limit:",
    proceed: "Proceed",
    quoteBoundary:
      "The quote handoff is not connected; no quote request or quote creation occurred.",
    helpBoundary:
      "QIC support is not connected to this local copy; no contact request was sent.",
    back: "Back",
  }),
} as const);

export function formatAccidentsPlanPrice(value: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(
    value
  );
}

export function accidentsPlanCopy(
  locale: AccidentsLocale,
  key: keyof (typeof ACCIDENTS_PLANS_COPY)["en"]
): string {
  return ACCIDENTS_PLANS_COPY[locale][key];
}
