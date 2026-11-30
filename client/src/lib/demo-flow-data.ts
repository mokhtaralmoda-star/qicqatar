import type { Locale } from "@/lib/local-pages";

export type LocalizedText = Record<Locale, string>;

export type DemoChoice = {
  id: string;
  label: LocalizedText;
  description: LocalizedText;
};

export type DemoFlowProduct = {
  profiles: [DemoChoice, DemoChoice, DemoChoice];
  coverages: [DemoChoice, DemoChoice, DemoChoice];
  addons?: [DemoChoice, DemoChoice];
};

/**
 * These are deliberately fixed examples. They are not quote inputs and must
 * never be expanded into personal, financial, identity, or booking fields.
 */
export const demoFlowData: Record<string, DemoFlowProduct> = {
  car: {
    profiles: [
      {
        id: "city-hatchback",
        label: { ar: "سيارة مدينة صغيرة", en: "City hatchback" },
        description: { ar: "مثال ثابت لسيارة للاستخدام اليومي", en: "A fixed everyday vehicle example" },
      },
      {
        id: "family-suv",
        label: { ar: "سيارة عائلية متعددة الاستخدام", en: "Family SUV" },
        description: { ar: "مثال ثابت لسيارة عائلية", en: "A fixed family vehicle example" },
      },
      {
        id: "weekend-4x4",
        label: { ar: "مركبة للرحلات الأسبوعية", en: "Weekend 4x4" },
        description: { ar: "مثال ثابت لمركبة للترفيه", en: "A fixed leisure vehicle example" },
      },
    ],
    coverages: [
      { id: "third-party-example", label: { ar: "مسؤولية تجاه الغير", en: "Third-party example" }, description: { ar: "توضيح تغطية المسؤولية فقط", en: "An illustration of liability cover" } },
      { id: "own-damage-example", label: { ar: "أضرار المركبة", en: "Own-damage example" }, description: { ar: "توضيح لحماية أضرار المركبة", en: "An illustration of vehicle damage cover" } },
      { id: "roadside-example", label: { ar: "مساعدة على الطريق", en: "Roadside assistance example" }, description: { ar: "توضيح لخدمات المساعدة", en: "An illustration of assistance services" } },
    ],
    addons: [
      { id: "glass-example", label: { ar: "حماية الزجاج — مثال", en: "Glass cover sample" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
      { id: "replacement-car-example", label: { ar: "مركبة بديلة — مثال", en: "Replacement car sample" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
    ],
  },
  visitors: {
    profiles: [
      { id: "short-solo-visit", label: { ar: "زيارة قصيرة لفرد", en: "Short solo visit" }, description: { ar: "إقامة تجريبية لمدة قصيرة", en: "A fixed short-stay example" } },
      { id: "family-visit", label: { ar: "زيارة عائلية", en: "Family visit" }, description: { ar: "مجموعة تجريبية لمدة متوسطة", en: "A fixed family-group example" } },
      { id: "extended-group-visit", label: { ar: "زيارة جماعية ممتدة", en: "Extended group visit" }, description: { ar: "إقامة تجريبية لمدة أطول", en: "A fixed extended-stay example" } },
    ],
    coverages: [
      { id: "visitor-assistance", label: { ar: "مساعدة الزائر", en: "Visitor assistance example" }, description: { ar: "توضيح لخدمات المساعدة", en: "An illustration of visitor assistance" } },
      { id: "baggage-example", label: { ar: "الأمتعة — مثال", en: "Baggage example" }, description: { ar: "توضيح لحماية الأمتعة", en: "An illustration of baggage cover" } },
      { id: "visit-interruption", label: { ar: "انقطاع الزيارة — مثال", en: "Visit interruption example" }, description: { ar: "توضيح لخيار انقطاع الرحلة", en: "An illustration of interruption support" } },
    ],
    addons: [
      { id: "extended-assistance", label: { ar: "مساعدة إضافية — مثال", en: "Extended assistance sample" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
      { id: "baggage-extension", label: { ar: "إضافة أمتعة — مثال", en: "Baggage extension sample" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
    ],
  },
  travel: {
    profiles: [
      { id: "gulf-weekend", label: { ar: "رحلة قصيرة في المنطقة", en: "Gulf weekend" }, description: { ar: "وجهة إقليمية ورحلة ترفيهية قصيرة", en: "A regional destination and short leisure trip" } },
      { id: "worldwide-leisure", label: { ar: "رحلة ترفيهية دولية", en: "Worldwide leisure" }, description: { ar: "وجهة دولية ورحلة ترفيهية", en: "An international destination and leisure trip" } },
      { id: "multi-stop-year", label: { ar: "رحلات متعددة خلال العام", en: "Multi-stop annual sample" }, description: { ar: "مثال ثابت لرحلات متعددة", en: "A fixed multi-trip example" } },
    ],
    coverages: [
      { id: "trip-cancellation", label: { ar: "إلغاء الرحلة — مثال", en: "Trip cancellation illustration" }, description: { ar: "توضيح لخيار إلغاء الرحلة", en: "An illustration of cancellation support" } },
      { id: "travel-baggage", label: { ar: "الأمتعة أثناء السفر", en: "Travel baggage example" }, description: { ar: "توضيح لحماية الأمتعة", en: "An illustration of baggage protection" } },
      { id: "travel-assistance", label: { ar: "مساعدة السفر", en: "Travel assistance example" }, description: { ar: "توضيح لخدمات المساعدة", en: "An illustration of travel assistance" } },
    ],
    addons: [
      { id: "activity-extension", label: { ar: "أنشطة إضافية — مثال", en: "Activity extension sample" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
      { id: "electronics-transit", label: { ar: "أجهزة أثناء السفر — مثال", en: "Electronics in transit sample" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
    ],
  },
  hotels: {
    profiles: [
      { id: "doha-two-night", label: { ar: "وجهة إقليمية · ليلتان · غرفة قياسية", en: "Regional destination · 2 nights · standard room" }, description: { ar: "مثال وجهة وإقامة ثابت — دون فندق أو مخزون حقيقي", en: "A fixed stay example — no real hotel or inventory" } },
      { id: "gulf-four-night", label: { ar: "وجهة إقليمية · 4 ليالٍ · جناح عائلي", en: "Regional destination · 4 nights · family suite" }, description: { ar: "مثال ثابت للحجز التوضيحي فقط", en: "A fixed booking illustration only" } },
      { id: "international-seven-night", label: { ar: "وجهة دولية · 7 ليالٍ · غرفة ميسّرة", en: "International destination · 7 nights · accessible room" }, description: { ar: "مثال ثابت بلا توفر أو سعر فعلي", en: "A fixed example with no live availability or price" } },
    ],
    coverages: [
      { id: "room-booking-illustration", label: { ar: "اختيار الغرفة — مثال", en: "Room selection illustration" }, description: { ar: "توضيح لمسار اختيار الغرفة", en: "An illustration of room selection" } },
      { id: "flexible-cancellation-illustration", label: { ar: "إلغاء مرن — مثال", en: "Flexible cancellation illustration" }, description: { ar: "توضيح لخيار الإلغاء", en: "An illustration of a cancellation option" } },
      { id: "hotel-assistance-illustration", label: { ar: "مساعدة الإقامة — مثال", en: "Stay assistance illustration" }, description: { ar: "توضيح لخدمات المساعدة", en: "An illustration of stay assistance" } },
    ],
    addons: [
      { id: "breakfast-illustration", label: { ar: "خيار إفطار — مثال", en: "Breakfast option sample" }, description: { ar: "إضافة ثابتة للعرض فقط، دون مخزون حقيقي", en: "A fixed demo add-on, with no real inventory" } },
      { id: "late-checkout-illustration", label: { ar: "مغادرة متأخرة — مثال", en: "Late checkout sample" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
    ],
  },
  "life-health": {
    profiles: [
      { id: "individual-protection", label: { ar: "حماية فردية", en: "Individual protection" }, description: { ar: "مثال ثابت بلا معلومات صحية أو شخصية", en: "A fixed example with no health or personal data" } },
      { id: "family-protection", label: { ar: "حماية عائلية", en: "Family protection" }, description: { ar: "مثال توضيحي للأسرة فقط", en: "A family illustration only" } },
      { id: "income-continuity", label: { ar: "استمرارية الدخل — مثال", en: "Income continuity sample" }, description: { ar: "مثال ثابت بلا سجلات مالية", en: "A fixed example with no financial records" } },
    ],
    coverages: [
      { id: "life-protection", label: { ar: "حماية الحياة — مثال", en: "Life protection example" }, description: { ar: "توضيح عام للحماية", en: "A general protection illustration" } },
      { id: "family-support", label: { ar: "دعم الأسرة — مثال", en: "Family support illustration" }, description: { ar: "توضيح لدعم الأسرة", en: "An illustration of family support" } },
      { id: "critical-support", label: { ar: "دعم إضافي — مثال", en: "Additional support illustration" }, description: { ar: "توضيح عام بلا بيانات صحية", en: "A general illustration with no health data" } },
    ],
    addons: [
      { id: "protection-review", label: { ar: "مراجعة الحماية — مثال", en: "Protection review sample" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
      { id: "family-extension", label: { ar: "تمديد عائلي — مثال", en: "Family extension sample" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
    ],
  },
  home: {
    profiles: [
      { id: "apartment-contents", label: { ar: "محتويات شقة — مثال", en: "Apartment contents sample" }, description: { ar: "نوع عقار ثابت دون عنوان", en: "A fixed property type with no address" } },
      { id: "villa-contents", label: { ar: "محتويات فيلا — مثال", en: "Villa contents sample" }, description: { ar: "نوع عقار ثابت دون عنوان", en: "A fixed property type with no address" } },
      { id: "rented-contents", label: { ar: "محتويات عقار مستأجر", en: "Rental contents sample" }, description: { ar: "مثال ثابت للفئة فقط", en: "A fixed category example only" } },
    ],
    coverages: [
      { id: "contents-cover", label: { ar: "محتويات المنزل", en: "Home contents example" }, description: { ar: "توضيح لحماية المحتويات", en: "An illustration of contents cover" } },
      { id: "accidental-damage", label: { ar: "أضرار عرضية — مثال", en: "Accidental damage example" }, description: { ar: "توضيح للأضرار العرضية", en: "An illustration of accidental damage" } },
      { id: "temporary-accommodation", label: { ar: "سكن مؤقت — مثال", en: "Temporary accommodation example" }, description: { ar: "توضيح لخيار السكن المؤقت", en: "An illustration of temporary accommodation" } },
    ],
    addons: [
      { id: "valuables-category", label: { ar: "فئة مقتنيات ثمينة — مثال", en: "Valuables category sample" }, description: { ar: "فئة ثابتة بلا تفاصيل مقتنيات", en: "A fixed category with no item details" } },
      { id: "away-from-home", label: { ar: "خارج المنزل — مثال", en: "Away-from-home sample" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
    ],
  },
  accidents: {
    profiles: [
      { id: "everyday-activity", label: { ar: "نشاط يومي", en: "Everyday activity" }, description: { ar: "مثال ثابت للحياة اليومية", en: "A fixed everyday example" } },
      { id: "commuter", label: { ar: "تنقّل يومي", en: "Commuter sample" }, description: { ar: "مثال ثابت للتنقل", en: "A fixed commuting example" } },
      { id: "active-leisure", label: { ar: "ترفيه نشط", en: "Active leisure" }, description: { ar: "مثال ثابت للأنشطة الترفيهية", en: "A fixed leisure activity example" } },
    ],
    coverages: [
      { id: "accident-support", label: { ar: "دعم الحوادث — مثال", en: "Accident support example" }, description: { ar: "توضيح عام للحماية", en: "A general protection illustration" } },
      { id: "recovery-support", label: { ar: "دعم التعافي — مثال", en: "Recovery support example" }, description: { ar: "توضيح لخيار دعم التعافي", en: "An illustration of recovery support" } },
      { id: "worldwide-activity", label: { ar: "نشاط عالمي — مثال", en: "Worldwide activity example" }, description: { ar: "توضيح لخيار نطاق أوسع", en: "An illustration of broader activity cover" } },
    ],
    addons: [
      { id: "active-leisure-extension", label: { ar: "تمديد الترفيه النشط — مثال", en: "Active leisure extension" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
      { id: "travel-accident-extension", label: { ar: "تمديد السفر — مثال", en: "Travel extension sample" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
    ],
  },
  boat: {
    profiles: [
      { id: "compact-day-boat", label: { ar: "قارب نهاري صغير", en: "Compact day boat" }, description: { ar: "نوع وحجم ثابتان دون تسجيل", en: "A fixed type and size with no registration" } },
      { id: "mid-size-cruiser", label: { ar: "قارب رحلات متوسط", en: "Mid-size cruiser" }, description: { ar: "مثال ثابت دون بيانات قارب", en: "A fixed example with no craft details" } },
      { id: "large-yacht", label: { ar: "يخت كبير — مثال", en: "Large yacht sample" }, description: { ar: "مثال توضيحي بلا رقم تسجيل", en: "An illustration with no registration number" } },
    ],
    coverages: [
      { id: "hull-example", label: { ar: "هيكل القارب — مثال", en: "Hull example" }, description: { ar: "توضيح لحماية الهيكل", en: "An illustration of hull cover" } },
      { id: "marine-liability", label: { ar: "مسؤولية بحرية — مثال", en: "Marine liability example" }, description: { ar: "توضيح للمسؤولية", en: "An illustration of liability cover" } },
      { id: "marine-assistance", label: { ar: "مساعدة بحرية — مثال", en: "Marine assistance example" }, description: { ar: "توضيح لخدمات المساعدة", en: "An illustration of assistance services" } },
    ],
    addons: [
      { id: "personal-effects-boat", label: { ar: "مقتنيات شخصية — مثال", en: "Personal effects sample" }, description: { ar: "إضافة ثابتة بلا تفاصيل مقتنيات", en: "A fixed add-on with no item details" } },
      { id: "tender-example", label: { ar: "قارب تابع — مثال", en: "Tender sample" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
    ],
  },
  golf: {
    profiles: [
      { id: "local-club-set", label: { ar: "مجموعة مضارب · ملعب محلي", en: "Club set · local course" }, description: { ar: "مثال ثابت للمعدات والمنطقة", en: "A fixed equipment and region example" } },
      { id: "regional-travel-set", label: { ar: "معدات سفر · ملعب إقليمي", en: "Travel set · regional course" }, description: { ar: "مثال ثابت لانتقال المعدات", en: "A fixed equipment travel example" } },
      { id: "international-bag", label: { ar: "حقيبة معدات · ملعب دولي", en: "Equipment bag · international course" }, description: { ar: "مثال ثابت بلا أسماء أو حجوزات", en: "A fixed example with no names or bookings" } },
    ],
    coverages: [
      { id: "golf-equipment", label: { ar: "معدات الغولف — مثال", en: "Golf equipment example" }, description: { ar: "توضيح لحماية المعدات", en: "An illustration of equipment cover" } },
      { id: "course-activity", label: { ar: "نشاط الملعب — مثال", en: "Course activity example" }, description: { ar: "توضيح للنشاط في الملعب", en: "An illustration of course activity cover" } },
      { id: "golf-transit", label: { ar: "نقل المعدات — مثال", en: "Equipment transit example" }, description: { ar: "توضيح أثناء الانتقال", en: "An illustration of transit cover" } },
    ],
    addons: [
      { id: "golf-travel-extension", label: { ar: "تمديد السفر — مثال", en: "Golf travel extension" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
      { id: "golf-accessories", label: { ar: "إكسسوارات — مثال", en: "Accessories sample" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
    ],
  },
  business: {
    profiles: [
      { id: "small-retail", label: { ar: "تجزئة · نشاط صغير", en: "Retail · small sample" }, description: { ar: "قطاع وحجم ثابتان بلا اسم منشأة", en: "A fixed sector and scale with no business name" } },
      { id: "growing-services", label: { ar: "خدمات مهنية · نشاط نامٍ", en: "Professional services · growing sample" }, description: { ar: "مثال ثابت بلا بيانات مالية", en: "A fixed example with no financial records" } },
      { id: "multi-site-hospitality", label: { ar: "ضيافة · نشاط متعدد المواقع", en: "Hospitality · multi-site sample" }, description: { ar: "مثال ثابت بلا عناوين أو سجلات", en: "A fixed example with no addresses or records" } },
    ],
    coverages: [
      { id: "business-property", label: { ar: "ممتلكات ومحتويات النشاط", en: "Property and contents" }, description: { ar: "توضيح لحماية الممتلكات", en: "An illustration of property cover" } },
      { id: "business-liability", label: { ar: "مسؤولية النشاط — مثال", en: "Business liability illustration" }, description: { ar: "توضيح للمسؤولية", en: "An illustration of liability cover" } },
      { id: "business-interruption", label: { ar: "انقطاع النشاط — مثال", en: "Business interruption illustration" }, description: { ar: "توضيح لاستمرارية النشاط", en: "An illustration of continuity support" } },
    ],
    addons: [
      { id: "portable-equipment", label: { ar: "معدات متنقلة — مثال", en: "Portable equipment sample" }, description: { ar: "إضافة ثابتة بلا أرقام أو فواتير", en: "A fixed add-on with no serials or invoices" } },
      { id: "cyber-illustration", label: { ar: "مرونة رقمية — مثال", en: "Digital resilience sample" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
    ],
  },
  school: {
    profiles: [
      { id: "one-term", label: { ar: "فصل دراسي واحد — مثال", en: "One-term sample" }, description: { ar: "فترة ثابتة بلا بيانات طفل", en: "A fixed period with no child data" } },
      { id: "annual-school", label: { ar: "عام دراسي — مثال", en: "Annual school sample" }, description: { ar: "مثال ثابت بلا سجلات مدرسية", en: "A fixed example with no school records" } },
      { id: "multi-term", label: { ar: "عدة فصول — مثال", en: "Multi-term sample" }, description: { ar: "مثال توضيحي للفترة فقط", en: "A period illustration only" } },
    ],
    coverages: [
      { id: "fee-continuity", label: { ar: "استمرارية الرسوم", en: "Fee continuity" }, description: { ar: "توضيح عام لحماية الرسوم", en: "A general fee-protection illustration" } },
      { id: "school-year-support", label: { ar: "دعم العام الدراسي", en: "School-year support" }, description: { ar: "توضيح لدعم الفترة الدراسية", en: "An illustration of school-year support" } },
      { id: "education-interruption", label: { ar: "انقطاع الدراسة — مثال", en: "Study interruption example" }, description: { ar: "توضيح لخيار الانقطاع", en: "An illustration of interruption support" } },
    ],
    addons: [
      { id: "transport-extension", label: { ar: "النقل المدرسي — مثال", en: "School transport sample" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
      { id: "activities-extension", label: { ar: "الأنشطة — مثال", en: "Activities sample" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
    ],
  },
  retirement: {
    profiles: [
      { id: "near-term-transition", label: { ar: "انتقال قريب", en: "Near-term transition" }, description: { ar: "أفق زمني ثابت دون توقعات", en: "A fixed time horizon with no projections" } },
      { id: "mid-term-planning", label: { ar: "تخطيط متوسط الأجل", en: "Mid-term planning" }, description: { ar: "مثال ثابت دون عوائد متوقعة", en: "A fixed example with no projected returns" } },
      { id: "long-term-planning", label: { ar: "تخطيط طويل الأجل", en: "Long-term planning" }, description: { ar: "هدف توضيحي ثابت فقط", en: "A fixed goal illustration only" } },
    ],
    coverages: [
      { id: "income-continuity-retirement", label: { ar: "استمرارية الدخل — مثال", en: "Income continuity illustration" }, description: { ar: "توضيح عام بلا مبالغ أو عوائد", en: "A general illustration with no amounts or returns" } },
      { id: "life-protection-retirement", label: { ar: "حماية الحياة — مثال", en: "Life protection illustration" }, description: { ar: "توضيح عام للحماية", en: "A general protection illustration" } },
      { id: "flexible-plan-retirement", label: { ar: "خطة مرنة — مثال", en: "Flexible plan example" }, description: { ar: "توضيح عام بلا سجلات مالية", en: "A general illustration with no financial records" } },
    ],
    addons: [
      { id: "retirement-review", label: { ar: "مراجعة الخطة — مثال", en: "Plan review sample" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
      { id: "retirement-family", label: { ar: "دعم الأسرة — مثال", en: "Family support sample" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
    ],
  },
  education: {
    profiles: [
      { id: "early-planning", label: { ar: "تخطيط مبكر — مثال", en: "Early planning sample" }, description: { ar: "أفق زمني ثابت بلا بيانات طفل", en: "A fixed horizon with no child data" } },
      { id: "middle-horizon", label: { ar: "أفق متوسط — مثال", en: "Middle horizon sample" }, description: { ar: "خطة توضيحية بلا سجلات شخصية", en: "A plan illustration with no personal records" } },
      { id: "future-study", label: { ar: "دراسة مستقبلية — مثال", en: "Future study sample" }, description: { ar: "مثال ثابت بلا عوائد متوقعة", en: "A fixed example with no projected returns" } },
    ],
    coverages: [
      { id: "education-continuity", label: { ar: "استمرارية التعليم", en: "Education continuity" }, description: { ar: "توضيح عام لاستمرارية الخطة", en: "A general continuity illustration" } },
      { id: "education-milestone", label: { ar: "دعم المراحل — مثال", en: "Milestone support" }, description: { ar: "توضيح لدعم المراحل", en: "An illustration of milestone support" } },
      { id: "flexible-education-plan", label: { ar: "خطة مرنة — مثال", en: "Flexible plan example" }, description: { ar: "توضيح عام بلا أرقام أو سجلات", en: "A general illustration with no amounts or records" } },
    ],
    addons: [
      { id: "study-transition", label: { ar: "انتقال دراسي — مثال", en: "Study transition sample" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
      { id: "education-review", label: { ar: "مراجعة الخطة — مثال", en: "Education plan review" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
    ],
  },
  bills: {
    profiles: [
      { id: "home-utilities", label: { ar: "مرافق المنزل", en: "Home utilities sample" }, description: { ar: "فئة مرافق ثابتة بلا عنوان أو حساب", en: "A fixed utility category with no address or account" } },
      { id: "connectivity-bills", label: { ar: "فواتير الاتصال", en: "Connectivity bills sample" }, description: { ar: "مثال ثابت بلا رقم أو مزود", en: "A fixed example with no number or provider" } },
      { id: "essential-services", label: { ar: "خدمات أساسية", en: "Essential services sample" }, description: { ar: "فئة ثابتة للعرض فقط", en: "A fixed category for the demo only" } },
    ],
    coverages: [
      { id: "bill-continuity", label: { ar: "استمرارية الفواتير", en: "Bill continuity" }, description: { ar: "توضيح عام لاستمرارية السداد", en: "A general bill-continuity illustration" } },
      { id: "temporary-interruption-bills", label: { ar: "انقطاع مؤقت — مثال", en: "Temporary interruption" }, description: { ar: "توضيح لخيار الانقطاع", en: "An illustration of interruption support" } },
      { id: "essential-support-bills", label: { ar: "دعم الخدمات الأساسية", en: "Essential services support" }, description: { ar: "توضيح عام بلا بيانات حساب", en: "A general illustration with no account data" } },
    ],
    addons: [
      { id: "additional-category", label: { ar: "فئة إضافية — مثال", en: "Additional category sample" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
      { id: "bill-reminder", label: { ar: "تذكير الفواتير — مثال", en: "Bill reminder sample" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
    ],
  },
  gadget: {
    profiles: [
      { id: "phone-category", label: { ar: "هاتف — فئة نموذجية", en: "Phone sample" }, description: { ar: "فئة جهاز ثابتة بلا رقم تسلسلي أو فاتورة", en: "A fixed device category with no serial or invoice" } },
      { id: "laptop-category", label: { ar: "حاسوب محمول — فئة نموذجية", en: "Laptop sample" }, description: { ar: "مثال ثابت بلا بيانات جهاز", en: "A fixed example with no device details" } },
      { id: "tablet-category", label: { ar: "جهاز لوحي — فئة نموذجية", en: "Tablet sample" }, description: { ar: "فئة ثابتة للعرض فقط", en: "A fixed category for the demo only" } },
    ],
    coverages: [
      { id: "gadget-accidental", label: { ar: "أضرار عرضية — مثال", en: "Accidental damage" }, description: { ar: "توضيح لحماية الأضرار", en: "An illustration of accidental damage cover" } },
      { id: "gadget-theft", label: { ar: "سرقة — مثال", en: "Theft illustration" }, description: { ar: "توضيح عام للحماية", en: "A general protection illustration" } },
      { id: "gadget-repair", label: { ar: "إصلاح الشاشة — مثال", en: "Screen or repair support" }, description: { ar: "توضيح لخيار الإصلاح", en: "An illustration of repair support" } },
    ],
    addons: [
      { id: "gadget-travel", label: { ar: "استخدام أثناء السفر — مثال", en: "Travel cover sample" }, description: { ar: "إضافة ثابتة للعرض فقط", en: "A fixed add-on for the demo only" } },
      { id: "gadget-accessories", label: { ar: "ملحقات — مثال", en: "Accessories sample" }, description: { ar: "فئة ثابتة بلا فواتير أو أرقام", en: "A fixed category with no invoices or serials" } },
    ],
  },
};

export function demoFlowFor(productId: string): DemoFlowProduct {
  return demoFlowData[productId] ?? demoFlowData.car;
}
