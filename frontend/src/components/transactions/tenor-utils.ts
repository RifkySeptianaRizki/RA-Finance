export const TENOR_REGEX = /\((\d{1,4})\s*\/\s*(\d{1,4})\)/;
export const MAX_NOTE_RUNES = 250;

export interface TenorInfo {
  current: number;
  total: number;
}

export function runeLength(value: string): number {
  return Array.from(value).length;
}

export function parseTenorFromNote(note?: string | null): TenorInfo | null {
  if (!note) return null;
  const match = TENOR_REGEX.exec(note);
  if (!match) return null;
  const current = Number.parseInt(match[1], 10);
  const total = Number.parseInt(match[2], 10);
  if (!Number.isFinite(current) || !Number.isFinite(total) || total <= 0) {
    return null;
  }
  return { current, total };
}

export function incrementTenorInNote(note?: string | null): string {
  const trimmed = (note ?? "").trim();
  if (!trimmed) return "";
  return trimmed.replace(
    TENOR_REGEX,
    (full, curStr: string, totStr: string) => {
      const current = Number.parseInt(curStr, 10);
      const total = Number.parseInt(totStr, 10);
      if (
        Number.isFinite(current) &&
        Number.isFinite(total) &&
        total > 0 &&
        current >= 0 &&
        current < total
      ) {
        return `(${current + 1}/${total})`;
      }
      return full;
    },
  );
}

export function applyTenorToNote(
  rawNote: string,
  current: number,
  total: number,
): string {
  const suffix = `(${current}/${total})`;
  const trimmed = rawNote.trim();
  if (!trimmed) return suffix;
  if (TENOR_REGEX.test(trimmed)) {
    return trimmed.replace(TENOR_REGEX, suffix);
  }
  return `${trimmed} ${suffix}`;
}
