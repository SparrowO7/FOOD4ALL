# Food4All paper review and publication plan

Prepared 13 October 2026. Purana manuscript preserve kiya gaya hai. Naya paper `manuscript.md` mein hai. Yeh research draft hai, acceptance ya submission readiness ka certificate nahi.

## Main decision

Best defensible direction: **an empirical evaluation of repeated venue-location disclosure and pickup discovery, motivated by the Food4All implementation**. App banana engineering contribution hai; journal paper ko explicit research questions, suitable baselines, reproducible evidence aur limited claims chahiye. Existing rounding experiment useful tha, lekin displacement ko privacy ke saath equate karna sahi nahi tha.

Naye benchmark mein controlled synthetic venue layouts, Bayesian identification attack, repeated observations, discovery utility, independent network seeds, uncertainty intervals aur executable correctness checks hain. Synthetic results ko Indian cities, actual donors, pilot outcomes, food saved, ya user-study findings nahi kaha gaya hai.

## Existing draft mein substantive corrections

1. **Displacement privacy guarantee nahi hai.** Minimum displacement zero hone se akela privacy fail prove nahi hoti. Planar Laplace exact output point ko continuous distribution mein probability zero deta hai; small-radius probability ek alag quantity hai. Coordinate error, posterior identification aur likelihood-ratio guarantees alag report hone chahiye.
2. **Rounding ko universally useless kehna excessive hai.** Known finite candidate set mein ek grid cell multiple plausible venues contain kar sakta hai. Deterministic rounding finite-epsilon geo-indistinguishability satisfy nahi karta, lekin iska matlab har observer har venue identify kar lega nahi hai.
3. **Memoization both threats solve nahi karti.** Ek noisy point reuse karne se repeat-coordinate samples extra independent evidence nahi bante. Stable output linkability preserve karta hai. Public donor IDs, names, food descriptions aur timing se additional linkage possible hai.
4. **Adaptive epsilon aur annulus claim unsupported hain.** Secret-dependent sampling, true-location-dependent epsilon, disclosed radius aur radial clipping ko standard planar Laplace theorem se justify nahi kiya ja sakta. Claimed annular guarantee remove ki gayi hai. Source-independent projection and source-centred radial clipping are different transformations.
5. **Candidate-register incompleteness ka direction galat tha.** Simple missing candidates usually reduce a raw count; effect on identification risk depends on who is missing and whether the actual source is included. A general claim that missing venues always inflate k is unsupported.
6. **RLS impossibility result withdraw karo.** PostgreSQL policies do not expose a trigger-style OLD/NEW pair, but policy expressions can use functions and subqueries. Column privileges and restricted write interfaces also matter. Trigger choice ko reasonable engineering design bolo, universal theorem nahi.
7. **Tamper evidence established nahi hai.** Ordinary append restrictions against application roles do not prove cryptographic tamper evidence or protection from database administrators. No legal conclusion follows merely from maintaining an audit table.
8. **Legal language narrow karo.** The reviewed 2019 FSSAI regulation supports record and labelling requirements. Claims such as an audit log being the only legal defence, or an automatic liability shield being absent in every relevant circumstance, are outside this study. The revised paper claims neither certification nor legal compliance.
9. **Nine-state description stale hai.** Current migrations add `rejected`, producing ten enum states. README/HANDOFF and DB setup guide lag behind later migrations.
10. **Anonymous access assumption outdated hai.** Migration 0012 revokes anonymous access to the masked board; 0013 supplies per-ID trace functions. Simulations concern an observer who can see a coarse discovery output, not a demonstrated anonymous deployment endpoint.
11. **View masking is not a whole-database security proof.** Base-table SELECT policies, grants, register views, public profile data and trace fields must be audited together. `0014_surplus_register.sql` projects exact donor addresses to authenticated callers subject to underlying RLS; `donations_select` includes available rows. This is a source-level concern, not a live exploit claim. No deployment grant audit was performed.
12. **Citation and venue claims repair karo.** Several references had CITE-CHECK markers, and the existing appendix made unsupported general statements about publishers. The revised bibliography uses identifiable primary sources; venue advice below is conditional and avoids acceptance guarantees or unverified indexing claims.

## Evidence actually produced now

- `experiments/disclosure_benchmark.py`: network-free synthetic experiment.
- `results/seed_metrics.csv`: one row per seed and configuration.
- `results/summary.csv` and `summary.json`: results and bootstrap intervals.
- `results/metadata.json`: software versions, seeds, script SHA-256 and self-check results.
- 126 configurations, 20 seeds per configuration, 200 target trials per seed. Shared first releases and paired trials mean these are **not 504000 independent observations**.
- Controlled scenarios are 4 km by 4 km, with 25, 100 or 400 candidate venues and uniform or clustered placement. Grid phase varies by network seed.
- Existing live Supabase tests were not rerun and are not presented as new evaluation evidence.

## Journal direction

**Primary practical target after strengthening: SN Computer Science.** Its official scope includes security/privacy, modelling/simulation, software engineering and database systems. The fit judgement is ours, not an editorial endorsement. A focused empirical computer-science paper is more defensible here than a broad claim combining a new privacy theorem, legal analysis and a social-impact pilot.

Official scope: https://link.springer.com/journal/42979/aims-and-scope

Official author instructions: https://link.springer.com/journal/42979/submission-guidelines

**Stretch target: International Journal of Information Security.** Its scope covers security theory, applications and implementation. For this target, add independently reproducible adversarial deployment tests, realistic candidate datasets and stronger comparison with recent location-privacy techniques. The present controlled benchmark alone is not a convincing claim of a new security advance.

Official scope: https://link.springer.com/journal/10207/aims-and-scope

**PoPETs is a research-strength benchmark, not the immediate submission recommendation.** Recent work such as LR-Geo (2025) includes formal analysis and real-data evaluation. The revised draft cites this work but does not claim to outperform it. Adding more prose cannot replace that evidence.

LR-Geo: https://doi.org/10.56553/popets-2025-0046

No journal was contacted, no manuscript was submitted and no fee was paid. Current indexing, APCs, waivers and institutional eligibility should be verified on the selected journal's official pages immediately before submission; no quartile or price is asserted here.

## What still changes the publication prospects materially

1. **Real spatial data replication:** add openly licensed venue snapshots from multiple contrasting areas, record extraction date, query, licence and completeness limits. Do not relabel the synthetic square as Delhi or Mumbai. Repeat with shifted grids, unequal donation frequencies and missing candidates.
2. **Stronger baselines:** compare against an implemented candidate-aware or elastic-metric mechanism and ideally a recent method, using an agreed common utility objective. Current baselines answer practical component questions, not a state-of-the-art superiority claim.
3. **Application exposure validation:** on an isolated test database, test direct table/view/RPC paths and metadata linkage as anon, unrelated donor, NGO and assigned volunteer. Record grants and exact migration versions. Fix defects before claiming an enforced privacy boundary.
4. **Operational evaluation:** obtain consented NGO feedback or a shadow-mode pilot, only if operational benefit is to be claimed. Report actual task completion or decision errors; do not convert Euclidean regret into minutes, meals or money without data.
5. **Author review:** authors and guide must review equations, code and results; confirm author order, affiliations, funding, conflicts and contributions. This work used AI for more than language editing, so an accurate disclosure is required under the selected journal policy.

Steps 1 and 2 are the most useful upgrades for a stronger empirical manuscript. Steps 3 and 4 are necessary before claiming secure deployment or real-world impact respectively. The manuscript is intentionally usable as a complete limited-scope draft without pretending these upgrades have already happened.

## AI use and authorship

The user reports using an AI assistant to build the original project. This revision also used an AI assistant for literature discovery, research framing, experiment implementation, analysis and drafting. Do not describe this as copy editing only. SN Computer Science's current author instructions distinguish generative content creation from copy editing and require human accountability. Exact tools, author responsibilities and the final disclosure must be confirmed by the authors.

Suggested disclosure for author review: "Generative AI tools assisted with software development, literature discovery, experimental implementation and manuscript preparation. The authors reviewed and verified the cited sources, methods, results and final manuscript and accept responsibility for the work." The second sentence must be used only after that human review actually occurs.
