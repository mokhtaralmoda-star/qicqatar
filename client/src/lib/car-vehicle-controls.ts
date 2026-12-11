import { captureForPath } from "./original-flow-pages";
import {
  setCarVehicleExtras,
  setCarVehicleNotice,
} from "./car-vehicle-extras";
import { openCarHintPopup } from "./car-hint-popup";
import { openCarIstimaraModal } from "./car-istimara-modal";
import { sendFlowData } from "./flow-data";
import {
  CarCatalogError,
  createCarVehicleCatalogClient,
  type CarCatalogOption,
  type CarModelProps,
} from "./car-vehicle-catalog";
import {
  getCarPublicVehicleSelection,
  setCarPublicVehicleSelection,
} from "./car-vehicle-state";
import {
  isValidPlateNumber,
  lookupVehicle,
  normalizePlateNumber,
} from "./car-plate-lookup";

export type CarLocale = "ar" | "en";
export type CarTab = "automatic" | "manual";
export type CarVehicleField =
  | "make"
  | "model"
  | "modelYear"
  | "seats"
  | "cylinders";

export type CarVehicleSelection = {
  make: string | null;
  model: string | null;
  modelYear: string | null;
  seats: string | null;
  cylinders: string | null;
};

export type CarMake = {
  label: string;
  group?: string;
};

export type CarModelGroup = {
  label: string;
  count?: number;
  models?: string[];
  children?: string[];
};

/**
 * The supplied catalog is intentionally a data-only dependency.  The optional
 * modelGroups field lets a richer public catalog retain the source's grouped
 * model popup without making a group/count part of a selected model value.
 */
export type CarVehicleCatalog = {
  makes: CarMake[];
  models: Record<string, string[]>;
  years: Record<string, string[]>;
  seats: Record<string, string[]>;
  cylinders: Record<string, string[]>;
  modelGroups?: Record<string, CarModelGroup[]>;
};

export type CarVehicleControlsContext = {
  locale: CarLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
};

export type VinValidation = {
  valid: boolean;
  normalized: string;
  reason: "empty" | "length" | "characters" | "letters-and-digits" | "valid";
};

type GlobValue = string | { default?: unknown } | undefined;

const carUiHtml = import.meta.glob<GlobValue>("./car-ui/*.html", {
  eager: true,
  query: "?raw",
  import: "default",
});

const FIELD_TESTS: Record<CarVehicleField, string> = {
  make: "make-input",
  model: "model-input",
  modelYear: "model-year-input",
  seats: "seats-input",
  cylinders: "cylinders-input",
};

const FIELD_ORDER: readonly CarVehicleField[] = [
  "make",
  "model",
  "modelYear",
  "seats",
  "cylinders",
];

const REQUIRED_FIELDS = new Set<CarVehicleField>([
  "make",
  "model",
  "seats",
  "cylinders",
]);

const FIELD_DEPENDENCIES: Record<CarVehicleField, readonly CarVehicleField[]> =
  {
    make: [],
    model: ["make"],
    modelYear: ["make", "model"],
    // Model year is nullable in the public schema. A catalog may still have no
    // entries for a null year, but the optional field must not be made required.
    seats: ["make", "model"],
    // The source enables cylinders once a model is chosen (props list).
    cylinders: ["make", "model"],
  };

const installedRoots = new WeakMap<HTMLElement, () => void>();

const copy = {
  ar: {
    noCatalog:
      "قائمة السيارات الأصلية غير متاحة في النسخة المحلية؛ لا نعرض خيارات غير موثقة.",
    catalogUnavailable:
      "تعذر تحميل قائمة السيارات العامة؛ لا نعرض خيارات غير موثقة.",
    noPanel:
      "لوحة الخيارات الأصلية لهذه الخطوة غير متاحة في النسخة المحلية؛ لا نعرض خيارات بديلة.",
    noDependency:
      "اختر بيانات السيارة السابقة أولاً لعرض الخيارات الأصلية المتاحة.",
    noObservedOptions:
      "لا توجد خيارات أصلية ملتقطة لهذا الاختيار في النسخة المحلية؛ لا نعرض عناصر مخترعة.",
    invalidVin: "أدخل رقم شاسيه صحيحاً من 17 خانة للتدقيق المحلي فقط.",
    vinNoLookup:
      "تم التدقيق محلياً من تنسيق رقم الشاسيه فقط. فك الترميز والبحث الأصلي غير متصلين بهذه النسخة.",
    uploadUnsupported:
      "رفع الاستمارة وقراءة البيانات تلقائياً غير مدعومان محلياً؛ لم يتم رفع أي ملف.",
    required: "أكمل بيانات السيارة المطلوبة من الخيارات الأصلية المتاحة.",
    nextUnregistered:
      "الخطوة التالية غير مسجلة في اللقطات المحلية؛ لا نعرض شاشة غير موثقة.",
    looking: "جارٍ جلب بيانات السيارة من النظام الأصلي...",
    notFound: "لم نتمكن من التعرف على بيانات السيارة. أكمل البيانات يدويًا.",
    lookupFailed: "تعذر الاتصال بخدمة بيانات السيارات. حاول مرة أخرى أو أكمل البيانات يدويًا.",
    invalidPlate: "أدخل رقم لوحة صحيح (أحرف وأرقام فقط، حتى 8 خانات).",
  },
  en: {
    noCatalog:
      "The original vehicle option catalog is not available locally; no unverified options are shown.",
    catalogUnavailable:
      "The public vehicle catalog could not be loaded locally; no unverified options are shown.",
    noPanel:
      "The original option panel for this step is not available locally; no substitute options are shown.",
    noDependency:
      "Select the preceding vehicle details first to show the available original options.",
    noObservedOptions:
      "No original options were captured for this selection locally; no invented items are shown.",
    invalidVin:
      "Enter a valid 17-character chassis number for local validation only.",
    vinNoLookup:
      "Only the chassis-number format was checked locally. Original decoding and lookup are not connected here.",
    uploadUnsupported:
      "Form upload and automatic reading are not supported locally; no file was uploaded.",
    required:
      "Complete the required vehicle details from the available original options.",
    nextUnregistered:
      "The next step is not registered in the local captures; no unverified screen is shown.",
    looking: "Fetching the vehicle details from the original system...",
    notFound: "The vehicle details could not be resolved. Complete them manually.",
    lookupFailed: "The vehicle data service could not be reached. Retry or complete the details manually.",
    invalidPlate: "Enter a valid plate number (letters and digits only, up to 8 characters).",
  },
} as const;

function globText(value: GlobValue): string | null {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && typeof value.default === "string")
    return value.default;
  return null;
}

function basename(path: string): string {
  return path.split("/").pop()?.toLocaleLowerCase() ?? path.toLocaleLowerCase();
}

function normalizedText(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase();
}

function uniqueStrings(values: readonly string[]): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  values.forEach(value => {
    const clean = value.trim();
    const key = normalizedText(clean);
    if (!clean || seen.has(key)) return;
    seen.add(key);
    result.push(clean);
  });
  return result;
}

function stringArray(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  return uniqueStrings(value.filter(item => typeof item === "string"));
}

function modelLabelArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return uniqueStrings(
    value
      .map(item => {
        if (typeof item === "string") return item;
        if (!item || typeof item !== "object" || Array.isArray(item)) return "";
        const record = item as Record<string, unknown>;
        return (
          ([record.label, record.name, record.title, record.model].find(
            candidate => typeof candidate === "string"
          ) as string | undefined) ?? ""
        );
      })
      .filter(Boolean)
  );
}

function stringRecord(value: unknown): Record<string, string[]> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: Record<string, string[]> = {};
  Object.entries(value).forEach(([key, candidate]) => {
    const values = stringArray(candidate);
    if (values) result[key] = values;
  });
  return result;
}

function modelGroupsRecord(value: unknown): Record<string, CarModelGroup[]> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: Record<string, CarModelGroup[]> = {};

  Object.entries(value).forEach(([make, candidate]) => {
    const records: CarModelGroup[] = [];
    if (Array.isArray(candidate)) {
      candidate.forEach(group => {
        if (!group || typeof group !== "object" || Array.isArray(group)) return;
        const item = group as Record<string, unknown>;
        const label = [item.label, item.name, item.title, item.group].find(
          candidate => typeof candidate === "string"
        ) as string | undefined;
        const models =
          modelLabelArray(item.models).length > 0
            ? modelLabelArray(item.models)
            : modelLabelArray(item.children).length > 0
              ? modelLabelArray(item.children)
              : modelLabelArray(item.options).length > 0
                ? modelLabelArray(item.options)
                : modelLabelArray(item.items);
        if (!label && !models?.length) return;
        const count =
          typeof item.count === "number" && Number.isFinite(item.count)
            ? item.count
            : undefined;
        records.push({ label: label?.trim() ?? "", count, models });
      });
    } else if (candidate && typeof candidate === "object") {
      const candidateRecord = candidate as Record<string, unknown>;
      const nestedGroups = candidateRecord.groups;
      if (Array.isArray(nestedGroups)) {
        nestedGroups.forEach(group => {
          if (!group || typeof group !== "object" || Array.isArray(group))
            return;
          const item = group as Record<string, unknown>;
          const label = [item.label, item.name, item.title, item.group].find(
            itemLabel => typeof itemLabel === "string"
          ) as string | undefined;
          const models = modelLabelArray(
            item.models ?? item.children ?? item.options ?? item.items
          );
          if (label || models.length)
            records.push({ label: label?.trim() ?? "", models });
        });
      } else {
        Object.entries(candidateRecord).forEach(([label, models]) => {
          const values = modelLabelArray(models);
          records.push({ label: label.trim(), models: values });
        });
      }
    }
    if (records.length) result[make] = records;
  });

  return result;
}

/** Parse only the documented data shape; malformed/missing catalogs return null. */
export function normalizeVehicleCatalog(
  value: unknown
): CarVehicleCatalog | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  if (!Array.isArray(input.makes)) return null;

  const makes = input.makes
    .filter(item => item && typeof item === "object" && !Array.isArray(item))
    .map(item => {
      const record = item as Record<string, unknown>;
      return {
        label: typeof record.label === "string" ? record.label.trim() : "",
        group:
          typeof record.group === "string" ? record.group.trim() : undefined,
      };
    })
    .filter(item => Boolean(item.label))
    .map(item =>
      item.group
        ? { label: item.label, group: item.group }
        : { label: item.label }
    );

  const models = stringRecord(input.models);
  const years = stringRecord(input.years);
  const seats = stringRecord(input.seats);
  const cylinders = stringRecord(input.cylinders);
  const modelGroups = modelGroupsRecord(input.modelGroups);

  if (!makes.length) return null;
  return {
    makes,
    models,
    years,
    seats,
    cylinders,
    ...(Object.keys(modelGroups).length ? { modelGroups } : {}),
  };
}

/** Return the exact source-key used by the observed dependent option catalog. */
export function vehicleCatalogKey(
  field: CarVehicleField,
  selection: CarVehicleSelection
): string | null {
  switch (field) {
    case "make":
      return null;
    case "model":
      return selection.make?.trim() || null;
    case "modelYear":
      return selection.make && selection.model
        ? `${selection.make}|${selection.model}`
        : null;
    case "seats":
      return selection.make && selection.model
        ? `${selection.make}|${selection.model}|${selection.modelYear ?? ""}`
        : null;
    case "cylinders":
      return selection.make && selection.model && selection.seats
        ? `${selection.make}|${selection.model}|${selection.modelYear ?? ""}|${selection.seats}`
        : null;
  }
}

export function modelOptionsForMake(
  catalog: CarVehicleCatalog,
  make: string
): CarModelOption[] {
  const result: CarModelOption[] = [];
  const seen = new Set<string>();
  const add = (label: string, group?: string, count?: number) => {
    const clean = label.trim();
    const key = normalizedText(clean);
    if (!clean || seen.has(key)) return;
    seen.add(key);
    result.push({
      label: clean,
      ...(group ? { group } : {}),
      ...(count !== undefined ? { count } : {}),
    });
  };

  catalog.modelGroups?.[make]?.forEach(group => {
    const groupLabel = group.label.trim() || undefined;
    (group.models ?? group.children ?? []).forEach(model =>
      add(model, groupLabel, group.count)
    );
  });
  catalog.models[make]?.forEach(model => add(model));
  return result;
}

export type CarModelOption = {
  label: string;
  group?: string;
  count?: number;
};

/** Return only observed catalog values for a dependent field. */
export function vehicleOptionsFor(
  catalog: CarVehicleCatalog | null,
  field: CarVehicleField,
  selection: CarVehicleSelection
): string[] {
  if (!catalog) return [];
  if (field === "make")
    return uniqueStrings(catalog.makes.map(make => make.label));
  if (field === "model")
    return uniqueStrings(
      modelOptionsForMake(catalog, selection.make ?? "").map(item => item.label)
    );
  const key = vehicleCatalogKey(field, selection);
  if (!key) return [];
  return uniqueStrings(
    catalog[field === "modelYear" ? "years" : field][key] ?? []
  );
}

function sourceFile(locale: CarLocale, stem: string): string | null {
  const wanted = `${locale}-${stem}.html`;
  const entry = Object.entries(carUiHtml).find(
    ([path]) => basename(path) === wanted
  );
  return entry ? globText(entry[1]) : null;
}

export function sourcePanelSlugs(field: CarVehicleField): readonly string[] {
  return field === "modelYear" ? ["year", "model-year"] : [field];
}

function sourcePanelFile(
  locale: CarLocale,
  field: CarVehicleField
): string | null {
  for (const slug of sourcePanelSlugs(field)) {
    const exact = sourceFile(locale, `${slug}-options`);
    if (exact) return exact;
  }
  return null;
}

function parseHtmlFragment(document: Document, html: string): DocumentFragment {
  const template = document.createElement("template");
  template.innerHTML = html.trim();
  return template.content;
}

function findMainInFragment(fragment: DocumentFragment): HTMLElement | null {
  return fragment.querySelector<HTMLElement>(
    "main[data-original-flow-product], main[data-product-id]"
  );
}

function optionLabel(option: Element): string {
  const label = option.querySelector<HTMLElement>(".ds-dropdown-option__label");
  if (!label) return option.textContent?.trim() ?? "";
  const clone = label.cloneNode(true) as HTMLElement;
  clone.querySelector(".ds-dropdown-option__count")?.remove();
  return clone.textContent?.trim() ?? "";
}

function isOptionElement(element: Element): boolean {
  return element.matches(
    '.ds-dropdown-option, [data-test^="DropdownOptionQC-"]'
  );
}

function isSectionElement(element: Element): boolean {
  return element.matches(
    '.ds-base-dropdown__section, [data-test^="DropdownOptionQC-section-"]'
  );
}

function sourceDropdownFromHtml(
  document: Document,
  html: string,
  field: CarVehicleField
): HTMLElement | null {
  const fragment = parseHtmlFragment(document, html);
  const test = FIELD_TESTS[field];
  const dropdown = fragment.querySelector<HTMLElement>(
    `[data-test=\"${test}-dropdown\"], .ds-base-dropdown`
  );
  return dropdown ? (dropdown.cloneNode(true) as HTMLElement) : null;
}

function findOptionTemplate(dropdown: HTMLElement): HTMLElement | null {
  const options = Array.from(
    dropdown.querySelectorAll<HTMLElement>(
      '.ds-dropdown-option, [data-test^="DropdownOptionQC-"]'
    )
  ).filter(option => !isSectionElement(option));
  return (
    options.find(
      option => !option.classList.contains("ds-base-dropdown__group")
    ) ??
    options[0] ??
    null
  );
}

function setOptionLabel(
  option: HTMLElement,
  label: string,
  count?: number
): void {
  const labelNode = option.querySelector<HTMLElement>(
    ".ds-dropdown-option__label"
  );
  if (!labelNode) {
    option.textContent = label;
    return;
  }
  const previousCount = labelNode.querySelector<HTMLElement>(
    ".ds-dropdown-option__count"
  )?.textContent;
  labelNode.textContent = label;
  const countText = count !== undefined ? String(count) : previousCount;
  if (countText) {
    const countNode = option.ownerDocument.createElement("span");
    countNode.className = "ds-dropdown-option__count";
    countNode.textContent = countText;
    labelNode.appendChild(countNode);
  }
}

function setSectionLabel(section: HTMLElement, label: string): void {
  section.textContent = label;
}

function isModelGroupHeader(option: Element): boolean {
  return option.classList.contains("ds-base-dropdown__group");
}

function sourceModelExpandedDropdown(
  document: Document,
  locale: CarLocale
): HTMLElement | null {
  const html =
    sourceFile(locale, "model-expanded") ?? sourceFile("ar", "model-expanded");
  return html ? sourceDropdownFromHtml(document, html, "model") : null;
}

type ModelRenderGroup = {
  key: string;
  label: string;
  options: CarCatalogOption[];
};

type ModelRenderItem =
  | { group: ModelRenderGroup }
  | { option: CarCatalogOption };

type ModelRenderBucket = {
  items: ModelRenderItem[];
};

function modelRenderBuckets(
  options: readonly CarCatalogOption[]
): [ModelRenderBucket, ModelRenderBucket] {
  const buckets: [ModelRenderBucket, ModelRenderBucket] = [
    { items: [] },
    { items: [] },
  ];
  const groups: [Map<string, ModelRenderGroup>, Map<string, ModelRenderGroup>] =
    [new Map(), new Map()];

  options.forEach(option => {
    const bucketIndex = option.popular === true ? 0 : 1;
    const label = option.group?.trim();
    if (!label) {
      buckets[bucketIndex].items.push({ option });
      return;
    }
    const groupKey = normalizedText(label);
    let group = groups[bucketIndex].get(groupKey);
    if (!group) {
      group = {
        key: JSON.stringify([
          `${bucketIndex === 0 ? "popular" : "ordinary"}:${label}`,
          groups[bucketIndex].size,
        ]),
        label,
        options: [],
      };
      groups[bucketIndex].set(groupKey, group);
      buckets[bucketIndex].items.push({ group });
    }
    group.options.push(option);
  });

  return buckets;
}

function modelGroupChildren(header: HTMLElement): HTMLElement[] {
  const key = header.getAttribute("data-local-car-model-group-key");
  if (!key) return [];
  const children: HTMLElement[] = [];
  let sibling = header.nextElementSibling as HTMLElement | null;
  while (sibling) {
    if (isSectionElement(sibling) || isModelGroupHeader(sibling)) break;
    if (
      isOptionElement(sibling) &&
      sibling.getAttribute("data-local-car-model-group-key") === key
    )
      children.push(sibling);
    sibling = sibling.nextElementSibling as HTMLElement | null;
  }
  return children;
}

function setModelGroupExpanded(
  header: HTMLElement,
  expanded: boolean,
  childVisibility?: (child: HTMLElement) => boolean
): void {
  header.setAttribute("aria-expanded", String(expanded));
  header
    .querySelector<HTMLElement>(".ds-base-dropdown__group-icon")
    ?.classList.toggle("ds-base-dropdown__group-icon--expanded", expanded);
  modelGroupChildren(header).forEach(child => {
    child.hidden =
      !expanded || (childVisibility ? !childVisibility(child) : false);
  });
}

function clearCatalogOptionMetadata(option: HTMLElement): void {
  option.removeAttribute("data-local-car-option-id");
  option.removeAttribute("data-local-car-option-label");
  option.removeAttribute("data-local-car-option-group");
  option.removeAttribute("data-local-car-option-popular");
}

function decorateCatalogOption(
  option: HTMLElement,
  item: CarCatalogOption,
  count?: number
): void {
  clearCatalogOptionMetadata(option);
  option.setAttribute("data-local-car-option-id", item.id);
  option.setAttribute("data-local-car-option-label", item.name);
  if (item.group)
    option.setAttribute("data-local-car-option-group", item.group);
  if (item.popular !== undefined)
    option.setAttribute("data-local-car-option-popular", String(item.popular));
  setOptionLabel(option, item.name, count);
}

function cloneModelOptionTemplate(
  template: HTMLElement,
  hidden = false
): HTMLElement {
  const option = template.cloneNode(true) as HTMLElement;
  option.hidden = hidden;
  option.removeAttribute("data-manus_click_id");
  option.removeAttribute("aria-selected");
  option.classList.remove(
    "ds-dropdown-option--active",
    "ds-dropdown-option--selected"
  );
  clearCatalogOptionMetadata(option);
  return option;
}

function hideEmptyModelSections(inner: HTMLElement): void {
  let currentSection: HTMLElement | null = null;
  Array.from(inner.children).forEach(child => {
    const element = child as HTMLElement;
    if (isSectionElement(element)) {
      currentSection = element;
      element.hidden = true;
    } else if (isOptionElement(element) && !element.hidden && currentSection) {
      currentSection.hidden = false;
    }
  });
}

function renderModelOptions(
  dropdown: HTMLElement,
  locale: CarLocale,
  options: readonly CarCatalogOption[],
  query: string
): void {
  const inner =
    dropdown.querySelector<HTMLElement>(".ds-base-dropdown__inner") ?? dropdown;
  const sectionTemplates = Array.from(inner.children).filter(
    isSectionElement
  ) as HTMLElement[];
  const groupTemplates = Array.from(
    dropdown.querySelectorAll<HTMLElement>(
      '.ds-dropdown-option.ds-base-dropdown__group, [data-test^="DropdownOptionQC-group-"]'
    )
  );
  const groupTemplate = groupTemplates[0] ?? null;
  const directTemplate = findOptionTemplate(dropdown);
  const expandedDropdown = sourceModelExpandedDropdown(
    dropdown.ownerDocument,
    locale
  );
  const expandedChildren = expandedDropdown
    ? Array.from(
        expandedDropdown.querySelectorAll<HTMLElement>(
          '.ds-dropdown-option[data-group-key], [data-test^="DropdownOptionQC-"][data-group-key]'
        )
      ).filter(option => !isModelGroupHeader(option))
    : [];
  const childTemplate =
    expandedChildren[0] ?? findOptionTemplate(expandedDropdown ?? dropdown);
  const childEndTemplate =
    expandedChildren.find(option =>
      option.classList.contains("ds-base-dropdown__option--group-end")
    ) ?? childTemplate;
  if (!directTemplate || !groupTemplate || !childTemplate || !childEndTemplate)
    return;

  const [popular, ordinary] = modelRenderBuckets(options);
  const queryKey = normalizedText(query);
  const buckets = [popular, ordinary];
  let groupTemplateIndex = 0;
  inner.replaceChildren();

  buckets.forEach((bucket, bucketIndex) => {
    const sectionTemplate = sectionTemplates[bucketIndex];
    const section = sectionTemplate
      ? (sectionTemplate.cloneNode(true) as HTMLElement)
      : null;
    if (section) {
      section.hidden = true;
      inner.appendChild(section);
    }

    bucket.items.forEach(item => {
      if ("group" in item) {
        const header = cloneModelOptionTemplate(
          groupTemplates[groupTemplateIndex++] ?? groupTemplate
        );
        const group = item.group;
        header.setAttribute("role", "button");
        header.setAttribute("aria-expanded", "false");
        header.setAttribute("data-local-car-model-group-key", group.key);
        setOptionLabel(header, group.label, group.options.length);
        inner.appendChild(header);

        group.options.forEach((option, optionIndex) => {
          const child = cloneModelOptionTemplate(
            optionIndex === group.options.length - 1
              ? childEndTemplate
              : childTemplate,
            true
          );
          child.setAttribute("data-group-key", group.key);
          child.setAttribute("data-local-car-model-group-key", group.key);
          decorateCatalogOption(child, option);
          inner.appendChild(child);
        });

        const groupMatches =
          !queryKey || normalizedText(group.label).includes(queryKey);
        const matchingChildren = group.options.filter(option =>
          normalizedText(option.name).includes(queryKey)
        );
        const visibleBySearch =
          !queryKey || groupMatches || matchingChildren.length > 0;
        header.hidden = !visibleBySearch;
        setModelGroupExpanded(
          header,
          Boolean(queryKey && visibleBySearch),
          queryKey && !groupMatches
            ? child => normalizedText(optionLabel(child)).includes(queryKey)
            : undefined
        );
        return;
      }

      const option = cloneModelOptionTemplate(directTemplate);
      decorateCatalogOption(option, item.option);
      option.hidden = Boolean(
        queryKey && !normalizedText(item.option.name).includes(queryKey)
      );
      inner.appendChild(option);
    });
  });

  hideEmptyModelSections(inner);
}

function filterSourceOptions(
  dropdown: HTMLElement,
  field: CarVehicleField,
  values: readonly string[],
  modelGroups?: readonly CarModelGroup[]
): void {
  const allowed = new Map(values.map(value => [normalizedText(value), value]));
  const inner =
    dropdown.querySelector<HTMLElement>(".ds-base-dropdown__inner") ?? dropdown;
  const children = Array.from(inner.children) as HTMLElement[];
  const originalSections = children.filter(isSectionElement);
  const originalOptions = Array.from(
    inner.querySelectorAll<HTMLElement>(
      '.ds-dropdown-option, [data-test^="DropdownOptionQC-"]'
    )
  ).filter(option => !isSectionElement(option));
  const template = findOptionTemplate(dropdown);

  originalOptions.forEach(option => {
    const clean = normalizedText(optionLabel(option));
    option.hidden = !allowed.has(clean);
    if (allowed.has(clean))
      setOptionLabel(option, allowed.get(clean) ?? optionLabel(option));
  });

  // A panel can be captured for one make while the checked-in catalog contains
  // more values. Clone the observed option node shape for those catalog labels;
  // labels still come only from the observed catalog, never from a placeholder.
  const present = new Set(
    originalOptions
      .filter(option => !option.hidden)
      .map(option => normalizedText(optionLabel(option)))
  );
  const missing = values.filter(value => !present.has(normalizedText(value)));
  const grouped =
    field === "model" && modelGroups && modelGroups.length > 0
      ? new Map(
          modelGroups.map(group => [
            normalizedText(group.label),
            group.models ?? group.children ?? [],
          ])
        )
      : null;

  if (missing.length && template) {
    const appendTo = (groupLabel?: string) => {
      let target = inner;
      if (groupLabel) {
        let section = Array.from(inner.children).find(
          child =>
            isSectionElement(child) &&
            normalizedText(child.textContent ?? "") ===
              normalizedText(groupLabel)
        ) as HTMLElement | undefined;
        if (!section && originalSections[0]) {
          section = originalSections[0].cloneNode(true) as HTMLElement;
          section.hidden = false;
          setSectionLabel(section, groupLabel);
          inner.appendChild(section);
        }
        if (section) target = inner;
      }
      const option = template.cloneNode(true) as HTMLElement;
      option.hidden = false;
      option.removeAttribute("data-manus_click_id");
      setOptionLabel(option, "");
      target.appendChild(option);
      return option;
    };

    missing.forEach(value => {
      const group = grouped
        ? Array.from(grouped.entries()).find(([, models]) =>
            models.some(
              model => normalizedText(model) === normalizedText(value)
            )
          )?.[0]
        : undefined;
      const groupLabel = group
        ? modelGroups?.find(item => normalizedText(item.label) === group)?.label
        : undefined;
      const option = appendTo(groupLabel);
      setOptionLabel(option, value);
    });
  }

  // Preserve the captured section/group structure, but hide empty sections.
  if (originalSections.length) {
    let currentSection: HTMLElement | null = null;
    Array.from(inner.children).forEach(child => {
      const element = child as HTMLElement;
      if (isSectionElement(element)) {
        currentSection = element;
        element.hidden = true;
      } else if (isOptionElement(element) && !element.hidden) {
        if (currentSection) currentSection.hidden = false;
      }
    });
  }
}

function clearDownstream(
  selection: CarVehicleSelection,
  field: CarVehicleField
): void {
  const index = FIELD_ORDER.indexOf(field);
  FIELD_ORDER.slice(index + 1).forEach(next => {
    selection[next] = null;
  });
}

function routeWithoutLocale(route: string): string {
  return route
    .split(/[?#]/, 1)[0]
    .replace(/^\/+|\/+$/g, "")
    .replace(/^(?:ar|en)(?:\/|$)/, "")
    .replace(/^\/+|\/+$/g, "");
}

function isChassisRoute(route: string): boolean {
  const clean = routeWithoutLocale(route);
  return clean === "car-insurance/flow/chassis-number";
}

function activeTabFromDom(scope: HTMLElement): CarTab {
  const automatic = scope.querySelector<HTMLElement>('[data-test="tabs-0"]');
  return automatic?.classList.contains("ds-tab--active")
    ? "automatic"
    : "manual";
}

function fieldInput(
  scope: HTMLElement,
  field: CarVehicleField
): HTMLInputElement | null {
  const test = FIELD_TESTS[field];
  return (
    scope.querySelector<HTMLInputElement>(`[data-test="${test}-input"]`) ??
    scope.querySelector<HTMLInputElement>(
      `input[name="${
        field === "make"
          ? "makeName"
          : field === "model"
            ? "modelName"
            : field === "modelYear"
              ? "modelYear"
              : field === "seats"
                ? "seatsName"
                : "cylindersName"
      }"]`
    )
  );
}

function fieldElement(
  scope: HTMLElement,
  field: CarVehicleField
): HTMLElement | null {
  const input = fieldInput(scope, field);
  return (
    input?.closest<HTMLElement>(`[data-test="${FIELD_TESTS[field]}"]`) ?? input
  );
}

function vinInput(scope: HTMLElement): HTMLInputElement | null {
  return (
    scope.querySelector<HTMLInputElement>('[data-test="vin-input-input"]') ??
    scope.querySelector<HTMLInputElement>('[data-test="vin-input"] input') ??
    scope.querySelector<HTMLInputElement>('input[data-test="vin-input"]') ??
    scope.querySelector<HTMLInputElement>('[data-test="vin-input-root"] input') ??
    scope.querySelector<HTMLInputElement>("input[data-local-car-vin]") ??
    scope.querySelector<HTMLInputElement>(
      'input[name="vin"], input[name="vinNumber"]'
    )
  );
}

export function initializeLocalVinInput(input: HTMLInputElement): void {
  input.disabled = false;
  input.readOnly = false;
  input.maxLength = 17;
  input.inputMode = "text";
  input.dir = "ltr";
  input.removeAttribute("aria-disabled");
  input.setAttribute("autocomplete", "off");
  input.setAttribute("data-private", "true");
  input.setAttribute("data-local-car-vin", "true");
}

export function continueButton(
  scope: HTMLElement,
  target: Element
): HTMLButtonElement | null {
  const flow = target.closest<HTMLElement>("[data-original-flow-form], form");
  if (!flow || !scope.contains(flow)) return null;
  const buttons = Array.from(
    flow.querySelectorAll<HTMLButtonElement>("button")
  );
  return (
    buttons.find(button => {
      if (button.matches('[data-test$="-chevron"], [data-test$="-clear"]'))
        return false;
      const text = normalizedText(button.textContent ?? "");
      return text === "continue" || text === "متابعة";
    }) ?? null
  );
}

function dd(...parts: unknown[]) {
  const line = parts.map(p => String(p)).join(" ");
  console.log("[QIC-DD]", line);
  if (typeof document === "undefined" || !document.body) return;
  return;
  return;
  let box = document.getElementById("qic-dd-box");
  if (!box) {
    box = document.createElement("div");
    box.id = "qic-dd-box";
    box.style.cssText = "position:fixed;inset-inline-start:8px;bottom:8px;z-index:99999;background:#111;color:#0f0;font:11px/1.4 monospace;padding:6px 8px;border-radius:6px;max-width:88vw;white-space:pre-wrap;direction:ltr;text-align:left";
    document.body.appendChild(box);
  }
  box.textContent = (box.textContent ? box.textContent + "\n" : "") + line;
}

function fieldFromTarget(target: Element): CarVehicleField | null {
  for (const field of FIELD_ORDER) {
    const test = FIELD_TESTS[field];
    if (
      target.closest(
        `[data-test="${test}"], [data-test="${test}-input"], [data-test="${test}-input-root"], [data-test="${test}-chevron"]`
      )
    )
      return field;
  }
  return null;
}

function fieldOptionFromTarget(target: Element): Element | null {
  const option = target.closest<HTMLElement>(
    '.ds-dropdown-option, [data-test^="DropdownOptionQC-"]'
  );
  return option && !option.hidden && !isSectionElement(option) ? option : null;
}

function firstMissingField(
  selection: CarVehicleSelection
): CarVehicleField | null {
  return (
    FIELD_ORDER.find(
      field => REQUIRED_FIELDS.has(field) && !selection[field]
    ) ?? null
  );
}

function localVinMessage(input: HTMLInputElement, locale: CarLocale): void {
  input.setCustomValidity(copy[locale].invalidVin);
  input.setAttribute("aria-invalid", "true");
  input.reportValidity();
}

/** VIN rules copied from the public source mask; this never decodes or looks up a VIN. */
export function normalizeVin(value: string): string {
  return value.normalize("NFKC").replace(/\s+/g, "").toLocaleUpperCase();
}

export function validateVin(value: string): VinValidation {
  const normalized = normalizeVin(value);
  if (!normalized) return { valid: false, normalized, reason: "empty" };
  if (normalized.length !== 17)
    return { valid: false, normalized, reason: "length" };
  if (!/^[A-Z0-9]+$/.test(normalized) || /[IOQ]/.test(normalized))
    return { valid: false, normalized, reason: "characters" };
  if (!/[A-Z]/.test(normalized) || !/[0-9]/.test(normalized))
    return { valid: false, normalized, reason: "letters-and-digits" };
  return { valid: true, normalized, reason: "valid" };
}

export function isValidVin(value: string): boolean {
  return validateVin(value).valid;
}

function sourceMoreDetailsIsRegistered(locale: CarLocale): boolean {
  const path = `/${locale}/car-insurance/flow/more-details`;
  const capture = captureForPath(path);
  return Boolean(
    capture?.productId === "car" &&
      capture.locale === locale &&
      routeWithoutLocale(capture.route) === "car-insurance/flow/more-details"
  );
}

function frameHtml(locale: CarLocale, tab: CarTab): string | null {
  return sourceFile(
    locale,
    tab === "automatic" ? "chassis-auto" : "chassis-manual"
  );
}

function findScope(root: HTMLElement): HTMLElement | null {
  return (
    (root.matches('main[data-product-id="car-flow-chassis-number"]')
      ? root
      : root.querySelector<HTMLElement>(
          'main[data-product-id="car-flow-chassis-number"]'
        )) ?? null
  );
}

function rememberAttribute(
  element: Element,
  name: string,
  snapshots: Map<Element, Map<string, string | null>>
): void {
  let map = snapshots.get(element);
  if (!map) {
    map = new Map();
    snapshots.set(element, map);
  }
  if (!map.has(name)) map.set(name, element.getAttribute(name));
}

function restoreAttributes(
  snapshots: Map<Element, Map<string, string | null>>
): void {
  snapshots.forEach((attributes, element) => {
    attributes.forEach((value, name) => {
      if (value === null) element.removeAttribute(name);
      else element.setAttribute(name, value);
    });
  });
}

/**
 * Install local-only behavior for the captured chassis-number screen.
 *
 * It deliberately does not submit, decode, persist, or send vehicle values.
 * It only reads the public catalog through the allowlisted GET adapter and
 * uses checked-in raw frames/panels for the local presentation.
 */
export function defaultCatalogOption(
  field: "seats" | "cylinders",
  options: readonly CarCatalogOption[]
): CarCatalogOption | null {
  // Source rule (CarDetailsForm): the value is the first option flagged
  // `popular`, otherwise empty; the shared select additionally auto-selects an
  // option when it is the only one. No invented fallback (e.g. 7 seats).
  void field;
  const popular = options.find(option => option.popular);
  if (popular) return popular;
  return options.length === 1 ? options[0] : null;
}

type SelectedCatalogOptions = Record<CarVehicleField, CarCatalogOption | null>;

type CatalogOptionsState = Record<CarVehicleField, CarCatalogOption[]>;

function emptyCatalogOptions(): CatalogOptionsState {
  return {
    make: [],
    model: [],
    modelYear: [],
    seats: [],
    cylinders: [],
  };
}

function emptySelectedCatalogOptions(): SelectedCatalogOptions {
  return {
    make: null,
    model: null,
    modelYear: null,
    seats: null,
    cylinders: null,
  };
}

function decorateCatalogOptions(
  dropdown: HTMLElement,
  options: readonly CarCatalogOption[]
): void {
  const metadata = new Map(
    options.map(option => [normalizedText(option.name), option])
  );
  dropdown
    .querySelectorAll<HTMLElement>(
      '.ds-dropdown-option, [data-test^="DropdownOptionQC-"]'
    )
    .forEach(option => {
      if (isSectionElement(option)) return;
      const item = metadata.get(normalizedText(optionLabel(option)));
      if (!item) return;
      decorateCatalogOption(option, item, item.count);
    });
}

function positionDropdown(
  dropdown: HTMLElement,
  input: HTMLInputElement
): void {
  const rect = input.getBoundingClientRect();
  dropdown.style.position = "fixed";
  const vv = window.visualViewport;
  const viewBottom = vv ? vv.height : window.innerHeight;
  const spaceBelow = viewBottom - rect.bottom - 12;
  const spaceAbove = rect.top - 12;
  const goUp = spaceBelow < 120;
  dropdown.style.maxHeight = `${Math.min(Math.max(goUp ? spaceAbove : spaceBelow, 120), 320)}px`;
  dropdown.style.overflowY = "auto";
  dropdown.style.top = goUp ? `${Math.max(8, rect.top - Math.min(Math.max(spaceAbove, 120), 320) - 6)}px` : `${rect.bottom + 6}px`;
  dropdown.style.bottom = "auto"; dropdown.style.background = "#fff"; dropdown.style.border = "1px solid #d8d8d8"; dropdown.style.borderRadius = "12px"; dropdown.style.boxShadow = "0 12px 30px rgba(0,0,0,.18)";
  dropdown.style.removeProperty("inset-inline-start");
  dropdown.style.removeProperty("inset-inline-end");
  dropdown.style.removeProperty("right");
  dropdown.style.left = `${rect.left}px`;
  dropdown.style.width = `${rect.width}px`;
  dropdown.style.zIndex = "10000";
}

/**
 * Install local-only behavior for the captured chassis-number screen.
 *
 * All vehicle options come from the anonymous, read-only catalog adapter. The
 * DOM only stores labels for presentation; every dependent request receives
 * the catalog option object that produced the selected label, so IDs cannot be
 * manufactured from free text.
 */
export function installCarVehicleControls(
  root: HTMLElement,
  context: CarVehicleControlsContext
): () => void {
  if (!isChassisRoute(context.route)) return () => {};

  const previous = installedRoots.get(root);
  if (previous) previous();

  const scope = findScope(root);
  if (!scope) return () => {};
  const rememberedSelection = getCarPublicVehicleSelection();
  const selection: CarVehicleSelection = {
    make: null,
    model: null,
    modelYear: null,
    seats: null,
    cylinders: null,
  };
  const selected = emptySelectedCatalogOptions();
  const available = emptyCatalogOptions();
  const optionKeys: Record<CarVehicleField, string | null> = {
    make: null,
    model: null,
    modelYear: null,
    seats: null,
    cylinders: null,
  };
  const modelProps = new Map<string, CarModelProps>();
  const catalogClient = createCarVehicleCatalogClient();
  const attributeSnapshots = new Map<Element, Map<string, string | null>>();
  const propertySnapshots: Array<() => void> = [];
  const listeners: Array<() => void> = [];
  let tab = activeTabFromDom(scope);
  let openField: CarVehicleField | null = null;
  let activeOptionIndex = -1;
  let dropdown: HTMLElement | null = null;
  let pendingField: CarVehicleField | null = null;
  let cleaned = false;
  let selectionVersion = 0;
  let requestVersion = 0;

  const notice = (message: string) => context.onNotice(message);

  const rememberProperty = <T>(read: () => T, write: (value: T) => void) => {
    const value = read();
    propertySnapshots.push(() => write(value));
  };

  const prepareLocalVinInput = (input: HTMLInputElement): void => {
    rememberAttribute(input, "aria-disabled", attributeSnapshots);
    rememberAttribute(input, "autocomplete", attributeSnapshots);
    rememberAttribute(input, "data-private", attributeSnapshots);
    rememberAttribute(input, "data-local-car-vin", attributeSnapshots);
    rememberProperty(
      () => input.disabled,
      value => {
        input.disabled = value;
      }
    );
    rememberProperty(
      () => input.readOnly,
      value => {
        input.readOnly = value;
      }
    );
    rememberProperty(
      () => input.maxLength,
      value => {
        input.maxLength = value;
      }
    );
    rememberProperty(
      () => input.inputMode,
      value => {
        input.inputMode = value;
      }
    );
    rememberProperty(
      () => input.dir,
      value => {
        input.dir = value;
      }
    );
    initializeLocalVinInput(input);
  };

  const bumpSelectionVersion = () => {
    selectionVersion += 1;
    closeDropdown(false);
    return selectionVersion;
  };

  const setSafeFieldEnabled = (field: CarVehicleField, enabled: boolean) => {
    const input = fieldInput(scope, field);
    if (!input) return;
    rememberAttribute(input, "aria-disabled", attributeSnapshots);
    rememberAttribute(input, "required", attributeSnapshots);
    rememberAttribute(input, "aria-required", attributeSnapshots);
    rememberAttribute(input, "data-local-car-field", attributeSnapshots);
    rememberAttribute(input, "data-private", attributeSnapshots);
    rememberAttribute(input, "autocomplete", attributeSnapshots);
    rememberProperty(
      () => input.disabled,
      value => {
        input.disabled = value;
      }
    );
    rememberProperty(
      () => input.readOnly,
      value => {
        input.readOnly = value;
      }
    );
    input.disabled = !enabled;
    input.setAttribute("data-local-car-field", field);
    input.setAttribute("aria-required", String(REQUIRED_FIELDS.has(field)));
    if (REQUIRED_FIELDS.has(field)) input.setAttribute("required", "");
    else input.removeAttribute("required");
    if (enabled) input.removeAttribute("aria-disabled");
    else input.setAttribute("aria-disabled", "true");
    input.readOnly = field !== "make" && field !== "model";

    const wrapper = input.closest<HTMLElement>(".ds-base-input__wrapper");
    if (wrapper) {
      rememberAttribute(wrapper, "class", attributeSnapshots);
      wrapper.classList.toggle("ds-base-input__wrapper--disabled", !enabled);
    }
    // The overlay is a child of the wrapper, not of the input's inner box.
    const overlay = (
      wrapper ?? input.closest(".ds-base-input")
    )?.querySelector<HTMLElement>(".ds-base-input__disabled-overlay");
    if (overlay) {
      rememberProperty(
        () => overlay.hidden,
        value => {
          overlay.hidden = value;
        }
      );
      rememberProperty(
        () => overlay.style.display,
        value => {
          overlay.style.display = value;
        }
      );
      overlay.hidden = enabled;
      overlay.style.display = enabled ? "none" : "";
    }

    // Same enabled/disabled icon colours as the source: the arrow and the "?"
    // button only look disabled while the field itself is disabled.
    const fieldRoot = wrapper ?? input.closest<HTMLElement>(".ds-base-input");
    const fieldHost =
      fieldRoot?.closest<HTMLElement>(".ds-base-select") ?? fieldRoot;
    const arrowPath = fieldHost?.querySelector<SVGPathElement>(
      ".ds-base-select__arrow path"
    );
    if (arrowPath) {
      rememberAttribute(arrowPath, "fill", attributeSnapshots);
      arrowPath.setAttribute(
        "fill",
        enabled ? "var(--colorIcnInputHover)" : "var(--colorIcnInputDisabled)"
      );
    }
    const questionIcon = fieldHost?.querySelector<SVGElement>(
      ".question-button__icon"
    );
    if (questionIcon) {
      rememberAttribute(questionIcon, "class", attributeSnapshots);
      questionIcon.classList.toggle(
        "question-button__icon--disabled",
        !enabled
      );
    }
    const chevron = scope.querySelector<HTMLButtonElement>(
      `[data-test="${FIELD_TESTS[field]}-chevron"]`
    );
    if (chevron) {
      rememberProperty(
        () => chevron.disabled,
        value => {
          chevron.disabled = value;
        }
      );
      chevron.disabled = !enabled;
    }
  };

  const syncFields = () => {
    FIELD_ORDER.forEach(field => {
      // Source: year/seats/cylinders are disabled when they only have one
      // option (it is auto-selected) and enabled otherwise once a model exists.
      const singleLocked =
        (field === "modelYear" || field === "seats" || field === "cylinders") &&
        available[field].length === 1 &&
        Boolean(selected[field]);
      const enabled =
        !singleLocked &&
        (field === "make" ||
          FIELD_DEPENDENCIES[field].every(dependency =>
            Boolean(selected[dependency])
          ));
      setSafeFieldEnabled(field, enabled);
      const input = fieldInput(scope, field);
      if (!input) return;
      const querying = openField === field && selection[field] === null;
      if (!querying) input.value = selection[field] ?? "";
      input.setAttribute("data-private", "true");
      input.setAttribute("autocomplete", "off");
      input.setCustomValidity("");
      input.removeAttribute("aria-invalid");
    });
  };

  const closeDropdown = (restoreQuery = true) => {
    if (dropdown) {
      if (restoreQuery && openField) {
        const input = fieldInput(scope, openField);
        if (input) input.value = selection[openField] ?? "";
      }
      dropdown.remove();
    }
    const oldOpen = openField;
    if (oldOpen) {
      const input = fieldInput(scope, oldOpen);
      input?.setAttribute("aria-expanded", "false");
    }
    dropdown = null;
    openField = null;
    activeOptionIndex = -1;
  };

  const visibleOptions = (): HTMLElement[] =>
    dropdown
      ? Array.from(
          dropdown.querySelectorAll<HTMLElement>(
            '.ds-dropdown-option:not([hidden]), [data-test^="DropdownOptionQC-"]:not([hidden])'
          )
        ).filter(option => !isSectionElement(option))
      : [];

  const markActiveOption = (index: number) => {
    const options = visibleOptions();
    if (!options.length) {
      activeOptionIndex = -1;
      return;
    }
    const wrappedIndex =
      activeOptionIndex < 0 ? (index < 0 ? options.length - 1 : 0) : index;
    activeOptionIndex = (wrappedIndex + options.length) % options.length;
    options.forEach((option, optionIndex) => {
      option.classList.toggle(
        "ds-dropdown-option--active",
        optionIndex === activeOptionIndex
      );
      if (optionIndex === activeOptionIndex)
        option.setAttribute("aria-selected", "true");
      else option.removeAttribute("aria-selected");
    });
  };

  const optionKeyFor = (field: CarVehicleField): string | null => {
    switch (field) {
      case "make":
        return "makes";
      case "model":
        return selected.make ? `models:${selected.make.id}` : null;
      case "modelYear":
        return selected.model ? `model-years:${selected.model.id}` : null;
      case "seats":
        return selected.model
          ? selected.modelYear
            ? `model-seats:${selected.model.id}:${selected.modelYear.id}`
            : `model-props-seats:${selected.model.id}`
          : null;
      case "cylinders":
        return selected.model
          ? selected.modelYear && selected.seats
            ? `model-cylinders:${selected.model.id}:${selected.modelYear.id}:${selected.seats.id}`
            : `model-props-cylinders:${selected.model.id}`
          : null;
    }
  };

  const setAvailable = (
    field: CarVehicleField,
    key: string,
    options: CarCatalogOption[]
  ) => {
    available[field] = options;
    optionKeys[field] = key;
  };

  const loadFieldOptions = async (
    field: CarVehicleField,
    version: number
  ): Promise<CarCatalogOption[] | null> => {
    const key = optionKeyFor(field);
    if (!key || cleaned || version !== selectionVersion) return null;
    if (optionKeys[field] === key) return available[field];
    const request = ++requestVersion;
    try {
      let options: CarCatalogOption[];
      switch (field) {
        case "make":
          options = await catalogClient.getMakes();
          break;
        case "model":
          if (!selected.make) return null;
          options = await catalogClient.getModels(selected.make);
          break;
        case "modelYear":
          if (!selected.model) return null;
          options = await catalogClient.getModelYears(selected.model);
          break;
        case "seats":
          if (!selected.model) return null;
          if (!selected.modelYear) {
            options = modelProps.get(selected.model.id)?.seats ?? [];
            setAvailable(field, key, options);
            return options;
          }
          options = await catalogClient.getSeats(
            selected.model,
            selected.modelYear
          );
          break;
        case "cylinders":
          if (!selected.model) return null;
          if (!selected.modelYear || !selected.seats) {
            options = modelProps.get(selected.model.id)?.cylinders ?? [];
            setAvailable(field, key, options);
            return options;
          }
          options = await catalogClient.getCylinders(
            selected.model,
            selected.modelYear,
            selected.seats
          );
          break;
      }
      if (cleaned || version !== selectionVersion || request !== requestVersion)
        return null;
      setAvailable(field, key, options);
      return options;
    } catch (error) {
      if (!cleaned && version === selectionVersion) {
        const knownCatalogError = error instanceof CarCatalogError;
        notice(
          knownCatalogError || error
            ? copy[context.locale].catalogUnavailable
            : copy[context.locale].noCatalog
        );
      }
      return null;
    }
  };

  const renderDropdown = async (
    field: CarVehicleField,
    query = "",
    version = selectionVersion
  ): Promise<boolean> => {
    if (cleaned || version !== selectionVersion) return false;
    const input = fieldInput(scope, field);
    if (!input || input.disabled) return false;
    const options = await loadFieldOptions(field, version);
    dd('loaded', field, options && options.length);
    if (!options) { dd('bail', !!options); return false; }
    if (!options.length) {
      closeDropdown();
      notice(
        FIELD_DEPENDENCIES[field].some(dependency => !selected[dependency])
          ? copy[context.locale].noDependency
          : copy[context.locale].noObservedOptions
      );
      return false;
    }
    const html = sourcePanelFile(context.locale, field);
    if (!html) {
      closeDropdown();
      notice(copy[context.locale].noPanel);
      return false;
    }
    const nextDropdown = sourceDropdownFromHtml(
      scope.ownerDocument,
      html,
      field
    );
    dd('next', !!nextDropdown);
    if (true) {
      const fb = document.createElement("div");
      fb.className = "ds-base-dropdown";
      fb.dataset.localCarDropdown = field;
      fb.style.cssText = "background:#fff;border:1px solid #d8d8d8;border-radius:12px;max-height:260px;overflow:auto;box-shadow:0 12px 30px rgba(0,0,0,.14);padding:4px 0;";
      options.forEach(opt => {
        const row = document.createElement("div");
        row.className = "ds-dropdown-option";
        row.textContent = opt.name;
        row.style.cssText = "padding:10px 12px;cursor:pointer;";
        row.style.cssText = "padding:10px 12px;cursor:pointer;";
        fb.appendChild(row);
      });
      decorateCatalogOptions(fb, options);
      closeDropdown(false);
      scope.appendChild(fb);
      const targetInput = scope.querySelector<HTMLElement>(`[data-test="${FIELD_TESTS[field]}-input"], [data-test="${FIELD_TESTS[field]}"]`);
      positionDropdown(fb, targetInput ?? fb);
      dropdown = fb;
      openField = field;
      targetInput?.setAttribute("aria-expanded", "true");
      return true;
    }
    if (false) {
      closeDropdown();
      notice(copy[context.locale].noPanel);
      return false;
    }

    if (field === "model") {
      renderModelOptions(nextDropdown, context.locale, options, query);
    } else {
      filterSourceOptions(
        nextDropdown,
        field,
        options.map(option => option.name)
      );
      decorateCatalogOptions(nextDropdown, options);
      if (field === "modelYear" || field === "seats" || field === "cylinders") {
        // Keep the catalog order (the captured panels list a few popular values
        // first, but the source select shows the list exactly as returned).
        const inner =
          nextDropdown.querySelector<HTMLElement>(".ds-base-dropdown__inner") ??
          nextDropdown;
        const rank = new Map(
          options.map((option, index) => [normalizedText(option.name), index])
        );
        Array.from(
          inner.querySelectorAll<HTMLElement>(
            '.ds-dropdown-option, [data-test^="DropdownOptionQC-"]'
          )
        )
          .filter(option => !isSectionElement(option) && !option.hidden)
          .sort(
            (a, b) =>
              (rank.get(normalizedText(optionLabel(a))) ?? 0) -
              (rank.get(normalizedText(optionLabel(b))) ?? 0)
          )
          .forEach(option => inner.appendChild(option));
      }
      const queryKey = normalizedText(query);
      nextDropdown
        .querySelectorAll<HTMLElement>(
          '.ds-dropdown-option, [data-test^="DropdownOptionQC-"]'
        )
        .forEach(option => {
          if (isSectionElement(option)) return;
          const matches =
            !queryKey || normalizedText(optionLabel(option)).includes(queryKey);
          option.hidden = option.hidden || !matches;
        });
    }

    closeDropdown(false);
    nextDropdown.dataset.localCarDropdown = field;
    scope.appendChild(nextDropdown);
    positionDropdown(nextDropdown, input);
    dropdown = nextDropdown;
    openField = field;
    activeOptionIndex = -1;
    input.setAttribute("aria-expanded", "true");
    return true;
  };

  const openFieldDropdown = (field: CarVehicleField) => {
    pendingField = field;
    window.setTimeout(() => { if (pendingField === field) pendingField = null; }, 400);
    dd('open', field);
    const input = fieldInput(scope, field);
    if (!input || input.disabled) return;
    const version = selectionVersion;
    void renderDropdown(field, input.value, version).then(opened => {
      if (opened && !cleaned) {
        input.focus({ preventScroll: true });
        input.select();
      }
    });
  };

  const selectOption = (field: CarVehicleField, option: Element) => {
    const id = option.getAttribute("data-local-car-option-id");
    const options = available[field];
    const selectedOption = id
      ? options.find(candidate => candidate.id === id)
      : options.find(
          candidate =>
            normalizedText(candidate.name) ===
            normalizedText(optionLabel(option))
        );
    if (!selectedOption) return;
    selected[field] = selectedOption;
    selection[field] = selectedOption.name;
    const version = bumpSelectionVersion();
    clearDownstream(selection, field);
    FIELD_ORDER.slice(FIELD_ORDER.indexOf(field) + 1).forEach(next => {
      selected[next] = null;
      available[next] = [];
      optionKeys[next] = null;
    });
    closeDropdown(false);
    syncFields();
    void hydrateAfterSelection(field, version);
  };

  const hydrateAfterSelection = async (
    field: CarVehicleField,
    version: number
  ): Promise<void> => {
    if (cleaned || version !== selectionVersion) return;
    try {
      if (field === "make") {
        if (!selected.make) return;
        await loadFieldOptions("model", version);
        return;
      }
      if (field === "model") {
        if (!selected.model) return;
        const model = selected.model;
        const [props, years] = await Promise.all([
          catalogClient.getModelProps(model),
          catalogClient.getModelYears(model),
        ]);
        if (cleaned || version !== selectionVersion) return;
        modelProps.set(model.id, props);
        setAvailable(
          "modelYear",
          `model-years:${model.id}`,
          years.length ? years : props.modelYears
        );
        setAvailable("seats", `model-props-seats:${model.id}`, props.seats);
        setAvailable(
          "cylinders",
          `model-props-cylinders:${model.id}`,
          props.cylinders
        );
        const defaultSeats = defaultCatalogOption("seats", props.seats);
        const defaultCylinders = defaultCatalogOption(
          "cylinders",
          props.cylinders
        );
        if (defaultSeats) {
          selected.seats = defaultSeats;
          selection.seats = defaultSeats.name;
        }
        if (defaultCylinders) {
          selected.cylinders = defaultCylinders;
          selection.cylinders = defaultCylinders.name;
        }
        syncFields();
        const yearsForSelection = available.modelYear;
        if (yearsForSelection.length === 1) {
          selected.modelYear = yearsForSelection[0];
          selection.modelYear = yearsForSelection[0].name;
          syncFields();
          await hydrateAfterSelection("modelYear", version);
        }
        return;
      }
      if (field === "modelYear") {
        if (!selected.model || !selected.modelYear) return;
        const model = selected.model;
        const year = selected.modelYear;
        const seats = await catalogClient.getSeats(model, year);
        if (cleaned || version !== selectionVersion) return;
        setAvailable("seats", `model-seats:${model.id}:${year.id}`, seats);
        const defaultSeats = defaultCatalogOption("seats", seats);
        selected.seats = defaultSeats;
        selection.seats = defaultSeats?.name ?? null;
        if (defaultSeats) {
          selected.cylinders = null;
          selection.cylinders = null;
          setAvailable(
            "cylinders",
            `model-props-cylinders:${model.id}`,
            modelProps.get(model.id)?.cylinders ?? []
          );
        }
        syncFields();
        if (!defaultSeats) return;
        const cylinders = await catalogClient.getCylinders(
          model,
          year,
          defaultSeats
        );
        if (cleaned || version !== selectionVersion) return;
        setAvailable(
          "cylinders",
          `model-cylinders:${model.id}:${year.id}:${defaultSeats.id}`,
          cylinders
        );
        const defaultCylinders = defaultCatalogOption("cylinders", cylinders);
        selected.cylinders = defaultCylinders;
        selection.cylinders = defaultCylinders?.name ?? null;
        syncFields();
        return;
      }
      if (field === "seats") {
        if (!selected.model || !selected.modelYear || !selected.seats) return;
        const cylinders = await catalogClient.getCylinders(
          selected.model,
          selected.modelYear,
          selected.seats
        );
        if (cleaned || version !== selectionVersion) return;
        setAvailable(
          "cylinders",
          `model-cylinders:${selected.model.id}:${selected.modelYear.id}:${selected.seats.id}`,
          cylinders
        );
        const defaultCylinders = defaultCatalogOption("cylinders", cylinders);
        selected.cylinders = defaultCylinders;
        selection.cylinders = defaultCylinders?.name ?? null;
        syncFields();
      }
    } catch (error) {
      if (!cleaned && version === selectionVersion) {
        notice(
          error instanceof CarCatalogError
            ? copy[context.locale].catalogUnavailable
            : copy[context.locale].catalogUnavailable
        );
      }
    }
  };

  const matchingCatalogOption = (
    options: readonly CarCatalogOption[],
    choice: { id: string; label: string } | null
  ): CarCatalogOption | null => {
    if (!choice) return null;
    return (
      options.find(option => option.id === choice.id) ??
      options.find(
        option => normalizedText(option.name) === normalizedText(choice.label)
      ) ??
      null
    );
  };

  const restoreRememberedSelection = async (): Promise<void> => {
    const version = selectionVersion;
    const isCurrent = () => !cleaned && version === selectionVersion;
    const rememberedSelection = getCarPublicVehicleSelection();
    if (!rememberedSelection.make) return;

    const makes = await loadFieldOptions("make", version);
    if (!isCurrent() || !makes) return;
    const make = matchingCatalogOption(makes, rememberedSelection.make);
    if (!make) return;
    selected.make = make;
    selection.make = make.name;

    const models = await loadFieldOptions("model", version);
    if (!isCurrent() || !models) return;
    const model = matchingCatalogOption(models, rememberedSelection.model);
    if (!model) {
      syncFields();
      return;
    }
    selected.model = model;
    selection.model = model.name;

    try {
      const [props, years] = await Promise.all([
        catalogClient.getModelProps(model),
        catalogClient.getModelYears(model),
      ]);
      if (!isCurrent()) return;
      modelProps.set(model.id, props);
      const modelYears = years.length ? years : props.modelYears;
      setAvailable("modelYear", `model-years:${model.id}`, modelYears);
      setAvailable("seats", `model-props-seats:${model.id}`, props.seats);
      setAvailable(
        "cylinders",
        `model-props-cylinders:${model.id}`,
        props.cylinders
      );

      const year = matchingCatalogOption(
        modelYears,
        rememberedSelection.modelYear
      );
      if (year) {
        selected.modelYear = year;
        selection.modelYear = year.name;
        const seats = await catalogClient.getSeats(model, year);
        if (!isCurrent()) return;
        setAvailable("seats", `model-seats:${model.id}:${year.id}`, seats);
        const restoredSeats = matchingCatalogOption(
          seats,
          rememberedSelection.seats
        );
        if (restoredSeats) selected.seats = restoredSeats;
        selection.seats = restoredSeats?.name ?? null;
        if (restoredSeats) {
          const cylinders = await catalogClient.getCylinders(
            model,
            year,
            restoredSeats
          );
          if (!isCurrent()) return;
          setAvailable(
            "cylinders",
            `model-cylinders:${model.id}:${year.id}:${restoredSeats.id}`,
            cylinders
          );
          const restoredCylinders = matchingCatalogOption(
            cylinders,
            rememberedSelection.cylinders
          );
          if (restoredCylinders) selected.cylinders = restoredCylinders;
          selection.cylinders = restoredCylinders?.name ?? null;
        }
      } else {
        const restoredSeats = matchingCatalogOption(
          props.seats,
          rememberedSelection.seats
        );
        if (restoredSeats) selected.seats = restoredSeats;
        selection.seats = restoredSeats?.name ?? null;
        const restoredCylinders = matchingCatalogOption(
          props.cylinders,
          rememberedSelection.cylinders
        );
        if (restoredCylinders) selected.cylinders = restoredCylinders;
        selection.cylinders = restoredCylinders?.name ?? null;
      }
      syncFields();
    } catch {
      if (isCurrent()) notice(copy[context.locale].catalogUnavailable);
    }
  };

  const replaceWithFrame = (nextTab: CarTab): boolean => {
    const html = frameHtml(context.locale, nextTab);
    if (!html) {
      notice(copy[context.locale].noPanel);
      return false;
    }
    const fragment = parseHtmlFragment(scope.ownerDocument, html);
    const nextMain = findMainInFragment(fragment);
    const contents = nextMain ? nextMain.innerHTML : fragment.cloneNode(true);
    closeDropdown(false);
    scope.replaceChildren();
    if (typeof contents === "string") scope.innerHTML = contents;
    else scope.appendChild(contents);
    tab = nextTab;
    syncFields();
    if (nextTab === "automatic") {
      const input = vinInput(scope);
      if (input) prepareLocalVinInput(input);
    }
    return true;
  };

  const firstMissingSelectedField = (): CarVehicleField | null =>
    FIELD_ORDER.find(field => REQUIRED_FIELDS.has(field) && !selected[field]) ??
    null;

  const handleManualContinue = () => {
    const missing = firstMissingSelectedField();
    if (missing) {
      syncFields();
      const missingInput = fieldInput(scope, missing);
      missingInput?.setCustomValidity(copy[context.locale].required);
      missingInput?.setAttribute("aria-invalid", "true");
      missingInput?.reportValidity();
      notice(copy[context.locale].required);
      return;
    }
    if (!sourceMoreDetailsIsRegistered(context.locale)) {
      notice(copy[context.locale].nextUnregistered);
      return;
    }
    setCarPublicVehicleSelection({
      make: selected.make
        ? { id: selected.make.id, label: selected.make.name }
        : null,
      model: selected.model
        ? { id: selected.model.id, label: selected.model.name }
        : null,
      modelYear: selected.modelYear
        ? { id: selected.modelYear.id, label: selected.modelYear.name }
        : null,
      seats: selected.seats
        ? { id: selected.seats.id, label: selected.seats.name }
        : null,
      cylinders: selected.cylinders
        ? { id: selected.cylinders.id, label: selected.cylinders.name }
        : null,
    });
    sendFlowData(scope, context.route);
    context.navigate(`/${context.locale}/car-insurance/flow/more-details`);
  };

    // #region plate-lookup
  let plateLookupRunning = false;

  const lookupStatus = (
    message: string | null,
    tone: "info" | "error" = "info"
  ) => {
    const input = vinInput(scope);
    const host =
      input?.closest<HTMLElement>(".ds-base-input") ??
      input?.parentElement ??
      scope.querySelector<HTMLElement>("[data-original-flow-form], form") ??
      scope;
    let element = scope.querySelector<HTMLElement>(
      "[data-local-car-lookup-status]"
    );
    if (!message) {
      element?.remove();
      return;
    }
    if (!element) {
      element = scope.ownerDocument.createElement("p");
      element.setAttribute("data-local-car-lookup-status", "");
      element.dir = context.locale === "ar" ? "rtl" : "ltr";
      element.style.margin = "8px 0 0";
      element.style.fontSize = "14px";
      element.style.lineHeight = "1.7";
      element.style.fontWeight = "500";
      if (host === scope) scope.appendChild(element);
      else host.insertAdjacentElement("afterend", element);
    }
    element.textContent = message;
    element.style.color = tone === "error" ? "#B3261E" : "#1C1C1C";
  };

  const lookupButton = (): HTMLButtonElement | null => {
    const buttons = Array.from(
      scope.querySelectorAll<HTMLButtonElement>("button")
    );
    return (
      buttons.find(button => {
        const text = normalizedText(button.textContent ?? "");
        return text === "continue" || text === "متابعة";
      }) ?? null
    );
  };

  const isContinueButton = (button: Element): boolean => {
    if (button.matches('[data-test$="-chevron"], [data-test$="-clear"]'))
      return false;
    const text = normalizedText(button.textContent ?? "");
    return text === "continue" || text === "متابعة";
  };

  const handleAutomaticContinue = async () => {
    if (plateLookupRunning) return;
    const input = vinInput(scope);
    if (!input) {
      lookupStatus(copy[context.locale].lookupFailed, "error");
      return;
    }
    const vin = normalizeVin(input.value);
    const plate = normalizePlateNumber(input.value);
    const isVin = vin.length === 17;
    if (!isVin && !isValidPlateNumber(plate)) {
      if (plate.length > 8) localVinMessage(input, context.locale);
      else {
        input.setCustomValidity(copy[context.locale].invalidPlate);
        input.setAttribute("aria-invalid", "true");
        input.reportValidity();
      }
      lookupStatus(copy[context.locale].invalidPlate, "error");
      return;
    }
    input.value = isVin ? vin : plate;
    input.setCustomValidity("");
    input.removeAttribute("aria-invalid");
    plateLookupRunning = true;
    const trigger = lookupButton();
    if (trigger) trigger.disabled = true;
    lookupStatus(null);
    try {
      const result = await lookupVehicle({
        vin: isVin ? vin : null,
        plate: isVin ? null : plate,
        locale: context.locale,
      });
      if (cleaned) return;
      if (!result.make || !result.model) {
        lookupStatus(copy[context.locale].notFound, "error");
        return;
      }
      setCarPublicVehicleSelection({
        make: result.make,
        model: result.model,
        modelYear: result.modelYear,
        seats: result.seats,
        cylinders: result.cylinders,
      });
      setCarVehicleExtras({
        vehicleTypeLabel: result.vehicleType?.label ?? null,
        registrationYear: result.registrationYear,
        qid: result.qid,
        vin: result.vin ?? (isVin ? vin : null),
        seats: result.seats?.label ?? null,
        cylinders: result.cylinders?.label ?? null,
      });
      sendFlowData(scope, context.route);
      context.navigate(
        `/${context.locale}/car-insurance/flow/chassis-number?tab=manual`
      );
    } catch {
      if (!cleaned) lookupStatus(copy[context.locale].lookupFailed, "error");
    } finally {
      plateLookupRunning = false;
      const current = lookupButton();
      if (current) current.disabled = false;
    }
  };
  // #endregion

  const applyIstimara = async (fields: {
    plate: string | null;
    registrationYear: string | null;
    qid: string | null;
    vin?: string | null;
    seats?: string | null;
    cylinders?: string | null;
  }): Promise<void> => {
    const detailsPath = `/${context.locale}/car-insurance/flow/more-details`;
    const raw = (fields.plate ?? "").replace(/\s+/g, "").toLocaleUpperCase();
    const vin = fields.vin
      ? fields.vin.trim().toLocaleUpperCase()
      : raw.length >= 15
        ? raw
        : null;
    const plate = vin ? null : normalizePlateNumber(raw);
    const shown = plate ?? vin ?? "-";
    try {
      if (vin) window.sessionStorage.setItem("qic-car-vin", vin);
    } catch {
      /* ignore */
    }
    const missMessage = () =>
      context.locale === "ar"
        ? `لم نجد سيارة مسجلة برقم ${shown}. صحّح الرقم أو أكمل البيانات يدوياً.`
        : `No vehicle found for ${shown}. Fix the number or fill the data manually.`;
    setCarVehicleExtras({
      vehicleTypeLabel: null,
      registrationYear: fields.registrationYear,
      qid: fields.qid,
      plate,
      vin,
      seats: fields.seats ?? null,
      cylinders: fields.cylinders ?? null,
    });
    sendFlowData(scope, context.route);
    context.navigate(detailsPath);
    if (!plate && !vin) {
      setCarVehicleNotice(missMessage());
      return;
    }
    void (async () => {
      try {
        const result = await Promise.race([
          lookupVehicle({
            vin,
            plate,
            userId: fields.qid,
            locale: context.locale,
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error("timeout")), 12000)
          ),
        ]);
        if (!result.make || !result.model) {
          setCarVehicleNotice(missMessage());
          return;
        }
        setCarPublicVehicleSelection({
          make: result.make,
          model: result.model,
          modelYear: result.modelYear,
          seats: result.seats,
          cylinders: result.cylinders,
        });
        setCarVehicleExtras({
          vehicleTypeLabel: result.vehicleType?.label ?? null,
          registrationYear: fields.registrationYear ?? result.registrationYear,
          qid: fields.qid ?? result.qid,
          plate,
          vin,
          seats: fields.seats ?? result.seats?.label ?? null,
          cylinders: fields.cylinders ?? result.cylinders?.label ?? null,
        });
      } catch (error) {
        const reason = error instanceof Error ? error.message : "";
        setCarVehicleNotice(
          reason === "vin-not-found" || reason === "timeout"
            ? missMessage()
            : `${missMessage()} (${reason || "network"})`
        );
      }
    })();
  };

  const openChassisHint = (input: HTMLInputElement) => {
    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = "image/*";
    picker.setAttribute("capture", "environment");
    picker.style.display = "none";
    picker.addEventListener("change", async () => {
      const file = picker.files && picker.files[0];
      picker.value = "";
      if (!file) return;
      try {
        const body = new FormData();
        body.append("image", file, file.name || "istimara.jpg");
        const response = await fetch("/api/v3/ocr-istimara-back-side", {
          method: "POST",
          body,
        });
        if (!response.ok) throw new Error("HTTP " + response.status);
        const data = (await response.json()) as { vin?: string };
        const vin =
          typeof data.vin === "string" ? data.vin.trim().toLocaleUpperCase() : "";
        if (!vin) throw new Error("no-vin");
        input.value = vin;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
      } catch {
        lookupStatus(copy[context.locale].lookupFailed, "error");
      }
    });
    document.body.appendChild(picker);
    openCarHintPopup({
      kind: "vin",
      locale: context.locale,
      onImageClick: () => picker.click(),
    });
  };;

  const LABELS: Array<[RegExp, string]> = [
    [/\u0627\u0644\u0645\u0642\u0627\u0639\u062f/, "seats"],
    [/\u0627\u0644\u0623\u0633\u0637\u0648\u0627\u0646\u0627\u062a/, "cylinders"],
  ];
  const attachHint = (
    _rootTest?: string,
    _kind?: string
  ) => {
    scope.querySelectorAll<HTMLElement>(".question-button").forEach(icon => {
      if (icon.dataset.localHint) return;
      const fieldRoot = icon.closest<HTMLElement>(".ds-base-input");
      const label =
        fieldRoot?.querySelector<HTMLElement>(".ds-base-input__label")
          ?.textContent ?? "";
      const kind = LABELS.find(([pattern]) => pattern.test(label))?.[1];
      if (!kind) return;
      icon.dataset.localHint = kind;
      icon.style.pointerEvents = "auto";
      icon.style.cursor = "pointer";
    });
  };;;;

  const clearFieldSelection = (field: CarVehicleField) => {
    const version = bumpSelectionVersion();
    selection[field] = null;
    selected[field] = null;
    clearDownstream(selection, field);
    FIELD_ORDER.slice(FIELD_ORDER.indexOf(field) + 1).forEach(next => {
      selected[next] = null;
      available[next] = [];
      optionKeys[next] = null;
    });
    syncFields();
    return version;
  };

  const hintAtPoint = (event: MouseEvent): string | null => {
    const icons = Array.from(
      scope.querySelectorAll<HTMLElement>(".question-button")
    );
    for (const icon of icons) {
      const box = icon.getBoundingClientRect();
      if (box.width === 0 && box.height === 0) continue;
      if (
        event.clientX < box.left ||
        event.clientX > box.right ||
        event.clientY < box.top ||
        event.clientY > box.bottom
      )
        continue;
      const kind = icon.getAttribute("data-local-hint");
      if (kind) return kind;
    }
    return null;
  };

  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element) || !root.contains(target)) return;

    const pointKind = hintAtPoint(event);
    if (pointKind) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (pointKind === "vin") {
        const hintInput = vinInput(scope);
        if (hintInput) openChassisHint(hintInput);
      } else if (pointKind === "seats" || pointKind === "cylinders") {
        openCarHintPopup({ kind: pointKind, locale: context.locale });
      }
      return;
    }

    const automaticTab = target.closest<HTMLElement>('[data-test="tabs-0"]');
    const manualTab = target.closest<HTMLElement>('[data-test="tabs-1"]');
    if (automaticTab || manualTab) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const nextTab: CarTab = automaticTab ? "automatic" : "manual";
      if (nextTab !== tab) replaceWithFrame(nextTab);
      return;
    }

    const option = fieldOptionFromTarget(target);
    if (option && dropdown && dropdown.contains(option) && openField) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (openField === "model" && isModelGroupHeader(option)) {
        setModelGroupExpanded(
          option as HTMLElement,
          option.getAttribute("aria-expanded") !== "true"
        );
        return;
      }
      selectOption(openField, option);
      return;
    }

    if (dropdown && !dropdown.contains(target)) {
      const clickedField = fieldFromTarget(target);
      if (clickedField !== openField) closeDropdown();
    }

    const clearField = FIELD_ORDER.find(field => {
      const test = FIELD_TESTS[field];
      return Boolean(
        target.closest(
          `[data-test="${test}-clear"], [data-local-car-clear="${field}"]`
        )
      );
    });
    if (clearField && scope.contains(target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      clearFieldSelection(clearField);
      return;
    }

    const field = fieldFromTarget(target);
    if (field && scope.contains(target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      dd('tap', field);
      if (pendingField === field) return;
      if (openField === field && dropdown) return;
      if (openField && openField !== field) closeDropdown(false);
      openFieldDropdown(field);
      return;
    }

    const upload = target.closest<HTMLElement>(
      '[data-test="istimara-link"], [data-local-car-upload], input[type="file"]'
    );
    if (upload && scope.contains(upload)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      openCarIstimaraModal({
        locale: context.locale,
        onSubmit: fields => {
          void applyIstimara(fields);
        },
      });
      return;
    }

    const button = target.closest("button");
    if (button && scope.contains(button)) {
      const continueTrigger =
        continueButton(scope, button) ??
        (tab === "automatic" && isContinueButton(button) ? button : null);
      if (continueTrigger) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (tab === "automatic") handleAutomaticContinue();
        else handleManualContinue();
      }
    }
  };

  const onInput = (event: Event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || !scope.contains(target))
      return;
    if (tab === "automatic" && target === vinInput(scope)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      target.value = normalizeVin(target.value).slice(0, 17);
      target.setCustomValidity("");
      target.removeAttribute("aria-invalid");
      return;
    }
    const field = fieldFromTarget(target);
    if (!field) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const query = target.value;
    const version = clearFieldSelection(field);
    target.value = query;
    void renderDropdown(field, query, version);
  };

  const onKeydown = (event: KeyboardEvent) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || !scope.contains(target))
      return;
    const field = fieldFromTarget(target);
    if (!field || tab !== "manual") return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      event.stopImmediatePropagation();
      const step = event.key === "ArrowDown" ? 1 : -1;
      if (!dropdown || openField !== field) {
        void renderDropdown(field, target.value, selectionVersion).then(
          opened => {
            if (opened && !cleaned) markActiveOption(activeOptionIndex + step);
          }
        );
      } else {
        markActiveOption(activeOptionIndex + step);
      }
    } else if (event.key === "Enter") {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!dropdown || openField !== field) {
        void renderDropdown(field, target.value, selectionVersion);
      } else {
        const option = visibleOptions()[activeOptionIndex];
        if (option) {
          if (field === "model" && isModelGroupHeader(option)) {
            setModelGroupExpanded(
              option,
              option.getAttribute("aria-expanded") !== "true"
            );
          } else {
            selectOption(field, option);
          }
        }
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeDropdown();
    }
  };

  const onSubmit = (event: SubmitEvent) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !scope.contains(form)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (tab === "automatic") handleAutomaticContinue();
    else handleManualContinue();
  };

  if (new URLSearchParams(window.location.search).get("tab") === "manual") {
    if (tab !== "manual") replaceWithFrame("manual");
  }
  attachHint("vin-input-root", "vin");
  attachHint("seats-input-input-root", "seats");
  attachHint("cylinders-input-input-root", "cylinders");
  const hintObserver = new MutationObserver(() => {
    attachHint("vin-input-root", "vin");
    attachHint("seats-input-input-root", "seats");
    attachHint("cylinders-input-input-root", "cylinders");
  });
  hintObserver.observe(scope, { childList: true, subtree: true });

  const hintKinds: Array<[string, "vin" | "seats" | "cylinders"]> = [
    ["vin-input-root", "vin"],
    ["seats-input-input-root", "seats"],
    ["cylinders-input-input-root", "cylinders"],
  ];
  let hintAt = 0;
  const onHintClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (Date.now() - hintAt < 400) return;
    const trigger = target.closest(".question-button");
    if (!trigger || !scope.contains(trigger)) return;
    const root = trigger.closest<HTMLElement>("[data-test]");
    const kind = hintKinds.find(
      ([test]) => root?.getAttribute("data-test") === test
    )?.[1];
    if (!kind) return;
    hintAt = Date.now();
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    if (kind === "vin") {
      const input = vinInput(scope);
      if (input) openChassisHint(input);
      return;
    }
    openCarHintPopup({ kind, locale: context.locale });
  };
  root.addEventListener("click", onHintClick, true);
  window.addEventListener("click", onHintClick, true);
  window.addEventListener("pointerdown", onHintClick, true);
  window.addEventListener("error", e => dd('ERR', e.message));
  const vvReposition = () => {
    if (!dropdown || !openField) return;
    const inp = scope.querySelector<HTMLElement>(`[data-test="${FIELD_TESTS[openField]}-input"], [data-test="${FIELD_TESTS[openField]}"]`);
    if (inp) positionDropdown(dropdown, inp);
  };
  window.visualViewport?.addEventListener("resize", vvReposition);
  window.visualViewport?.addEventListener("scroll", vvReposition);
  scope.addEventListener("pointerdown", event => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const hit = fieldFromTarget(target);
    if (hit && scope.contains(target)) event.preventDefault();
  }, true);
  listeners.push(() =>
    window.removeEventListener("click", onHintClick, true)
  );
  listeners.push(() =>
    window.removeEventListener("pointerdown", onHintClick, true)
  );
  syncFields();
  if (tab === "automatic") {
    const input = vinInput(scope);
    if (input) prepareLocalVinInput(input);
  }
  if (rememberedSelection.make) void restoreRememberedSelection();
  else void loadFieldOptions("make", selectionVersion);
  const statusHideObserver = new MutationObserver(() => {
    scope.ownerDocument
      .querySelectorAll<HTMLElement>(".qic-original-flow-status")
      .forEach(node => node.style.setProperty("display", "none", "important"));
  });
  statusHideObserver.observe(scope.ownerDocument.body, {
    childList: true,
    subtree: true,
  });
  root.addEventListener("click", onClick, true);
  root.addEventListener("input", onInput, true);
  root.addEventListener("keydown", onKeydown, true);
  root.addEventListener("submit", onSubmit, true);
  listeners.push(() => root.removeEventListener("click", onClick, true));
  listeners.push(() => root.removeEventListener("input", onInput, true));
  listeners.push(() => root.removeEventListener("keydown", onKeydown, true));
  listeners.push(() => root.removeEventListener("submit", onSubmit, true));

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    selectionVersion += 1;
    requestVersion += 1;
    closeDropdown(false);
    statusHideObserver.disconnect();
    listeners.forEach(remove => remove());
    propertySnapshots.reverse().forEach(restore => restore());
    restoreAttributes(attributeSnapshots);
    installedRoots.delete(root);
  };
  installedRoots.set(root, cleanup);
  return cleanup;
}
