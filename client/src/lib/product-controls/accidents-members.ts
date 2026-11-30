import type { AccidentsControlContext, AccidentsLocale } from "./accidents";
import {
  getAccidentsPrimary,
  saveAccidentsMembers,
} from "./accidents-flow-session";
import { accidentsStartDatePath } from "./accidents-startdate";
import { saveAccidentsQuotePersonCount } from "./accidents-quote-context";
import {
  accidentsMemberDateAllowed,
  accidentsMemberDateBounds,
  accidentsMemberDateFormat,
  installAccidentsMemberDateControls,
} from "./accidents-members-date";
import { accidentsQidMask, accidentsQidValid } from "./accidents-user-id";
import {
  accidentsMemberSelectValid,
  installAccidentsMemberSelectControls,
  type AccidentsMemberSelectController,
  type AccidentsMemberSelectKind,
} from "./accidents-members-select";

export type AccidentsPrimary = {
  firstName: string;
  lastName: string;
  dateOfBirth: Date | null;
  qid: string;
  expiry: Date | null;
};

export type AccidentsMember = {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: Date | null;
  passportNo: string;
  relationCode: string | null;
  gender: string | null;
  nationalityCode: string | null;
};

type MemberDraft = Omit<AccidentsMember, "id">;
type MembersView = "check" | "add" | "edit";
type MemberField = "firstName" | "lastName" | "passportNo" | "dateOfBirth";

type FormControls = {
  form: HTMLFormElement;
  date: ReturnType<typeof installAccidentsMemberDateControls>;
  selects: AccidentsMemberSelectController;
};

const installedRoots = new WeakMap<HTMLElement, () => void>();

const copy = {
  ar: {
    listHeader: "أضف أشخاص مؤمنين",
    addFirstFamily: "إضافة أول فرد من العائلة",
    addMoreFamily: "إضافة فرد من العائلة",
    addDescription: "يمكنك إضافة جميع أفراد أسرتك",
    addHeading: "أضف فرد الأسرة",
    editHeading: "تحديث المعلومات",
    proceed: "متابعة",
    skipProceed: "تخطي ومتابعة",
    save: "حفظ",
    cancel: "إلغاء",
    delete: "حذف",
    qid: "رقم البطاقة القطرية",
    relationRequired: "حدد العلاقة",
    nationalityRequired: "حدد الجنسية",
    required: "املأ الحقل",
    invalid: "صيغة غير صالحة",
    boundary:
      "المرحلة التالية بعد أفراد الأسرة غير منقولة؛ لم تُنقل الهوية أو التسعير أو إصدار الوثيقة.",
  },
  en: {
    listHeader: "Add Insured People",
    addFirstFamily: "Add Family Member",
    addMoreFamily: "Add Family Member",
    addDescription: "You can add all your family members",
    addHeading: "Add Household Member",
    editHeading: "Update Info",
    proceed: "Proceed",
    skipProceed: "Skip & Proceed",
    save: "Save",
    cancel: "Cancel",
    delete: "Delete",
    qid: "QID",
    relationRequired: "Select Relationship",
    nationalityRequired: "Select Nationality",
    required: "Fill in the field",
    invalid: "Invalid format",
    boundary:
      "The next family-members stage is not transferred; no identity, quote, or issuance request was made.",
  },
} as const;

function cloneDate(value: Date | null | undefined): Date | null {
  return value instanceof Date && !Number.isNaN(value.getTime())
    ? new Date(value.getTime())
    : null;
}

function clonePrimary(value: AccidentsPrimary): AccidentsPrimary {
  return {
    firstName: String(value.firstName ?? ""),
    lastName: String(value.lastName ?? ""),
    dateOfBirth: cloneDate(value.dateOfBirth),
    qid: String(value.qid ?? ""),
    expiry: cloneDate(value.expiry),
  };
}

function blankDraft(): MemberDraft {
  return {
    firstName: "",
    lastName: "",
    dateOfBirth: null,
    passportNo: "",
    relationCode: null,
    gender: null,
    nationalityCode: null,
  };
}

function cloneDraft(value: MemberDraft): MemberDraft {
  return { ...value, dateOfBirth: cloneDate(value.dateOfBirth) };
}

function cloneMember(value: AccidentsMember): AccidentsMember {
  return { ...value, dateOfBirth: cloneDate(value.dateOfBirth) };
}

function setPrivate(element: HTMLElement): void {
  element.setAttribute("data-private", "true");
  element.setAttribute("data-hj-suppress", "");
}

function valueOrNbsp(value: string): string {
  return value ? value : "\u00a0";
}

function normalizeName(value: string): string {
  // Exact public 2475 module 17909 helper hf/Y.
  return value.replace(/[^A-Za-z '-]/g, "");
}

export function accidentsMembersAddIcon(hasMembers: boolean) {
  return hasMembers
    ? {
        width: "25",
        height: "24",
        viewBox: "0 0 25 24",
        path: "M13.5 5C13.5 4.44772 13.0523 4 12.5 4C11.9477 4 11.5 4.44772 11.5 5V11H5.5C4.94772 11 4.5 11.4477 4.5 12C4.5 12.5523 4.94772 13 5.5 13H11.5V19C11.5 19.5523 11.9477 20 12.5 20C13.0523 20 13.5 19.5523 13.5 19V13H19.5C20.0523 13 20.5 12.5523 20.5 12C20.5 11.4477 20.0523 11 19.5 11H13.5V5Z",
        fill: "#5927FF",
      }
    : {
        width: "24",
        height: "25",
        viewBox: "0 0 24 25",
        path: "M13 5.5C13 4.94772 12.5523 4.5 12 4.5C11.4477 4.5 11 4.94772 11 5.5V11.5H5C4.44772 11.5 4 11.9477 4 12.5C4 13.0523 4.44772 13.5 5 13.5H11V19.5C11 20.0523 11.4477 20.5 12 20.5C12.5523 20.5 13 20.0523 13 19.5V13.5H19C19.5523 13.5 20 13.0523 20 12.5C20 11.9477 19.5523 11.5 19 11.5H13V5.5Z",
        fill: "#F1F4F6",
      };
}

function actionText(
  node: HTMLElement,
  text: string,
  keepSvg = false,
  iconFirst = true
): void {
  const svg = keepSvg ? node.querySelector<SVGElement>("svg") : null;
  node.replaceChildren();
  if (svg && iconFirst) node.append(svg);
  node.append(node.ownerDocument.createTextNode(` ${text} `));
  if (svg && !iconFirst) node.append(svg);
}

function setError(
  field: HTMLElement,
  text: string | null,
  document: Document
): void {
  const wrapper =
    field.closest<HTMLElement>(".placeholder-container") ?? field.parentElement;
  if (!wrapper) return;
  wrapper.classList.toggle("error", text !== null);
  field.setAttribute("aria-invalid", String(text !== null));
  const existing = wrapper.querySelector<HTMLElement>(
    ":scope > .error-input-message"
  );
  if (!text) {
    existing?.remove();
    return;
  }
  const message = existing ?? document.createElement("div");
  message.className = "error-input-message";
  message.setAttribute("data-v-17812b4f", "");
  message.setAttribute("role", "alert");
  message.textContent = ` ${text} `;
  if (!existing) wrapper.append(message);
}

function fieldInput(
  form: HTMLFormElement,
  field: MemberField
): HTMLInputElement | null {
  const marked = form.querySelector<HTMLElement>(
    `[data-accidents-member-field="${field}"]`
  );
  if (marked?.matches("input")) return marked as HTMLInputElement;
  if (marked) return marked.querySelector<HTMLInputElement>("input");
  if (field === "dateOfBirth")
    return form.querySelector<HTMLInputElement>(
      ".dob_select.datepicker input.datepicker-desktop__input"
    );
  return null;
}

function setPrivateField(input: HTMLInputElement): void {
  input.disabled = false;
  input.readOnly = false;
  input.autocomplete = "off";
  setPrivate(input);
}

function sourceAction(target: Element, selector: string): boolean {
  return Boolean(target.closest(selector));
}

function makePrimaryCard(
  prototype: HTMLElement | null,
  primary: AccidentsPrimary,
  locale: AccidentsLocale,
  document: Document
): HTMLElement {
  const card = prototype?.cloneNode(true) as HTMLElement | null;
  const result = card ?? document.createElement("div");
  if (!card) {
    result.className = "addMembers__item";
    result.innerHTML =
      '<div class="addMembers__header"><div class="addMembers__name"></div><div class="addMembers__desc"></div></div><ul class="addMembers__list"><li></li><li></li></ul>';
  }
  result.setAttribute("data-accidents-primary", "true");
  result.removeAttribute("data-accidents-member-id");
  result
    .querySelectorAll<HTMLElement>(
      "[data-accidents-member-edit],[data-accidents-member-delete],.addMembers__edit,.addMembers__delete"
    )
    .forEach(node => node.remove());
  const name =
    result.querySelector<HTMLElement>(
      '[data-accidents-primary-field="fullName"]'
    ) ?? result.querySelector<HTMLElement>(".addMembers__name");
  const fullName = [primary.firstName.trim(), primary.lastName.trim()]
    .filter(Boolean)
    .join(" ");
  if (name) {
    name.textContent = fullName;
    setPrivate(name);
  }
  const list = Array.from(
    result.querySelectorAll<HTMLElement>(".addMembers__list li")
  );
  const date = primary.dateOfBirth
    ? accidentsMemberDateFormat(primary.dateOfBirth, locale)
    : "";
  const dateNode =
    result.querySelector<HTMLElement>(
      '[data-accidents-primary-field="dateOfBirth"]'
    ) ?? list[0];
  if (dateNode) {
    dateNode.textContent = valueOrNbsp(date);
    setPrivate(dateNode);
  }
  const qidNode =
    result.querySelector<HTMLElement>('[data-accidents-primary-field="qid"]') ??
    list[1];
  if (qidNode) {
    qidNode.textContent = `${copy[locale].qid} ${valueOrNbsp(primary.qid)}`;
    setPrivate(qidNode);
  }
  result
    .querySelectorAll<HTMLElement>("[data-private], [data-hj-suppress]")
    .forEach(setPrivate);
  return result;
}

function makeMemberCard(
  template: HTMLTemplateElement | null,
  member: AccidentsMember,
  locale: AccidentsLocale,
  document: Document
): HTMLElement {
  const fragment = template?.content.cloneNode(true) as DocumentFragment | null;
  const card =
    fragment?.querySelector<HTMLElement>(".addMembers__item") ??
    document.createElement("div");
  if (!fragment?.querySelector(".addMembers__item")) {
    card.className = "addMembers__item";
    card.innerHTML =
      '<div class="addMembers__header"><div class="addMembers__name"></div><div class="addMembers__edit"></div><div class="addMembers__delete"></div></div><ul class="addMembers__list"><li></li><li></li></ul>';
  }
  card.dataset.accidentsMemberId = member.id;
  const name =
    card.querySelector<HTMLElement>(
      '[data-accidents-member-display="fullName"]'
    ) ?? card.querySelector<HTMLElement>(".addMembers__name");
  if (name) {
    name.textContent = `${member.firstName} ${member.lastName}`.trim();
    setPrivate(name);
  }
  const edit =
    card.querySelector<HTMLElement>("[data-accidents-member-edit]") ??
    card.querySelector<HTMLElement>(".addMembers__edit");
  if (edit) {
    edit.dataset.accidentsMemberEdit = member.id;
    edit.tabIndex = 0;
    edit.setAttribute("role", "button");
    edit.setAttribute("aria-label", locale === "ar" ? "تعديل" : "Edit");
  }
  const remove =
    card.querySelector<HTMLElement>("[data-accidents-member-delete]") ??
    card.querySelector<HTMLElement>(".addMembers__delete");
  if (remove) {
    remove.dataset.accidentsMemberDelete = member.id;
    remove.tabIndex = 0;
    remove.setAttribute("role", "button");
    remove.setAttribute("aria-label", copy[locale].delete);
  }
  const relation = card.querySelector<HTMLElement>(
    '[data-accidents-member-summary="relationCode"]'
  );
  relation?.replaceChildren();
  const list = Array.from(
    card.querySelectorAll<HTMLElement>(".addMembers__list li")
  );
  const date = member.dateOfBirth
    ? accidentsMemberDateFormat(member.dateOfBirth, locale)
    : "";
  const dateNode =
    card.querySelector<HTMLElement>(
      '[data-accidents-member-display="dateOfBirth"], [data-accidents-member-summary="dateOfBirth"]'
    ) ?? list[0];
  if (dateNode) {
    dateNode.textContent = valueOrNbsp(date);
    setPrivate(dateNode);
  }
  const qidNode =
    card.querySelector<HTMLElement>(
      '[data-accidents-member-display="passportNo"], [data-accidents-member-summary="passportNo"]'
    ) ?? list[1];
  if (qidNode) {
    qidNode.textContent = `${copy[locale].qid} ${valueOrNbsp(member.passportNo)}`;
    setPrivate(qidNode);
  }
  if (relation) {
    relation.textContent = member.relationCode ?? "";
    setPrivate(relation);
  }
  card
    .querySelectorAll<HTMLElement>("[data-private], [data-hj-suppress]")
    .forEach(setPrivate);
  return card;
}

function deleteConfirmation(
  template: HTMLTemplateElement | null,
  locale: AccidentsLocale,
  document: Document
): HTMLElement {
  const fragment = template?.content.cloneNode(true) as DocumentFragment | null;
  const confirmation =
    fragment?.querySelector<HTMLElement>(".deleteMembers") ??
    document.createElement("div");
  if (!fragment?.querySelector(".deleteMembers")) {
    confirmation.className = "deleteMembers";
    confirmation.innerHTML =
      '<div class="deleteMembers__content"><div class="deleteMembers__title"></div><div class="deleteMembers__groupBtn"><a href="#" class="deleteMembers__cancel"></a><a href="#" class="deleteMembers__delete"></a></div></div>';
  }
  const title = confirmation.querySelector<HTMLElement>(
    ".deleteMembers__title"
  );
  if (title && !title.textContent?.trim())
    title.textContent = copy[locale].listHeader;
  const cancel = confirmation.querySelector<HTMLElement>(
    "[data-accidents-member-delete-cancel],.deleteMembers__cancel"
  );
  const remove = confirmation.querySelector<HTMLElement>(
    "[data-accidents-member-delete-confirm],.deleteMembers__delete"
  );
  if (cancel) {
    cancel.dataset.accidentsMemberDeleteCancel = "true";
    cancel.tabIndex = 0;
    cancel.setAttribute("role", "button");
    if (!cancel.textContent?.trim())
      cancel.textContent = ` ${copy[locale].cancel} `;
  }
  if (remove) {
    remove.dataset.accidentsMemberDeleteConfirm = "true";
    remove.tabIndex = 0;
    remove.setAttribute("role", "button");
    if (!remove.textContent?.trim())
      remove.textContent = ` ${copy[locale].delete} `;
  }
  return confirmation;
}

function formFromTemplate(
  template: HTMLTemplateElement | null,
  document: Document
): HTMLFormElement | null {
  const fragment = template?.content.cloneNode(true) as DocumentFragment | null;
  const form = fragment?.querySelector<HTMLFormElement>("form.boxForm_step8");
  if (form) return form;
  if (!template) return null;
  const fallback = document.createElement("form");
  fallback.className = "boxForm_step8";
  return fallback;
}

function setSelectText(
  form: HTMLFormElement,
  kind: AccidentsMemberSelectKind,
  code: string | null
): void {
  const wrapper = form.querySelector<HTMLElement>(
    `[data-accidents-member-select="${kind}"]`
  );
  if (!wrapper) return;
  wrapper.dataset.accidentsMemberValue = code ?? "";
}

export function installAccidentsMembersControls(
  root: HTMLElement,
  context: AccidentsControlContext
): () => void {
  const previous = installedRoots.get(root);
  if (previous) previous();

  const scope = root.matches(".pab-members")
    ? root
    : root.querySelector<HTMLElement>(".pab-members");
  const boxForm = scope?.querySelector<HTMLElement>(".boxForm");
  const heading = boxForm?.querySelector<HTMLElement>(".boxForm_heading");
  const stage = heading?.closest<HTMLElement>(".boxForm_header")?.parentElement;
  const formTemplate = root.querySelector<HTMLTemplateElement>(
    "template[data-accidents-member-form]"
  );
  const itemTemplate = root.querySelector<HTMLTemplateElement>(
    "template[data-accidents-member-item]"
  );
  const deleteTemplate = root.querySelector<HTMLTemplateElement>(
    "template[data-accidents-member-delete]"
  );
  if (!scope || !boxForm || !heading || !stage || !formTemplate)
    return () => {};

  const document = root.ownerDocument;
  const initialStageMarkup = stage.innerHTML;
  const checkPrototype = stage
    .querySelector<HTMLElement>(".boxForm_step8")
    ?.cloneNode(true) as HTMLElement | null;
  const primaryPrototype =
    checkPrototype?.querySelector<HTMLElement>("[data-accidents-primary]") ??
    scope.querySelector<HTMLElement>("[data-accidents-primary]") ??
    checkPrototype?.querySelector<HTMLElement>(".addMembers__item") ??
    null;
  const primary = clonePrimary(
    getAccidentsPrimary(context.locale) as AccidentsPrimary
  );
  const members: AccidentsMember[] = [];
  let nextId = 1;
  let view: MembersView = "check";
  let activeMemberId: string | null = null;
  let currentForm: HTMLFormElement | null = null;
  let controls: FormControls | null = null;
  let draft: MemberDraft | null = null;
  let saving = false;
  let disposed = false;

  const disposeFormControls = () => {
    controls?.selects.dispose();
    controls?.date.dispose();
    controls = null;
    currentForm = null;
    draft = null;
    activeMemberId = null;
    saving = false;
  };

  const basicField = (target: EventTarget | null): HTMLInputElement | null => {
    if (!(target instanceof HTMLInputElement) || !currentForm?.contains(target))
      return null;
    return ["firstName", "lastName", "passportNo"].some(
      field => fieldInput(currentForm!, field as MemberField) === target
    )
      ? target
      : null;
  };
  const renderBasicField = (field: HTMLInputElement, focused: boolean) => {
    const isQid = field.dataset.accidentsMemberField === "passportNo";
    field.placeholder = isQid && focused ? "_".repeat(11) : " ";
    field.classList.toggle(
      "acceptInp",
      isQid ? accidentsQidValid(field.value) : Boolean(field.value.trim())
    );
    const host = field.closest<HTMLElement>(".placeholder-container")!;
    const existing = host.querySelector<HTMLButtonElement>(
      '[data-local-action="accidents-member-input-clear"]'
    );
    if (!focused || !field.value) {
      existing?.remove();
      return;
    }
    if (existing) return;
    const button = document.createElement("button");
    button.type = "button";
    button.tabIndex = -1;
    button.className = "clearInput bigClearInp";
    button.dataset.localAction = "accidents-member-input-clear";
    button.setAttribute("aria-label", "Clear");
    (host.querySelector<HTMLElement>(":scope > div") ?? host).append(button);
  };

  const headerFor = (nextView: MembersView): string => {
    if (nextView === "add") return copy[context.locale].addHeading;
    if (nextView === "edit") return copy[context.locale].editHeading;
    return copy[context.locale].listHeader;
  };

  const renderStage = (nextView: MembersView, content: HTMLElement) => {
    const header = heading
      .closest<HTMLElement>(".boxForm_header")!
      .cloneNode(false) as HTMLElement;
    const nextHeading = heading.cloneNode(true) as HTMLElement;
    nextHeading.textContent = ` ${headerFor(nextView)} `;
    header.append(nextHeading);
    stage.replaceChildren(header, content);
  };

  const renderCheck = () => {
    disposeFormControls();
    view = "check";
    const step =
      (checkPrototype?.cloneNode(true) as HTMLElement | null) ??
      document.createElement("div");
    step.classList.add("boxForm_step8");
    const addMembers =
      step.querySelector<HTMLElement>(".addMembers") ??
      (() => {
        const created = document.createElement("div");
        created.className = "addMembers";
        step.prepend(created);
        return created;
      })();
    addMembers.replaceChildren(
      makePrimaryCard(primaryPrototype, primary, context.locale, document),
      ...members.map(member =>
        makeMemberCard(itemTemplate ?? null, member, context.locale, document)
      )
    );

    let group = step.querySelector<HTMLElement>(".groupBtnMembers");
    if (!group) {
      group = document.createElement("div");
      group.className = "groupBtnMembers";
      step.append(group);
    }
    let add = group.querySelector<HTMLElement>(".groupBtnMembers__btn");
    if (!add) {
      add = document.createElement("a");
      add.className = "groupBtnMembers__btn";
      (add as HTMLAnchorElement).href = "#";
      group.prepend(add);
    }
    add.dataset.localAction = "accidents-member-add";
    add.setAttribute("role", "button");
    add.tabIndex = 0;
    actionText(
      add,
      members.length
        ? copy[context.locale].addMoreFamily
        : copy[context.locale].addFirstFamily,
      true,
      // The supplied family reference keeps + on the right in Arabic.
      // English More uses the public render's text-then-SVG sequence.
      members.length === 0 || context.locale === "ar"
    );
    const svg = add.querySelector<SVGElement>("svg");
    const icon = accidentsMembersAddIcon(members.length > 0);
    if (svg) {
      svg.setAttribute("width", icon.width);
      svg.setAttribute("height", icon.height);
      svg.setAttribute("viewBox", icon.viewBox);
      const path = svg.querySelector("path");
      path?.setAttribute("d", icon.path);
      path?.setAttribute("fill", icon.fill);
    }
    add.classList.toggle("groupBtnMembers__btn_second", members.length > 0);
    const description = group.querySelector<HTMLElement>(
      ".groupBtnMembers__desc"
    );
    if (members.length) description?.remove();
    else if (description)
      description.textContent = ` ${copy[context.locale].addDescription} `;

    let proceed = step.querySelector<HTMLButtonElement>(
      "button.skipBtn,button.mainBtn"
    );
    if (!proceed) {
      proceed = document.createElement("button");
      proceed.type = "button";
      proceed.className = "btn mainBtn";
      step.append(proceed);
    }
    proceed.type = "button";
    proceed.classList.toggle("skipBtn", members.length === 0);
    proceed.dataset.localAction = "accidents-member-proceed";
    actionText(
      proceed,
      members.length
        ? copy[context.locale].proceed
        : copy[context.locale].skipProceed
    );
    renderStage("check", step);
  };

  const startForm = (nextView: "add" | "edit", member?: AccidentsMember) => {
    disposeFormControls();
    view = nextView;
    activeMemberId = member?.id ?? null;
    draft = member ? cloneDraft(member) : blankDraft();
    const form = formFromTemplate(formTemplate, document);
    if (!form || !draft) {
      renderCheck();
      return;
    }
    form.noValidate = true;
    form.dataset.localAction = "accidents-member-form";
    const firstName = fieldInput(form, "firstName");
    const lastName = fieldInput(form, "lastName");
    const passportNo = fieldInput(form, "passportNo");
    const dateOfBirth = fieldInput(form, "dateOfBirth");
    [firstName, lastName, passportNo, dateOfBirth].forEach(field => {
      if (field) {
        setPrivateField(field);
        field.setCustomValidity("");
      }
    });
    if (firstName) firstName.value = draft.firstName;
    if (lastName) lastName.value = draft.lastName;
    if (passportNo) {
      passportNo.inputMode = "decimal";
      passportNo.value = accidentsQidMask(draft.passportNo);
    }
    if (dateOfBirth) dateOfBirth.value = "";
    renderStage(nextView, form);

    const currentDraft = draft;
    const selects = installAccidentsMemberSelectControls(form, {
      locale: context.locale,
      initialValues: {
        relationCode: currentDraft.relationCode,
        gender: currentDraft.gender,
        nationalityCode: currentDraft.nationalityCode,
      },
      onChange: (kind, value) => {
        currentDraft[kind] = value;
        const field = form.querySelector<HTMLElement>(
          `[data-accidents-member-select="${kind}"]`
        );
        if (field) setError(field, null, document);
      },
    });
    const date = installAccidentsMemberDateControls(root, {
      locale: context.locale,
      initialValue: currentDraft.dateOfBirth,
      onSelect: value => {
        currentDraft.dateOfBirth = cloneDate(value);
        if (dateOfBirth) {
          setError(dateOfBirth, null, document);
          dateOfBirth.classList.toggle("acceptInp", Boolean(value));
        }
      },
    });
    firstName?.classList.toggle("acceptInp", Boolean(currentDraft.firstName));
    lastName?.classList.toggle("acceptInp", Boolean(currentDraft.lastName));
    passportNo?.classList.toggle(
      "acceptInp",
      accidentsQidValid(currentDraft.passportNo)
    );
    dateOfBirth?.classList.toggle(
      "acceptInp",
      Boolean(currentDraft.dateOfBirth)
    );
    controls = { form, date, selects };
    currentForm = form;
  };

  const validateForm = (): boolean => {
    if (!currentForm || !draft || !controls) return false;
    const firstName = fieldInput(currentForm, "firstName");
    const lastName = fieldInput(currentForm, "lastName");
    const passportNo = fieldInput(currentForm, "passportNo");
    const dateOfBirth = fieldInput(currentForm, "dateOfBirth");
    if (!firstName || !lastName || !passportNo || !dateOfBirth) return false;
    draft.firstName = firstName.value.trim();
    draft.lastName = lastName.value.trim();
    draft.passportNo = accidentsQidMask(passportNo.value);
    draft.dateOfBirth = controls.date.getValue();
    const bounds = accidentsMemberDateBounds();
    const errors: Array<{ field: HTMLElement; message: string }> = [];
    const required = copy[context.locale].required;
    const invalid = copy[context.locale].invalid;
    const requiredField = (field: HTMLInputElement, value: string) => {
      const message = value ? null : required;
      setError(field, message, document);
      if (message) errors.push({ field, message });
    };
    requiredField(firstName, draft.firstName);
    requiredField(lastName, draft.lastName);
    const qidMessage = draft.passportNo
      ? accidentsQidValid(draft.passportNo)
        ? null
        : invalid
      : required;
    setError(passportNo, qidMessage, document);
    if (qidMessage) errors.push({ field: passportNo, message: qidMessage });
    const dateMessage =
      draft.dateOfBirth && accidentsMemberDateAllowed(draft.dateOfBirth, bounds)
        ? null
        : required;
    setError(dateOfBirth, dateMessage, document);
    if (dateMessage) errors.push({ field: dateOfBirth, message: dateMessage });

    const relation = controls.selects.getValue("relationCode");
    const gender = controls.selects.getValue("gender");
    const nationality = controls.selects.getValue("nationalityCode");
    draft.relationCode = relation;
    draft.gender = gender;
    draft.nationalityCode = nationality;
    const selectErrors: Array<{
      kind: AccidentsMemberSelectKind;
      message: string;
    }> = [];
    if (!accidentsMemberSelectValid("relationCode", context.locale, relation))
      selectErrors.push({
        kind: "relationCode",
        message: copy[context.locale].relationRequired,
      });
    if (!accidentsMemberSelectValid("gender", context.locale, gender))
      selectErrors.push({ kind: "gender", message: required });
    if (
      !accidentsMemberSelectValid(
        "nationalityCode",
        context.locale,
        nationality
      )
    )
      selectErrors.push({
        kind: "nationalityCode",
        message: copy[context.locale].nationalityRequired,
      });
    selectErrors.forEach(error =>
      controls?.selects.setError(error.kind, error.message)
    );
    return errors.length === 0 && selectErrors.length === 0;
  };

  const saveForm = () => {
    if (saving || !draft || !currentForm || !controls) return;
    saving = true;
    if (!validateForm()) {
      saving = false;
      const invalidField = currentForm.querySelector<HTMLElement>(
        '[aria-invalid="true"]'
      );
      invalidField?.focus();
      return;
    }
    const nextDraft = cloneDraft(draft);
    if (view === "edit" && activeMemberId) {
      const index = members.findIndex(member => member.id === activeMemberId);
      if (index >= 0) members[index] = { ...nextDraft, id: activeMemberId };
    } else {
      members.push({ ...nextDraft, id: `member-${nextId++}` });
    }
    renderCheck();
  };

  const showDeleteConfirmation = (id: string) => {
    const card = Array.from(
      stage.querySelectorAll<HTMLElement>("[data-accidents-member-id]")
    ).find(node => node.dataset.accidentsMemberId === id);
    if (!card) return;
    const confirmation = deleteConfirmation(
      deleteTemplate ?? null,
      context.locale,
      document
    );
    confirmation.dataset.accidentsMemberDeleteFor = id;
    card.replaceWith(confirmation);
  };

  const removeMember = (id: string) => {
    const index = members.findIndex(member => member.id === id);
    if (index >= 0) members.splice(index, 1);
    renderCheck();
  };

  const activate = (target: Element): boolean => {
    if (
      sourceAction(
        target,
        '[data-local-action="accidents-member-add"],.groupBtnMembers__btn'
      )
    ) {
      startForm("add");
      return true;
    }
    const edit = target.closest<HTMLElement>(
      "[data-accidents-member-edit],.addMembers__edit"
    );
    if (edit?.dataset.accidentsMemberEdit) {
      const member = members.find(
        item => item.id === edit.dataset.accidentsMemberEdit
      );
      if (member) startForm("edit", member);
      return true;
    }
    const remove = target.closest<HTMLElement>(
      "[data-accidents-member-delete],.addMembers__delete"
    );
    if (remove?.dataset.accidentsMemberDelete) {
      showDeleteConfirmation(remove.dataset.accidentsMemberDelete);
      return true;
    }
    if (
      target.closest(
        "[data-accidents-member-delete-cancel],.deleteMembers__cancel"
      )
    ) {
      renderCheck();
      return true;
    }
    const confirmation = target.closest<HTMLElement>(
      "[data-accidents-member-delete-confirm],.deleteMembers__delete"
    );
    if (confirmation) {
      const holder = confirmation.closest<HTMLElement>(
        "[data-accidents-member-delete-for]"
      );
      if (holder?.dataset.accidentsMemberDeleteFor)
        removeMember(holder.dataset.accidentsMemberDeleteFor);
      return true;
    }
    if (target.closest(".return_rr")) {
      if (view === "check")
        context.navigate(
          `/${context.locale}/personal-accident-insurance/user-id`
        );
      else renderCheck();
      return true;
    }
    if (
      view === "check" &&
      target.closest(
        '[data-local-action="accidents-member-proceed"],button.mainBtn'
      )
    ) {
      saveAccidentsMembers(context.locale, members);
      saveAccidentsQuotePersonCount(context.locale, 1 + members.length);
      context.navigate(accidentsStartDatePath(context.locale));
      return true;
    }
    if (view !== "check" && currentForm && currentForm.contains(target)) {
      const save = target.closest<HTMLButtonElement>(
        '[data-local-action="accidents-member-save"],button.mainBtn'
      );
      if (save) {
        save.dataset.localAction = "accidents-member-save";
        save.type = "submit";
        saveForm();
        return true;
      }
    }
    return false;
  };

  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element) || !scope.contains(target)) return;
    if (activate(target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };

  const onSubmit = (event: SubmitEvent) => {
    if (!currentForm || event.target !== currentForm) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    saveForm();
  };

  const onInput = (event: Event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || !currentForm?.contains(target))
      return;
    if (
      target === fieldInput(currentForm, "firstName") ||
      target === fieldInput(currentForm, "lastName")
    ) {
      target.value = normalizeName(target.value);
      target.classList.toggle("acceptInp", Boolean(target.value.trim()));
      setError(target, null, document);
    } else if (target === fieldInput(currentForm, "passportNo")) {
      const raw = target.value;
      const caret = target.selectionStart ?? raw.length;
      const next = accidentsQidMask(raw);
      const nextCaret = Math.min(
        next.length,
        accidentsQidMask(raw.slice(0, caret)).length
      );
      target.value = next;
      target.setSelectionRange(nextCaret, nextCaret);
      target.classList.toggle("acceptInp", accidentsQidValid(next));
      setError(target, null, document);
    }
    if (basicField(target))
      renderBasicField(target, document.activeElement === target);
  };

  const onFocus = (event: FocusEvent) => {
    const field = basicField(event.target);
    if (field) renderBasicField(field, true);
  };
  const onMouseDown = (event: MouseEvent) => {
    if (!(event.target instanceof Element)) return;
    const clear = event.target.closest(
      '[data-local-action="accidents-member-input-clear"]'
    );
    if (!clear || !currentForm?.contains(clear)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const field = clear
      .closest(".placeholder-container")
      ?.querySelector<HTMLInputElement>("input");
    if (!field || !basicField(field)) return;
    field.value = "";
    setError(field, null, document);
    renderBasicField(field, true);
  };
  const onBlur = (event: FocusEvent) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || !currentForm?.contains(target))
      return;
    if (
      target === fieldInput(currentForm, "firstName") ||
      target === fieldInput(currentForm, "lastName")
    ) {
      target.value = target.value.trim();
    }
    if (basicField(target)) renderBasicField(target, false);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (!(event.target instanceof Element) || !scope.contains(event.target))
      return;
    if (!["Enter", " "].includes(event.key)) return;
    const action = event.target.closest<HTMLElement>(
      "[data-accidents-member-edit],[data-accidents-member-delete],[data-accidents-member-delete-cancel],[data-accidents-member-delete-confirm],.groupBtnMembers__btn,.return_rr"
    );
    if (!action) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    activate(action);
  };

  root.addEventListener("click", onClick, true);
  root.addEventListener("submit", onSubmit, true);
  root.addEventListener("input", onInput, true);
  root.addEventListener("focusin", onFocus, true);
  root.addEventListener("mousedown", onMouseDown, true);
  root.addEventListener("focusout", onBlur, true);
  root.addEventListener("keydown", onKeyDown, true);
  renderCheck();

  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    disposeFormControls();
    root.removeEventListener("click", onClick, true);
    root.removeEventListener("submit", onSubmit, true);
    root.removeEventListener("input", onInput, true);
    root.removeEventListener("focusin", onFocus, true);
    root.removeEventListener("mousedown", onMouseDown, true);
    root.removeEventListener("focusout", onBlur, true);
    root.removeEventListener("keydown", onKeyDown, true);
    members.splice(0, members.length);
    primary.firstName = "";
    primary.lastName = "";
    primary.qid = "";
    primary.dateOfBirth = null;
    primary.expiry = null;
    stage.innerHTML = initialStageMarkup;
    installedRoots.delete(root);
  };
  installedRoots.set(root, cleanup);
  return cleanup;
}
