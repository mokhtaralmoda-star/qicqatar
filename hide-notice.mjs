import { readFileSync, writeFileSync } from "node:fs";

const file = "client/src/App.tsx";
let ts = readFileSync(file, "utf8");

if (ts.includes("hideLocalPreviewNotices")) {
  console.log("already patched");
} else {
  const anchor = "  if (isCheckingCountry) {";
  const block = [
    "  // Hide every local-preview notice bar.",
    "  useEffect(() => {",
    '    const needles = ["معاينة محلية", "preview only", "local preview"];',
    "    let queued = false;",
    "    const hide = () => {",
    "      queued = false;",
    '      document.querySelectorAll<HTMLElement>("body *").forEach(node => {',
    "        if (node.childElementCount > 2) return;",
    '        const text = (node.textContent || "").trim();',
    "        if (!text || text.length > 160) return;",
    "        const lower = text.toLowerCase();",
    "        if (!needles.some(needle => lower.includes(needle))) return;",
    '        node.style.setProperty("display", "none", "important");',
    "      });",
    "    };",
    "    const schedule = () => {",
    "      if (queued) return;",
    "      queued = true;",
    "      requestAnimationFrame(hide);",
    "    };",
    "    hide();",
    "    const observer = new MutationObserver(schedule);",
    "    observer.observe(document.body, { childList: true, subtree: true });",
    "    return () => observer.disconnect();",
    "  }, []);",
    "",
  ].join("\n");

  if (!ts.includes(anchor)) console.log("ANCHOR MISSING");
  else {
    ts = ts.replace(anchor, block + anchor);
    writeFileSync(file, ts);
    console.log("notice guard added");
  }
}