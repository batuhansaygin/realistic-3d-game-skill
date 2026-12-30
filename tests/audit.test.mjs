import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { audit } from '../skills/realistic-3d-game-skill/scripts/audit.mjs';
const skill = fileURLToPath(new URL('../skills/realistic-3d-game-skill/', import.meta.url));

test('finds what is used, not what is absent, and skips node_modules', () => {
  const d = mkdtempSync(join(tmpdir(), 'audit-'));
  mkdirSync(join(d, 'node_modules')); writeFileSync(join(d, 'node_modules', 'a.js'), 'new BokehPass()');
  writeFileSync(join(d, 'game.ts'), 'renderer.toneMapping = 1; headLight.visible = true; m.onBeforeCompile = f; const t = new InstancedMesh();');
  const r = audit(d);
  assert.deepEqual(r.found.camera['tone curve'], ['game.ts']);
  assert.deepEqual(r.found.world.instancing, ['game.ts']);
  assert.equal(r.found.camera['depth of field'].length, 0);
  assert.equal(r.risks.length, 2);
});
test('every link in the skill points to a file', () => {
  for (const f of ['SKILL.md', ...readdirSync(join(skill, 'references')).map((n) => `references/${n}`)]) {
    const text = readFileSync(join(skill, f), 'utf8');
    for (const [, to] of text.matchAll(/\]\((?!https?:)([^)#]+)\)/g)) assert.ok(existsSync(join(skill, dirname(f), to)), `${f} -> ${to}`);
  }
});
test('the description fits the 1024 character limit', () => {
  const d = /^description: (.*)$/m.exec(readFileSync(join(skill, 'SKILL.md'), 'utf8'))[1];
  assert.ok(d.length <= 1024, `${d.length}`);
});
