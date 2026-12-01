# Evaluating Repeated Location Disclosure and Pickup Discovery in Food Rescue Platforms

Research manuscript for author and supervisor review | 13 October 2026

Author names and affiliations will be added after confirmation.

## Abstract

**Purpose:** Food rescue platforms need approximate pickup locations during discovery and exact addresses after assignment. This study examines whether coordinate displacement adequately describes the privacy and discovery consequences of that separation for repeatedly advertised, fixed donor venues.

**Methods:** We combine a source-level case study of Food4All with a reproducible synthetic benchmark. A Bayesian attacker identifies venues from grid-rounded coordinates, independent planar Laplace releases or a memoized Laplace release. The benchmark covers 126 configurations, two spatial layouts, three venue counts and 20 network seeds per configuration. Privacy is evaluated through identification success; discovery utility is evaluated through nearest-five overlap and selection regret. Uncertainty is estimated by resampling network seeds.

**Results:** For 100 uniformly distributed venues in 16 square kilometres, 1 km grid rounding produces 21.72% identification success and 54.66% nearest-five overlap. Laplace noise with a 250 m calibration radius produces 35.17% identification success after one release and 79.83% after ten linked releases, while the first-release discovery utility is unchanged. Memoization preserves the one-release coordinate posterior under the stated model but retains linkability. Candidate density substantially changes identification at similar displacement.

**Conclusion:** Location disclosure should be evaluated against an explicit candidate model and release history, alongside discovery utility. The findings support a bounded evaluation procedure rather than a universally superior masking mechanism. They concern synthetic spatial discovery, not observed food recovery, routing performance or a certified private deployment.

**Keywords:** food rescue; location privacy; repeated disclosure; Bayesian inference; spatial discovery; reproducibility

## 1 Introduction

Surplus food coordination requires information to move between donors, recipient organisations and volunteers. A prospective participant needs to judge whether a pickup is feasible, while an assigned participant needs an actionable address. Repeated publication introduces a different concern: an observer can associate successive donations with a fixed venue and infer a pattern of surplus availability. The question is not only how far a displayed point lies from its source, but what a knowledgeable observer can infer from the entire disclosure channel.

Research on digital food platforms establishes the importance of coordination among multiple actors. Ciulli and colleagues describe food recovery platforms as circularity brokers whose roles extend beyond connecting supply and demand [1]. Work with 412 Food Rescue shows that allocation decisions also involve stakeholder perceptions of fairness, motivation and local context [2]. These findings motivate treating geographical proximity as one component of discovery rather than as a sufficient definition of a good allocation.

Food4All is a student-built web application in which a donor creates a food listing, an NGO claims it and a volunteer transports it. Its source includes coarse coordinate presentation and role-dependent exact-address disclosure. An earlier project experiment compared coordinate rounding with planar Laplace noise using displacement distributions. That comparison motivates this study but does not supply its results: low displacement is not equivalent to successful venue identification, and a single-release distribution does not reveal the effect of repeated observations.

We ask three research questions. RQ1: how do candidate density and spatial layout affect venue identification under common coarse-location mechanisms? RQ2: how does linked repetition change identification for fresh and memoized releases? RQ3: what spatial discovery utility accompanies these outcomes, and how should these component-level results inform the interpretation of the application?

The contribution is an application-motivated evaluation protocol, an executable controlled benchmark and a bounded interpretation of its results. The protocol combines a finite-candidate attack model, linked releases and pickup-discovery metrics under paired experimental conditions. The study does not introduce planar Laplace noise, memoization, a new privacy definition or a new database enforcement primitive. It also does not claim that the tested mechanisms exhaust the literature. This scope permits the measured effects to be reproduced without presenting a familiar mechanism as a new invention.

## 2 Related work

Food donation research spans platform organisation, allocation and operational modelling. The brokerage account in [1] and the human-centred allocation study in [2] both establish that successful coordination involves more than posting surplus quantities. More recently, Nurgazina and colleagues used evidence from two Austrian non-profit organisations to support a system-dynamics study of technology-assisted food donation [3]. Their empirically informed operational model differs from our deliberately synthetic spatial component experiment. We neither estimate rescued food nor infer operational benefits from our distance metrics.

Andrés and colleagues introduced geo-indistinguishability and the planar Laplace mechanism [4]. The guarantee bounds changes in output probabilities between nearby possible inputs; it does not require that every released point be far from the true one. Shokri and colleagues explicitly place adversary knowledge and service-quality constraints in the design of location protection [5]. Their framework motivates evaluating an inference attack rather than using displacement alone as privacy evidence.

Spatial context and modern baselines matter. Chatzikokolakis and colleagues construct elastic distinguishability metrics to account for location semantics and density [6]. Qiu and colleagues propose Locally Relevant Geo-obfuscation, combining optimisation, formal analysis and real-data evaluation [7]. These studies prevent us from claiming that density-aware privacy or the privacy-utility trade-off is new. We use simple, inspectable baselines to isolate repetition and candidate geometry. Comparison against those more advanced methods is a limitation, not an implicit superiority claim.

The distinguishing setting in this study is a fixed donor venue with repeated linked offers and a separate post-assignment address channel. The empirical question is how simple disclosure choices behave in that setting. The food rescue context defines the decision being approximated; it does not make the underlying privacy mathematics novel.

## 3 Food4All as the motivating case

### 3.1 Implementation and disclosure channels

The reviewed source contains a Next.js application using Supabase authentication and PostgreSQL. Tables represent profiles, NGOs, volunteers, donations, donation events and deliveries. Later migrations extend the original lifecycle with rejection, producing ten states. A transition function applies role and freshness checks, obtains a row lock and records events. These are implementation observations, not evidence that every reachable deployment path enforces the intended invariants.

The original discovery view conditionally returns exact pickup coordinates to authorised participants and rounded coordinates otherwise. Migration 0012 removes the anonymous grant on that view. Migration 0013 adds per-identifier trace functions, and migration 0014 assembles a surplus-food register. Consequently, the current source should not be described as an unrestricted anonymous map with a fully evaluated privacy guarantee.

The relevant distinction is between discovery, fulfilment and provenance. Discovery supports an approximate proximity decision. Fulfilment intentionally reveals an actionable address to assigned actors. Provenance supplies information about a specific donation. A public trace may include a donor organisation name, while a stable donor identifier can link records even if coordinates change. The benchmark below isolates the discovery coordinates after explicit identity fields have been excluded. Its results therefore describe a component and possible design alternatives, not the privacy of every existing Food4All response.

### 3.2 Boundaries of the source inspection

The inspection identifies conditions that must be tested before deployment claims are made. The base donations SELECT policy includes available rows. The later register view projects exact donor addresses and is granted to authenticated callers, with access governed by the underlying policies. A masked view alone cannot establish that other relations or functions are inaccessible. PostgreSQL distinguishes row filtering, column privileges and view execution context [8-10]. No live role-grant audit or adversarial database test was performed in this revision, so these observations are reported as source-level exposure concerns rather than demonstrated attacks against a running service.

Similarly, restricting application writes to an event table does not establish tamper evidence against an administrator. The revised study makes no cryptographic integrity claim for the audit trail. The reviewed 2019 Indian surplus-food regulation specifies labelling and record-keeping requirements [11]; the presence of corresponding fields supports traceability design, not automatic legal compliance or protection from liability. Those questions are outside the evaluation.

This separation is useful for interpreting privacy experiments: a mathematically sound mechanism may be irrelevant if another response identifies the donor directly. Interface and access-path review therefore precede, rather than follow from, mechanism selection.

## 4 Threat model and analytical expectations

### 4.1 Observer knowledge

Let X = {x1, ..., xN} be a known finite set of candidate venues in a planar region. A target index I is sampled uniformly from this set, and the target remains fixed during an observation sequence. The observer knows all candidate coordinates, the release mechanism and its public parameters. For repeated observations, the observer is assumed able to link the target's releases. The experiment does not test whether linking can be achieved from coordinates alone.

The observer receives coordinates but no donor name, exact address, food description, timestamp pattern or profile lookup. It does not control the database and has not obtained an address through a legitimate claim. These exclusions deliberately isolate the coordinate channel. They make the experiment unsuitable as an estimate of total application leakage. In a deployed system, additional information may increase identification, while an incomplete or inaccurate venue register may change the attack in either direction.

### 4.2 Mechanisms

Grid rounding maps each coordinate to the nearest lattice point with cell width g and publicly known origin o. For coordinate dimension j, the map is z_j = o_j + g floor((x_j - o_j)/g + 1/2). The observer retains candidates mapping to the observed cell. Under the uniform prior, the posterior is uniform over those candidates. Ties in identification are scored by the expected success of choosing uniformly among maximisers.

For fresh planar Laplace, each release is z = x + R(cos theta, sin theta), where theta is uniform on [0, 2 pi) and R follows Gamma(shape 2, scale 1/epsilon). The calibration radius r sets epsilon = ln(4)/r in inverse metres. Radius r is neither a maximum displacement nor a confidence radius. The conditional density is proportional to exp(-epsilon ||z - x||), with a common normalising factor. Noise is sampled on the plane without clipping or coordinate-dependent rescaling.

Memoized Laplace uses exactly the same first release, then repeats that coordinate for the same fixed target. The observer knows this dependence and does not treat the copies as independent measurements. Reusing a point prevents additional independent coordinate samples in this model, but the stable coordinate remains linkable. Rotation, venue movement, timing and other metadata would require a different model.

Exact location is an analytical reference: unique continuous candidate coordinates imply perfect identification and an unchanged nearest-neighbour ranking. It is not included among the 126 nontrivial evaluated configurations.

### 4.3 Inference and sanity checks

For k independent Laplace releases, the uniform-prior posterior is proportional to exp(-epsilon times the sum, over t from 1 to k, of ||z_t - x_i||). The implementation normalises these likelihoods after subtracting their largest log value. The attacker selects a maximum-posterior candidate. Under the stated prior and zero-one identification loss, this is a Bayes-optimal decision for the coordinate observations; it is not a universal optimal attack for other losses or information sources.

For memoization, the joint observation contains one random coordinate and deterministic copies. The posterior therefore equals the one-release posterior. For a grid with C nonempty cells and uniformly selected candidates, expected identification success over all candidates is C/N: a cell with n_c candidates contributes (n_c/N)(1/n_c). This identity explains why cell occupancy, rather than displacement alone, determines grid identification in this model.

The radial distribution also provides an independent check. Its mean is 2/epsilon and P(R < a) = 1 - exp(-epsilon a)(1 + epsilon a). These expressions predict displacement and near-source frequency, not a universal identification rate. Across a deterministic grid boundary, one cell can have probability one for one input and zero for another, so grid rounding does not satisfy finite-epsilon geo-indistinguishability over the continuous plane. This is compatible with ambiguity among multiple candidates in a particular cell; the two statements concern different privacy criteria.

## 5 Experimental method

### 5.1 Controlled spatial scenarios

Each scenario occupies a 4000 m by 4000 m square. Venue counts are 25, 100 and 400, giving average densities of 1.5625, 6.25 and 25 venues per square kilometre. Uniform layouts sample candidate coordinates independently over the square. Clustered layouts use four equally weighted isotropic Gaussian components centred at (1000,1000), (1000,3000), (3000,1000) and (3000,3000), with a 250 m standard deviation. Coordinates outside the square are resampled. These are experimental geometries, not representations of named cities or observed donor populations.

Each layout-count combination uses 20 independent network seeds, 20261013 through 20261032. A network seed generates 200 target selections with replacement and 200 uniformly sampled discovery-query locations. The latter represent possible participant positions rather than measured volunteer locations. A grid origin is sampled uniformly from [0,1000) in each dimension for each network; the same origin is used for all three grid widths. This varies alignment between venue clusters and the grid instead of always placing clusters at lattice centres.

Grid widths are 250, 500 and 1000 m. Laplace calibration radii are 100, 250 and 500 m. Fresh and memoized releases are evaluated at sequence lengths 1, 5 and 10. The complete design contains 2 layouts times 3 counts times (3 grid settings + 3 radii times 2 release modes times 3 sequence lengths), or 126 configurations. Each configuration aggregates 4000 target trials across 20 seeds. Grid repetition is omitted because the coordinates are unchanged.

### 5.2 Pairing and utility evaluation

Within a network, mechanisms share the candidate set, target indices and query locations. Fresh and memoized Laplace share the exact same first noisy board at a given radius. Further fresh releases supply additional observations of the target; memoization supplies copies of its first coordinate. The first-release board contains one perturbed location per candidate and is used for both discovery metrics. Thus a k-release attack can improve while the evaluated first-release discovery utility stays fixed. We do not present this design choice as a measurement that all possible temporal utility measures remain unchanged.

The board assumes one currently discoverable offer per candidate. Food type, time windows, capacity, fairness and road travel are held outside the model. Euclidean distance orders offers from a query location. Equal displayed distances, which are common after rounding, are resolved using random priorities independent of true distance and shared across mechanisms. This avoids giving the rounded board access to an unrealistically favourable tie-breaking rule.

### 5.3 Metrics and uncertainty

Identification success is the mean probability of a correct maximum-posterior choice under uniform tie-breaking. We additionally retain posterior maximum and Shannon entropy in the machine-readable results. Mean displacement and the fraction of releases within 50 m describe geometry only.

Nearest-five overlap is the size of the intersection between the five nearest true venues and the five nearest displayed venues, divided by five. Selection regret is the true Euclidean distance to the displayed nearest venue minus the distance to the truly nearest venue. It is nonnegative and expressed in metres. It is not the distance to a displayed false pin, a road detour or an estimate of delivery time; an assigned participant could receive the correct address before travelling.

Each metric is averaged within a network seed, then across the 20 seeds. The 95% percentile intervals use 5000 bootstrap resamples of seed means with bootstrap seed 431. A seed is the resampling unit because trials sharing a venue layout are dependent. Mechanism comparisons share trials and are also dependent. The 504000 configuration-trial evaluations must not be interpreted as that many independent participants or networks. Intervals are descriptive, not multiplicity-adjusted hypothesis tests.

### 5.4 Reproducibility and implementation checks

The artifact contains a network-free Python/NumPy script, seed-level CSV, aggregate CSV/JSON and a metadata record with versions and a source hash. The run used Python 3.12.14 and NumPy 2.3.5. Automated checks compare sampled radial moments and near-source frequency with the analytical distribution, verify memoization invariance and first-release pairing, test a hand-computed grid collision, and require perfect overlap and zero regret for an exact board. These checks validate selected numerical and logical properties; they are not a proof that the full simulator is error-free.

No live Food4All database, personal records or human participant data were used. Historical project test counts are not reused as new results. All tables and figures below are derived from this revision's generated outputs.

## 6 Results

### 6.1 Candidate geometry changes identification

Table 1 reports the 1 km grid baseline. Mean displacement stays near 375 m in most conditions, while identification success changes substantially. Under uniform placement, success declines from 55.90% with 25 venues to 5.91% with 400. Under clustering it declines from 35.98% to 3.89%. These are changes in candidate ambiguity at a fixed spatial resolution, not an improvement in the grid's formal likelihood-ratio guarantee.

Table 1. Grid width 1000 m. Identification is percentage with 95% seed-bootstrap interval; overlap is percentage. Distances are metres.

| Layout | N | Identification % (95% CI) | Displacement m | Overlap % | Regret m |
| --- | --- | --- | --- | --- | --- |
| Uniform | 25 | 55.90 (53.00-58.83) | 365.2 | 79.89 | 155.6 |
| Uniform | 100 | 21.72 (20.76-22.64) | 380.0 | 54.66 | 280.8 |
| Uniform | 400 | 5.91 (5.63-6.20) | 377.0 | 21.73 | 377.3 |
| Clustered | 25 | 35.98 (31.47-40.88) | 374.5 | 75.72 | 163.5 |
| Clustered | 100 | 12.97 (12.07-13.85) | 385.8 | 40.57 | 237.6 |
| Clustered | 400 | 3.89 (3.66-4.10) | 376.4 | 23.08 | 287.6 |

The discovery consequences are also substantial. Uniform 400-venue layouts retain only 21.73% of the true nearest-five set under this grid. Many candidates share displayed positions, so discovery depends on otherwise uninformative ties. In the clustered 400-venue condition, identification is low but selection regret remains 287.6 m. These examples show why a low identification rate alone is not enough to select a disclosure rule.

### 6.2 Linked repetition improves the fresh-noise attack

Table 2 compares one and ten Laplace releases at r = 250 m. For the uniform 100-venue setting, success rises from 35.17% to 79.83%; the corresponding 95% intervals are 33.85-36.55% and 78.42-81.17%. The result does not depend on a change in the marginal noise distribution. Additional linked observations sharpen the likelihood over the same fixed candidate set.

Table 2. Laplace radius r = 250 m. Identification percentage with 95% seed-bootstrap intervals. Memoization at ten releases equals its paired one-release result.

| Layout | N | Fresh 1 release | Fresh 10 releases | Memoized 10 |
| --- | --- | --- | --- | --- |
| Uniform | 25 | 63.78 (62.50-65.08) | 94.78 (93.15-96.28) | 63.78 (62.50-65.08) |
| Uniform | 100 | 35.17 (33.85-36.55) | 79.83 (78.42-81.17) | 35.17 (33.85-36.55) |
| Uniform | 400 | 14.20 (13.38-15.20) | 51.55 (50.35-52.73) | 14.20 (13.38-15.20) |
| Clustered | 25 | 44.68 (42.68-46.80) | 78.75 (76.25-81.25) | 44.68 (42.68-46.80) |
| Clustered | 100 | 18.90 (17.38-20.50) | 49.75 (48.00-51.50) | 18.90 (17.38-20.50) |
| Clustered | 400 | 6.20 (5.40-7.05) | 22.55 (21.35-23.77) | 6.20 (5.40-7.05) |

![Repeated disclosure experiment](figures/repeated_disclosure.png)

Figure 1. Repeated-coordinate attack at r = 250 m. Bars show 95% seed-bootstrap intervals; memoized lines reuse the one-release coordinate likelihood.

Memoized releases have the exact same metrics at sequence lengths 1, 5 and 10, as enforced by the simulator checks. This is the intended dependence structure, not evidence that memoization provides anonymity in a real platform. A stable point can still identify a sparse candidate and connect multiple offers. Conversely, the fresh-release experiment assumes linkage is already available; it cannot establish that fresh noise solves linkability when explicit identifiers remain visible.

### 6.3 Similar displacement does not imply equivalent outcomes

For 100 uniformly placed venues, a 1 km grid and r = 250 m Laplace noise produce mean displacements of 380.0 m and 356.9 m. Despite the similar scale, grid identification is 21.72%, whereas one-release Laplace identification is 35.17%. Nearest-five overlap is 54.66% and 60.90%, respectively, and regret is 280.8 m and 194.4 m. Grid ambiguity is greater here, while the noisy point preserves more of this particular discovery ranking. Neither mechanism dominates both objectives.

Table 3. Uniform layout, 100 venues, one release. Scale denotes grid width g or Laplace calibration radius r; these parameters have different meanings. Identification percentage includes 95% seed-bootstrap interval.

| Mechanism | Scale m | Identification % (95% CI) | Displacement m | Overlap % | Regret m |
| --- | --- | --- | --- | --- | --- |
| Grid | 250 | 83.95 (82.15-85.73) | 95.6 | 87.50 | 21.0 |
| Grid | 500 | 53.29 (51.72-54.89) | 195.6 | 75.67 | 87.4 |
| Grid | 1000 | 21.72 (20.76-22.64) | 380.0 | 54.66 | 280.8 |
| Laplace | 100 | 68.95 (67.10-70.82) | 144.0 | 81.68 | 47.4 |
| Laplace | 250 | 35.17 (33.85-36.55) | 356.9 | 60.90 | 194.4 |
| Laplace | 500 | 15.80 (14.45-17.05) | 727.2 | 39.21 | 456.5 |

![Privacy and discovery trade-off](figures/privacy_discovery.png)

Figure 2. Identification versus first-release nearest-five overlap. Labels denote grid width or noise calibration radius in metres. Connecting sampled points is a visual aid, not an estimated continuous frontier.

These are approximate, not exactly distortion-matched comparisons. The full artifact exposes all grid widths and noise radii so the claim can be checked across the sampled operating points. It would be inappropriate to call one setting universally optimal or to infer superiority over candidate-aware methods that were not implemented. At r = 250 m the theoretical mean Laplace displacement is 360.67 m; a separate 200000-sample sanity check gives 360.33 m. The same check gives a within-50 m rate of 3.178%, compared with the analytical 3.202%. This agreement supports the sampler while leaving identification dependent on the candidate geometry.

## 7 Implications for disclosure design

The results support evaluating a release policy through four explicit decisions: which records are visible, which fields identify their source, how coordinates are transformed and how observations accumulate. An approximate-coordinate component cannot compensate for an exposed organisation name or an alternative endpoint returning the exact address. In Food4All, board, register and trace responses therefore require separate contracts and tests.

Repeated fixed-venue publication should be an explicit configuration variable. Fresh noise needs release-history analysis; memoization needs acknowledgement of persistent linkage and a defined rotation policy. A claim that repeated memoized coordinates add no information must be restricted to the unchanged coordinate observation and the stated observer model. It does not cover changed metadata, correlated neighbouring sources, movement or a later exact-address disclosure that retrospectively identifies the history.

Discovery utility should match the intended interaction. If participants choose from a shortlist, overlap and true-distance regret are useful initial diagnostics. If they instead filter within a radius, optimise multi-stop routes or decide under freshness constraints, different metrics are required. Sending a participant to the perturbed pin is unnecessary when a trusted fulfilment channel can disclose the real pickup address after assignment, but that architectural choice does not by itself establish that assignment is authorised or abuse-resistant.

A practical engineering review should test discovery response schemas for explicit and indirect identifiers, check every table/view/function reachable by each role, and measure privacy and utility against an agreed candidate model. Those are recommended checks arising from the case study. We have not implemented or validated a complete replacement disclosure service in the application during this work.

## 8 Limitations and threats to validity

The strongest external-validity limitation is synthetic geography. Uniform and Gaussian-cluster layouts do not reproduce road barriers, mixed land use, venue size or actual donation participation. Repeated network seeds quantify variation within those generators, not representativeness of any city. Real venue snapshots and sensitivity to incomplete candidate registers are needed before applying the numerical rates operationally.

The uniform prior is a deliberate baseline. Donation frequencies, business hours and contextual clues could concentrate prior probability. The target is guaranteed to be in the observer's complete candidate register. Identification errors under an incomplete register need a separate open-world evaluation, especially when the true target is absent. A candidate-count metric cannot settle those cases by itself.

The adversary knows which observations belong to one target. The experiment therefore isolates inference conditional on linkage and does not measure linkage discovery. It also excludes the full discovery board as auxiliary attack evidence: other simultaneously observed outputs could support assignment-based inference if their correspondence to candidate venues were constrained. The reported attack operates on the selected target's coordinate sequence alone.

The mechanisms are illustrative baselines. No elastic-metric, optimised or recent locally relevant mechanism is benchmarked, and the chosen operating points are not a common constrained-optimisation solution. Standard pure planar Laplace results do not automatically carry over to floating-point implementations, location-dependent epsilon, output-radius disclosure or source-centred clipping. None of those stronger guarantees is claimed here.

Discovery metrics omit roads, supply-demand balance, freshness and human decision-making. An offer's proximity may be less important than recipient suitability or equitable access. No reductions in waste, travel time, emissions or hunger are inferred. The application inspection is source-based, uses one project developed with AI assistance and includes no independent penetration test, formal verification or confirmed production migration history.

Finally, independent seeds are the unit of uncertainty, and 20 seeds give limited precision for tails or rare events. The confidence intervals are descriptive across a prespecified benchmark grid; no significance claim is made from searching for the most favourable configuration. Reproduction by an independent researcher would strengthen confidence beyond the included implementation checks.

## 9 Conclusion

A controlled study of repeated fixed-venue disclosure shows that coordinate displacement, identification success and pickup discovery can tell different stories. With 100 uniformly placed candidate venues, fresh Laplace identification rises from 35.17% for one release to 79.83% for ten linked releases at the same marginal noise scale. Memoization prevents that specific accumulation of independent coordinate evidence while preserving a stable observable. Grid rounding supplies candidate ambiguity in some settings without satisfying the formal guarantee of planar Laplace.

For Food4All, these findings motivate a narrower and more testable privacy specification: evaluate the discovery component against explicit candidate and repetition assumptions, measure its decision cost, and separately validate the paths that intentionally or accidentally reveal identity. The artifact supplies a reproducible starting point for that evaluation. Establishing operational benefit or a secure deployed boundary requires further evidence beyond this controlled benchmark.

## Statements and declarations

**Data and code availability:** The accompanying artifact includes the generator, seed-level results, aggregates, checks and figure/document generation scripts. All benchmark locations are synthetic. No public archive or DOI has yet been assigned; the authors should deposit a versioned artifact before submission.

**Human participants:** This evaluation did not recruit participants or process personal participant records. No institutional ethics approval or exemption is asserted. Any subsequent pilot requires a separate institutional assessment.

**AI assistance:** Generative AI assisted with research framing, source discovery, experimental implementation, analysis and manuscript drafting. The original application was also developed with AI assistance, as reported by its owner. This is more extensive than copy editing. Human authors must review and take responsibility for all claims before submission; completion of that review is not asserted in this draft.

**Author-dependent declarations:** Author order, affiliations, contributions, funding and competing interests require confirmation by the authors. They have not been inferred or fabricated.

## References

[1] Ciulli F, Kolk A, Boe-Lillegraven S. Circularity Brokers: Digital Platform Organizations and Waste Recovery in Food Supply Chains. Journal of Business Ethics. 2020;167:299-331. https://doi.org/10.1007/s10551-019-04160-5

[2] Lee MK, Kim JT, Lizarondo L. A Human-Centered Approach to Algorithmic Services: Considerations for Fair and Motivating Smart Community Service Management that Allocates Donations to Non-Profit Organizations. Proceedings of CHI. 2017. https://doi.org/10.1145/3025453.3025884

[3] Nurgazina J, Ordieres-Mere J, Moser T, Reiner G. Modeling the impact of distributed ledger technologies on food donations: A case study in the Austrian NGO sector. Sustainability Analytics and Modeling. 2026;6:100070. https://doi.org/10.1016/j.samod.2026.100070

[4] Andres ME, Bordenabe NE, Chatzikokolakis K, Palamidessi C. Geo-Indistinguishability: Differential Privacy for Location-Based Systems. Proceedings of ACM CCS. 2013. https://doi.org/10.1145/2508859.2516735

[5] Shokri R, Theodorakopoulos G, Troncoso C, Hubaux JP, Le Boudec JY. Protecting Location Privacy: Optimal Strategy against Localization Attacks. Proceedings of ACM CCS. 2012;617-627. https://doi.org/10.1145/2382196.2382261

[6] Chatzikokolakis K, Palamidessi C, Stronati M. Constructing elastic distinguishability metrics for location privacy. Proceedings on Privacy Enhancing Technologies. 2015;2015(2):156-170. https://doi.org/10.1515/popets-2015-0023

[7] Qiu C, Liu R, Pappachan P, Squicciarini A, Xie X. Time-Efficient Locally Relevant Geo-Location Privacy Protection. Proceedings on Privacy Enhancing Technologies. 2025;2025(2):5-22. https://doi.org/10.56553/popets-2025-0046

[8] PostgreSQL Global Development Group. CREATE POLICY. PostgreSQL documentation. Accessed 13 October 2026. https://www.postgresql.org/docs/current/sql-createpolicy.html

[9] PostgreSQL Global Development Group. CREATE VIEW. PostgreSQL documentation. Accessed 13 October 2026. https://www.postgresql.org/docs/current/sql-createview.html

[10] PostgreSQL Global Development Group. Row Security Policies. PostgreSQL documentation. Accessed 13 October 2026. https://www.postgresql.org/docs/current/ddl-rowsecurity.html

[11] Food Safety and Standards Authority of India. Food Safety and Standards (Recovery and Distribution of Surplus Food) Regulations, 2019. Notification dated 26 July 2019. https://www.fssai.gov.in/upload/uploadfiles/files/Gazette_Notification_Surplus_Food_06_08_2019.pdf
