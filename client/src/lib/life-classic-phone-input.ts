const PREFIX = "+974 ";

export type LifeClassicPhoneEdit = {
  value: string;
  start: number;
  end: number;
};

/** Source Qatar prefix and four-digit grouping, with no invented length limit. */
export function formatLifeClassicPhoneEdit(
  raw: string,
  selectionStart = raw.length,
  selectionEnd = selectionStart
): LifeClassicPhoneEdit {
  const allDigits = raw.replace(/\D/g, "");
  const hasPrefix = allDigits.startsWith("974");
  const localDigits = hasPrefix ? allDigits.slice(3) : allDigits;
  const value = `${PREFIX}${localDigits.slice(0, 4)}${localDigits.length > 4 ? " " + localDigits.slice(4) : ""}`;
  const position = (offset: number) => {
    if (raw === value)
      return Math.min(value.length, Math.max(PREFIX.length, offset));
    const digitsBefore = raw
      .slice(0, Math.max(0, offset))
      .replace(/\D/g, "").length;
    const count = Math.min(
      localDigits.length,
      Math.max(0, digitsBefore - (hasPrefix ? 3 : 0))
    );
    const afterSeparator =
      count === 4 && localDigits.length > 4 && /\s$/.test(raw.slice(0, offset));
    return PREFIX.length + count + (count > 4 || afterSeparator ? 1 : 0);
  };
  return {
    value,
    start: position(selectionStart),
    end: position(selectionEnd),
  };
}

/** A full international clipboard number must not duplicate the locked prefix. */
export function lifeClassicPhonePasteDigits(text: string): string {
  const digits = text.replace(/\D/g, "");
  return digits.startsWith("974") ? digits.slice(3) : digits;
}
