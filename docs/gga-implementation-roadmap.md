# GGA preview, approval and rollback

Phase 1 and Phase 2 are implemented as bilingual review pages and an executable revenue model. Phase 3 links to existing DCT-IIOS capabilities and describes proposed workflows. Phase 4 includes authenticated, read-only sample workspaces. Phase 5 requires approval for external release.

| Pilot window | Proposed goal |
| --- | --- |
| Days 1–15 | Agree principles, verify portfolio scope and identify 30 candidates |
| Days 16–30 | Run 10 assessments and validate service demand |
| Days 31–60 | Seek three paid pilots and start technical exchanges |
| Days 61–90 | Seek one RFQ or PoC and decide go or no-go after the cost and feedback review |

Keep the branch as an internal preview until both parties approve name display, logo authorization, responsibilities, portfolio claims and review copy. The text-only 新中泰然投资 fallback is configured in `scripts/dm/gga-data.mjs`. Provide an authorized, reviewed asset before setting the logo URL. GGA routes are marked noindex and excluded from the existing sitemap during review. Deploying the branch via the main-site workflow would expose the static review pages. Treat the release merge as the approval point.

Use the existing Pages artifact and Node release processes after review. Keep protected workspaces on the Node service only. Revert the V3/GGA delivery commit or redeploy the last approved artifact to restore the prior design and routes. Disabling the GGA preview credentials disables the two dashboards. No database migration is required.
