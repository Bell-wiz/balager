// Builds one file to paste into a separate Cloudflare worker: a private test copy of the whole site.
// Run from the repository folder, on the branch to try:  node counter/build-test-site.mjs OUTPUT.js
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const read = f => readFileSync(new URL(f, import.meta.url), "utf8");
const real = read("./worker.js"), mark = "\nexport default {\n";
if (real.split(mark).length !== 2) throw new Error("worker.js: expected one 'export default {'");
writeFileSync(process.argv[2], `// TEST COPY of balagerhub.com. For the separate "balager-test" worker only, never for balager-counter.
const T_BRANCH = ${JSON.stringify(git("rev-parse", "--abbrev-ref", "HEAD"))}, T_SHA = ${JSON.stringify(git("rev-parse", "HEAD"))};
const fetch = (u, o) => tFetch(u, o); // emails are kept, not sent
${real.replace(mark, "\nconst site = {\n")}${read("./test-site-part.js")}`);
