import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
} from "react";

import "./car-plan-dialog.css";

export type CarPlan = "comprehensive" | "tpl";
export type CarPlanLocale = "ar" | "en";

export interface CarPlanDialogImages {
  comprehensive?: string;
  tpl?: string;
}

export interface CarPlanDialogProps {
  open: boolean;
  locale: CarPlanLocale;
  onClose: () => void;
  onSelect: (plan: CarPlan) => void;
  onVehicleFirst: () => void;
  images?: CarPlanDialogImages;
}

type PlanCopy = {
  label: string;
  title: string;
  subtitle: string;
};

type PlanIcon =
  | "car-fill"
  | "settings-gear-fill"
  | "check-circle-fill"
  | "arrow-narrow-left"
  | "arrow-narrow-right"
  | "x-close";

const DEFAULT_IMAGES: Required<CarPlanDialogImages> = {
  comprehensive: "/qic-product-assets/car-plan-comprehensive.png",
  tpl: "/qic-product-assets/car-plan-tpl.png",
};

const COPY: Record<
  CarPlanLocale,
  {
    title: string;
    subtitle: string;
    choose: string;
    or: string;
    vehicleFirst: string;
    close: string;
    planGroup: string;
    comprehensive: PlanCopy;
    tpl: PlanCopy;
    benefits: [string, string, string];
  }
> = {
  ar: {
    title: "اختر خطة تأمينك",
    subtitle: "يمكنك تغييرها لاحقاً",
    choose: "اختر",
    or: "أو",
    vehicleFirst: "أدخل معلومات السيارة أولاً",
    close: "إغلاق",
    planGroup: "خطط التأمين المتاحة",
    comprehensive: {
      label: "تأمين كامل",
      title: "التأمين الشامل",
      subtitle:
        "يغطي الأضرار التي تلحق بسيارتك والسيارات الأخرى.صالح لتسجيل استمارة",
    },
    tpl: {
      label: "الحد الأدنى الإلزامي",
      title: "التأمين ضد الغير",
      subtitle:
        "يغطي الأضرار التي تلحق بالسيارات الأخرى فقط. صالح لتسجيل استمارة",
    },
    benefits: ["ورشات إصلاح موثوقة", "قطع غيار أصلية", "نحن نتولى الإصلاحات"],
  },
  en: {
    title: "Choose your plan",
    subtitle: "You can change it later",
    choose: "Choose",
    or: "or",
    vehicleFirst: "Enter car details first",
    close: "Close",
    planGroup: "Available insurance plans",
    comprehensive: {
      label: "Full insurance",
      title: "Comprehensive",
      subtitle: "Covers damage to your car and other cars.\nValid for Istimara",
    },
    tpl: {
      label: "Mandatory minimum",
      title: "Third party liability (TPL)",
      subtitle: "Covers damage to other cars only.\nValid for Istimara",
    },
    benefits: [
      "Trusted workshops",
      "Original spare parts",
      "Repairs handled by us",
    ],
  },
};

function SourceIcon({ name, size = 16 }: { name: PlanIcon; size?: number }) {
  const mask = `url("/qic-product-assets/car-plan-${name}.svg")`;
  return (
    <span
      className="qic-car-plan__icon"
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        maskImage: mask,
        WebkitMaskImage: mask,
      }}
    />
  );
}

function PlanBadge({ plan, children }: { plan: CarPlan; children: string }) {
  return (
    <span className={`qic-car-plan__badge qic-car-plan__badge--${plan}`}>
      {children}
    </span>
  );
}

function Benefit({ icon, children }: { icon: PlanIcon; children: string }) {
  return (
    <span className="qic-car-plan__benefit">
      <span className="qic-car-plan__benefit-text">
        <SourceIcon name={icon} />
        <span>{children}</span>
      </span>
    </span>
  );
}

export default function CarPlanDialog({
  open,
  locale,
  onClose,
  onSelect,
  onVehicleFirst,
  images,
}: CarPlanDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const mobileCloseRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closingRef = useRef(false);
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);
  const titleId = `qic-car-plan-title-${useId().replace(/:/g, "")}`;
  const descriptionId = `qic-car-plan-description-${useId().replace(/:/g, "")}`;
  const copy = COPY[locale];
  const isArabic = locale === "ar";
  const assets = { ...DEFAULT_IMAGES, ...images };

  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    setVisible(false);
    // ModalQC emits close after 200ms while its leave transition is running.
    closeTimerRef.current = setTimeout(onClose, 200);
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    let firstFrame = 0;
    let secondFrame = 0;

    if (open) {
      closingRef.current = false;
      setClosing(false);
      setVisible(false);
      if (!dialog.open) {
        const activeElement = document.activeElement;
        openerRef.current =
          activeElement instanceof HTMLElement ? activeElement : null;
        dialog.showModal();
      }
      firstFrame = requestAnimationFrame(() => {
        secondFrame = requestAnimationFrame(() => {
          if (closingRef.current) return;
          setVisible(true);
          panelRef.current?.focus({ preventScroll: true });
        });
      });
    } else {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
      closingRef.current = false;
      setClosing(false);
      setVisible(false);
      if (dialog.open) dialog.close();
      const opener = openerRef.current;
      openerRef.current = null;
      if (opener?.isConnected) {
        firstFrame = requestAnimationFrame(() =>
          opener.focus({ preventScroll: true })
        );
      }
    }

    return () => {
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(secondFrame);
    };
  }, [open]);

  useEffect(
    () => () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    },
    []
  );

  useEffect(() => {
    const panel = panelRef.current;
    const content = contentRef.current;
    if (!open || !panel || !content) return;
    let startY = 0;
    let startScroll = 0;
    let offset = 0;
    let started = false;
    let dragging = false;
    let onGrabber = false;
    let inContent = false;

    const start = (y: number, target: EventTarget | null) => {
      if (!matchMedia("(max-width: 768px)").matches || closingRef.current)
        return;
      const element = target instanceof Element ? target : null;
      startY = y;
      startScroll = content.scrollTop;
      onGrabber = Boolean(element?.closest(".ds-modal__grabber"));
      inContent = Boolean(element && content.contains(element));
      started = true;
    };
    const move = (y: number, event: Event) => {
      if (!started || !matchMedia("(max-width: 768px)").matches) return;
      const delta = y - startY;
      if (dragging && delta > 0) {
        offset = delta * 0.6;
        panel.style.setProperty("--qic-car-plan-drag-y", `${offset}px`);
        panel.dataset.dragging = "true";
        if (event.cancelable) event.preventDefault();
      } else if (
        delta > 5 &&
        (onGrabber ||
          (!window.getSelection()?.toString() &&
            (!inContent ||
              (content.scrollTop === startScroll && content.scrollTop === 0))))
      ) {
        dragging = true;
      }
    };
    const end = () => {
      if (dragging && offset > Math.max(panel.offsetHeight * 0.2, 80)) {
        requestClose();
      }
      started = false;
      dragging = false;
      offset = 0;
      delete panel.dataset.dragging;
      panel.style.removeProperty("--qic-car-plan-drag-y");
    };
    const touchStart = (event: TouchEvent) => {
      if (event.touches.length === 1)
        start(event.touches[0].clientY, event.target);
    };
    const touchMove = (event: TouchEvent) => {
      if (event.touches.length === 1) move(event.touches[0].clientY, event);
    };
    const mouseDown = (event: globalThis.MouseEvent) => {
      if (event.button === 0) start(event.clientY, event.target);
    };
    const mouseMove = (event: globalThis.MouseEvent) => {
      if (started && window.getSelection()?.toString() && !onGrabber) {
        end();
        return;
      }
      move(event.clientY, event);
    };

    panel.addEventListener("touchstart", touchStart, { passive: true });
    panel.addEventListener("touchmove", touchMove, { passive: false });
    panel.addEventListener("touchend", end, { passive: true });
    panel.addEventListener("touchcancel", end, { passive: true });
    panel.addEventListener("mousedown", mouseDown);
    panel.addEventListener("mousemove", mouseMove);
    document.addEventListener("mouseup", end);
    panel.addEventListener("mouseleave", end);
    return () => {
      panel.removeEventListener("touchstart", touchStart);
      panel.removeEventListener("touchmove", touchMove);
      panel.removeEventListener("touchend", end);
      panel.removeEventListener("touchcancel", end);
      panel.removeEventListener("mousedown", mouseDown);
      panel.removeEventListener("mousemove", mouseMove);
      document.removeEventListener("mouseup", end);
      panel.removeEventListener("mouseleave", end);
      delete panel.dataset.dragging;
      panel.style.removeProperty("--qic-car-plan-drag-y");
    };
  }, [open, requestClose]);

  const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) requestClose();
  };

  const renderPlan = (plan: CarPlan) => {
    const planCopy = copy[plan];
    const isComprehensive = plan === "comprehensive";
    return (
      <article
        className={`car-plans__item car-plans__item--${plan}${
          isComprehensive ? " focus" : ""
        }`}
      >
        <div className="car-plans__item-content">
          <div className="car-plans__item-label">
            <PlanBadge plan={plan}>{planCopy.label}</PlanBadge>
          </div>
          <div className="car-plans__item-title">
            <h2>{planCopy.title}</h2>
            <p>{planCopy.subtitle}</p>
          </div>
          {isComprehensive ? (
            <div
              className="car-plans__item-badges"
              aria-label={
                locale === "ar"
                  ? "مزايا التأمين الشامل"
                  : "Comprehensive benefits"
              }
            >
              <Benefit icon="car-fill">{copy.benefits[0]}</Benefit>
              <Benefit icon="settings-gear-fill">{copy.benefits[1]}</Benefit>
              <Benefit icon="check-circle-fill">{copy.benefits[2]}</Benefit>
            </div>
          ) : null}
          <button
            className="car-plans__item-button"
            type="button"
            onClick={() => onSelect(plan)}
          >
            {copy.choose}
          </button>
        </div>
        <picture aria-hidden="true">
          <img src={assets[plan]} alt="" />
        </picture>
      </article>
    );
  };

  return (
    <dialog
      ref={dialogRef}
      className="qic-car-plan car-plans-popup"
      dir={isArabic ? "rtl" : "ltr"}
      data-visible={visible ? "true" : "false"}
      data-closing={closing ? "true" : "false"}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={event => {
        event.preventDefault();
        requestClose();
      }}
      onClick={handleBackdropClick}
    >
      <section
        ref={panelRef}
        className="qic-car-plan__panel ds-modal__root"
        role="document"
        tabIndex={-1}
      >
        <div className="ds-modal__grabber" aria-hidden="true" />
        <button
          ref={closeButtonRef}
          className="qic-car-plan__close"
          type="button"
          aria-label={copy.close}
          onClick={requestClose}
        >
          <SourceIcon name="x-close" size={24} />
        </button>
        <header className="ds-modal__header qic-car-plan__header">
          <h1 className="ds-modal__header-title" id={titleId}>
            {copy.title}
          </h1>
          <div className="ds-modal__header-subtitle" id={descriptionId}>
            {copy.subtitle}
          </div>
        </header>
        <div
          ref={contentRef}
          className="ds-modal__content qic-car-plan__content"
          role="group"
          aria-label={copy.planGroup}
        >
          <div className="car-plans__list">
            {renderPlan("comprehensive")}
            {renderPlan("tpl")}
          </div>
          <div className="car-plans__divider" aria-hidden="true">
            <div />
            <div>{copy.or}</div>
            <div />
          </div>
          <div className="car-plans__buttons">
            <button
              className="car-plans__item-button car-plans__vehicle-button"
              type="button"
              onClick={onVehicleFirst}
            >
              <span>{copy.vehicleFirst}</span>
              <SourceIcon
                name={isArabic ? "arrow-narrow-left" : "arrow-narrow-right"}
                size={20}
              />
            </button>
            <button
              ref={mobileCloseRef}
              className="car-plans__item-close"
              type="button"
              onClick={requestClose}
            >
              {copy.close}
            </button>
          </div>
        </div>
      </section>
    </dialog>
  );
}
