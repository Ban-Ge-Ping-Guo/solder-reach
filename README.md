# Solder Reach

After downloading and extracting the repository, open the [new workspace](studio/index.html) in your browser. Test-fit the part, then rotate it 90 degrees and recheck access to the joint. The [original interface](index.html) and [architecture diagram](studio/architecture.html) also open locally.

[中文说明](README.zh-CN.md)

![solder-reach in the browser](docs/preview.jpg)

Plan hand assembly around tall obstacles. Select a pending connector to see which other pad centres lose all sampled approaches. Compare a fixed jig with a plan that allows quarter turns between parts.

## Try a board

Open **index.html** in a current browser, offline. There are no packages or remote services. The controls are in Chinese.

1. On the included board, compare **安装前** (before) and **安装后** (after) for J2. Both R7 pads lose all 51 directions. Select **90°** to see the alternative. Green rays clear all included boxes. Orange rays intersect at least one.
2. **打开 PCB / JSON** reads a local board or saved project up to 8 MiB. Review the component table, enter measured heights and mark installed parts. Select **不试装** to inspect all remaining pads. Click a pad or choose its index.
3. Set hand, board rotation, radius, elevation, sector width and rod length. Read both assembly plans below the diagram. Pad-specific rescue angles can differ. A full plan requires one orientation for every pad of a part.
4. **保存工程** writes JSON. **导出 SVG** saves the current illustration. **下载报告** includes before/after counts and both plans. Store files locally. Refreshing the tab resets unsaved work.

## Data and implementation

Start with [example.json](example.json). In the manual editor, paste the `parts` array only, then apply. Each part requires a unique id, centre x/y, width w, depth d, height h, installed boolean and a list of absolute [x,y] pad centres. Units are mm, right and down positive. Angles are degrees. The projection origin is the pad centre at board height.

- **pcb.js** reads a bounded subset of KiCad S-expressions. **model.js** extracts front-side footprint placements, F.Cu / *.Cu pad centres in file order and F.Fab line or rectangle extents. If missing, pad extents plus 1 mm total are a placeholder. Rotated footprints become axis-aligned boxes. All imported heights start unknown and block analysis until supplied. Check every dimension. Curves, rear parts, 3D models, cut-outs and NPTH fixtures are outside the importer.
- **model.js** samples the sector at intervals up to 2°. A segment/box slab test expands each obstacle by the shaft radius, including height. This overestimates clearance requirements at corners. The preview truncates long rays on screen only. The order solver removes an accessible last part and repeats. Removing an obstacle cannot invalidate an earlier placement, so a feasible last part can always move to the end of any feasible plan. It seeks one feasible order without minimizing turns.
- **app.js** owns selection, state transitions and SVG. **ui.js** handles local files. Up to 150 parts and 1,500 pads for inspection, 50 parts and 320 pads for full plans.

## KiCad import checks

Open a copy with saved front footprints. If the component table reports unknown heights, complete them before interpreting any reach result. A file can import successfully and still exceed the smaller planning limits, or contain omitted parts on the other side.

The reader handles one malformed teardrop setting encountered in supplied demo boards. A missing opening delimiter is inferred only for a numeric `filter_ratio` immediately following `curved_edges` under `teardrops`. The UI reports how many were inferred. This is an in-memory compatibility step. It never writes the source PCB or uses the ratio as geometry. Other unmatched parentheses still stop import.

Read-only checks used demo files distributed with KiCad 9.0.9 and 10.0.3. The UI size limit excluded one and two files respectively. Of the remaining samples, 16/19 and 14/17 passed front-part extraction. The two sets overlap. These counts measure parsing and height gating only, without checking physical dimensions or assembly feasibility against manufactured boards. Missing or duplicate designators and large boards can still fail.

## Verification and limits

Run `node --test` with Node 20+. The synthetic fixtures test plate rotation, low obstacles, forward replay of a reverse plan, mutual blockage, board transforms and invalid inputs.

Use the tool for layout reviews and planning a dry mock-up. It excludes the target part's own body, hands, leads, tip taper and fixtures. A missed narrow angle or wrong height can change the result. A free ray is geometric evidence only. No physical assembly or production board validation is claimed. Future work includes user-defined jig obstacles, package body clearances and measured access comparisons.
