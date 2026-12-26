/** For each law and each library. `.github/workflows/nightly.yml` asks for forty times as many, every night with another seed. */
export const RUN = {
  numRuns: parseInt(process.env["FAUX_PACKAGES"] ?? "25", 10),
  seed: parseInt(process.env["FAUX_SEED"] ?? "1", 10),
};
