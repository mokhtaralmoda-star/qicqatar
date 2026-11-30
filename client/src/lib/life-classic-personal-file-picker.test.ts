import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  PERSONAL_UPLOAD_ACCEPT,
  PERSONAL_UPLOAD_MAX_BYTES,
  personalUploadSizeLabel,
  selectPersonalUpload,
  type PersonalUploadMetadata,
} from "./life-classic-personal-file-picker";

const file = (
  name = "front.jpg",
  type = "image/jpeg",
  size = 1024
): PersonalUploadMetadata => ({ name, type, size });

describe("Local personal-document file selection", () => {
  it.each([
    ["front.jpg", "image/jpeg"],
    ["front.JPEG", ""],
    ["front.png", "image/png"],
    ["front.HEIC", "image/heif"],
    ["extensionless", "image/heic"],
    ["front.jpg", "application/octet-stream"],
  ])("accepts source-supported MIME or extension: %s / %s", (name, type) => {
    const incoming = file(name, type);
    expect(selectPersonalUpload(null, [incoming])).toEqual({
      file: incoming,
      error: null,
    });
  });

  it("uses the exact source 15 MiB boundary, not rounded decimal megabytes", () => {
    const boundary = file("front.jpg", "image/jpeg", PERSONAL_UPLOAD_MAX_BYTES);
    expect(selectPersonalUpload(null, [boundary]).error).toBeNull();
    expect(
      selectPersonalUpload(null, [
        { ...boundary, size: PERSONAL_UPLOAD_MAX_BYTES + 1 },
      ]).error
    ).toBe("size");
    expect(PERSONAL_UPLOAD_MAX_BYTES).toBe(15_728_640);
  });

  it.each([
    "front.pdf",
    "front.svg",
    "front.gif",
    "front.heif",
    "front.jpg.exe",
  ])("rejects unsupported extension without a supported MIME: %s", name => {
    expect(
      selectPersonalUpload(null, [file(name, "application/octet-stream")]).error
    ).toBe("format");
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    "rejects empty or invalid byte sizes: %s",
    size => {
      expect(
        selectPersonalUpload(null, [file("front.jpg", "image/jpeg", size)])
          .error
      ).toBe("empty");
    }
  );

  it("keeps the previous file for cancellation, invalid replacement and multiple-file selection", () => {
    const current = file();
    expect(selectPersonalUpload(current, [])).toEqual({
      file: current,
      error: null,
    });
    expect(
      selectPersonalUpload(current, [file("bad.pdf", "application/pdf")])
    ).toEqual({ file: current, error: "format" });
    expect(
      selectPersonalUpload(current, [file("new.jpg"), file("extra.jpg")])
    ).toEqual({ file: current, error: "multiple" });
    expect(
      selectPersonalUpload(current, [
        file("large.jpg", "image/jpeg", PERSONAL_UPLOAD_MAX_BYTES + 1),
      ])
    ).toEqual({ file: current, error: "size" });
  });

  it("replaces only the selected side and can reselect the same file after removal", () => {
    const front = file("front.jpg"),
      back = file("back.heic", "image/heic"),
      replacement = file("new-front.png", "image/png");
    const selections = { front, back };
    const nextFront = selectPersonalUpload(selections.front, [replacement]);
    expect(nextFront.file).toBe(replacement);
    expect(selections.back).toBe(back);
    expect(selectPersonalUpload(null, [front]).file).toBe(front);
  });

  it("reads metadata only, never document contents", () => {
    const incoming = {
      ...file(),
      text() {
        throw new Error("must not read");
      },
      arrayBuffer() {
        throw new Error("must not read");
      },
      stream() {
        throw new Error("must not read");
      },
    };
    expect(selectPersonalUpload(null, [incoming]).file).toBe(incoming);
  });

  it("provides source-supported chooser filters and localized size labels", () => {
    for (const extension of [".jpg", ".jpeg", ".png", ".heic"])
      expect(PERSONAL_UPLOAD_ACCEPT).toContain(extension);
    expect(PERSONAL_UPLOAD_ACCEPT).not.toContain("pdf");
    expect(personalUploadSizeLabel(PERSONAL_UPLOAD_MAX_BYTES, "en")).toBe(
      "15 MB"
    );
    expect(personalUploadSizeLabel(PERSONAL_UPLOAD_MAX_BYTES, "ar")).toBe(
      "15 ميغابايت"
    );
  });

  it("keeps file names text-only, clears references, and has no outbound or persistence API", () => {
    const source = readFileSync(
      new URL("./life-classic-personal-file-picker.ts", import.meta.url),
      "utf8"
    );
    expect(source).toContain('state.name.textContent = file?.name ?? ""');
    expect(source).toContain('state.input.value = ""');
    expect(source).toContain("state.file = null");
    expect(source).toContain("states.length = 0");
    for (const event of ["click", "change", "dragover", "dragleave", "drop"])
      expect(source).toContain(`scope.removeEventListener("${event}"`);
    expect(source).not.toMatch(
      /\b(fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|FileReader|FormData)\b|innerHTML|createObjectURL|\.arrayBuffer\(|\.text\(|\.stream\(/
    );
    expect(source).not.toContain("ds-file-uploader--success");
    expect(source).not.toContain("ds-file-uploader--loading");
  });
});
