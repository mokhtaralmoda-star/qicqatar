import assetMap from "./qic-asset-map.json";

export const QIC = "https://qic.online";
export const CDN = "https://portal.static.qic.online/13eb2dba/_qatarnuxt/";
export const official = (path: string) => `${QIC}/en${path}`;
export const image = (name: string) =>
  (assetMap as Record<string, string>)[name] ?? `${CDN}${name}`;

export const products = [
  { label: "Home", image: "home.BRpVxeiF.png", path: "/home-insurance" },
  {
    label: "Accidents",
    image: "pab.U_uJtWoh.png",
    path: "/personal-accident-insurance",
  },
  { label: "Boat", image: "boat.d71VKVw_.png", path: "/boat-yacht-insurance" },
  { label: "Golf", image: "golf.B48MV3vx.png", path: "/golf-insurance" },
  {
    label: "Business",
    image: "business.PLrtRhQ4.png",
    path: "/business-shield",
  },
  {
    label: "School fees",
    image: "school.B5zmHPYI.png",
    path: "/product/school-fees",
  },
  {
    label: "Retirement",
    image: "retirement.D0blSIzq.png",
    path: "/retirement-insurance",
  },
  {
    label: "Education",
    image: "education.D3yVyN4L.png",
    path: "/education-insurance",
  },
  {
    label: "Bill protect",
    image: "bill-porect.CKosIjUz.png",
    path: "/product/bill-protect",
  },
  {
    label: "Gadget",
    image: "gadget.C8q6nlwF.png",
    path: "/product/gadget-insurance",
  },
];

export const awards = [
  {
    title: "Best Insurance App in Qatar",
    source: "The Asset Triple A Digital Awards 2026",
  },
  { title: "Insurer of the Year in MENA", source: "MENA II Awards 2026" },
  {
    title: "Mobile App Innovation Award",
    source: "The Digital Insurance MENA Awards 2026",
  },
  {
    title: "Best Travel Insurance Company Qatar",
    source: "Global Banking & Finance Awards 2026",
  },
];

export const reviews = [
  {
    text: "I recently purchased a travel insurance policy from Qatar Insurance Company (QIC), and I must say, I am extremely satisfied with their service",
    name: "Muhammad Baqir",
    date: "21 May 2024",
    avatar: "muhammad-baqir.BKU9ofn0.png",
  },
  {
    text: "Creating my insurance and managing it has become so convenient through the QIC App. Just with a click of a button I can do everything without needing to have physical paperwork!",
    name: "Mohannad Ibrahim Bitar",
    date: "Owner @thisisqatar",
    avatar: "mohannad-ibrahim-bitar.lz0T9RRy.png",
    highlighted: true,
  },
  {
    text: "I want to express my gratitude for the exceptional service provided by QIC. I have always been impressed by the professionalism, dedication, and integrity shown by your team in handling my insurance needs",
    name: "Abdulaziz Khalid Buhusain",
    date: "QTRCars",
    avatar: "abdulaziz-khalid-buhusain.C25UYx19.png",
    highlighted: true,
  },
  {
    text: "I have applied my insurance here and it was really amazing to know that this insurance company is a non-hassle and you are always getting a quick response from their staff",
    name: "Rona Junio",
    date: "12 Jan 2024",
    avatar: "rona-junio.Bs_crgNT.png",
  },
  {
    text: "One minute can complete the purchase online. The service for claim is also awesome. Only one week, I received the claimed payment",
    name: "Sunny Chang",
    date: "10 Oct 2024",
    avatar: "sunny-chang.CnswwPb4.png",
  },
  {
    text: "One of the best insurance companies. Ahmad made it so easy and he is so dedicated to what he is doing, he is great add to the team",
    name: "Tariq Saber",
    date: "17 Mar 2025",
    avatar: "tariq-saber.BlJ3BtKk.png",
  },
  {
    text: "Whether you’re traveling domestically or internationally, consider investing in travel insurance to ensure you’re covered in case things don’t go as planned",
    name: "Amal Abdulmalik",
    date: "Journalist, writer",
    avatar: "amal-amalabdulmalik.B0raVh2n.png",
    highlighted: true,
  },
  {
    text: "Very good company with easy access and fast processing of transactions online and through WhatsApp",
    name: "Oufa Ghapn",
    date: "30 Aug 2024",
    avatar: "oufa-ghapn.DLaCBGiu.png",
  },
  {
    text: "Fast and reliable, in just less 5 mins i have insured",
    name: "Arnold Aguas",
    date: "25 Apr 2025",
    avatar: "arnold-aguas.ClU0KOyL.png",
  },
  {
    text: "I had a great experience purchasing travel insurance from Qatar Insurance Company. The online process was quick and easy!",
    name: "Zahid Hussain",
    date: "7 Dec 2024",
    avatar: "zahid-hussain.DceQC4si.png",
  },
];

export const promos = [
  {
    title: "Get QIC App",
    description: "Insurance, cars, and city services all in one place",
    action: "Download app",
    href: "https://app.qic.online/en",
    image: "get_qic_app_en.BnWJdB8Z.webp",
    theme: "app",
  },
  {
    title: "Secure your child’s future",
    description: "Because their education is your best investment",
    action: "Learn more",
    href: official("/product/school-fees"),
    image: "school-item.Co3n1xPi.png",
    theme: "school",
  },
  {
    title: "Join QIC Coins loyalty program",
    description: "Earn Coins across QIC and redeem for rewards in our app",
    action: "Explore",
    href: official("/coins"),
    image: "coins_mobile.BRnyCVvL.webp",
    theme: "coins",
  },
  {
    title: "Secure your family's future",
    description: "Because smart life insurance works for you",
    action: "Learn more",
    href: official("/life-classic"),
    image: "life_classic.C8XtNi8s.webp",
    theme: "family",
  },
];

export const legacySlides = [
  {
    title: "We've been insuring you for six decades",
    image: "Since_1964.Dj5_FfvM.png",
  },
  {
    title: "We are Qatar’s first online insurer",
    image: "Number_1_mobile.CrOhVc7w.png",
  },
  {
    title: "The leading insurer in the GCC",
    image: "Shield_star.P_xS71yO.png",
  },
];
