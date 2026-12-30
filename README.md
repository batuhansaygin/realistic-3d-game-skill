# Realistic 3D game skill

Teaches a coding agent to make a 3D game or simulator **run smoothly, behave like the real thing and look like a photograph**, in that order. Written for three.js (WebGL and WebGPU); most of it applies to any engine.

![The same street without and with the skill's patches](docs/before-after.jpg)

*Left: a plain scene. Right: light through the leaves, rooms behind the windows, contact shade, restrained glare.*

## What it does

- Looks at your running game first, finds what is already there, and picks the few changes that matter.
- Covers HDRI sky, atmospheric scattering, shadows, ambient occlusion, bounced and volumetric light, PBR, normal and roughness maps, procedural noise, displacement, subsurface scattering, water, planar and screen-space reflections, interior mapping, instancing, procedural generation, particles and smoke, emissive, bloom, colour grading, depth of field, motion blur, path tracing, Blender preparation.
- Gives each effect a cost and a way to measure it, and hunts the usual causes of stutter.
- Physics: fixed step, tyres, suspension, characters, and how to prove a result.

## Install

Claude Code:

```
/plugin marketplace add batuhansaygin/realistic-3d-game-skill
/plugin install realistic-3d-game-skill@realistic-3d-game-skill
```

Or copy the folder `skills/realistic-3d-game-skill` into `~/.claude/skills/` (all projects) or `.claude/skills/` (one project). Other agents that read `SKILL.md` folders can use the same folder.

Then ask for what you want: *"The car looks like it floats"*, *"Make the sunset real"*, *"It stutters when it starts to rain"*, or `/realistic-3d-game-skill:realistic-3d-game-skill`.

## Use the parts without an agent

| File in `skills/realistic-3d-game-skill` | For |
|---|---|
| `assets/leaf-light.js` | sunlight through leaves, a material patch |
| `assets/window-rooms.js` | rooms behind windows without geometry |
| `assets/camera-chain.js` | a complete post chain in the right order |
| `assets/frame-probe.js` | real frame cost, late shader builds |
| `assets/fixed-step.js` | same physics at any frame rate |
| `assets/tyre.js` | compact combined-slip tyre |
| `scripts/audit.mjs` | `node audit.mjs <project>`: techniques found in your source |

Demo: `npx serve .` and open `/examples/` (loads three.js 0.187 from unpkg).

## Tests

`npm test` checks the physics, the audit tool and the links. `npm run test:browser` opens the demo in Chrome (needs `playwright-core`). Tried with three.js r187 on macOS only. The material patches replace named shader chunks, so check them after a three.js upgrade.

Numbers in the texts are typical values and class estimates, not measurements of your game.

## Licence

MIT
