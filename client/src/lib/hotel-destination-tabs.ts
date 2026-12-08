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
      { name: "نيويورك", country: "الولايات المتحدة", slug: "united-states/new-york", image: "/qic-product-assets/3ab2cfa214747ad64ef8.jpg" },
      { name: "ميامي", country: "الولايات المتحدة", slug: "united-states/miami", image: "/qic-product-assets/a138184ab12a6b0e95b0.png" },
      { name: "تورونتو", country: "كندا", slug: "canada/toronto", image: "/qic-product-assets/521a441f8a1d11a79fd3.jpg" },
      { name: "لاس فيغاس", country: "الولايات المتحدة", slug: "united-states/las-vegas", image: "/qic-product-assets/fe70b48f01ccdde7c7a8.jpg" },
    ],
  },
  {
    destinations: [
      { name: "طوكيو", country: "اليابان", slug: "japan/tokyo", image: "/qic-product-assets/3ab2cfa214747ad64ef8.jpg" },
      { name: "بالي", country: "إندونيسيا", slug: "indonesia/bali", image: "/qic-product-assets/a138184ab12a6b0e95b0.png" },
      { name: "بانكوك", country: "تايلاند", slug: "thailand/bangkok", image: "/qic-product-assets/8325f7810df9182c4bfc.jpg" },
      { name: "سنغافورة", country: "سنغافورة", slug: "singapore/singapore", image: "/qic-product-assets/ed9c598d7105e08966ba.jpg" },
    ],
  },
  {
    destinations: [
      { name: "مراكش", country: "المغرب", slug: "morocco/marrakech", image: "/qic-product-assets/521a441f8a1d11a79fd3.jpg" },
      { name: "القاهرة", country: "مصر", slug: "egypt/cairo", image: "/qic-product-assets/3ab2cfa214747ad64ef8.jpg" },
      { name: "كيب تاون", country: "جنوب أفريقيا", slug: "south-africa/cape-town", image: "/qic-product-assets/8325f7810df9182c4bfc.jpg" },
      { name: "زنجبار", country: "تنزانيا", slug: "tanzania/zanzibar", image: "/qic-product-assets/a138184ab12a6b0e95b0.png" },
    ],
  },
  {
    destinations: [
      { name: "دبي", country: "الإمارات", slug: "united-arab-emirates/dubai", image: "/qic-product-assets/3ab2cfa214747ad64ef8.jpg" },
      { name: "الدوحة", country: "قطر", slug: "qatar/doha", image: "/qic-product-assets/521a441f8a1d11a79fd3.jpg" },
      { name: "مسقط", country: "عُمان", slug: "oman/muscat", image: "/qic-product-assets/8325f7810df9182c4bfc.jpg" },
      { name: "عمّان", country: "الأردن", slug: "jordan/amman", image: "/qic-product-assets/fe70b48f01ccdde7c7a8.jpg" },
    ],
  },
  {
    destinations: [
      { name: "سيدني", country: "أستراليا", slug: "australia/sydney", image: "/qic-product-assets/3ab2cfa214747ad64ef8.jpg" },
      { name: "أوكلاند", country: "نيوزيلندا", slug: "new-zealand/auckland", image: "/qic-product-assets/521a441f8a1d11a79fd3.jpg" },
      { name: "فيجي", country: "فيجي", slug: "fiji/nadi", image: "/qic-product-assets/a138184ab12a6b0e95b0.png" },
      { name: "ملبورن", country: "أستراليا", slug: "australia/melbourne", image: "/qic-product-assets/fe70b48f01ccdde7c7a8.jpg" },
    ],
  },
  {
    destinations: [
      { name: "جزر المالديف", country: "المالديف", slug: "maldives/maldives", image: "/qic-product-assets/a138184ab12a6b0e95b0.png" },
      { name: "بربادوس", country: "بربادوس", slug: "barbados/bridgetown", image: "/qic-product-assets/8325f7810df9182c4bfc.jpg" },
      { name: "سانت لوسيا", country: "سانت لوسيا", slug: "saint-lucia/castries", image: "/qic-product-assets/521a441f8a1d11a79fd3.jpg" },
      { name: "جامايكا", country: "جامايكا", slug: "jamaica/montego-bay", image: "/qic-product-assets/fe70b48f01ccdde7c7a8.jpg" },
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
      renderGroup(section, Number(tab.dataset.test?.split("-").pop() ?? 0));
      return;
    }
    const card = target.closest<HTMLAnchorElement>(".top-destinations .destination-card");
    if (card) {
      event.preventDefault();
      window.location.assign(card.href);
    }
  }, true);

  markSections();
  new MutationObserver(markSections).observe(document.body, { childList: true, subtree: true });
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install, { once: true });
else install();
