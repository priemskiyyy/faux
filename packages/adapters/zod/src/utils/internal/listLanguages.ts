const LANGUAGES = [
  "en-US",
  "de-DE",
  "fr-FR",
  "es-ES",
  "pt-BR",
  "it-IT",
  "ja-JP",
  "nl-NL",
  "pl-PL",
];

/** Another language for each number, alone and with its country, and the usual one for a schema that takes only that. Every formatter throws for one that there is not. */
export const listLanguages = (index: number) => {
  const language = LANGUAGES[(index - 1) % LANGUAGES.length] ?? "en-US";

  return [language.slice(0, 2), language, "en", "en-US"];
};
