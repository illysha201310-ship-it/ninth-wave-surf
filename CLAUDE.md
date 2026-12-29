# Claude Code — project operating rules

Read this file first. It is the routing index, not a reason to load the whole repository.

## Minimal context loading
1. Read `PROJECT_CONTEXT.md` and `PROJECT_CONFIG.json`.
2. Read only the newest dated block at the top of `PROJECT_STATE.md`; use older blocks as history only when relevant.
3. For the task, read only the matching section of `CODE_MAP.md` and the specific source files/imports involved.
4. Open `ARCHITECTURE_DECISIONS.md`, `QUALITY_BACKLOG.md`, `TECH_DEBT.md`, `GAME_DESIGN.md`, or `ARENA_PLAN.md` only when the task touches that subject. Never read all of them by default.
5. Before editing, inspect `git status`, the current branch and recent relevant diff. Do not overwrite uncommitted user work.

## Source of truth
Priority, newest first:
1. Explicit latest instruction from the owner in the current task.
2. Latest dated/current section in `PROJECT_STATE.md`.
3. `PROJECT_CONTEXT.md` and `PROJECT_CONFIG.json`.
4. Accepted decisions in `ARCHITECTURE_DECISIONS.md`.
5. Historical plans and older design docs.

Older plans may be obsolete. In particular, do not reintroduce combat/mobs, old character concepts, or superseded gameplay just because they remain in historical documents. Current direction: surfing-first; water abilities serve surfing; no enemies to fight. Treat 369 as the first world in a larger universe vision, not as permission to build the entire universe now.

## Token and tool efficiency
- Do not reread the chat transcript for project facts when the repository docs contain them.
- Do not scan or print the whole repository. Use targeted search, imports, file ranges and focused diffs.
- Do not dump large files, minified bundles, generated assets, screenshots or logs into context. Inspect only the needed excerpt.
- Do not repeat research or explain obvious steps. Reuse verified findings from project docs.
- Avoid speculative architecture and large rewrites. Make the smallest complete change that solves the requested problem.
- Do not launch several heavy browser/build/test jobs in parallel. Check available memory and running processes first.
- Prefer deterministic scripts and concise pass/fail summaries. Keep tool output compact.
- Do not add dependencies, paid services, APIs, telemetry or external accounts without owner approval.

## Implementation rules
- Preserve working systems and existing visual/physics behavior unless the task explicitly changes them.
- Three.js r188 + WebGL2 remains the engine; Blender is the asset pipeline. Do not propose a migration without measured evidence and owner approval.
- Wave math exists in both JavaScript and GLSL: when changing `wave.js`, keep both implementations equivalent and run relevant checks.
- Follow existing event-based boundaries; avoid creating a monolith or direct cross-system coupling.
- Do not claim bots are real players, simulated autonomy is live AI, or a static GitHub Pages build is multiplayer.
- Visual work is incremental and reference-led: identify the exact in-game moment, inspect reference(s), translate only the relevant visual principles, implement one focused change, compare before/after at the same camera/time/weather, then test performance.
- Do not publish/deploy unless the owner explicitly approves that release.

## Verification
- Identify the relevant existing test before changing code.
- Build with `node build.mjs` (or use the documented draft output for experiments).
- Use focused checks from `tools/play/`; use `bash tools/play/run.sh start` only when the change warrants the broader suite.
- Check browser console/runtime and frame time for visual/rendering changes. Test weak-GPU behavior when touching quality tiers.
- Distinguish clearly: implemented, automated-tested, visually inspected, human-play-tested, and mobile-tested. Never mark a feature "verified" based on code inspection alone.

## Keep project memory current
After a meaningful change, update only the relevant records:
- `PROJECT_STATE.md`: add a short dated entry at the top with commit/cycle, changed behavior, tests, and what remains unverified.
- `ARCHITECTURE_DECISIONS.md`: record durable decisions and trade-offs, not every implementation detail.
- `QUALITY_BACKLOG.md`: update the specific defect/reference and its honest status.
- `TECH_DEBT.md`: add debt only when it is real and actionable.
- `CODE_MAP.md`: update only when modules or responsibilities change.
- `PROJECT_CONFIG.json`: update actual build/runtime facts, not speculative plans.
- `PROJECT_CONTEXT.md`: change only when the project's enduring direction or constraints change.

Do not create duplicate documentation. Do not rewrite historical entries. Keep new notes concise and link to source files.

## Response format
Report only:
1. What changed.
2. Files touched.
3. Checks run and their actual result.
4. Remaining risks / not tested.
5. Commit SHA if committed.
No long recap unless the owner asks.
