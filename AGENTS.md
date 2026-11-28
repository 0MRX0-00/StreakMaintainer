# StreakMaintainer Agent Rules

## Graphify Auto-Sync Rule
- Whenever project code files are modified, added, refactored, or deleted in any session, ALWAYS run `graphify update .` (or `python -m graphify update .`) so all changes immediately sync to `graphify-out/` (`graph.json`, `graph.html`, and `GRAPH_REPORT.md`).
- Consult `graphify-out/` first for architecture, dependency, and file relationship queries.
