# ADR 0001 — Harbor simulation and renderer
## Status
Accepted
## Date
2026-12-27
## Context
The whole harbor must remain playable in a narrow iframe and at low frame rates.
## Decision
Use Three.js and Vite with a fixed-step planar disk simulation, a tilted orthographic view and rounded original geometry.
## Consequences
### Positive
A small pure state can be replayed and tested separately. The camera fits all docks and symbols.
### Negative
No vertical physics. Buoyancy is cosmetic.
## Alternatives considered
A full rigid body engine adds weight and unpredictable rolling. Free camera control obscures destinations.
## Related
See docs/gameplan.md and docs/tech.md.
