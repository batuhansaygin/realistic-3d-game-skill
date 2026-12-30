#!/usr/bin/env node
// Which graphics and physics techniques does a project already use?   node audit.mjs <project dir> [--json]
// Text search only: a hit is a lead to open, a miss may be another spelling. Reads files, writes nothing, sends nothing.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const CHECKS = {
  light: {
    'HDRI / environment map': /HDRLoader|RGBELoader|EXRLoader|PMREMGenerator|scene\.environment\b/,
    'analytic sky / scattering': /objects\/Sky(Mesh)?\.js|rayleigh|henyey|mieCoefficient/i,
    'shadow map': /shadowMap\.enabled|castShadow\s*=/,
    'shadow cascades': /\bCSM(Shadow\w*)?\b|cascaded.?shadow|shadow.?cascade/,
    'ambient occlusion': /GTAO|SSAO|HBAO|N8AO|aoMap/,
    'bounced light': /LightProbe|lightMap\b|SSGI|HemisphereLight/,
    'volumetric light': /god.?rays?|volumetric.?(light|fog)|light.?shafts?/i,
    fog: /FogExp2|new (THREE\.)?Fog\(|aerial perspective/,
  },
  surfaces: {
    'PBR material': /MeshStandardMaterial|MeshPhysicalMaterial|MeshStandardNodeMaterial/,
    'normal / bump map': /normalMap|bumpMap/,
    'roughness map': /roughnessMap/,
    displacement: /displacementMap|parallax/i,
    'procedural noise': /simplex|perlin|\bfbm\b|value.?noise/i,
    'subsurface / leaf light': /subsurface|translucen|transmittance|patchLeafLight/i,
    'interior mapping': /interior.?mapping|patchWindowRooms/i,
    water: /objects\/Water|water.?(shader|normal|material|surface)|createWater|buildWater|^file:.*\bwater\.\w+$/i,
    'planar reflection': /\bReflector\b/,
    'screen-space reflection': /\bSSR(Pass|Node)\b|screen.?space.?reflect/i,
  },
  world: {
    instancing: /InstancedMesh|BatchedMesh|InstancedBufferGeometry/,
    'level of detail': /new (THREE\.)?LOD\(|\blod[A-Z0-9_]/,
    'seeded generation': /mulberry32|seedrandom|splitmix|seeded/i,
    'particles / smoke': /particle|smoke|THREE\.Points\b|new Points\(/i,
    'compressed assets': /KTX2Loader|DRACOLoader|MeshoptDecoder/,
  },
  camera: {
    'tone curve': /toneMapping\s*=/,
    bloom: /bloom/i,
    'colour grade / LUT': /LUTPass|Lut3D|colou?r.?grad(e|ing)|film.?look|uSaturation/i,
    'depth of field': /BokehPass|DepthOfField|depth.?of.?field/i,
    'motion blur': /motion.?blur/i,
    'path tracing': /path.?trac(er|ing)/i,
  },
  smoothness: {
    'shaders built while loading': /compileAsync|\.compile\(\s*scene/,
    'textures uploaded while loading': /initTexture\(/,
    'pixel ratio cap': /setPixelRatio\(\s*Math\.min/,
    'context loss handled': /webglcontextlost/,
  },
  physics: {
    'fixed step': /fixed.?(time.?)?step|accumulator/i,
    'physics engine': /(from|import\(?)\s*['\"][^'\"]*(rapier|cannon|ammo|jolt|havok|planck|matter-js|oimo)/i,
    'tyre model': /slip.?(angle|ratio)|pacejka|magic.?formula/i,
  },
};
const RISKS = [
  ['light switched by .visible: may rebuild every lit material', /\b\w*[lL]ight\w*\.visible\s*=/],
  ['PCFSoftShadowMap: no longer exists in recent three.js WebGL', /PCFSoftShadowMap/],
  ['onBeforeCompile without customProgramCacheKey in the same file', (s) => /onBeforeCompile\s*=/.test(s) && !/customProgramCacheKey/.test(s)],
  ['pixel ratio without a cap', /setPixelRatio\(\s*(window\.)?devicePixelRatio\s*\)/],
];
const SKIP = new Set(['node_modules', '.git', 'dist', 'build', 'out', '.next', 'coverage', 'vendor', '.venv']);
const EXT = new Set(['.js', '.mjs', '.jsx', '.ts', '.tsx', '.vue', '.svelte', '.html', '.glsl', '.vert', '.frag', '.wgsl']);

export function audit(root) {
  const files = [];
  const walk = (dir) => { for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP.has(e.name) && !e.name.startsWith('.')) walk(join(dir, e.name)); }
    else if (e.isFile() && EXT.has(extname(e.name)) && statSync(join(dir, e.name)).size < 2e6) files.push(join(dir, e.name));
  } };
  walk(root);
  const found = {}, risks = RISKS.map(([name]) => ({ name, files: [] }));
  for (const [area, list] of Object.entries(CHECKS)) for (const name of Object.keys(list)) (found[area] ??= {})[name] = [];
  for (const f of files) {
    const text = readFileSync(f, 'utf8'), name = relative(root, f);
    for (const [area, list] of Object.entries(CHECKS)) for (const [k, re] of Object.entries(list)) if (re.test(text) || re.test(`file:${name}`)) found[area][k].push(name);
    RISKS.forEach(([, t], i) => { if (typeof t === 'function' ? t(text) : t.test(text)) risks[i].files.push(name); });
  }
  return { files: files.length, found, risks: risks.filter((r) => r.files.length) };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) {
  const root = process.argv[2];
  if (!root) { console.error('usage: node audit.mjs <project dir> [--json]'); process.exit(64); }
  const r = audit(root);
  if (process.argv.includes('--json')) console.log(JSON.stringify(r, null, 2));
  else {
    const few = (a) => a.slice(0, 3).join(', ') + (a.length > 3 ? ` +${a.length - 3}` : '');
    console.log(`${r.files} source files. A hit is a lead, not proof: open the file.`);
    for (const [area, list] of Object.entries(r.found)) { console.log(`\n${area}`); for (const [k, f] of Object.entries(list)) console.log(`  ${f.length ? 'found  ' : 'not seen'} ${k}${f.length ? `: ${few(f)}` : ''}`); }
    if (r.risks.length) { console.log('\nlook at'); for (const x of r.risks) console.log(`  ${x.name}: ${few(x.files)}`); }
  }
}
