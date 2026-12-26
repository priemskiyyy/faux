# Security

Report a vulnerability privately through [GitHub's private vulnerability reporting](https://github.com/priemskiyyy/faux/security/advisories/new), not in a public issue. Include the version, the reader involved, and the smallest schema that shows the problem.

Faux makes test data and never belongs into code that ships. What it makes is the same on every run, on purpose: never use one of its values as a password, a token or anything else that nobody may guess.
