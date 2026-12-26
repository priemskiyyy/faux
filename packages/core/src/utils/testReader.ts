import type { OutputOf } from "src/types/OutputOf";
import type { Samples } from "src/types/Samples";
import type { TestReaderOptions } from "src/types/TestReaderOptions";
import { Faux } from "src/utils/Faux";
import { check } from "src/utils/internal/check";
import { toText } from "src/utils/internal/toText";

type Team = OutputOf<Samples["Team"]>;

const SEEDS = 60;

const FOREIGN = [null, undefined, 1, "text", {}, [], () => 1, new Date(0)];

/** Each is wrong in one thing. */
const WRONG = [
  { size: 10 },
  { size: 1.5 },
  { short: "x" },
  { kind: "D" },
  { members: [] },
  { range: { from: 2, to: 1 } },
  { state: { is: "DONE" } },
];

/**
 * The shared suite for readers. It asks a reader for everything that Faux relies on, with the same few schemas for every library.
 *
 * @example
 * ```ts
 * testReader({ test, read: valibot(), samples: { PersonId, Person, Team, Folder, Reply } });
 * ```
 */
export const testReader = ({ test, read, samples }: TestReaderOptions) => {
  const { PersonId, Person, Team, Folder, Reply } = samples;
  const faux = new Faux({ read, from: samples });

  // New ones for each test, because some runners shuffle them.
  const openScenes = () =>
    Array.from({ length: SEEDS }, (_, seed) => faux.scene({ seed }));

  const makeTeams = () => openScenes().map(({ make }) => make(Team));

  test("knows its own schemas and no others", () => {
    for (const [name, schema] of Object.entries(samples)) {
      check(`reads ${name}`, read.reads(schema), true);
    }

    for (const other of FOREIGN) {
      check(`reads ${toText(other)}`, read.reads(other), false);
    }
  });

  test("one schema has one key, wherever it is used", () => {
    const person = read.shape(Person);
    const fields = person.is === "object" ? person.fields : [];

    for (const schema of [PersonId, Person, Team]) {
      const [first, again] = [read.shape(schema), read.shape(schema)];

      check("the same key again", first.key === again.key, true);
    }

    const id = fields.find(({ name }) => name === "id");

    check(
      "the id of a person is a PersonId",
      id?.shape.key === read.shape(PersonId).key,
      true,
    );
  });

  test("says what is wrong, and nothing when all is right", () => {
    const team = faux.scene().make(Team);

    check("problem", read.problem(Team, team), null);

    for (const wrong of WRONG) {
      const problem = read.problem(Team, { ...team, ...wrong });

      check(`takes ${JSON.stringify(wrong)}`, problem === null, false);
    }
  });

  test("every one is valid, and the same again with the same seed", () => {
    for (const [seed, team] of makeTeams().entries()) {
      check("problem", read.problem(Team, team), null);
      check("again", faux.scene({ seed }).make(Team), team);
    }
  });

  test("everything possible comes up", () => {
    const teams = makeTeams();

    const count = (
      what: string,
      wanted: number,
      read: (team: Team) => unknown,
    ) => {
      check(what, new Set(teams.map(read)).size, wanted);
    };

    count("kinds", 3, ({ kind }) => kind);
    count("states", 2, ({ state }) => state.is);
    count("optional, there or not", 2, (team) => "nick" in team);
    count("null or not", 2, ({ boss }) => boss === null);
    count("booleans", 2, ({ isOpen }) => isOpen);
    count("members", 3, ({ members }) => members.length);
  });

  test("smallest and largest go to the limits", () => {
    const { make } = faux.scene();

    const measure = ({ size, short, members, isOpen, ...rest }: Team) => ({
      size,
      short: short.length,
      members: members.length,
      isOpen,
      hasNick: "nick" in rest,
    });

    check("smallest", measure(make.smallest(Team)), {
      size: 1,
      short: 2,
      members: 1,
      isOpen: false,
      hasNick: false,
    });

    check("largest", measure(make.largest(Team)), {
      size: 9,
      short: 5,
      members: 3,
      isOpen: true,
      hasNick: true,
    });
  });

  test("every has one for each value", () => {
    const every = faux.scene().make.every(Team, "kind");

    check("every", [...Object.keys(every)].sort(), ["A", "B", "C"]);
  });

  test("broken is wrong in every field", () => {
    const broken = faux.scene().make.broken(Team);

    for (const field of ["kind", "members", "size", "short", "state"]) {
      const value: unknown = Object.entries(broken).find(
        ([name]) => name === field,
      )?.[1];

      check(`${field} is broken`, read.problem(Team, value) === null, false);
    }
  });

  test("readable first", () => {
    check("person", faux.scene().make(Person), {
      id: "person-1",
      name: "person 1",
    });
  });

  test("whose an id is", () => {
    const explained = faux
      .explain(Team)
      .map(({ field, to }) => ({ field, to }));

    check("explain", explained, [
      { field: "lead", to: "person" },
      { field: "members[]", to: "person" },
      { field: "boss", to: "person" },
    ]);

    for (const { make, made } of openScenes()) {
      const { lead, members, boss } = make(Team);
      const people = made(Person).map(({ id }) => id);
      const wanted = [lead.id, ...members.map(({ id }) => id), boss ?? lead.id];

      check(
        "nobody is",
        wanted.filter((id) => !people.includes(id)),
        [],
      );
    }
  });

  test("a tree ends", () => {
    for (const { make } of openScenes()) {
      check("parent", make(Folder).parent, null);
    }
  });

  test("a schema that holds itself", () => {
    const { make, made } = faux.scene();

    check("one", make(Reply), { id: "reply-1", replies: [] });

    const deep = make(Reply, { replies: [{ replies: [{}] }] });

    check("problem", read.problem(Reply, deep), null);
    check("all are real", made(Reply).length, 4);
  });
};
