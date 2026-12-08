type Destination = {
  name: string;
  country: string;
  slug: string;
  image: string;
};

type DestinationGroup = {
  destinations: Destination[];
};

const groups: DestinationGroup[] = [
  {
    destinations: [
      { name: "روما", country: "إيطاليا", slug: "italy/rome", image: "/qic-product-assets/521a441f8a1d11a79fd3.jpg" },
      { name: "البندقية", country: "إيطاليا", slug: "italy/venice", image: "/qic-product-assets/fe70b48f01ccdde7c7a8.jpg" },
      { name: "سانتوريني", country: "اليونان", slug: "greece/santorini", image: "/qic-product-assets/8325f7810df9182c4bfc.jpg" },
      { name: "لندن", country: "المملكة المتحدة", slug: "united-kingdom/london", image: "/qic-product-assets/ed9c598d7105e08966ba.jpg" },
    ],
  },
  {
    destinations: [
      { name: "لاس فيغاس", country: "الولايات المتحدة الأمريكية", slug: "united-states/las-vegas", image: "/qic-product-assets/fe70b48f01ccdde7c7a8.jpg" },
      { name: "ميامي", country: "الولايات المتحدة الأمريكية", slug: "united-states/miami", image: "/qic-product-assets/8325f7810df9182c4bfc.jpg" },
      { name: "لوس أنجلوس", country: "الولايات المتحدة الأمريكية", slug: "united-states/los-angeles", image: "/qic-product-assets/a138184ab12a6b0e95b0.png" },
      { name: "نيويورك", country: "الولايات المتحدة الأمريكية", slug: "united-states/new-york", image: "/qic-product-assets/3ab2cfa214747ad64ef8.jpg" },
    ],
  },
  {
    destinations: [
      { name: "شنجن", country: "الصين", slug: "china/shenzhen", image: "/qic-product-assets/ed9c598d7105e08966ba.jpg" },
      { name: "بانكوك", country: "تايلاند", slug: "thailand/bangkok", image: "/qic-product-assets/8325f7810df9182c4bfc.jpg" },
      { name: "سنغافورة", country: "سنغافورة", slug: "singapore/singapore", image: "/qic-product-assets/a138184ab12a6b0e95b0.png" },
      { name: "هونغ كونغ", country: "هونغ كونغ", slug: "hong-kong/hong-kong", image: "/qic-product-assets/3ab2cfa214747ad64ef8.jpg" },
    ],
  },
  {
    destinations: [
      { name: "مراكش", country: "المغرب", slug: "morocco/marrakech", image: "/qic-product-assets/521a441f8a1d11a79fd3.jpg" },
      { name: "شفشاون", country: "المغرب", slug: "morocco/chefchaouen", image: "/qic-product-assets/3ab2cfa214747ad64ef8.jpg" },
      { name: "لامو", country: "كينيا", slug: "kenya/lamu", image: "/qic-product-assets/8325f7810df9182c4bfc.jpg" },
      { name: "جزيرة نوسي بورها", country: "مدغشقر", slug: "madagascar/nosy-boraha", image: "/qic-product-assets/a138184ab12a6b0e95b0.png" },
    ],
  },
  {
    destinations: [
      { name: "جبل حفيت", country: "سلطنة عمان", slug: "oman/jebel-hafeet", image: "/qic-product-assets/3ab2cfa214747ad64ef8.jpg" },
      { name: "جزيرة مصيرة", country: "سلطنة عمان", slug: "oman/masirah-island", image: "/qic-product-assets/521a441f8a1d11a79fd3.jpg" },
      { name: "الربع الخالي", country: "الإمارات العربية المتحدة", slug: "united-arab-emirates/rub-al-khali", image: "/qic-product-assets/a138184ab12a6b0e95b0.png" },
      { name: "جبال الحجر", country: "سلطنة عمان", slug: "oman/al-hajar-mountains", image: "/qic-product-assets/8325f7810df9182c4bfc.jpg" },
    ],
  },
  {
    destinations: [
      { name: "تافوني", country: "فيجي", slug: "fiji/taveuni", image: "/qic-product-assets/3ab2cfa214747ad64ef8.jpg" },
      { name: "جزيرة الكنغر", country: "أستراليا", slug: "australia/kangaroo-island", image: "/qic-product-assets/521a441f8a1d11a79fd3.jpg" },
      { name: "الساحل الغربي", country: "نيوزيلندا", slug: "new-zealand/west-coast", image: "/qic-product-assets/a138184ab12a6b0e95b0.png" },
      { name: "جزيرة لورد هاو", country: "أستراليا", slug: "australia/lord-howe-island", image: "/qic-product-assets/fe70b48f01ccdde7c7a8.jpg" },
    ],
  },
  {
    destinations: [
      { name: "جزر تركس وكايكوس", country: "منطقة البحر الكاريبي", slug: "turks-and-caicos/turks-and-caicos", image: "/qic-product-assets/a138184ab12a6b0e95b0.png" },
      { name: "أنتيغوا", country: "منطقة البحر الكاريبي", slug: "antigua-and-barbuda/antigua", image: "/qic-product-assets/8325f7810df9182c4bfc.jpg" },
      { name: "بربادوس", country: "منطقة البحر الكاريبي", slug: "barbados/bridgetown", image: "/qic-product-assets/521a441f8a1d11a79fd3.jpg" },
      { name: "جزيرة كايمان الكبرى", country: "جزر كايمان", slug: "cayman-islands/grand-cayman", image: "/qic-product-assets/fe70b48f01ccdde7c7a8.jpg" },
    ],
  },
];

function cardMarkup(destination: Destination): string {
  return `<a class="destination-card" data-test="destination-card" data-v-7e7ae7c1="" data-v-8b621814="" href="https://qic.online/ar/travel/hotels/${destination.slug}"><img alt="${destination.name}" class="destination-card__image" data-v-8b621814="" decoding="async" loading="eager" src="${destination.image}"><div aria-hidden="true" class="destination-card__overlay" data-v-8b621814=""></div><div class="destination-card__content" data-v-8b621814=""><div class="destination-card__title-row" data-v-8b621814=""><h3 class="destination-card__title" data-v-8b621814="">${destination.name}</h3><span class="destination-card__icon" data-v-8b621814="" aria-hidden="true">‹</span></div><p class="destination-card__country" data-v-8b621814="">${destination.country}</p></div></a>`;
}

function renderGroup(section: HTMLElement, groupIndex: number): void {
  const grid = section.querySelector<HTMLElement>(".top-destinations__grid");
  if (!grid) return;
  const group = groups[groupIndex] ?? groups[0];
  grid.innerHTML = group.destinations.map(cardMarkup).join("");
  section.querySelectorAll<HTMLButtonElement>(".top-destinations .ds-tab").forEach((tab, index) => {
    const selected = index === groupIndex;
    tab.classList.toggle("ds-tab--active", selected);
    tab.setAttribute("aria-selected", String(selected));
  });
}

function install(): void {
  const markSections = () => {
    document.querySelectorAll<HTMLElement>(".top-destinations").forEach(section => {
      if (section.dataset.localHotelTabs === "ready") return;
      section.dataset.localHotelTabs = "ready";
      renderGroup(section, 0);
    });
  };

  document.addEventListener("click", event => {
    const target = event.target as Element;
    const tab = target.closest<HTMLButtonElement>(".top-destinations .ds-tab[data-test^='top-destinations-tabs-']");
    if (tab) {
      const section = tab.closest<HTMLElement>(".top-destinations");
      if (!section) return;
      event.preventDefault();
      event.stopPropagation();
      renderGroup(section, Number(tab.dataset.test?.split("-").pop() ?? 0));
      return;
    }
    const card = target.closest<HTMLAnchorElement>(".top-destinations .destination-card");
    if (card) {
      event.preventDefault();
      event.stopPropagation();
      window.location.assign(card.href);
    }
  }, true);

  markSections();
  new MutationObserver(markSections).observe(document.body, { childList: true, subtree: true });
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install, { once: true });
else install();
