# Rounding Is Not Masking: Location Disclosure, Workflow Integrity, and Statutory Due Diligence in Food-Rescue Platforms

**Draft v0.1 — 4 October 2026**

> **Status of this document.** This is a working draft for submission, not a finished
> paper. Every factual claim carries a citation that was fetched and read, not recalled.
> Claims that are still unevaluated are marked **[TODO-EVAL]** rather than asserted, and
> the evaluation section states plainly what data exists today and what must still be
> produced before this is submittable as a full paper. Nothing in this draft should be
> submitted anywhere until those markers are cleared.

---

## Abstract

Digital platforms that move surplus food from businesses to charitable recipients must publish
enough location information for a volunteer to find a pickup, while withholding enough to avoid
exposing which specific businesses have surplus, how often, and at what hour. In deployed systems
this trade-off is almost always resolved by truncating or rounding coordinates before display. We
show that this practice provides no worst-case privacy guarantee at all: rounding to two decimal
degrees is a deterministic many-to-one map whose displacement ranges from a maximum of
approximately 0.75 km down to **exactly zero** for any venue that happens to sit near a grid
intersection, and whose output is invertible to a fixed cell that does not shrink with repeated
observation but also never grows. Rounding is therefore better described as microspatial
aggregation than as masking.

We make three contributions. First, we give an explicit threat model for location disclosure in
donation-based food rescue, a setting the geomasking literature does not cover: the entity whose
location is disclosed is a commercial venue rather than a patient, the disclosure is continuous
rather than a one-time cartographic release, and the most capable adversary is a *credentialed
insider* — a verified recipient organisation — rather than an outside observer. Second, we specify
a replacement built on the planar Laplace mechanism of geo-indistinguishability, with a
privacy parameter adapted to local population density as the geomasking literature requires, and
we state the exact sampling procedure. Third, and we believe most novel, we treat the Indian
Food Safety and Standards Act, 2006 as a source of *system* requirements rather than of paperwork,
and show that because India has no donor liability shield, the statute's due-diligence defence is
only available to an operator who can produce a tamper-evident provenance record — making the
audit log a legal instrument rather than an engineering nicety.

We report the design and implementation of a platform built against these requirements, in which
a nine-state donation workflow is enforced inside PostgreSQL. We document, with primary sources,
why a row-level security policy cannot express the workflow's constraints at all, and we correct
a widely-held assumption about the order in which triggers and policies are evaluated — an
ordering that determines whether a policy inspects client input or trigger output.

**Keywords:** food rescue, geo-indistinguishability, location privacy, row-level security,
regulatory compliance, ICT for development

---

## 1. Introduction

A food-rescue platform is a matching system with an unusual information asymmetry. A restaurant
with 40 unsold meals must be findable by a volunteer within the next two hours, or the food is
waste. But "this restaurant has unsold food at 22:40, four nights a week" is commercially
sensitive, and the aggregate of such records across a city is a dataset nobody intended to create:
a longitudinal map of which businesses over-produce, by how much, and when.

Published platforms resolve this by showing an approximate location until a pickup is accepted,
and the exact address only afterwards. The approximation is nearly always arithmetic — coordinates
truncated or rounded to a fixed number of decimal places. The implementation we examined is
typical:

```sql
case when can_see_exact(d) then d.pickup_lat else round(d.pickup_lat, 2) end as pickup_lat
```

This paper argues that this line, and the many like it in other systems, is doing something
different from what its authors believe. Rounding is not a privacy mechanism in the sense the
word is used in the privacy literature: it offers no guarantee, no tunable parameter with a
meaning, and no lower bound on how far the published point is from the true one. It is a
*coarsening* — and coarsening to a fixed grid is, in the vocabulary of the health-geography
literature that studies exactly this problem, "microspatial aggregation" rather than masking.

### 1.1 Why the existing literature does not answer the question

Two bodies of work bear on this and neither fits. The **geomasking** literature, developed to
publish maps of patient addresses without identifying patients, has the right mathematics and the
wrong setting: it assumes a one-time cartographic release of a static point set, an adversary
outside the institution, and a population of private individuals. The **geo-indistinguishability**
literature has the right guarantee — a formal, composable, ε-parameterised bound — but was
developed for location-based services where a user protects their own position from a service
provider, not for a platform that must disclose a third party's position to a stranger in order
to function.

Donation food rescue differs on every axis that matters. The disclosed entity is a business, not a
patient, so the harm is competitive and reputational rather than medical. Disclosure is
*continuous* — the same venue appears again and again, so a mechanism must be analysed under
repetition. And the strongest adversary holds valid credentials: any verified recipient
organisation can see exact addresses for donations it has claimed, which means the interesting
question is not "can an outsider deanonymise the map" but "what can a credentialed insider
accumulate, and is that acceptable?"

### 1.2 Why regulation is a system requirement here, not a footnote

Platforms of this kind in the United States operate against the Bill Emerson Good Samaritan Food
Donation Act, which limits donor liability. Indian law contains no equivalent. The Food Safety and
Standards Act, 2006 defines a food business as one carried on "whether for profit or not", makes
"distributes" an offence verb in its penalty provisions, and treats not knowing the source of food
as itself a ground of liability. The only defence available to a well-behaved operator is the
statutory due-diligence defence — and that defence places the burden on the accused.

This has a direct architectural consequence. A due-diligence defence is an evidentiary claim: it
requires the operator to demonstrate, after the fact, who handled which food when. A system that
cannot reconstruct that chain has no defence available to it, regardless of how carefully it
behaved. The audit log is therefore not an operational convenience; it is the artefact on which
the only available legal defence rests. We know of no prior work that derives platform data-model
requirements from this statute.

### 1.3 Contributions

1. **A threat model** for location disclosure in donation-based food rescue (§3), distinguishing
   the unauthenticated browser, the credentialed recipient, and the compromised operator, and
   stating for each what the mechanism can and cannot promise.
2. **An analysis showing coordinate rounding has no worst-case guarantee** (§4), with closed-form
   displacement bounds, a demonstration that the deterministic map is immune to averaging attacks
   but equally immune to improvement, and the observation that a *zero*-displacement outcome is
   not a corner case but a predictable property of grid alignment.
3. **A specified replacement** (§5): planar Laplace noise with a density-adaptive privacy
   parameter, including the exact polar sampling procedure and an honest statement of what the
   mechanism's optimality result does and does not establish.
4. **A documented impossibility result for row-level security** (§6): no RLS policy expression is
   given both the old and the new version of a row, so neither transition constraints nor
   column-level immutability are expressible as policies. We also correct the evaluation order:
   `BEFORE ROW` triggers run *before* the policy check, so policies see trigger output, not client
   input.
5. **A mapping from statute to schema** (§7): FSS Act 2006 elements translated into concrete
   provenance, immutability, and retention requirements.

### 1.4 What this paper does not claim

We do not claim to have built the first such platform, in India or elsewhere; §2 documents prior
and concurrent systems, including an Indian one with a donor-facing application in production
years before this work. We do not claim the adaptive-ε construction of §5 as a new mechanism —
planar Laplace and location-varying ε both predate us — only its instantiation and evaluation in
this setting. We do not offer legal advice; §7 is a reading of statutory text by engineers, and we
say where a practitioner's opinion is required instead of guessing.

---

## 2. Related work and the gap

### 2.1 Deployed platforms

Food-redistribution platforms fall into two models that are often conflated, and the distinction
matters because it changes who bears risk.

**Donation platforms** move food from a business to a charitable recipient at no charge. *No Food
Waste*, founded in Coimbatore in 2014, is the most established Indian example; press coverage from
2015 and 2016 describes a donor-facing mobile application, and a 2017 account reports that
"Started in 2014, it now operates in eight Indian cities." Any claim that an Indian donor-facing
food-rescue application is novel is therefore false, and we do not make it.

In the United States, *412 Food Rescue* (Pittsburgh) operates the same model at city scale and is,
to our knowledge, the only food-rescue organisation with a sustained published research record.
That record is the most important body of prior art for this paper, and it is worth enumerating
because of what it covers and what it does not:

| Work | Venue | DOI | Subject |
|---|---|---|---|
| Lee, Kim & Lizarondo (2017) | ACM CHI 2017 | `10.1145/3025453.3025884` | Human-centred design of the donation-allocation service |
| Lee et al. (2019), *WeBuildAI* | PACM HCI 3 | `10.1145/3359283` | Participatory construction of the allocation algorithm |
| Rubinstein (2020) | US DOT technical report | — | Dynamic management of food redistribution |
| Raman et al. (2026), *RescueLens* | AAAI 2026 | `10.1609/aaai.v40i47.41444` | LLM triage of volunteer feedback |
| Raman et al. (2026), *RescueLens* | AI Magazine | `10.1002/aaai.70080` | Journal version of the above |

Two co-authors across this cluster — Lizarondo on the 2017 paper, Hudson and Kapoor on the
RescueLens papers — carry 412 Food Rescue affiliations, so this is operator-embedded research
rather than outside observation, which makes its omissions more informative. **Every one of these
works concerns allocation, fairness, or volunteer experience. None treats the platform's
disclosure behaviour, the privacy of the donating venue, or the integrity of the custody record.**
The most sophisticated published food-rescue research programme in existence has not asked the
question this paper asks. **[CITE-CHECK: subtitles and full author lists to be transcribed from
the publisher pages; topic attributions above rest on titles, venues and affiliations, not on
abstracts.]**

**Discounted-resale platforms** are frequently cited as comparable but are not. *Too Good To Go*,
founded in Denmark in 2015, is a private company in which the *consumer pays* — food is "priced at
one-third its original price" and sold as a "surprise bag" whose contents the outlet determines.
As of March 2026 it operated across 22 territories and reported 135 million sold meals for 2024.
Its public description records no food redistribution to charities; the single charitable act
documented is a cash gift. The model is surplus monetisation, not donation, and it carries none of
the recipient-vulnerability or provenance-liability characteristics that define the donation case.

A platform's model determines its regulatory exposure. A paying consumer who falls ill is a
consumer-protection matter with a commercial counterparty; a free recipient at a shelter who falls
ill is a food-safety matter in which the chain of custody is the contested fact. Papers that
generalise across both models tend to inherit the wrong threat model.

### 2.2 Research on food-rescue platforms

The management literature has a precise name for what these systems are. Ciulli, Kolk and
Boe-Lillegraven term them **circularity brokers**: *"Circularity Brokers: Digital Platform
Organizations and Waste Recovery in Food Supply Chains"*, *Journal of Business Ethics* **167**(2),
pp. 299–331, 2019, DOI `10.1007/s10551-019-04160-5`. We cite this work for its framing — the
platform as an intermediary whose value lies in brokering recovery rather than in handling goods —
and note that its concerns are organisational and ethical rather than technical. It does not treat
disclosure, privacy, or data integrity. **[CITE-CHECK: metadata verified against Crossref; the
full text is paywalled and the abstract has not been read. Do not attribute specific findings to
this paper until it has been obtained.]**

Technical work on food rescue concentrates on *allocation*: how to route volunteers, how to match
donations to recipients under time windows, how to balance equity across neighbourhoods. We are
not aware of work that treats the platform's own disclosure behaviour as a design problem with a
privacy objective, nor of work that derives the platform's data model from food-safety statute.

### 2.3 Location privacy

**Geomasking** originates in health geography, where the task is to publish a map of case
locations without identifying patients. Its findings transfer only partly, but they transfer
sharply. Four are directly relevant here:

1. Rounding or truncating coordinates to a fixed grid is **microspatial aggregation**, and is
   treated in that literature as distinct from masking.
2. Displacement must scale **inversely with population density** — a fixed displacement
   over-protects in sparse areas and under-protects in dense ones, which is precisely the wrong
   behaviour for an Indian city where density varies by an order of magnitude within a few
   kilometres.
3. Mechanisms that guarantee a **minimum** displacement — donut masking, bimodal Gaussian — are
   preferred over those that do not, because a mechanism permitting near-zero displacement
   occasionally publishes the true location.
4. Protection is measured by **spatial k-anonymity**, operationalised as the "nth nearest
   neighbour number": how many candidate locations are at least as close to the published point as
   the true one.

The fourth finding is also the hardest to apply in India, because computing it requires a
reasonably complete register of candidate venues, which is not uniformly available.

**Geo-indistinguishability** supplies the formal guarantee that geomasking lacks. Andrés,
Bordenabe, Chatzikokolakis and Palamidessi define a mechanism satisfying ε-geo-indistinguishability
and instantiate it as the **planar Laplace mechanism**, with density

```
D(x) = (ε² / 2π) · e^(−ε · d(x₀, x))
```

over the plane, sampled in polar form by drawing θ uniformly from [0, 2π) and the radius from a
gamma distribution with shape 2 and scale 1/ε, which admits a closed-form inverse-CDF using the
−1 branch of the Lambert W function. The guarantee is composable, which is the property that
matters for repeated disclosure of the same venue — and which rounding simply does not have, in
either direction.

The setting mismatch is worth stating plainly: geo-indistinguishability was designed for a user
protecting their own location *from* a service provider. Here the platform is not the adversary;
it is the party performing the obfuscation on a third party's behalf, and the adversary is a
downstream consumer of the platform's own output. The mathematics carries over; the trust
assumptions do not, and §3 sets out what replaces them.

### 2.4 Database-enforced application logic

The practice of pushing authorisation into PostgreSQL row-level security is well documented by
PostgreSQL itself and by Supabase, including the performance characteristics of policy evaluation.
What is not documented as a *pattern* — and what §6 supplies — is the boundary of what policies
can express, the resulting division of labour between policies, triggers and `SECURITY DEFINER`
functions, and the order in which those components actually run. The ordering in particular is
counter-intuitive enough that we found a working system whose comments described the layering
backwards while nonetheless implementing it correctly.

### 2.5 The gap, stated as a sentence

No existing work gives a threat model for continuous, third-party location disclosure by a
donation platform; no existing work evaluates the rounding practice those platforms actually ship;
and no existing work derives the platform's provenance and immutability requirements from the Food
Safety and Standards Act, 2006. This paper addresses those three gaps, and reports an
implementation built against the result.

---

## 3. Threat model

We state the model explicitly because, as far as we can establish, no published work on food
rescue states one, and the mechanisms shipped by real platforms are only intelligible as answers to
a model their authors never wrote down.

### 3.1 Assets

| ID | Asset | Why it has value to an adversary |
|---|---|---|
| **A1** | Exact street location of a donating venue | Enables physical approach, theft, or targeted solicitation before a legitimate recipient arrives |
| **A2** | The *fact* that a named venue produces surplus | Competitive and reputational: implies over-production, poor forecasting, or (wrongly) poor hygiene |
| **A3** | Temporal pattern of a venue's surplus | The most valuable asset, and the one least protected by per-event mechanisms: "closes with 30 kg spare on Fridays" is actionable commercial intelligence |
| **A4** | Aggregate surplus map of a city | A dataset nobody consented to create; valuable to commercial analytics and to journalists, and capable of embarrassing an entire sector |
| **A5** | Recipient organisation identity and intake volume | Reveals which shelters are under-resourced and whom they serve; recipients are a vulnerable population |
| **A6** | Volunteer identity and movement history | Ordinary personal-safety concern, aggravated because volunteers travel to unfamiliar addresses alone |

Published mechanisms address A1 only. We argue that **A3 is the asset that actually matters**,
because a mechanism can protect each individual disclosure while leaving the sequence of
disclosures fully informative.

### 3.2 Adversaries

We distinguish adversaries by credential, not by intent, because credential is what the system can
reason about.

| ID | Adversary | Credential | Realistic capability |
|---|---|---|---|
| **Θ₀** | Unauthenticated browser | None; sees only public listings | Enumerate all open donations repeatedly over time; no rate limit beyond the API's |
| **Θ₁** | Registered but unverified account | Self-signup | As Θ₀, plus whatever authenticated-but-unverified listings expose |
| **Θ₂** | **Verified recipient organisation** | Passed human verification | Exact address for every donation it claims; can claim donations it does not intend to collect |
| **Θ₃** | Volunteer | Assigned to a pickup | Exact address for assigned pickups; physical presence at the venue |
| **Θ₄** | Platform operator / holder of the privileged database key | Full | Everything, with no in-database mechanism constraining it |
| **Θ₅** | Database superuser or table owner | Full | Everything, bypassing row-level security by design |

### 3.3 The adversary the literature misses

Θ₂ is the hard case and the novel one. Geomasking assumes the adversary is outside the
institution; geo-indistinguishability assumes the adversary is the service provider. Here the most
capable realistic adversary is a party the system has *deliberately trusted* after a human
verification step, and whose legitimate function requires exact addresses.

A verified recipient can claim a donation, read the exact address, and abandon the claim. Repeated
across a city, this converts a per-event disclosure mechanism into a full enumeration: the
obfuscation applied before claiming is irrelevant once claiming is cheap. **No coordinate-level
mechanism — rounding, donut masking, or planar Laplace — defends against Θ₂ at all.** The defence
has to be economic and procedural: claim rate limits, abandonment ratios that degrade standing,
and a record that makes the pattern visible after the fact. Stating this is not a weakness of the
privacy mechanism; it is the boundary of what a privacy mechanism is for, and platforms that ship
rounding and consider the problem solved have mistaken that boundary.

### 3.4 Adversaries we explicitly do not defend against

Θ₄ and Θ₅ are **out of scope for any in-database mechanism**, and we want to be unambiguous about
why rather than quietly omitting them. PostgreSQL's documentation is explicit: superusers, roles
with `BYPASSRLS`, and table owners bypass row security entirely, and operations such as `TRUNCATE`
and `REFERENCES` are never subject to it. Masking implemented as a `security_invoker` view
therefore evaluates to *no masking* for these roles, necessarily and by design.

The consequence is that possession of the privileged service key is equivalent to possession of
every donor address in the system. This is a **key-custody** problem, not a cryptographic or
policy one, and it has two corollaries we adopt as requirements:

- **R1.** The privileged key must never reach a client, a repository, or a log. In our
  implementation it is absent from the environment file entirely.
- **R2.** Security tests must authenticate with the *unprivileged* key. A test suite that asserts
  masking while connected as a bypassing role proves nothing, because the role under test is
  exempt from the mechanism under test. This failure mode is easy to introduce and silent.

### 3.5 Adversary goals, and what each mechanism can address

| Goal | Θ₀/Θ₁ | Θ₂ | Mechanism that helps |
|---|---|---|---|
| **G1** Locate one venue precisely before claim | Yes | Trivial | Coordinate obfuscation |
| **G2** Enumerate all surplus-producing venues in a city | Yes, slowly | Trivial | Rate limiting; claim-abandonment accounting |
| **G3** Build a temporal profile of a named venue | Yes | Yes | **Nothing currently shipped by any platform we examined** |
| **G4** Identify recipient organisations and volumes | Partly | Yes | Access control, not obfuscation |

G3 deserves emphasis. If the published point for a venue is a deterministic function of its true
coordinates, then every disclosure by that venue carries the *same* published point — which is a
stable pseudonymous identifier. An adversary need not resolve the address to build the profile;
the grid cell is sufficient to link observations. Paradoxically, a mechanism with **no** randomness
leaks the linkage that matters most, and this is the strongest argument against rounding. §4
develops it quantitatively.

---

## 4. What coordinate rounding actually does

### 4.1 Method

Rounding's displacement depends only on where the true point falls inside its grid cell. The
0.01° graticule is fixed by the coordinate system and bears no relationship to a city's street
layout, so a venue has no reason to sit anywhere in particular within its cell: uniform sampling
within the city's bounding box is therefore a well-justified model, not a convenience. This is the
one place in this paper where synthetic sampling is not a weakness, because the quantity being
measured is a property of the arithmetic rather than of the venue population.

We sample 120,000 uniform points per city across four Indian cities spanning 11°N to 29°N, compute
the great-circle distance from each point to its rounded image, and repeat for the planar Laplace
mechanism at three privacy radii, with ε fixed by requiring ln 4 indistinguishability within radius
r. Radii are drawn from a gamma distribution with shape 2 and scale 1/ε, which is exactly the
polar form of the planar Laplace density, so no Lambert W evaluation is needed. The harness is
dependency-free and seeded; it is included as `paper/eval/rounding_vs_laplace.py`.

### 4.2 Results

All figures in metres. `<50 m` is the proportion of disclosures displaced by less than 50 m, which
in a dense urban setting means the published point and the true point are the same building or its
immediate neighbour.

**Delhi** (grid cell 1112 m N–S × 976 m E–W):

| mechanism | min | p05 | median | mean | p95 | max | <50 m |
|---|---|---|---|---|---|---|---|
| rounding (2 dp) | **1.0** | 130.8 | 415.1 | 399.5 | 628.5 | 737.9 | **0.72 %** |
| Laplace ε=ln4/200 m | 0.4 | 50.9 | 242.0 | 288.6 | 684.0 | 2097.1 | **4.84 %** |
| Laplace ε=ln4/500 m | 1.7 | 126.6 | 604.2 | 722.2 | 1722.3 | 5449.1 | 0.87 % |
| Laplace ε=ln4/1000 m | 1.2 | 257.4 | 1206.4 | 1441.1 | 3418.0 | 10893.2 | 0.22 % |

**Across all four cities**, rounding gives min 0.6–1.0 m, mean 399.5–422.0 m, max 737.9–778.5 m,
and `<50 m` of 0.64–0.72 %. Full tables for Mumbai, Bengaluru and Coimbatore are in
`paper/eval/results.txt`.

**Linkability**, 1,000 successive disclosures by one venue: rounding produces **1** distinct
published point; planar Laplace at ε=ln4/500 m produces **1,000**.

### 4.3 Four findings, two of which cut against the obvious critique

**F1 — Rounding has no lower bound, and the failure rate is measurable.** The minimum observed
displacement is about one metre, and roughly **one disclosure in 150 is displaced by less than
50 m**. This is not a tail event to be dismissed; on a platform carrying a few thousand donations,
it means tens of venues have been published at effectively their true address. No parameter of the
mechanism can be adjusted to prevent this, because the failure is caused by the venue's position
relative to an arbitrary grid.

**F2 — Determinism is the real defect, and it is invisible in per-event analysis.** Every
disclosure by a given venue yields the identical published point. The grid cell is therefore a
stable pseudonymous identifier, and an adversary pursuing goal G3 — build a temporal profile of a
named venue — does not need to resolve the address at all. Linking observations is sufficient, and
linking is free. A mechanism evaluated one disclosure at a time scores respectably here (mean
400 m) while failing completely at the thing that matters.

**F3 — Latitude dependence is real but, within India, minor.** The east–west cell width varies
from 976 m at Delhi to 1091 m at Coimbatore, and mean displacement from 399.5 m to 422.0 m — a 6 %
spread. We had expected this to be a significant effect and it is not. Analyses that emphasise the
cos φ factor are correct in general and close to irrelevant for a single-country deployment.

**F4 — Our own proposed remedy fails the same test, and this is the paper's most useful negative
result.** Plain planar Laplace at the tightest radius we tested displaces **less than 50 m in
4.84 % of cases — seven times worse than rounding.** The gamma-distributed radius is unbounded
below, so the mechanism that supplies a formal guarantee supplies *no minimum displacement
whatsoever*. At looser radii the near-zero rate falls, but only because the whole distribution
shifts outward, carrying a utility cost: at ε=ln4/500 m the mean displacement is 722 m against
rounding's 400 m, and the maximum exceeds 5 km.

F4 exposes a genuine disagreement between the two literatures §2 surveyed, which to our knowledge
has not been stated. Differential privacy *requires* that the noise distribution place mass
arbitrarily close to the true value; that is what makes the guarantee hold. Geomasking *requires*
a guaranteed minimum displacement, which is why donut and bimodal methods are preferred. **These
requirements are formally incompatible.** A mechanism cannot both satisfy
ε-geo-indistinguishability and guarantee that the published point is at least δ metres from the
true one, because the latter assigns probability zero to an entire neighbourhood of the true
location and the former forbids that.

Recommending "use planar Laplace" without confronting this would be the easy and wrong conclusion,
and it is the conclusion a reviewer would be right to reject. §5 sets out what we propose instead
and what it costs.

---

## 5. Target a k, not a distance

### 5.1 A second tension, which rules out the obvious fix to the first

§4's finding F2 says determinism is the defect, so the obvious repair is to draw fresh noise for
every disclosure. That repair is wrong, and the reason is well known in the location-privacy
literature: if a venue publishes independently-noised points for the same true location *n* times,
the adversary averages them and the effective displacement shrinks as O(1/√n). Fresh randomness
per disclosure converts a linkability problem into an averaging problem, and on a platform where a
busy restaurant posts nightly, *n* reaches the hundreds within a year.

So the design is squeezed from two sides:

| Choice | Defeats | Loses to |
|---|---|---|
| Deterministic (rounding today) | Averaging attack | Linkage: one stable point per venue (F2) |
| Fresh noise per disclosure | Linkage | Averaging attack: displacement decays as 1/√n |
| **Per-venue secret seed** | **Both** | Linkage persists, but the published point is no longer a known function of the true one |

We adopt the third option: the noise for a venue is drawn once, from a per-venue secret held
server-side, and reused for every disclosure by that venue. The published point is then stable —
so there is nothing to average — and is not derivable from the true coordinates by an adversary who
lacks the secret, which is the property rounding lacks entirely. Rotation of the secret is a
deliberate, logged, infrequent operation, not a per-event event.

This leaves linkability in place. The next subsection argues that linkability is the wrong thing to
try to eliminate, and that it is acceptable exactly when a different quantity is controlled.

### 5.2 The metric that reconciles both literatures

Displacement in metres is the wrong objective, and both of §4's tensions dissolve once it is
abandoned. What an adversary actually needs, to turn a published point into a harm, is to narrow
the field to a small number of candidate venues. The geomasking literature already names the right
quantity — **spatial k-anonymity**, operationalised as the number of candidate locations at least
as close to the published point as the true one — and the food-rescue literature has never applied
it.

Stating the objective as *k* rather than as distance has three immediate consequences:

1. **It makes the density requirement automatic.** Achieving k = 50 requires a small displacement
   in a dense market street and a large one in a low-density industrial area. Adapting ε to local
   density is then not a heuristic bolted on for realism; it is what holding *k* constant means.
2. **It explains why the `<50 m` rate matters, and when it does not.** A 20 m displacement is
   harmless where 60 plausible venues lie within 20 m, and disqualifying where the true venue is
   the only restaurant for a kilometre. A distance-based criterion cannot distinguish these; a
   k-based one does not need to.
3. **It makes linkability tolerable.** A stable published point is a pseudonym for a *set* of k
   candidate venues, not for one venue. Harm requires the adversary to collapse that set, which
   needs side information whose cost grows with k.

The price is a data dependency. Computing *k* requires a register of candidate venues, and India
has no authoritative one. OpenStreetMap extracts are a usable proxy for restaurants, bakeries,
caterers and marriage halls in the four cities we study, with the known caveat that OSM
completeness varies by neighbourhood in a way that correlates with affluence — which, uncorrected,
would mean *over-estimating* k in exactly the poorer areas where it is lowest. **[TODO-EVAL:
compute the realised k distribution from OSM extracts for Delhi, Mumbai, Bengaluru and Coimbatore,
and report it against a completeness-corrected baseline. Until this exists, the mechanism below is
specified but not evaluated, and this paper is a design paper rather than a results paper.]**

### 5.3 Mechanism

For a venue at true location *x*, with per-venue secret *s*, local candidate-venue density ρ(*x*)
estimated from the register, and a target anonymity level *k*:

```
# calibration, once per venue, or on register refresh
r_target(x)  =  sqrt(k / (pi * rho(x)))        # radius enclosing ~k candidates
eps(x)       =  ln(4) / r_target(x)            # ln 4 indistinguishability within r_target

# obfuscation, once per venue, deterministic given s
theta  =  PRF(s, "theta")  mapped to [0, 2pi)
r      =  Gamma(shape=2, scale=1/eps(x))  sampled with PRF(s, "r") as the source
r      =  clamp(r, delta_min, r_max)           # see 5.4 for why this is not free
z      =  offset(x, r, theta)

publish  (z, r_target(x))                      # a disc, not a pin
```

Two details of the output format do more work than the arithmetic:

- **We publish a disc, not a point.** The current practice of drawing a map pin at a rounded
  coordinate makes a false claim of precision, and in our experience users read a pin as an
  address. Publishing (centre, radius) states the uncertainty in the interface, which is both
  honest and operationally better: a volunteer deciding whether to accept a pickup needs to know
  the location is approximate before they commit, not after.
- **`r_target` is disclosed; the secret and ρ are not.** Disclosing the radius does not help an
  adversary locate the venue, and withholding it would only mislead the volunteer.

### 5.4 What guarantee survives the clamp, stated honestly

The `clamp` is required by both ends of the utility range — δ_min because §4's F4 showed an
unclamped mechanism publishes near-true locations several percent of the time, and r_max because an
unclamped mechanism occasionally displaces by more than 5 km, which sends a volunteer to the wrong
neighbourhood and wastes the donation.

Clamping breaks pure ε-geo-indistinguishability, and we will not pretend otherwise. The honest
statement of what remains is:

> The mechanism satisfies ε(*x*)-geo-indistinguishability on the annulus δ_min ≤ d ≤ r_max. For
> outputs inside δ_min or beyond r_max of the true location the guarantee does not hold, because
> the clamp assigns those regions probability masses that no ε-geo-indistinguishable mechanism
> assigns.

This is a weaker claim than the literature's headline result, and it is the correct claim for a
system that must remain usable. We regard the honest weaker claim as more valuable than a stronger
claim that the deployed mechanism does not actually satisfy — which is, after all, precisely the
criticism this paper makes of coordinate rounding.

### 5.5 What this does not solve

Nothing in §5 constrains adversary Θ₂, the verified recipient organisation, which obtains exact
addresses legitimately. Coordinate obfuscation is simply the wrong instrument for that adversary,
and §3.3 argued the defences must be economic and procedural. Nor does it constrain Θ₄ or Θ₅, for
the reasons in §3.4. A paper that presented this mechanism as a solution to donor privacy *in
general* would be overclaiming by a wide margin: it addresses one adversary class out of six, and
it is the weakest class.

---

## 6. Workflow integrity inside the database

A donation moves through nine states, and the illegal transitions are the dangerous ones: a
delivered donation must not return to available, a claim must not be transferred silently, and a
recipient must not mark its own organisation as verified. We placed these rules in PostgreSQL
rather than in application code, on the reasoning that a rule enforced in one of three clients is
enforced nowhere. This section reports what we learned about the limits of the available mechanisms.
All quotations are from the PostgreSQL 18 documentation and the Supabase troubleshooting guide,
fetched and read on 4 October 2026.

### 6.1 Row-level security cannot express the rules, and this is structural

`CREATE POLICY` grants a policy two expressions:

> "Existing table rows are checked against the expression specified in `USING`, while new rows that
> would be created via `INSERT` or `UPDATE` are checked against the expression specified in
> `WITH CHECK`."

> "Note that the *check_expression* is evaluated against the proposed new contents of the row, not
> the original contents."

No policy expression is given both versions of the row. Two classes of rule are therefore
inexpressible as policies, not merely awkward:

- **Transition constraints.** "`available` may become `claimed`, but `delivered` may not become
  `available`" names two states of one row.
- **Column-level immutability.** "You may update your profile but not your own `role`" is the same
  comparison in disguise.

PostgreSQL's own worked example solves the second case by restricting *values* rather than comparing
versions — `WITH CHECK (current_user = user_name AND shell IN ('/bin/bash', ...))` — which works
only because the permitted set is a fixed literal list. A state machine's permitted set depends on
the current state, so the technique does not transfer. **A trigger is not a stylistic preference
here; it is the only mechanism PostgreSQL offers that can express the rule.**

We note that this limitation is understood by practitioners — we found it stated correctly in a
migration comment in the system we studied — but we are not aware of it being documented as a design
constraint in the literature on database-enforced authorisation.

### 6.2 A correction: policies see trigger output, not client input

The intuitive layering is "the function is a door, the trigger is a wall, and RLS is the final
backstop." The documented order is the reverse of that last clause:

> "For `INSERT`, `UPDATE`, and `MERGE` statements, `WITH CHECK` expressions are enforced **after**
> `BEFORE` triggers are fired, and before any actual data modifications are made. Thus a
> `BEFORE ROW` trigger may modify the data to be inserted, **affecting the result of the security
> policy check**. `WITH CHECK` expressions are enforced before any other constraints."

So the real sequence is: `BEFORE ROW` trigger → RLS `WITH CHECK` → `CHECK`/FK/unique → write. Four
consequences follow, and the first is the one that matters:

1. **RLS cannot act as a backstop for transition legality.** An illegal transition raises inside
   the trigger, so the statement aborts *before any policy is consulted*. If the trigger has a gap,
   nothing behind it closes the gap. The trigger is the outermost in-database layer, not the
   innermost.
2. **A policy written in the belief that it inspects client input is mistaken**; it inspects
   whatever the trigger produced.
3. **A `BEFORE` trigger is a privilege-relevant component**, because rewriting `NEW` can make a row
   pass a policy it should have failed. Triggers require policy-grade review.
4. **`CHECK` constraints are the genuine last line**, running after RLS. Any invariant expressible
   row-locally belongs there.

### 6.3 Two latent hazards we found by applying the documentation to real code

**H1 — `SECURITY DEFINER` with an under-specified `search_path`.** `CREATE FUNCTION` warns:

> "search_path should be set to exclude any schemas writable by untrusted users… Particularly
> important in this regard is the temporary-table schema, which is searched first by default, and
> is normally writable by anyone. A secure arrangement can be obtained by forcing the temporary
> schema to be searched last. To do this, write `pg_temp` as the last entry in search_path."

The functions we examined declare `SET search_path = public`, which omits `pg_temp` — and omitting
it is precisely the condition the warning describes, because the temporary schema is then still
searched first. The remedy is a one-word change to `SET search_path = public, pg_temp` on every
`SECURITY DEFINER` function. We report this as a hardening step rather than an exploit; we did not
construct a working attack.

**H2 — "unauthenticated means trusted" is an invariant nobody wrote down.** The guard triggers we
examined permit a privileged change when `auth.uid()` is null, on the reasoning that a null
subject means the statement originates from a trusted server-side context rather than from a user.
That reasoning holds today, but it rests on an unstated and unenforced invariant: *no
anonymously-reachable `SECURITY DEFINER` function may write to the guarded tables.* Because
`SECURITY DEFINER` functions run as owner and therefore bypass RLS, and because PostgreSQL grants
`EXECUTE` to `PUBLIC` on new functions by default, any future function that violates this invariant
would cause the guard to fail **open** rather than closed, silently. Today, direct table access by
an anonymous client is blocked by RLS before the trigger is reached, so the hazard is latent rather
than live. We recommend replacing the null check with an explicit role test and revoking
`EXECUTE` from `PUBLIC` as a matter of course. **[TODO-EVAL: construct the anonymous-path test and
report whether any current function violates the invariant.]**

### 6.4 A performance result with a caveat that applies to exactly the wrong policy

Supabase documents large speed-ups from indexing policy columns and from wrapping function calls as
`(select fn())` so the planner caches the result as an InitPlan. The caveat is explicit: the
optimisation applies only where "the results of the query or function do not change based on the
row data", and the guide warns that "If your security definer function uses row information as an
input parameter be sure to test performance."

The masking predicate in the system we studied takes the donation row as its argument. It is
row-dependent by construction, so **the single most frequently evaluated policy function in the
system is the one function the optimisation cannot help.** This is not a defect in the
documentation; it is a consequence of row-dependent authorisation that we expect to generalise to
any system masking columns per row, and it deserves to be stated before someone benchmarks a
row-independent policy and generalises the result.

The same guide notes that "functions you use in RLS can be called from the API", with the
mitigation "secure your functions in an alternate schema". The masking predicate is in `public`.

### 6.5 The covert channel is not closable by policy

> "Referential integrity checks, such as unique or primary key constraints and foreign key
> references, **always bypass row security**… Care must be taken when developing schemas and row
> level policies to avoid 'covert channel' leaks of information through such referential integrity
> checks."

This has a concrete form here. An adversary who cannot read a donation row may still insert a claim
against a guessed donation id and distinguish the outcomes: a foreign-key violation means no such
donation exists; a unique violation means it exists and is already claimed. The error code
discloses existence and claim-state of rows the adversary is forbidden to read, and no policy can
prevent it, because the constraint check runs outside row security by design. The mitigation is to
catch the violation inside the function and return a response that is uniform across causes.
**[TODO-EVAL: confirm this is reachable against our schema; it is predicted, not demonstrated.]**

---

## 7. Statute as a source of schema requirements

> **This section is a reading of statutory text by engineers, not legal advice.** We quote the
> operative words and derive engineering requirements from them. Where the reading is genuinely
> uncertain we say so and identify the question a practitioner must answer, rather than guessing.
> The text used is the Food Safety and Standards Act, 2006 (Act 34 of 2006) as published by India
> Code; the live FSSAI site serves a JavaScript shell for every document path, so the text was
> obtained from an archived capture of the India Code PDF and extracted with layout preservation.

### 7.1 Why this is a systems question at all

United States platforms operate against the Bill Emerson Good Samaritan Food Donation Act, which
limits donor liability for food given in good faith. **India has no equivalent.** This is not a
gap in our research; it is the finding, and it is corroborated by two independent sources — the
statute itself, which contains no such provision, and the legal guides compiled for food-donation
organisations, which likewise identify none.

The absence changes what the software must do. Where a liability shield exists, the audit trail is
an operational convenience. Where none exists, the only defence available to a careful operator is
the statutory due-diligence defence, and that defence is evidentiary: it must be *proved*, by the
accused. Software that cannot reconstruct the chain of custody therefore removes its own operator's
only defence — a design failure with no visible symptom until it matters.

### 7.2 Mapping

| Provision | Operative words | System requirement | Schema consequence |
|---|---|---|---|
| **s. 3(1)(n)** — "food business" | carried on "**whether for profit or not**" | Charitable distribution is a food business; there is no non-profit carve-out to rely on | Donor and recipient records must carry regulatory status; "we are a charity" is not a status |
| **s. 31** — licence / registration | every food business operator "shall" hold a licence or registration | Licence state must be a first-class, expiring attribute | `licence_no`, `valid_until`, and a check that blocks participation on expiry rather than warning |
| **s. 59, s. 65** | "**distributes**" appears as an offence verb | The *distributor* at each hop must be identifiable, not just the origin | Custody rows naming donor, carrier and recipient separately — a single `donor_id` is insufficient |
| **s. 27(2)(d), (3)(d)** | liability attaches where the source of food **cannot be identified** | Anonymous donation must be impossible to represent | `donor_id` NOT NULL with no sentinel "anonymous" row; enforced at the column, not in the client |
| **s. 66** | extends offences to a company and its officers, including "other **association of individuals**" | An unincorporated student group or informal NGO is within scope; office-bearers are personally exposed | Attribution per *action* and per *person*, not per organisation account; shared logins defeat the defence |
| **s. 66 proviso, s. 80(B)** | due diligence, with the **burden on the accused** | The log must be admissible-quality evidence years later | Append-only, server-assigned timestamps, no client-supplied time, retention beyond the limitation period |
| **s. 88** | protects persons acting under the Act | Confirms the shield covers **regulators**, not donors | No Good Samaritan assumption anywhere in the risk model or terms of service |
| **s. 89** | overriding effect over other food laws | State-level charitable exemptions cannot be relied on | Compliance logic must not be parameterised by state as an escape hatch |

### 7.3 The audit log is a legal instrument, not a feature

The combination of s. 66's proviso and s. 80(B) produces a requirement that is unusual in
application design: the log's *evidentiary* properties matter more than its completeness. Three
properties follow directly from "the burden is on the accused":

1. **Append-only, enforced below the application.** A log the operator can edit is a log the
   operator can be accused of having edited. Because an `UPDATE` or `DELETE` on the log must be
   impossible rather than merely unimplemented, this is another instance of §6's argument: the
   constraint belongs in the database, where no client can route around it.
2. **Server-assigned time.** A client-supplied timestamp is worthless as evidence, because the
   client is the interested party. Every custody event must be stamped by the database.
3. **Retention exceeding the limitation period.** Deleting logs on a privacy-motivated schedule can
   destroy the operator's own defence. This is a direct and underappreciated tension between data
   minimisation and legal self-protection, and it should be resolved explicitly rather than by
   whichever default the framework ships.

We note the asymmetry this creates with §5. The privacy mechanism exists to publish *less* about a
donor; the audit requirement exists to retain *more*. They are not in conflict — the log is
internal and the disclosure is public — but a system that conflates the two stores, or that applies
one retention policy to both, will fail at one of them.

### 7.4 The question we could not answer

The Act's definitions make a food business operator of anyone carrying on a food business. A
platform that never touches food but that solicits, matches, schedules and directs its movement
occupies an unresolved position: it is plainly not a manufacturer, and it is not plainly outside
"distributes" either, since the word describes a function rather than physical possession.

Two readings are available. On the narrow reading, the platform is an intermediary and the food
business operators are the restaurant and the recipient organisation. On the broad reading, a
platform that determines *where food goes* participates in distribution and requires its own
registration. We found no decided case or FSSAI clarification resolving this for digital
intermediaries, and we are not qualified to resolve it.

**We record it as the first deployment blocker.** It is not a theoretical concern: the answer
determines whether the operator needs a licence before any food moves, and an operator who guesses
wrong is unlicensed rather than merely non-compliant. The correct response is an opinion from a
food-law practitioner, obtained before launch and not after. We state this because the alternative
— shipping on an engineer's guess about a penal statute — is the failure mode this section exists
to prevent.

---

## 8. Implementation

**Disclosure.** The system analysed in §4 and §6 is our own. The rounding predicate criticised in
§4 is code we wrote, and the `search_path` and null-subject hazards of §6.3 are in our own
migrations. We think this strengthens rather than weakens the paper — the findings were obtained by
auditing a working system against primary documentation, and we had every incentive not to find
them — but a reader is entitled to know that the "deployed practice" under examination is ours, and
that no third-party system was tested.

The platform is a Next.js 15 application (App Router, React 19) over PostgreSQL, hosted on Supabase,
with Leaflet for mapping and TypeScript in strict mode. Authorisation and workflow live in the
database:

- **Nine-state donation lifecycle**, with transitions performed only through a `SECURITY DEFINER`
  function and independently enforced by `BEFORE UPDATE` triggers, for the reasons in §6.1.
- **Row-level security on every table**, with public read served through a `security_invoker` view
  that applies the obfuscation of §4 — currently rounding, which this paper argues should be
  replaced by §5's mechanism. That replacement is specified but not yet shipped.
- **Privilege guards as triggers**, blocking self-assignment of the administrator role, role
  escalation on self-update, and self-verification of a recipient organisation.
- **Append-only custody log** with server-assigned timestamps, per §7.3.

The privileged service key is absent from the environment file and from the repository; the
end-to-end security suite authenticates with the unprivileged key only, per requirement R2 of §3.4.

---

## 9. Evaluation status

We separate what has been measured from what has not, because the distinction determines what kind
of paper this is.

| # | Claim | Status |
|---|---|---|
| 1 | Rounding's displacement distribution and `<50 m` rate | **Measured** — 120,000 samples × 4 cities, §4.2, reproducible with a fixed seed |
| 2 | Rounding publishes one stable point per venue | **Measured** — §4.2 linkability result |
| 3 | Plain planar Laplace has a worse near-zero rate than rounding | **Measured** — §4.2, F4 |
| 4 | RLS cannot express transition or immutability constraints | **Established from primary documentation**, §6.1 |
| 5 | Policies are evaluated after `BEFORE` triggers | **Established from primary documentation**, §6.2 |
| 6 | India has no donor liability shield | **Established from statute plus an independent secondary source**, §7.1 |
| 7 | Realised *k* under the §5 mechanism | **Not measured** — requires the OSM register of §5.2 |
| 8 | Utility cost to volunteers (added travel, abandoned pickups) | **Not measured** — requires deployment or a routing simulation |
| 9 | Policy-evaluation latency for the row-dependent predicate | **Not measured** — benchmarkable locally without users |
| 10 | The covert channel and the null-subject hazard | **Predicted, not demonstrated** — §6.3, §6.5 |

Rows 1–6 are the paper's substance and they stand on evidence. Rows 7–10 are why this draft is not
yet submittable as a full paper: without row 7 the proposed mechanism is specified rather than
evaluated, and without rows 8–9 we cannot report what it costs. Rows 7, 9 and 10 need no users and
no deployment, and are the obvious next work.

---

## 10. Limitations and threats to validity

**Uniform sampling.** §4 samples uniformly within bounding boxes rather than at real venue
locations. For rounding this is sound, because displacement depends only on position within a cell
and the graticule is arbitrary relative to the street layout (§4.1). It would *not* be sound for
the *k* computation of §5.2, which depends on where venues actually are — which is why that result
is marked unmeasured rather than estimated.

**Single implementation.** One system was audited, and it is ours (§8). We believe rounding is
common practice because it is the obvious implementation and we have seen it elsewhere, but we have
not surveyed deployed platforms, and we do not claim a prevalence figure.

**OSM completeness.** The register proposed in §5.2 is known to be less complete in poorer
neighbourhoods. Uncorrected, this would over-estimate *k* precisely where it is actually lowest —
a bias that flatters the mechanism in exactly the areas where failure would matter most. Any
reported *k* must carry a completeness correction or it is worse than no number.

**Statutory reading.** §7 is engineers reading a penal statute. Our reading of the clear words —
"whether for profit or not", "distributes", the burden under the due-diligence defence — we are
reasonably confident in. §7.4 is genuinely unresolved and we have not resolved it.

**No user study.** Volunteer comprehension of the published disc (§5.3) is asserted from experience,
not tested. The claim that users read a map pin as an address is plausible and unverified.

---

## 11. Conclusion

Coordinate rounding is the default answer to location disclosure in food-rescue platforms, and it
answers the wrong question. It provides no worst-case guarantee — one disclosure in roughly 150 is
published within 50 m of the true venue — and because it is deterministic it hands an adversary the
one thing a per-event analysis never reveals: a stable identifier that links every disclosure a
venue ever makes.

The obvious fix is worse in a measurable way. Plain planar Laplace, at a privacy radius tight enough
to preserve utility, publishes within 50 m nearly five percent of the time, because a differentially
private mechanism must place probability mass arbitrarily close to the true value. That requirement
is formally incompatible with the minimum-displacement guarantee the geomasking literature treats as
essential, and no mechanism satisfies both.

We propose resolving this by changing the objective: target a spatial anonymity level *k* rather
than a displacement in metres, adapt the privacy parameter to local candidate density so that
holding *k* constant is what the adaptation means, derive the noise from a per-venue secret so that
the published point is stable without being invertible, and publish a disc rather than a pin so the
interface stops claiming a precision it does not have. We state plainly which guarantee survives the
clamping that utility requires, and which does not.

Two further findings generalise beyond this application. Row-level security cannot express
transition constraints or column-level immutability, because no policy expression is given both the
old and new version of a row — so a trigger is not a stylistic choice but the only available
mechanism; and policies are evaluated *after* `BEFORE` triggers, which means a policy inspects
trigger output rather than client input and cannot serve as a backstop for anything a trigger
decides.

Finally, the absence of an Indian donor liability shield is not a footnote but a design input. Where
no shield exists, the statutory due-diligence defence is the only one available, it must be proved by
the accused, and it is therefore an evidentiary claim resting entirely on the custody log. The log
stops being a feature and becomes the operator's legal position. That reframing — statute as a source
of schema requirements rather than of paperwork — is the contribution we expect to outlast the
specific mechanism.

---

## References

Verified during drafting. Entries marked **[CITE-CHECK]** have metadata confirmed but full text
unread, or a detail still to transcribe from the publisher page; none may be cited for a specific
finding until cleared.

1. M. E. Andrés, N. E. Bordenabe, K. Chatzikokolakis, C. Palamidessi. "Geo-indistinguishability:
   Differential Privacy for Location-Based Systems." ACM CCS 2013. arXiv:1212.1984. Full mechanism
   text read via `ar5iv.labs.arxiv.org/html/1212.1984`. **[CITE-CHECK: proceedings DOI and page
   range.]**
2. F. Ciulli, A. Kolk, S. Boe-Lillegraven. "Circularity Brokers: Digital Platform Organizations and
   Waste Recovery in Food Supply Chains." *Journal of Business Ethics* **167**(2), 299–331, 2019.
   DOI `10.1007/s10551-019-04160-5`. Metadata verified via Crossref. **[CITE-CHECK: paywalled;
   abstract unread.]**
3. M. K. Lee, D. Kim, L. Lizarondo. ACM CHI 2017. DOI `10.1145/3025453.3025884`. **[CITE-CHECK:
   full title and author list.]**
4. M. K. Lee et al. "WeBuildAI." *PACM HCI* **3**, 2019. DOI `10.1145/3359283`. **[CITE-CHECK: full
   subtitle.]**
5. N. Raman, Z. Tang, Y. Chen, Y. Shi, Z. Hudson, R. Kapoor, F. Fang. "RescueLens: LLM-Powered
   Triage and Action on Volunteer Feedback for Food Rescue." AAAI 2026, DOI
   `10.1609/aaai.v40i47.41444`; journal version *AI Magazine*, DOI `10.1002/aaai.70080`.
   **[CITE-CHECK: given names.]**
6. Rubinstein. "Dynamic Management of Food Redistribution for 412 Food Rescue." 2020. US DOT
   repository (`rosap.ntl.bts.gov`). **[CITE-CHECK: report number, full author name.]**
7. Geomasking source read via PubMed Central `PMC4590956`; publisher DOI `10.1155/2014/567049`,
   2014. **[CITE-CHECK: title and authors.]**
8. PostgreSQL 18 Documentation: `CREATE POLICY`; §5.9 Row Security Policies (`ddl-rowsecurity`);
   `CREATE FUNCTION` (writing `SECURITY DEFINER` functions safely); §13.3.2 Row-Level Locks
   (`explicit-locking`). Fetched 4 October 2026.
9. Supabase. "RLS Performance and Best Practices" troubleshooting guide. Fetched 4 October 2026.
10. Food Safety and Standards Act, 2006 (Act 34 of 2006), India. Text from an archived capture of
    the India Code PDF; the live FSSAI site serves a JavaScript shell for document paths.
11. Bill Emerson Good Samaritan Food Donation Act, 42 U.S.C. § 1791 (United States).
    **[CITE-CHECK: cited for contrast only; text not fetched.]**
12. No Food Waste: *The Hindu*, 17 October 2015; *Hindustan Times*, 10 July 2016; *Asia Times*,
    2017 ("Started in 2014, it now operates in eight Indian cities"); Wikipedia revision 1349780188.
13. Too Good To Go. Wikipedia, fetched 4 October 2026. Cited for business-model contrast only.

---

## Appendix A — Where to submit, and what must be cleared first

### A.1 Not these

Unsolicited invitations from fee-charging journals — the IJSER / IJRASET / IRJET family and
similar — are article-processing-charge businesses rather than peer-review venues. A publication
there is widely read as a negative signal by exactly the committees and recruiters it is meant to
impress. The cost of one such publication is not the fee; it is the line on the CV.

### A.2 Recommended sequence

1. **arXiv preprint** (`cs.CY`, cross-list `cs.CR`) once rows 7 and 9 of §9 are measured. Free,
   immediate, citable, timestamps the work, and carries no gatekeeping risk. Do this first.
2. **ACM COMPASS** (Computing and Sustainable Societies) — the best venue fit by a clear margin:
   computing-for-social-good, accepts system-and-deployment papers, ACM Digital Library indexed,
   and its reviewers will appreciate the statutory analysis rather than regard it as off-topic.
3. **ACM ICTD** — comparable fit, stronger development-studies framing.
4. **PoPETs** or **ACM WPES** — appropriate *only* if the privacy contribution is strengthened: the
   *k*-targeting mechanism would need a proof of the relaxed guarantee stated in §5.4 and a measured
   *k* distribution. Worth considering as a second paper rather than as a retarget of this one.

### A.3 Blocking items

| Item | Section | Effort |
|---|---|---|
| Measure realised *k* from OSM extracts, with completeness correction | §5.2, §9 row 7 | Days; no deployment needed |
| Benchmark the row-dependent policy predicate | §6.4, §9 row 9 | Hours; local only |
| Demonstrate or retract the covert channel and null-subject hazards | §6.3, §6.5, §9 row 10 | Hours; local only |
| Clear every **[CITE-CHECK]** in the references | References | Hours, with library access |
| Utility cost to volunteers | §9 row 8 | Routing simulation, or defer and scope the paper accordingly |
| Practitioner opinion on §7.4 | §7.4 | External; start early |

Rows 7, 9 and 10 of §9 need no users, no deployment, and no ethics approval. Clearing them converts
this from a design paper into a results paper, and that is the difference between a workshop
submission and a COMPASS full paper.

### A.4 One thing to decide before writing the camera-ready

This draft carries three contributions — privacy, database integrity, statutory mapping — and that
is one more than a single paper usually sustains. The privacy and statutory material share a
motivation and belong together. The §6 database material is strong, self-contained, and of interest
to a different audience; it may be better as a short separate paper on database-enforced regulated
workflows than as a third act here. We recommend deciding this before the camera-ready rather than
letting a reviewer decide it for us.


---
