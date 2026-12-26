import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "vitepress";
import { toAnchor } from "../../scripts/toAnchor.mjs";

const REPOSITORY = "https://github.com/priemskiyyy/faux";

const {
  // Where the site will be. Without it there are no canonical links, because nobody knows the host.
  DOCS_SITE_URL: site,
  DOCS_BASE_PATH: base = "/faux/",
} = process.env;

const description =
  "Fake data from the schemas you already have. Always valid, readable, connected, and the same on every run.";

// The one list of pages. `scripts/verify-docs.mjs` asks whether every page is in it.
const groups = [
  {
    text: "Start",
    items: [
      { text: "What Faux is", link: "/" },
      { text: "Getting started", link: "/getting-started" },
    ],
  },
  {
    text: "Guide",
    items: [
      { text: "Make", link: "/make" },
      { text: "Whose id is it?", link: "/links" },
      { text: "What a schema cannot say", link: "/about" },
      { text: "Recipes", link: "/recipes" },
    ],
  },
  {
    text: "Reference",
    items: [
      { text: "What Faux can guess", link: "/kinds" },
      { text: "Errors", link: "/errors" },
      { text: "Sweep and readers", link: "/testing" },
    ],
  },
  {
    text: "Internals",
    items: [{ text: "Architecture", link: "/internals/architecture" }],
  },
];

const toUrl = (link) => `${(site ?? base).replace(/\/$/, "")}${link}`;

/** What an agent reads: `llms.txt` says what each page is about, and `llms-full.txt` has all of them. */
const writeForAgents = (source, output) => {
  const pages = groups.flatMap(({ items }) =>
    items.map(({ link }) => {
      const file = path.join(source, `${link === "/" ? "/index" : link}.md`);
      const [, front, body] = readFileSync(file, "utf8").split(/^---\n/m);
      const [, summary] = front.match(/^description: "(.+)"$/m);
      const [, title] = body.match(/^# (.+)$/m);

      return { url: toUrl(link), title, summary, body: body.trim() };
    }),
  );

  const list = pages.map(
    ({ title, url, summary }) => `- [${title}](${url}): ${summary}`,
  );

  const texts = pages.map(({ url, body }) => `<!-- ${url} -->\n${body}\n`);

  writeFileSync(
    path.join(output, "llms.txt"),
    `# Faux\n\n> ${description}\n\n## Docs\n\n${list.join("\n")}\n`,
  );
  writeFileSync(path.join(output, "llms-full.txt"), texts.join("\n---\n\n"));
};

export default defineConfig({
  base,
  lang: "en-US",
  title: "Faux",
  description,
  cleanUrls: true,
  lastUpdated: true,
  sitemap: site === undefined ? undefined : { hostname: site },
  markdown: { anchor: { slugify: toAnchor } },
  head: [
    [
      "link",
      { rel: "icon", type: "image/svg+xml", href: `${base}favicon.svg` },
    ],
    ["meta", { name: "theme-color", content: "#15803d" }],
    ["meta", { property: "og:type", content: "website" }],
    ["meta", { property: "og:site_name", content: "Faux" }],
  ],
  transformHead: ({ pageData, title }) => {
    const head = [
      ["meta", { property: "og:title", content: title }],
      ["meta", { property: "og:description", content: pageData.description }],
    ];

    if (site === undefined) {
      return head;
    }

    const link = `/${pageData.relativePath.replace(/(?:index)?\.md$/, "")}`;

    return [...head, ["link", { rel: "canonical", href: toUrl(link) }]];
  },
  buildEnd: ({ srcDir, outDir }) => writeForAgents(srcDir, outDir),
  themeConfig: {
    logo: { src: "/favicon.svg", alt: "" },
    nav: groups,
    sidebar: groups,
    search: { provider: "local" },
    outline: { level: [2, 3] },
    socialLinks: [{ icon: "github", link: REPOSITORY }],
    editLink: { pattern: `${REPOSITORY}/edit/main/docs/:path` },
    footer: { message: "Released under the MIT License." },
  },
});
