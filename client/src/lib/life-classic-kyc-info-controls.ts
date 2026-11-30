import type { LifeClassicFlowPlansContext } from "./life-classic-flow-plans-controls";
import {
  isLifeClassicKycInfoRoute,
  lifeClassicBeneficiaryInfoPreviewPath,
  lifeClassicWorkInfoPreviewPath,
} from "./life-classic-reference-flow";

const installed = new WeakMap<HTMLElement, () => void>();
const selector = 'main[data-product-id="life-classic-flow-kyc-info"]';

const questionIds = ["1", "2", "3", "4"] as const;
const taxIds = ["1", "2"] as const;
const coverKeys = [
  "sudden",
  "repatriation",
  "disability",
  "natural",
  "transport",
] as const;

type QuestionId = (typeof questionIds)[number];
type TaxId = (typeof taxIds)[number];
type CoverKey = (typeof coverKeys)[number];
type TextControl = HTMLInputElement | HTMLTextAreaElement;
type ValidationErrorKey =
  | `question-${QuestionId}`
  | "declaration"
  | `country-${TaxId}`
  | `tin-${TaxId}`
  | `reason-${TaxId}`;

export interface LifeClassicKycTaxValidationInput {
  country?: string | null;
  tin?: string | null;
  noTin?: boolean;
  reason?: string | null;
}

export interface LifeClassicKycValidationInput {
  answers: Partial<Record<QuestionId, string | number | null | undefined>>;
  declaration: boolean;
  taxes?: Partial<Record<TaxId, LifeClassicKycTaxValidationInput>>;
  activeTaxRows?: readonly TaxId[];
}

const isQuestionId = (value: string | undefined): value is QuestionId =>
  questionIds.includes(value as QuestionId);
const isTaxId = (value: string | undefined): value is TaxId =>
  taxIds.includes(value as TaxId);
const isCoverKey = (value: string | undefined): value is CoverKey =>
  coverKeys.includes(value as CoverKey);

const allowedKycTextCharacter = /^[A-Za-z0-9\u0600-\u06FF.\-\\\s]$/u;

/** Source KYC comment/reason mask, with no invented comment maximum. */
export function filterLifeClassicKycText(value: string): string {
  let filtered = "";
  for (const character of Array.from(value)) {
    if (allowedKycTextCharacter.test(character)) filtered += character;
  }
  return filtered;
}

export function filterLifeClassicKycComment(value: string): string {
  return filterLifeClassicKycText(value);
}

/** Source absent-TIN reason mask: the same source mask plus max-length 230. */
export function filterLifeClassicTinReason(value: string): string {
  return Array.from(filterLifeClassicKycText(value)).slice(0, 230).join("");
}

const valueIsAnswer = (value: string | number | null | undefined): boolean =>
  value === "0" || value === "1" || value === 0 || value === 1;

const trimmed = (value: string | null | undefined): string =>
  (value ?? "").trim();

/** Pure DOM-independent validation used by the controller and its focused tests. */
export function validateLifeClassicKycInfo(
  input: LifeClassicKycValidationInput
): ValidationErrorKey[] {
  const errors: ValidationErrorKey[] = [];
  questionIds.forEach(id => {
    if (!valueIsAnswer(input.answers[id])) errors.push(`question-${id}`);
  });
  if (!input.declaration) errors.push("declaration");

  const activeRows = input.activeTaxRows
    ? taxIds.filter(id => input.activeTaxRows?.includes(id))
    : input.taxes
      ? ["1" as TaxId]
      : [];
  activeRows.forEach(id => {
    const tax = input.taxes?.[id] ?? {};
    if (!trimmed(tax.country)) errors.push(`country-${id}`);
    if (tax.noTin) {
      if (!trimmed(tax.reason) || Array.from(tax.reason ?? "").length > 230)
        errors.push(`reason-${id}`);
    } else if (!trimmed(tax.tin)) {
      errors.push(`tin-${id}`);
    }
  });
  return errors;
}

const asElement = (target: EventTarget | null): HTMLElement | null => {
  if (!target || typeof (target as HTMLElement).closest !== "function")
    return null;
  return target as HTMLElement;
};

const isComposing = (event: Event): boolean =>
  Boolean((event as InputEvent).isComposing);

const noticeCopy = {
  ar: {
    unavailable:
      "لم تتوفر خيارات الدول في المرجع العام؛ لم نستخدم خيارات تخمينية أو نرسل بيانات.",
    help: "طلب الدعم الأصلي غير مُرسل في النسخة المحلية؛ هذه رسالة مساعدة محلية آمنة فقط.",
  },
  en: {
    unavailable:
      "Country options are unavailable in the public reference; no guessed options or data were used.",
    help: "The original support request is not submitted in this local version; this is only a safe local help notice.",
  },
} as const;

/** Public KYC reference controls only. No answers, personal data, or service calls leave the DOM. */
export function installLifeClassicKycInfoControls(
  root: HTMLElement,
  context: LifeClassicFlowPlansContext
): () => void {
  installed.get(root)?.();
  if (!isLifeClassicKycInfoRoute(context.route)) return () => {};

  const scope = root.matches(selector)
    ? root
    : root.querySelector<HTMLElement>(selector);
  if (!scope) return () => {};

  const restores: Array<() => void> = [];
  const remembered = new WeakMap<Element, Set<string>>();
  const rememberAttribute = (element: Element, name: string): void => {
    let names = remembered.get(element);
    if (!names) {
      names = new Set<string>();
      remembered.set(element, names);
    }
    if (names.has(name)) return;
    names.add(name);
    const old = element.getAttribute(name);
    restores.push(() => {
      if (old === null) element.removeAttribute(name);
      else element.setAttribute(name, old);
    });
  };
  const rememberProperty = <T>(restore: () => void): void => {
    restores.push(restore);
  };
  const setHidden = (element: HTMLElement, hidden: boolean): void => {
    element.hidden = hidden;
    if (hidden) element.setAttribute("hidden", "");
    else element.removeAttribute("hidden");
  };
  const setAriaExpanded = (element: HTMLElement, expanded: boolean): void => {
    element.setAttribute("aria-expanded", String(expanded));
  };

  const questionWrappers = Array.from(
    scope.querySelectorAll<HTMLElement>("[data-local-kyc-question]")
  ).filter(wrapper => isQuestionId(wrapper.dataset.localKycQuestion));
  const answers = Array.from(
    scope.querySelectorAll<HTMLInputElement>(
      'input[type="radio"][data-local-kyc-answer]'
    )
  ).filter(input => isQuestionId(input.dataset.localKycAnswer));
  const comments = Array.from(
    scope.querySelectorAll<HTMLTextAreaElement>(
      "textarea[data-local-kyc-comment]"
    )
  ).filter(textarea => isQuestionId(textarea.dataset.localKycComment));
  const commentWrappers = Array.from(
    scope.querySelectorAll<HTMLElement>("[data-local-kyc-comment-wrapper]")
  ).filter(wrapper => isQuestionId(wrapper.dataset.localKycCommentWrapper));
  const questionTriggers = questionWrappers.filter(
    wrapper => wrapper.dataset.localKycTaxTrigger === "true"
  );

  const taxBlock = scope.querySelector<HTMLElement>("[data-local-kyc-taxes]");
  const taxRows = taxIds.map(id => ({
    id,
    row: scope.querySelector<HTMLElement>(`[data-local-kyc-tax-row="${id}"]`),
    country: scope.querySelector<HTMLButtonElement>(
      `button[data-local-kyc-country="${id}"]`
    ),
    label: scope.querySelector<HTMLElement>(
      `[data-local-kyc-country-label="${id}"]`
    ),
    menu: scope.querySelector<HTMLElement>(
      `[data-local-kyc-country-menu="${id}"]`
    ),
    search: scope.querySelector<HTMLInputElement>(
      `input[data-local-kyc-country-search="${id}"]`
    ),
    tin: scope.querySelector<HTMLInputElement>(
      `input[data-local-kyc-tin="${id}"]`
    ),
    noTin: scope.querySelector<HTMLInputElement>(
      `input[data-local-kyc-no-tin="${id}"]`
    ),
    reasonWrapper: scope.querySelector<HTMLElement>(
      `[data-local-kyc-tin-reason-wrapper="${id}"]`
    ),
    reason: scope.querySelector<HTMLTextAreaElement>(
      `textarea[data-local-kyc-tin-reason="${id}"]`
    ),
  }));
  const countryOptions = (id: TaxId): HTMLElement[] =>
    Array.from(
      scope.querySelectorAll<HTMLElement>(
        `[data-local-kyc-country-option="${id}"]`
      )
    );
  const rowFor = (id: TaxId) => taxRows.find(row => row.id === id);
  const rowHasInputs = (id: TaxId): boolean => {
    const row = rowFor(id);
    return Boolean(
      row?.row ||
        row?.country ||
        row?.tin ||
        row?.noTin ||
        row?.reason ||
        row?.menu
    );
  };

  const declarations = Array.from(
    scope.querySelectorAll<HTMLInputElement>(
      'input[type="checkbox"][data-local-kyc-declaration]'
    )
  );
  const addTax = scope.querySelector<HTMLElement>("[data-local-kyc-add-tax]");
  const removeTax = scope.querySelector<HTMLElement>(
    "[data-local-kyc-remove-tax]"
  );
  const panels = Array.from(
    scope.querySelectorAll<HTMLElement>("[data-local-kyc-cover-panel]")
  );
  const covers = Array.from(
    scope.querySelectorAll<HTMLElement>("[data-local-kyc-cover]")
  ).filter(cover => isCoverKey(cover.dataset.localKycCover));
  const searches = taxRows
    .map(row => row.search)
    .filter((search): search is HTMLInputElement => Boolean(search));
  const countryOpeners = taxRows
    .map(row => row.country)
    .filter((country): country is HTMLButtonElement => Boolean(country));
  const tins = taxRows
    .map(row => row.tin)
    .filter((tin): tin is HTMLInputElement => Boolean(tin));
  const noTins = taxRows
    .map(row => row.noTin)
    .filter((noTin): noTin is HTMLInputElement => Boolean(noTin));
  const reasons = taxRows
    .map(row => row.reason)
    .filter((reason): reason is HTMLTextAreaElement => Boolean(reason));
  const privateControls: HTMLElement[] = [
    ...answers,
    ...comments,
    ...declarations,
    ...searches,
    ...countryOpeners,
    ...countryOptions("1"),
    ...countryOptions("2"),
    ...tins,
    ...noTins,
    ...reasons,
  ];
  const uniquePrivateControls = Array.from(new Set(privateControls));
  const editableControls: TextControl[] = [
    ...answers,
    ...comments,
    ...declarations,
    ...searches,
    ...tins,
    ...noTins,
    ...reasons,
  ];
  const uniqueEditableControls = Array.from(new Set(editableControls));

  uniquePrivateControls.forEach(control => {
    ["autocomplete", "data-private", "data-hj-suppress"].forEach(name =>
      rememberAttribute(control, name)
    );
    control.setAttribute("autocomplete", "off");
    control.setAttribute("data-private", "true");
    control.setAttribute("data-hj-suppress", "");
  });
  uniqueEditableControls.forEach(control => {
    const disabled = control.disabled;
    const readOnly = control.readOnly;
    rememberAttribute(control, "disabled");
    rememberAttribute(control, "readonly");
    rememberProperty(() => {
      control.disabled = disabled;
      control.readOnly = readOnly;
    });
    control.disabled = false;
    control.readOnly = false;
    control.removeAttribute("disabled");
    control.removeAttribute("readonly");
  });
  tins.forEach(tin => {
    rememberAttribute(tin, "maxlength");
    tin.setAttribute("maxlength", "60");
  });
  reasons.forEach(reason => {
    rememberAttribute(reason, "maxlength");
    reason.setAttribute("maxlength", "230");
  });
  if (taxBlock) setHidden(taxBlock, true);

  const fillFieldMessage =
    context.locale === "ar" ? "املأ الحقل" : "Fill in the field";
  const allErrorKeys: ValidationErrorKey[] = [
    ...questionIds.map(id => `question-${id}` as const),
    "declaration",
    ...taxIds.flatMap(
      id => [`country-${id}`, `tin-${id}`, `reason-${id}`] as const
    ),
  ];
  const errorsFor = (key: ValidationErrorKey): HTMLElement[] =>
    Array.from(
      scope.querySelectorAll<HTMLElement>(`[data-local-kyc-error="${key}"]`)
    );
  const answerInputsFor = (id: QuestionId): HTMLInputElement[] =>
    answers.filter(input => input.dataset.localKycAnswer === id);
  const selectedAnswer = (id: QuestionId): "0" | "1" | undefined => {
    const input = answerInputsFor(id).find(item => item.checked);
    return input?.value === "0" || input?.value === "1"
      ? input.value
      : undefined;
  };
  const questionWrapperFor = (id: QuestionId): HTMLElement[] =>
    questionWrappers.filter(wrapper => wrapper.dataset.localKycQuestion === id);
  const commentFieldsFor = (id: QuestionId): HTMLTextAreaElement[] =>
    comments.filter(field => field.dataset.localKycComment === id);
  const commentWrappersFor = (id: QuestionId): HTMLElement[] =>
    commentWrappers.filter(
      wrapper => wrapper.dataset.localKycCommentWrapper === id
    );
  const questionTriggerAnswer = (): boolean =>
    questionTriggers.some(
      wrapper =>
        selectedAnswer(wrapper.dataset.localKycQuestion as QuestionId) === "1"
    );

  const setInvalidAttribute = (
    element: Element | null,
    invalid: boolean
  ): void => {
    if (!element) return;
    if (invalid) element.setAttribute("aria-invalid", "true");
    else element.removeAttribute("aria-invalid");
  };
  const setErrorMessage = (key: ValidationErrorKey, invalid: boolean): void => {
    errorsFor(key).forEach(error => {
      if (invalid) {
        error.textContent = fillFieldMessage;
        setHidden(error, false);
      } else {
        error.textContent = "";
        setHidden(error, true);
      }
    });
  };
  const groupFor = (element: Element | null): HTMLElement | null =>
    element?.closest<HTMLElement>(
      "[data-local-kyc-group], [data-local-kyc-wrapper], .ds-base-input__wrapper, .ds-base-radio-button, .ds-base-checkbox"
    ) ?? null;
  const setErrorState = (key: ValidationErrorKey, invalid: boolean): void => {
    const [kind, id] = key.split("-") as [
      "question" | "declaration" | "country" | "tin" | "reason",
      string,
    ];
    if (kind === "question" && isQuestionId(id)) {
      const controls = answerInputsFor(id);
      controls.forEach(control => setInvalidAttribute(control, invalid));
      questionWrapperFor(id).forEach(wrapper =>
        setInvalidAttribute(wrapper, invalid)
      );
      if (controls[0]) setInvalidAttribute(groupFor(controls[0]), invalid);
    } else if (kind === "declaration") {
      declarations.forEach(control => setInvalidAttribute(control, invalid));
      declarations.forEach(control =>
        setInvalidAttribute(groupFor(control), invalid)
      );
    } else if (
      isTaxId(id) &&
      (kind === "country" || kind === "tin" || kind === "reason")
    ) {
      const row = rowFor(id);
      if (kind === "country") {
        if (row?.country) setInvalidAttribute(row.country, invalid);
        setInvalidAttribute(
          groupFor(row?.country ?? row?.row ?? null),
          invalid
        );
      } else if (kind === "tin") {
        if (row?.tin) setInvalidAttribute(row.tin, invalid);
        if (row?.noTin) setInvalidAttribute(row.noTin, invalid);
        setInvalidAttribute(groupFor(row?.tin ?? row?.row ?? null), invalid);
      } else {
        if (row?.reason) setInvalidAttribute(row.reason, invalid);
        if (row?.reasonWrapper) setInvalidAttribute(row.reasonWrapper, invalid);
        setInvalidAttribute(
          groupFor(row?.reason ?? row?.reasonWrapper ?? null),
          invalid
        );
      }
    }
    setErrorMessage(key, invalid);
  };
  const clearErrors = (): void => {
    allErrorKeys.forEach(key => setErrorState(key, false));
  };
  clearErrors();

  const filterOptions = (id: TaxId): void => {
    const search = rowFor(id)?.search;
    const query = (search?.value ?? "")
      .trim()
      .toLocaleLowerCase(context.locale);
    countryOptions(id).forEach(option => {
      const text = (option.dataset.searchText ?? "").toLocaleLowerCase(
        context.locale
      );
      setHidden(option, !text.includes(query));
    });
  };
  const visibleOptions = (id: TaxId): HTMLElement[] =>
    countryOptions(id).filter(option => !option.hidden);
  let activeMenu: TaxId | null = null;
  const menuFor = (id: TaxId): HTMLElement | null => rowFor(id)?.menu ?? null;
  const openerFor = (id: TaxId): HTMLButtonElement | null =>
    rowFor(id)?.country ?? null;
  const closeMenus = (): void => {
    taxIds.forEach(id => {
      const menu = menuFor(id);
      if (menu) setHidden(menu, true);
      const opener = openerFor(id);
      if (opener) setAriaExpanded(opener, false);
      const search = rowFor(id)?.search;
      if (search) search.value = "";
      countryOptions(id).forEach(option => setHidden(option, false));
    });
    activeMenu = null;
  };
  const openMenu = (id: TaxId): void => {
    const menu = menuFor(id);
    const opener = openerFor(id);
    const options = countryOptions(id);
    if (!menu || !opener || options.length === 0) {
      context.onNotice(noticeCopy[context.locale].unavailable);
      return;
    }
    closeMenus();
    setHidden(menu, false);
    setAriaExpanded(opener, true);
    activeMenu = id;
    filterOptions(id);
    rowFor(id)?.search?.focus();
  };
  closeMenus();

  const syncDeclaration = (checked: boolean): void => {
    declarations.forEach(declaration => {
      declaration.checked = checked;
    });
  };
  syncDeclaration(declarations.some(declaration => declaration.checked));

  const normalizeText = (field: HTMLTextAreaElement, reason: boolean): void => {
    const oldValue = field.value;
    const nextValue = reason
      ? filterLifeClassicTinReason(oldValue)
      : filterLifeClassicKycText(oldValue);
    if (oldValue === nextValue) return;
    const start = field.selectionStart;
    const end = field.selectionEnd;
    const prefix = (value: string): string =>
      reason
        ? filterLifeClassicTinReason(value)
        : filterLifeClassicKycText(value);
    field.value = nextValue;
    if (
      start !== null &&
      end !== null &&
      typeof field.setSelectionRange === "function"
    )
      field.setSelectionRange(
        prefix(oldValue.slice(0, start)).length,
        prefix(oldValue.slice(0, end)).length
      );
  };

  const syncNoTin = (id: TaxId): void => {
    const row = rowFor(id);
    if (!row) return;
    const absent = Boolean(row.noTin?.checked);
    if (row.tin) {
      row.tin.disabled = absent;
      if (absent) row.tin.value = "";
    }
    if (row.reason) {
      row.reason.disabled = !absent;
      if (!absent) row.reason.value = "";
    }
    if (row.reasonWrapper) setHidden(row.reasonWrapper, !absent);
    if (absent) {
      setErrorState(`tin-${id}`, false);
    } else {
      setErrorState(`reason-${id}`, false);
    }
  };
  noTins.forEach(noTin => {
    const id = noTin.dataset.localKycNoTin;
    if (isTaxId(id)) syncNoTin(id);
  });

  const renderQuestion = (id: QuestionId): void => {
    const answer = selectedAnswer(id);
    commentWrappersFor(id).forEach(wrapper =>
      setHidden(wrapper, answer !== "0")
    );
    if (answer === "1")
      commentFieldsFor(id).forEach(comment => {
        comment.value = "";
      });
    if (answer) setErrorState(`question-${id}`, false);
    if (taxBlock) {
      const taxVisible = questionTriggerAnswer();
      setHidden(taxBlock, !taxVisible);
      if (!taxVisible) setSecondTaxVisible(false);
    }
  };
  const renderQuestions = (): void => {
    questionIds.forEach(id => renderQuestion(id));
    if (taxBlock) setHidden(taxBlock, !questionTriggerAnswer());
  };
  renderQuestions();

  const clearSecondTaxRow = (): void => {
    const row = rowFor("2");
    if (!row) return;
    if (row.country) {
      row.country.removeAttribute("data-selected-value");
      if (row.label) row.label.textContent = "";
    }
    if (row.tin) row.tin.value = "";
    if (row.noTin) {
      row.noTin.checked = false;
      syncNoTin("2");
    }
    if (row.reason) row.reason.value = "";
    if (row.reasonWrapper) setHidden(row.reasonWrapper, true);
    setErrorState("country-2", false);
    setErrorState("tin-2", false);
    setErrorState("reason-2", false);
  };
  function setSecondTaxVisible(visible: boolean): void {
    const row = rowFor("2")?.row;
    if (row) setHidden(row, !visible);
    if (addTax) setHidden(addTax, visible);
  }
  setSecondTaxVisible(false);

  const selectCountry = (option: HTMLElement): void => {
    const id = option.dataset.localKycCountryOption;
    if (!isTaxId(id)) return;
    const value = option.dataset.value;
    if (value === undefined) return;
    const row = rowFor(id);
    const opener = row?.country;
    if (!opener) return;
    opener.setAttribute("data-selected-value", value);
    if (row.label)
      row.label.textContent = option.dataset.label ?? option.textContent ?? "";
    countryOptions(id).forEach(item =>
      item.setAttribute("aria-selected", String(item === option))
    );
    closeMenus();
    opener.focus();
    setErrorState(`country-${id}`, false);
  };

  const taxInput = (id: TaxId): LifeClassicKycTaxValidationInput => {
    const row = rowFor(id);
    return {
      country: row?.country?.getAttribute("data-selected-value") ?? "",
      tin: row?.tin?.value ?? "",
      noTin: Boolean(row?.noTin?.checked),
      reason: row?.reason?.value ?? "",
    };
  };
  const activeTaxRows = (): TaxId[] => {
    if (!taxBlock || taxBlock.hidden) return [];
    return taxIds.filter(id => rowHasInputs(id) && !rowFor(id)?.row?.hidden);
  };
  const validate = (): boolean => {
    clearErrors();
    const answersForValidation: Partial<Record<QuestionId, string>> = {};
    questionIds.forEach(id => {
      const answer = selectedAnswer(id);
      if (answer) answersForValidation[id] = answer;
    });
    const activeRows = activeTaxRows();
    const taxes: Partial<Record<TaxId, LifeClassicKycTaxValidationInput>> = {};
    activeRows.forEach(id => {
      taxes[id] = taxInput(id);
    });
    const invalid = validateLifeClassicKycInfo({
      answers: answersForValidation,
      declaration: declarations.some(declaration => declaration.checked),
      taxes,
      activeTaxRows: activeRows,
    });
    invalid.forEach(key => setErrorState(key, true));
    if (invalid.length) {
      const first = invalid[0];
      let focus: HTMLElement | null = null;
      const [kind, id] = first.split("-") as [string, string];
      if (kind === "question" && isQuestionId(id))
        focus = answerInputsFor(id)[0] ?? null;
      else if (kind === "declaration")
        focus =
          declarations.find(
            declaration => declaration.getClientRects().length > 0
          ) ?? null;
      else if (isTaxId(id)) {
        const row = rowFor(id);
        focus =
          kind === "country"
            ? (row?.country ?? null)
            : kind === "tin"
              ? (row?.tin ?? row?.noTin ?? null)
              : (row?.reason ?? null);
      }
      focus?.focus();
    }
    return invalid.length === 0;
  };

  const stop = (event: Event): void => {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
  };
  const continueLocally = (event: Event): void => {
    stop(event);
    if (!validate()) return;
    context.navigate(lifeClassicBeneficiaryInfoPreviewPath(context.locale));
  };

  covers.forEach(cover => {
    const key = cover.dataset.localKycCover;
    if (!isCoverKey(key)) return;
    setAriaExpanded(cover, false);
    scope
      .querySelectorAll<HTMLElement>(`[data-local-kyc-cover-panel="${key}"]`)
      .forEach(panel => setHidden(panel, true));
  });

  const click = (event: MouseEvent): void => {
    const target = asElement(event.target);
    if (!target || !scope.contains(target)) return;
    const back = target.closest("[data-local-kyc-back]");
    if (back) {
      stop(event);
      context.navigate(lifeClassicWorkInfoPreviewPath(context.locale));
      return;
    }
    const continueButton = target.closest("[data-local-kyc-continue]");
    if (continueButton) {
      continueLocally(event);
      return;
    }
    const help = target.closest("[data-local-kyc-help]");
    if (help) {
      stop(event);
      context.onNotice(noticeCopy[context.locale].help);
      return;
    }
    const option = target.closest<HTMLElement>(
      "[data-local-kyc-country-option]"
    );
    if (option) {
      stop(event);
      selectCountry(option);
      return;
    }
    const country = target.closest<HTMLElement>("[data-local-kyc-country]");
    if (country) {
      const id = country.dataset.localKycCountry;
      if (!isTaxId(id)) return;
      stop(event);
      if (activeMenu === id) closeMenus();
      else openMenu(id);
      return;
    }
    const add = target.closest("[data-local-kyc-add-tax]");
    if (add) {
      stop(event);
      if (rowFor("2")?.row) setSecondTaxVisible(true);
      return;
    }
    const remove = target.closest("[data-local-kyc-remove-tax]");
    if (remove) {
      stop(event);
      clearSecondTaxRow();
      setSecondTaxVisible(false);
      return;
    }
    const cover = target.closest<HTMLElement>("[data-local-kyc-cover]");
    if (cover) {
      const key = cover.dataset.localKycCover;
      if (!isCoverKey(key)) return;
      stop(event);
      const open = cover.getAttribute("aria-expanded") !== "true";
      setAriaExpanded(cover, open);
      scope
        .querySelectorAll<HTMLElement>(`[data-local-kyc-cover-panel="${key}"]`)
        .forEach(panel => setHidden(panel, !open));
      return;
    }
    if (!target.closest("[data-local-kyc-country-menu]")) closeMenus();
  };

  const normalizeReason = (field: HTMLTextAreaElement): void => {
    normalizeText(field, true);
    const id = field.dataset.localKycTinReason;
    if (isTaxId(id) && field.value.trim()) setErrorState(`reason-${id}`, false);
  };
  const input = (event: Event): void => {
    if (isComposing(event)) return;
    const target = asElement(event.target);
    if (!target || !scope.contains(target)) return;
    const search = searches.find(item => item === target);
    if (search) {
      const id = search.dataset.localKycCountrySearch;
      if (isTaxId(id)) filterOptions(id);
      return;
    }
    const comment = comments.find(item => item === target);
    if (comment) {
      normalizeText(comment, false);
      return;
    }
    const reason = reasons.find(item => item === target);
    if (reason) {
      normalizeReason(reason);
      return;
    }
    const tin = tins.find(item => item === target);
    if (tin && tin.value.trim()) {
      const id = tin.dataset.localKycTin;
      if (isTaxId(id)) setErrorState(`tin-${id}`, false);
    }
  };
  const compositionEnd = (event: CompositionEvent): void => {
    const target = asElement(event.target);
    if (!target || !scope.contains(target)) return;
    const comment = comments.find(item => item === target);
    if (comment) normalizeText(comment, false);
    const reason = reasons.find(item => item === target);
    if (reason) normalizeReason(reason);
    const search = searches.find(item => item === target);
    const id = search?.dataset.localKycCountrySearch;
    if (search && isTaxId(id)) filterOptions(id);
  };
  const change = (event: Event): void => {
    const target = asElement(event.target);
    if (!target || !scope.contains(target)) return;
    const answer = answers.find(item => item === target);
    if (answer) {
      const id = answer.dataset.localKycAnswer;
      if (isQuestionId(id)) renderQuestion(id);
      return;
    }
    const declaration = declarations.find(item => item === target);
    if (declaration) {
      syncDeclaration(declaration.checked);
      if (declarations.some(item => item.checked))
        setErrorState("declaration", false);
      return;
    }
    const noTin = noTins.find(item => item === target);
    if (noTin) {
      const id = noTin.dataset.localKycNoTin;
      if (isTaxId(id)) syncNoTin(id);
      return;
    }
    const tin = tins.find(item => item === target);
    if (tin) {
      const id = tin.dataset.localKycTin;
      if (isTaxId(id) && tin.value.trim()) setErrorState(`tin-${id}`, false);
      return;
    }
    const reason = reasons.find(item => item === target);
    if (reason) normalizeReason(reason);
  };
  const keydown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.isComposing) return;
    const target = asElement(event.target);
    if (!target || !scope.contains(target)) return;
    if (
      activeMenu &&
      ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)
    ) {
      const inMenu = Boolean(
        target.closest(`[data-local-kyc-country-menu="${activeMenu}"]`)
      );
      const inSearch = rowFor(activeMenu)?.search === target;
      if (!inMenu && !inSearch) return;
      const options = visibleOptions(activeMenu);
      if (!options.length) return;
      const current = options.indexOf(
        scope.ownerDocument.activeElement as HTMLElement
      );
      const next =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? options.length - 1
            : event.key === "ArrowDown"
              ? Math.min(options.length - 1, current < 0 ? 0 : current + 1)
              : Math.max(0, current < 0 ? options.length - 1 : current - 1);
      stop(event);
      options[next]?.focus();
      return;
    }
    if (activeMenu && event.key === "Escape") {
      stop(event);
      const opener = openerFor(activeMenu);
      closeMenus();
      opener?.focus();
      return;
    }
    if (activeMenu && event.key === "Tab") closeMenus();
  };
  const documentClick = (event: MouseEvent): void => {
    const target = asElement(event.target);
    if (!target || !root.contains(target)) closeMenus();
  };
  const submit = (event: Event): void => {
    const target = asElement(event.target);
    if (target && scope.contains(target)) continueLocally(event);
  };

  root.addEventListener("click", click, true);
  root.addEventListener("input", input, true);
  root.addEventListener("change", change, true);
  root.addEventListener("compositionend", compositionEnd, true);
  root.addEventListener("keydown", keydown, true);
  root.addEventListener("submit", submit, true);
  root.ownerDocument.addEventListener("click", documentClick, true);

  let cleaned = false;
  const cleanup = (): void => {
    if (cleaned) return;
    cleaned = true;
    root.removeEventListener("click", click, true);
    root.removeEventListener("input", input, true);
    root.removeEventListener("change", change, true);
    root.removeEventListener("compositionend", compositionEnd, true);
    root.removeEventListener("keydown", keydown, true);
    root.removeEventListener("submit", submit, true);
    root.ownerDocument.removeEventListener("click", documentClick, true);

    closeMenus();
    covers.forEach(cover => {
      setAriaExpanded(cover, false);
      const key = cover.dataset.localKycCover;
      if (isCoverKey(key))
        scope
          .querySelectorAll<HTMLElement>(
            `[data-local-kyc-cover-panel="${key}"]`
          )
          .forEach(panel => setHidden(panel, true));
    });
    if (taxBlock) setHidden(taxBlock, true);
    commentWrappers.forEach(wrapper => setHidden(wrapper, true));
    taxRows.forEach(row => {
      if (row.reasonWrapper) setHidden(row.reasonWrapper, true);
    });
    setSecondTaxVisible(false);
    answers.forEach(answer => {
      answer.checked = false;
      answer.removeAttribute("aria-invalid");
    });
    declarations.forEach(declaration => {
      declaration.checked = false;
      declaration.removeAttribute("aria-invalid");
    });
    noTins.forEach(noTin => {
      noTin.checked = false;
      noTin.removeAttribute("aria-invalid");
    });
    comments.forEach(comment => {
      comment.value = "";
      comment.removeAttribute("aria-invalid");
    });
    searches.forEach(search => (search.value = ""));
    tins.forEach(tin => {
      tin.value = "";
      tin.removeAttribute("aria-invalid");
    });
    reasons.forEach(reason => {
      reason.value = "";
      reason.removeAttribute("aria-invalid");
    });
    countryOpeners.forEach(country => {
      country.removeAttribute("data-selected-value");
      country.removeAttribute("aria-invalid");
      setAriaExpanded(country, false);
    });
    taxRows.forEach(row => {
      if (row.label) row.label.textContent = "";
    });
    scope
      .querySelectorAll<HTMLElement>("[data-local-kyc-country-option]")
      .forEach(option => {
        option.setAttribute("aria-selected", "false");
        setHidden(option, false);
      });
    scope
      .querySelectorAll<HTMLElement>("[data-local-kyc-error]")
      .forEach(error => {
        error.textContent = "";
        setHidden(error, true);
      });
    scope
      .querySelectorAll<HTMLElement>(
        "[data-local-kyc-question], [data-local-kyc-taxes], [data-local-kyc-cover], [data-local-kyc-cover-panel], [data-local-kyc-tin-reason-wrapper]"
      )
      .forEach(element => element.removeAttribute("aria-invalid"));
    scope
      .querySelectorAll<HTMLElement>("[aria-invalid]")
      .forEach(element => element.removeAttribute("aria-invalid"));
    restores.reverse().forEach(restore => restore());
    installed.delete(root);
  };
  installed.set(root, cleanup);
  return cleanup;
}
