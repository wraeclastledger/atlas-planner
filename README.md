# WraeclastLedger Atlas planner

Live at [atlas.wraeclastledger.com](https://atlas.wraeclastledger.com/).

This edition of [Path of Pathing](https://github.com/Lilylicious/PathOfPathing) supports the 3.29 and 3.30 Atlas trees. The in-app credits name the upstream authors and contributors.

Use Bun 1.4.4 and install with `bun install --frozen-lockfile`. Run `bun run test` for the format regression tests and `bun run build` to typecheck and rebuild the local `dist/` preview. From a clean checkout, `bun run build:pages` produces a fresh `_site/` with only the supported trees, browser bundles and public notices.

The project is built on top of [EmmittJ's Skilltree Typescript](https://github.com/EmmittJ/SkillTree_TypeScript/) repository. All credit goes to them for the foundation!

## Desktop integration

The page exposes `window.wraeclastLedgerAtlas.readSnapshot()` when loading begins. Version 1 returns plain data. Wait for `ready: true` before reading the URL, tree version, point totals, allocated node IDs and selected node/effect pairs. The starting node costs zero and is excluded from the allocation, matching the official game export.

## Current known issues:
* Poor performance on some devices/browsers. Try enabling hardware acceleration if it's disabled, or use a different browser to see if performance improves.

* Some paths are not quite optimal. I haven't seen a tree with more than one or two points more than needed, but there may be edge cases for this. This is extremely difficult to solve perfectly, give your trees a look-over to see if there's a few points that can be improved after you've made it.

## Abandoned future plans:

* Add the ability to optionally define node weights, with predefined ones in some cases, that affect what tree it considers optimal. For example, prioritizing traveling through life nodes when the paths are equal length.

* Expand on the ability for the tree to allocate groups of desired nodes. As an example, add a way to allocate life nodes within N nodes distance, or allocate all gateways when selecting seventh gate, or map drops when allocating wandering path perhaps.

## Atlas data sources

The version in a saved planner link identifies its tree. GGG can publish a corrected export after tagging a preview. For that reason, each supported tree has an exact source revision.

| Planner version | GGG Atlas export |
| --- | --- |
| `3.29.0-atlas` | [3.29.3 standard tree](https://github.com/grindinggear/atlastree-export/tree/dcb2a006b68740f3ecbd317775c262fc6ed7b8af) |
| `3.30.0-atlas` | [3.30.0c](https://github.com/grindinggear/atlastree-export/tree/24bd611b33fb727c0d1264185599fdd973d02d2d) |

From the repository root, `python3 scripts/fetchGithubTrees.py atlas` refreshes just the current Atlas from its pinned commit. Pass a planner version from the table to regenerate that version explicitly. The script reads GGG's `data.json`, copies its referenced sprite sheets, and runs `scripts/precalculate.py` to generate the planner's pathfinding hints. `bun run fetch` also opens the local preview after a successful refresh.

When updating a pin, compare node IDs, connections, choices, stat text and artwork against the previous revision. Check existing planner and game links. When adding a new version, update the supported list in `app/atlasVersions.ts` and review its point cap and rendering before publishing.

## FAQ:

* Mobile support?

Probably not.

* PoE2?

Probably not, too much work for how much I want to put into this going forward.

* Will this become part of Path of Building? 

Short answer, no. 

Longer answer, the atlas tree portion will definitely not be part of Path of Building. The regular passive tree portion may at some point get some kind of implementation in Path of Building, but there are no plans in the short term to create this functionality. If it does make it into Path of Building, it would be an opt-in alternative way of allocating nodes, it would likely not be enabled by default.

## Quick guide:
Click a node once to make it desired, twice to make it undesired, and three times total to bring you back to neutral.

## Project
WraeclastLedger maintains [this Atlas edition](https://github.com/wraeclastledger/atlas-planner). Lilylicious maintains the upstream Path of Pathing project.
