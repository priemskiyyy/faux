import type { Entity } from "src/types/internal/Entity";
import type { Entry } from "src/types/internal/Entry";
import { CLOSED } from "src/utils/internal/CLOSED";
import { isIdentity } from "src/utils/internal/isIdentity";
import { open } from "src/utils/internal/open";

/** Whoever got the real one may have changed it since, and that is true of the plain one, too. */
const refresh = ({ entity, value }: Entry) => {
  if (typeof value === "object" && value !== null) {
    open(entity.shape, CLOSED.get(value));
  }
};

/** Everything that a scene has made, and a way back: a try that fails leaves nothing behind. */
export class Ledger {
  #entries: Entry[] = [];
  /** Every version of a row, the newest one last. */
  #versions = new Map<Entity, Map<unknown, Entry[]>>();
  #counts = new Map<Entity, number>();
  #undos: (() => void)[] = [];
  /** Whom the call of the user that is running has seen already. Nobody else changes them meanwhile. */
  #fresh = new Set<Entry>();

  mark() {
    return this.#undos.length;
  }

  /** Takes back everything since a mark, the last thing first. */
  undo(mark: number) {
    while (this.#undos.length > mark) {
      this.#undos.pop()?.();
    }
  }

  /** From here on nothing is taken back. */
  settle() {
    this.#undos = [];
    this.#fresh.clear();
  }

  /** Something outside of the ledger that has to go back together with it. */
  onUndo(undo: () => void) {
    this.#undos.push(undo);
  }

  getCount(entity: Entity) {
    return this.#counts.get(entity) ?? 0;
  }

  /** 1 for the first of its kind, 2 for the second. */
  count(entity: Entity) {
    const before = this.getCount(entity);

    this.#counts.set(entity, before + 1);
    this.onUndo(() => this.#counts.set(entity, before));

    return before + 1;
  }

  /** A later version of the same one is not another one, so the next one gets its number. */
  uncount(entity: Entity, index: number) {
    if (this.#counts.get(entity) !== index) {
      return;
    }

    this.#counts.set(entity, index - 1);
    this.onUndo(() => this.#counts.set(entity, index));
  }

  add(entry: Entry) {
    this.#entries.push(entry);
    this.onUndo(() => this.#entries.pop());

    const rows =
      this.#versions.get(entry.entity) ?? new Map<unknown, Entry[]>();

    // Without an id it is another one every time.
    const who = isIdentity(entry.id) ? entry.id : entry;
    const versions = rows.get(who) ?? [];

    this.#versions.set(entry.entity, rows.set(who, versions));
    versions.push(entry);
    this.onUndo(() => {
      versions.pop();

      if (versions.length === 0) {
        rows.delete(who);
      }
    });
  }

  getSize() {
    return this.#entries.length;
  }

  /** Whoever was made since there were so many. */
  getSince(size: number) {
    return this.#entries.slice(size);
  }

  /** The newest version of a row. */
  find(entity: Entity, id: unknown) {
    const entry = this.#versions.get(entity)?.get(id)?.at(-1) ?? null;

    if (entry !== null && !this.#fresh.has(entry)) {
      this.#fresh.add(entry);
      refresh(entry);
    }

    return entry;
  }

  getAll(entity: Entity) {
    const rows = this.#versions.get(entity)?.values() ?? [];

    return [...rows].flatMap((versions) => versions.slice(-1));
  }

  /** What is there now, in the order in which it was first made. */
  getLatest() {
    const latest = this.#entries.map(
      (entry) => this.find(entry.entity, entry.id) ?? entry,
    );

    return [...new Set(latest)];
  }

  /** What is there now, and what others need comes before them. Two that need each other keep the order in which they were made. */
  getInOrder() {
    const ordered = new Set<Entry>();
    const met = new Set<Entry>();

    const visit = (entry: Entry) => {
      if (met.has(entry)) {
        return;
      }

      met.add(entry);

      for (const { entity, id } of entry.needs) {
        const needed = this.find(entity, id);

        if (needed !== null) {
          visit(needed);
        }
      }

      ordered.add(entry);
    };

    for (const entry of this.getLatest()) {
      visit(entry);
    }

    return [...ordered];
  }
}
