# DM V3 and GGA delivery verification

## Scope and revision

The comparison baseline is `45e8a82`, the bilingual DM V2 navigation and benchmark work. The implementation commit is `64b4f7b` on `dm/premium-ui-v3`. V3 shares one theme, common navigation, original technical illustrations and the existing business interactions. GGA adds eight Chinese and eight English review routes and two role-isolated synthetic workspaces, each with a bilingual view. The existing public site and CRM database are outside this patch’s publication scope.

## File inventory

| Area | Files |
| --- | --- |
| Shared presentation | `dm/assets/premium.css`, `dm/assets/premium.mjs`, `scripts/dm/premium.mjs` |
| Brand and sharing | `dm/assets/brand/`, `dm/assets/covers/`, `scripts/dm/brand-assets.py`, `scripts/dm/covers.mjs` |
| Bilingual generation | `scripts/dm/build.mjs`, `dm/**/index.html`, `dm/sitemap.xml` |
| Technical tools | Localized Agent and graph modules, common workbench and retained tool modules |
| GGA | `scripts/dm/gga*.mjs`, `dm/assets/gga*.mjs`, `dm/alliance/`, `dm/en/alliance/` |
| Restricted previews | `services/dm-v2/gga-portal.mjs`, `services/dm-v2/server.mjs`, `services/dm-v2/http.mjs` |
| Deployment and tests | Pages allowlist, CI, `scripts/dm/browser.test.mjs`, `scripts/dm/visual-evidence.mjs` |
| References | Design system, brand guidelines, component library, diagram guidelines and six GGA documents under `docs/` |

For exact changes, run `git diff --name-status 45e8a82 dm/premium-ui-v3`. The visual evidence folder also contains this inventory as `changed-files.txt`.

## Functional and visual validation

- Repeat builds preserve committed DM output. Internal link checks found no missing routes, broken anchors or duplicate IDs in the 78 generated pages.
- 14 Node tests cover calculations, inquiry and admin flows, service providers, GGA revenue reconciliation and role isolation. 14 Pages tests cover release staging behavior.
- Nine browser suites cover the existing tools, graph, RFQ, downloads and applications, as well as GGA calculation, operator previews, keyboard navigation and responsive layout. The route sweep uses 1920, 1440, 1280, 1024, 768, 390 and 360 px.
- A Linux Pages readout staged 474 reviewed static files. Protected preview HTML and the CRM are served separately by Node. There is no production release from this branch.
- The visual comparison folder `dm-v3-visual-evidence` contains 120 baseline captures, 156 updated viewport captures, GGA calculator results and operator screenshots. View `index.html` there for side-by-side comparisons.
- The WebP full canvas matches the original 677 × 369 RGBA PNG pixel for pixel. Header and favicon resources were checked on both language variants.
- Automated axe-core 4.11.0 scans reported zero violations across 28 selected page and width combinations. This is an automated sample, with keyboard interaction also covered by the browser suites.

## Performance observations

The local Edge capture opens a fresh page for each route, waits for fonts and samples browser PerformanceObserver entries before interactions. The route set includes new pages after the update. Values reflect this single loopback run.

| Revision | Width | Pages | LCP median | Slowest LCP | Largest CLS |
| --- | --- | --- | --- | --- | --- |
| V2 baseline | 1440 px | 60 | 184 ms | 2120 ms | 0.0066 |
| V2 baseline | 390 px | 60 | 240 ms | 888 ms | 0.0105 |
| V3 and GGA | 1440 px | 78 | 246 ms | 1944 ms | 0.0270 |
| V3 and GGA | 390 px | 78 | 250 ms | 1096 ms | 0.0173 |

These LCP and CLS samples fall within the project thresholds. Separate interaction probes exercised the homepage network, role-based form and revenue simulator at 4× CPU slowdown. The maximum recorded sample was 96 ms across those flows. The simulator recorded 32 ms at 1440 px and 48 ms at 390 px after coalescing rapid input updates. Production p75 and field INP require real-user data. Raw browser metrics and `interaction-probes.json` stay in the evidence folder.

## Scheduled release and rollback

The existing branding, GGA corporate relationship and proposed commercial terms remain at review status. Real GGA application processing, operational records, deal registration writes and live data integrations are outside the demonstrated release. Existing Partner With Us intake remains available through its original route when enabled by the operator.

To roll back, redeploy the previously reviewed Pages artifact or revert the DM V3/GGA commits after `45e8a82` in reverse order and redeploy through the original workflow. To disable the two protected previews, remove their dedicated GGA credentials. Restore or retain the original database per the existing DM deployment procedures. There is no schema migration in this revision.
