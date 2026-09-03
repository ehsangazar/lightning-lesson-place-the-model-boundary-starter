/** Terminal formatting. Kept out of the teaching files on purpose. */
const CSI = "\u001b[";
const on = process.stdout.isTTY && process.env.NO_COLOR === undefined;
const c = (n: number) => (s: string) => (on ? `${CSI}${n}m${s}${CSI}0m` : s);

export const dim = c(90);
export const bold = c(1);
export const green = c(32);
export const red = c(31);
export const yellow = c(33);
export const cyan = c(36);

const STRIP = /\u001b\[\d+m/g;
const width = (s: string) => s.replace(STRIP, "").length;

export function rule(title = ""): string {
  const w = 74;
  if (!title) return dim("-".repeat(w));
  return dim("-- ") + bold(title) + " " + dim("-".repeat(Math.max(0, w - title.length - 4)));
}

export function pad(s: string, n: number): string {
  return s + " ".repeat(Math.max(0, n - width(s)));
}

export function padLeft(s: string, n: number): string {
  return " ".repeat(Math.max(0, n - width(s))) + s;
}

export const gbp = (pence: number) => `GBP ${(pence / 100).toFixed(2)}`;
