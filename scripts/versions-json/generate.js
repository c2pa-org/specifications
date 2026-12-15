// Writes `<siteRoot>/versions.json`, a machine-readable list of the published
// spec versions and the URL of each version's schemas bundle.
const fs = require("node:fs");
const path = require("node:path");

// The doubled `specifications` segment comes from the playbook's site.url
// already ending in /specifications, see scripts/llm-export/generate.js.
const BASE_URL = "https://spec.c2pa.org/specifications/specifications";
const SCHEMAS_PATH = "specs/_attachments/C2PA_Schemas.zip";

function compareVersions(a, b) {
  return a.localeCompare(b, undefined, { numeric: true });
}

function buildVersions(siteRoot) {
  const base = path.join(siteRoot, "specifications");
  if (!fs.existsSync(base)) return [];
  return fs
    .readdirSync(base, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^\d+\.\d+$/.test(entry.name))
    .map((entry) => entry.name)
    .sort(compareVersions)
    .map((version) => {
      const entry = { version, url: `${BASE_URL}/${version}/index.html` };
      if (fs.existsSync(path.join(base, version, SCHEMAS_PATH))) {
        entry.schemas = `${BASE_URL}/${version}/${SCHEMAS_PATH}`;
      }
      return entry;
    });
}

function run(siteRoot) {
  const versions = buildVersions(siteRoot);
  if (versions.length === 0) {
    throw new Error(`no spec versions found under ${siteRoot}/specifications`);
  }
  const target = path.join(siteRoot, "versions.json");
  fs.writeFileSync(target, `${JSON.stringify({ versions }, null, 2)}\n`);
  console.log(`versions-json: wrote ${versions.length} versions to ${target}`);
}

if (require.main === module) {
  run(process.argv[2] || "build/site");
}

module.exports = { buildVersions, run };
