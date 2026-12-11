# DM V3 components

| Component group | Implementation |
| --- | --- |
| Brand Logo, Header, Mega Menu, Footer | Shared `premiumChrome` in the bilingual build |
| Technical Hero, Industry Card, Industry Explorer | `homeHero`, `industryShowcase` and the industry selector |
| System Architecture, Engineering Schematic, Workflow | `docLayout`, SVG diagrams and disclosure flows |
| Knowledge Graph, Agent Matrix, Execution Console | Existing graph controls, Agent filters and a labeled simulation timeline |
| Workbench, Tool Sidebar, Evidence Panel | `workbench` and result synchronization from existing tools |
| Engineering Calculator, Technical Table, Capability Status | Existing calculator forms, responsive tables and text states |
| Partner Application, Technical Article | Original application contract, `docLayout` article and section navigation |

Build components are in `scripts/dm/premium.mjs`. Shared presentation and browser interactions are in `dm/assets/premium.css` and `dm/assets/premium.mjs`.
