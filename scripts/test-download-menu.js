const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createDocument } = require('@mixmark-io/domino');

const site = path.resolve(process.env.SITE_DIR || path.join(__dirname, '../build/site'));
const versions = fs.readdirSync(path.join(site, 'specifications'))
  .filter((version) => /^\d+(?:\.\d+)*$/.test(version))
  .sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
const documents = [
  ['specs', 'C2PA_Specification.pdf'],
  ['specs', 'C2PA_Schemas.zip'],
  ['explainer', 'Explainer.pdf'],
  ['guidance', 'Guidance.pdf'],
  ['ux', 'UX_Recommendations.pdf'],
  ['security', 'Security_Considerations.pdf'],
  ['security', 'Harms_Modelling.pdf'],
  ['ai-labelling', 'identification-of-content.pdf'],
  ['ai-labelling', 'ai-deployment-guidance.pdf'],
];

for (const version of [versions[0], versions.at(-1), ...versions.slice(1, -1).slice(0, 3)]) {
  const page = path.join(site, 'specifications', version, 'index.html');
  const document = createDocument(fs.readFileSync(page, 'utf8'));
  const links = Array.from(document.querySelectorAll('header .navbar-dropdown a.navbar-item'));

  test(`download menu contains one entry per document on version ${version}`, () => {
    assert.equal(links.length, documents.length);
    for (const [, filename] of documents) {
      assert.equal(links.filter((link) => path.basename(link.getAttribute('href')) === filename).length, 1, filename);
    }
  });

  test(`download links resolve to the latest available attachments on version ${version}`, () => {
    for (const [module, filename] of documents) {
      const available = versions.map((candidate) =>
        path.join(site, 'specifications', candidate, module, '_attachments', filename));
      const latest = available.find((candidate) => fs.existsSync(candidate));
      assert.ok(latest, `No published attachment for ${filename}`);
      const link = links.find((candidate) => path.basename(candidate.getAttribute('href')) === filename);
      assert.ok(link, `Missing menu entry for ${filename}`);
      assert.equal(path.resolve(path.dirname(page), link.getAttribute('href')), latest, filename);
      const latestVersion = path.relative(site, latest).split(path.sep)[1];
      assert.ok(link.textContent.trim().endsWith(`(${latestVersion})`), link.textContent);
    }
  });
}
