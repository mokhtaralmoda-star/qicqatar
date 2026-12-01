import { readFileSync, writeFileSync } from "node:fs";

const file = "client/src/App.tsx";
let ts = readFileSync(file, "utf8");

const start = ts.indexOf("  // Hide every local-preview notice bar.");
if (start < 0) {
  console.log("BLOCK MISSING");
} else {
  const end = ts.indexOf("  }, []);", start);
  if (end < 0) {
    console.log("END MISSING");
  } else {
    const block = [
      "  // Hide the local-preview notice bar wherever it is rendered.",
      "  useEffect(() => {",
      '    const needles = ["معاينة محلية", "preview only", "local preview"];',
      "    let queued = false;",
      "    const hide = () => {",
      "      queued = false;",
      '      const matches = Array.from(document.querySelectorAll<HTMLElement>("body *")).filter(',
      "        node => {",
      '          const text = (node.textContent || "").trim();',
      "          if (!text || text.length > 200) return false;",
      "          const lower = text.toLowerCase();",
      "          return needles.some(needle => lower.includes(needle));",
      "        }",
      "      );",
      "      matches",
      "        .filter(node => !matches.some(other => other !== node && node.contains(other)))",
      "        .forEach(node => {",
      "          let host = node;",
      '          const text = (node.textContent || "").trim();',
      "          while (",
      "            host.parentElement &&",
      '            (host.parentElement.textContent || "").trim() === text',
      "          )",
      "            host = host.parentElement;",
      '          host.style.setProperty("display", "none", "important");',
      "        });",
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
    ].join("\n");

    ts = ts.slice(0, start) + block + ts.slice(end + "  }, []);".length);
    writeFileSync(file, ts);
    console.log("guard replaced");
  }
}