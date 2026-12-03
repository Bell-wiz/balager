// Pulls Selam's structured data (developers, checklist tasks, flows, stories, apps)
// out of app.js and prints it as JSON. Used by tools/build_kb.py.
const fs = require("fs");
const src = fs.readFileSync(require("path").join(__dirname, "..", "app.js"), "utf8");

function grab(name) {
  const i = src.indexOf(`const ${name}=`);
  if (i < 0) throw new Error("missing " + name);
  let k = i + `const ${name}=`.length, depth = 0, q = null;
  const start = k;
  for (; k < src.length; k++) {
    const c = src[k];
    if (q) { if (c === "\\") { k++; continue } if (c === q) q = null; continue }
    if (c === '"' || c === "'" || c === "`") { q = c; continue }
    if (c === "[" || c === "{") depth++;
    if (c === "]" || c === "}") { depth--; if (depth === 0) { k++; break } }
  }
  return Function(`return (${src.slice(start, k)})`)();
}

const out = {};
for (const n of ["CAT", "DEV", "T", "FLOW", "ST", "apps"]) out[n] = grab(n);
process.stdout.write(JSON.stringify(out));
