import type { NumberOf } from "src/types/internal/NumberOf";

type Write = (number: NumberOf) => string;

const listSigns = (from: string, to: string) => {
  const first = from.charCodeAt(0);

  return Array.from({ length: to.charCodeAt(0) - first + 1 }, (_, at) =>
    String.fromCharCode(first + at),
  );
};

const DIGITS = listSigns("0", "9");
const SMALL = listSigns("a", "z");
const WORD = [...DIGITS, ...SMALL, ...listSigns("A", "Z"), "_"];
const ALL = listSigns(" ", "~");

const listOthers = (signs: string[]) =>
  ALL.filter((sign) => !signs.includes(sign));

const CLASSES = new Map([
  ["d", DIGITS],
  ["D", listOthers(DIGITS)],
  ["w", WORD],
  ["W", listOthers(WORD)],
  ["s", [" "]],
  ["S", listOthers([" "])],
  ["n", ["\n"]],
  ["t", ["\t"]],
  ["r", ["\r"]],
  ["f", ["\f"]],
  ["v", ["\v"]],
  ["0", ["\0"]],
  // The end of a word is no sign of its own.
  ["b", [""]],
]);

/** The number of digits after `\x` and `\u`. */
const CODES = new Map([
  ["x", 2],
  ["u", 4],
]);

/** How many more there are at most, where a pattern sets no end. */
type Lengths = {
  signs: number;
  /** Of a whole group. */
  groups: number;
  /** Of the signs in a group, which may be there many times itself. */
  inner: number;
};

/** Writes texts that follow a pattern. It knows what people write in schemas, and throws for the rest. */
export class PatternWriter {
  #source: string;
  #at = 0;
  #lengths: Lengths;
  #depth = 0;

  constructor(source: string, lengths: Lengths) {
    this.#source = source;
    this.#lengths = lengths;
  }

  read(): Write {
    const rows = [this.#readRow()];

    while (this.#peek() === "|") {
      this.#at += 1;
      rows.push(this.#readRow());
    }

    return (number) => rows[number(0, rows.length - 1)]?.(number) ?? "";
  }

  #peek() {
    return this.#source.charAt(this.#at);
  }

  #next() {
    const sign = this.#peek();

    if (sign === "") {
      throw new SyntaxError("The pattern ends too early.");
    }

    this.#at += 1;

    return sign;
  }

  #match(pattern: RegExp) {
    const found = pattern.exec(this.#source.slice(this.#at));

    this.#at += found?.[0].length ?? 0;

    return found;
  }

  #readRow(): Write {
    const parts: Write[] = [];

    while (!["", "|", ")"].includes(this.#peek())) {
      const sign = this.#next();

      if (sign !== "^" && sign !== "$") {
        parts.push(this.#repeat(this.#readPart(sign), this.#getMore(sign)));
      }
    }

    return (number) => parts.map((write) => write(number)).join("");
  }

  #readPart(sign: string): Write {
    if (sign === "(") {
      return this.#readGroup();
    }

    const signs = this.#readSigns(sign);

    return (number) => signs[number(0, signs.length - 1)] ?? "";
  }

  #readSigns(sign: string) {
    if (sign === "[") {
      return this.#readSet();
    }

    if (sign === ".") {
      return SMALL;
    }

    if (sign === "\\") {
      return this.#readEscape();
    }

    return [sign];
  }

  #readGroup(): Write {
    const isSpecial = this.#peek() === "?";
    const kind = this.#match(/^\?(?:[:=!]|<[\w$]+>|<=|<!)/)?.[0] ?? null;

    if (isSpecial && kind === null) {
      throw new SyntaxError("A group that nobody knows.");
    }

    this.#depth += 1;

    const write = this.read();

    this.#depth -= 1;
    this.#next();

    // Looks ahead or behind, and adds nothing to the text.
    const isLook = kind !== null && /[=!]$/.test(kind);

    if (isLook) {
      return () => "";
    }

    return write;
  }

  #readSet() {
    const isNot = this.#peek() === "^";

    if (isNot) {
      this.#at += 1;
    }

    const signs: string[] = [];

    while (this.#peek() !== "]") {
      const from = this.#readSetSign();
      const isRange = /^-[^\]]/.test(this.#source.slice(this.#at));
      const [first = "", ...others] = from;

      if (!isRange || others.length > 0) {
        signs.push(...from);

        continue;
      }

      this.#at += 1;

      const [last = first] = this.#readSetSign();

      signs.push(...listSigns(first, last));
    }

    this.#at += 1;

    if (isNot) {
      return listOthers(signs);
    }

    return signs;
  }

  #readSetSign() {
    const sign = this.#next();

    // Here it is the backspace, and not the end of a word.
    if (sign === "\\" && this.#match(/^b/) !== null) {
      return ["\b"];
    }

    if (sign === "\\") {
      return this.#readEscape();
    }

    return [sign];
  }

  #readEscape() {
    const [, code] = this.#match(/^u\{([\da-f]+)\}/i) ?? [];

    if (code !== undefined) {
      return [String.fromCodePoint(parseInt(code, 16))];
    }

    const [, letter] = this.#match(/^c([a-z])/i) ?? [];

    if (letter !== undefined) {
      return [String.fromCharCode(letter.charCodeAt(0) % 32)];
    }

    const sign = this.#next();
    const length = CODES.get(sign);

    if (length !== undefined) {
      const digits = this.#source.slice(this.#at, this.#at + length);

      this.#at += length;

      return [String.fromCharCode(parseInt(digits, 16))];
    }

    // The same text again, or a class of Unicode.
    if (/[1-9kpPB]/.test(sign)) {
      throw new SyntaxError(`Nobody can write \\${sign}.`);
    }

    return CLASSES.get(sign) ?? [sign];
  }

  #getMore(sign: string) {
    if (sign === "(") {
      return this.#lengths.groups;
    }

    if (this.#depth > 0) {
      return this.#lengths.inner;
    }

    return this.#lengths.signs;
  }

  #repeat(write: Write, more: number): Write {
    const [least, most] = this.#readTimes(more);

    return (number) =>
      Array.from({ length: number(least, most) }, () => write(number)).join("");
  }

  #readTimes(more: number): [number, number] {
    const [found, sign, from = "", comma, to = ""] =
      this.#match(/^(?:([*+?])|\{(\d+)(?:(,)(\d*))?\})\??/) ?? [];

    if (found === undefined) {
      return [1, 1];
    }

    if (sign === "?") {
      return [0, 1];
    }

    if (sign !== undefined) {
      if (sign === "*") {
        return [0, more];
      }

      return [1, more];
    }

    const least = parseInt(from, 10);

    if (comma === undefined) {
      return [least, least];
    }

    return [least, to === "" ? least + more : parseInt(to, 10)];
  }
}
