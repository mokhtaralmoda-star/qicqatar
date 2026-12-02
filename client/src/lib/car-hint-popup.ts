const BASE = "https://static.qic.online/apps/motor-qatar-car/d87c5cb9/istimara/";
const STYLE_ID = "qic-hint-popup-style";

type Kind = "vin" | "registrationDate" | "userId" | "seats" | "cylinders";

type Copy = { title: string; description: string; image: string };

const COPY: Record<Kind, Copy> = {
  vin: {
    title: "\u0631\u0642\u0645 \u0627\u0644\u0642\u0627\u0639\u062f\u0629",
    description:
      "\u064a\u0645\u0643\u0646 \u0627\u0644\u0639\u062b\u0648\u0631 \u0639\u0644\u0649 \u0631\u0642\u0645 \u0627\u0644\u0642\u0627\u0639\u062f\u0629 \u0639\u0644\u0649 \u0627\u0644\u0648\u062c\u0647 \u0627\u0644\u062e\u0644\u0641\u064a \u0644\u0628\u0637\u0627\u0642\u0629 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u0633\u064a\u0627\u0631\u0629) \u0648\u0647\u0648 \u0645\u0643\u0648\u0651\u0646 \u0645\u0646 17 \u0631\u0642\u0645 \u0648\u062d\u0631\u0641)",
    image: "vin.png",
  },
  registrationDate: {
    title: "\u0633\u0646\u0629 \u0623\u0648\u0644 \u062a\u0633\u062c\u064a\u0644",
    description:
      "\u064a\u0645\u0643\u0646 \u0627\u0644\u0639\u062b\u0648\u0631 \u0639\u0644\u0649 \u0633\u0646\u0629 \u0623\u0648\u0644 \u062a\u0633\u062c\u064a\u0644 \u0639\u0644\u0649 \u0627\u0644\u0648\u062c\u0647 \u0627\u0644\u0623\u0645\u0627\u0645\u064a \u0645\u0646 \u0627\u0644\u0627\u0633\u062a\u0645\u0627\u0631\u0629 (\u0628\u0637\u0627\u0642\u0629 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u0633\u064a\u0627\u0631\u0629)",
    image: "reg-date.png",
  },
  userId: {
    title: "\u0627\u0644\u0631\u0642\u0645 \u0627\u0644\u0634\u062e\u0635\u064a",
    description:
      "\u064a\u0645\u0643\u0646 \u0627\u0644\u0639\u062b\u0648\u0631 \u0639\u0644\u0649 \u0627\u0644\u0631\u0642\u0645 \u0627\u0644\u0634\u062e\u0635\u064a \u0639\u0644\u0649 \u0627\u0644\u0648\u062c\u0647 \u0627\u0644\u0623\u0645\u0627\u0645\u064a \u0645\u0646 \u0627\u0644\u0627\u0633\u062a\u0645\u0627\u0631\u0629 (\u0628\u0637\u0627\u0642\u0629 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u0633\u064a\u0627\u0631\u0629)",
    image: "qid-number.png",
  },
  seats: {
    title: "\u0627\u0644\u0645\u0642\u0627\u0639\u062f",
    description:
      "\u064a\u0645\u0643\u0646 \u0627\u0644\u0639\u062b\u0648\u0631 \u0639\u0644\u0649 \u0639\u062f\u062f \u0627\u0644\u0645\u0642\u0627\u0639\u062f \u0639\u0644\u0649 \u0627\u0644\u0648\u062c\u0647 \u0627\u0644\u062e\u0644\u0641\u064a \u0645\u0646 \u0627\u0644\u0627\u0633\u062a\u0645\u0627\u0631\u0629 (\u0628\u0637\u0627\u0642\u0629 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u0633\u064a\u0627\u0631\u0629)",
    image: "seats.png",
  },
  cylinders: {
    title: "\u0627\u0644\u0623\u0633\u0637\u0648\u0627\u0646\u0627\u062a",
    description:
      "\u064a\u0645\u0643\u0646 \u0627\u0644\u0639\u062b\u0648\u0631 \u0639\u0644\u0649 \u0639\u062f\u062f \u0627\u0644\u0623\u0633\u0637\u0648\u0627\u0646\u0627\u062a \u0639\u0644\u0649 \u0627\u0644\u0648\u062c\u0647 \u0627\u0644\u062e\u0644\u0641\u064a \u0645\u0646 \u0627\u0644\u0627\u0633\u062a\u0645\u0627\u0631\u0629 (\u0628\u0637\u0627\u0642\u0629 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u0633\u064a\u0627\u0631\u0629)",
    image: "cylinders.png",
  },
};

const CSS = [
  ".qic-hint-overlay{position:fixed;inset:0;z-index:100001;display:flex;align-items:center;justify-content:center;padding:24px 16px;overflow:auto;background:rgba(28,28,28,.55)}",
  ".qic-hint-popup{position:relative;width:100%;max-width:520px;background:#fff;border-radius:20px;padding:56px 32px 32px;box-shadow:0 24px 60px rgba(0,0,0,.28);font-family:'PP Neue Montreal Arabic',sans-serif;text-align:start}",
  ".qic-hint-close{position:absolute;top:20px;inset-inline-start:20px;width:32px;height:32px;display:flex;align-items:center;justify-content:center;border:0;border-radius:50%;background:transparent;color:#6f6a8a;font-size:26px;line-height:1;cursor:pointer}",
  ".qic-hint-title{margin:0 0 12px;font-size:24px;line-height:32px;font-weight:600;color:#1c1c1c;text-align:start}",
  ".qic-hint-desc{margin:0 0 20px;font-size:16px;line-height:26px;color:#53555c;text-align:start}",
  ".qic-hint-img{display:block;width:100%;height:auto;border-radius:12px;background:#f1effa}",
];

function inject(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = CSS.join("");
  document.head.appendChild(style);
}

export function openCarHintPopup(input: {
  kind: Kind;
  locale: "ar" | "en";
  onImageClick?: () => void;
}): () => void {
  inject();
  const copy = COPY[input.kind];

  const overlay = document.createElement("div");
  overlay.className = "qic-hint-overlay";
  overlay.dir = input.locale === "ar" ? "rtl" : "ltr";

  const popup = document.createElement("div");
  popup.className = "qic-hint-popup";
  popup.setAttribute("role", "dialog");
  popup.setAttribute("aria-modal", "true");

  const close = document.createElement("button");
  close.type = "button";
  close.className = "qic-hint-close";
  close.setAttribute("aria-label", "close");
  close.textContent = "\u00d7";

  const title = document.createElement("h2");
  title.className = "qic-hint-title";
  title.textContent = copy.title;

  const desc = document.createElement("p");
  desc.className = "qic-hint-desc";
  desc.textContent = copy.description;

  const image = document.createElement("img");
  image.className = "qic-hint-img";
  image.src = BASE + copy.image;
  image.alt = "";
  if (input.onImageClick) {
    image.style.cursor = "pointer";
    image.addEventListener("click", () => input.onImageClick?.());
  }

  const dispose = () => overlay.remove();
  close.addEventListener("click", dispose);
  overlay.addEventListener("click", event => {
    if (event.target === overlay) dispose();
  });

  popup.appendChild(close);
  popup.appendChild(title);
  popup.appendChild(desc);
  popup.appendChild(image);
  overlay.appendChild(popup);
  document.body.appendChild(overlay);
  return dispose;
}
