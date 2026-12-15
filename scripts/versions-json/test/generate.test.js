const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { buildVersions, run } = require('../generate');

function makeSite() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'versions-json-'));
  const specs = path.join(root, 'specifications');
  for (const dir of ['1.4', '2.10', '2.9', 'draft']) {
    fs.mkdirSync(path.join(specs, dir), { recursive: true });
  }
  fs.mkdirSync(path.join(specs, '2.9/specs/_attachments'), { recursive: true });
  fs.writeFileSync(path.join(specs, '2.9/specs/_attachments/C2PA_Schemas.zip'), '');
  return root;
}

test('lists numeric version directories in numeric order', () => {
  const versions = buildVersions(makeSite());
  assert.deepStrictEqual(
    versions.map((v) => v.version),
    ['1.4', '2.9', '2.10']
  );
});

test('only includes a schemas URL when the bundle exists', () => {
  const [v14, v29] = buildVersions(makeSite());
  assert.strictEqual(v14.schemas, undefined);
  assert.strictEqual(
    v29.schemas,
    'https://spec.c2pa.org/specifications/specifications/2.9/specs/_attachments/C2PA_Schemas.zip'
  );
});

test('writes versions.json', () => {
  const root = makeSite();
  run(root);
  const written = JSON.parse(fs.readFileSync(path.join(root, 'versions.json'), 'utf8'));
  assert.strictEqual(written.versions.length, 3);
});

test('fails when the site has no versions', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'versions-json-'));
  assert.throws(() => run(root), /no spec versions/);
});
