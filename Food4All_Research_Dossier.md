# Food4All — Research Dossier

**Adversarial research record for the final-year project**
Compiled 4 October 2026 · Harsh Tiwari

> **This file stands alone.** It is not part of `Food4All_Build_Notes.md` and it is not an
> appendix to `Food4All_Phase1_Research.pdf`. Those documents describe what was built.
> This one tests whether the claims made *about* what was built survive contact with
> primary sources. The two jobs are different and mixing them would weaken both.

---

## 0. How this dossier was produced, and why that matters

A dossier is only as good as its weakest sourcing habit, so the method is stated up front
and the reader is invited to distrust it.

### 0.1 The pipeline

1. **Scope** — the research question was decomposed into five search angles.
2. **Search** — five agents ran independent searches per angle.
3. **Fetch** — 23 agents fetched sources and extracted *falsifiable* claims. A claim was
   only recorded with a `source:` URL and a `quote:` field, so every claim can be
   re-checked against the text it came from.
4. **Verify** — each selected claim was handed to adversarial verifiers whose explicit
   instruction was to **refute**, not to confirm. A claim needed 2 of 3 refutations to die.
5. **Synthesize** — merge, rank, cite.

### 0.2 What went wrong, stated plainly

The run completed 69 of 105 agents. **36 agents died** with
`API Error: 402 Budget pool quota has been exhausted` — including the entire synthesize
step, which is why the pipeline returned an empty result set rather than a report.

The damage was not evenly spread:

| Phase | Planned | Completed | Lost |
|---|---|---|---|
| Scope | 1 | 1 | 0 |
| Search | 5 | 5 | 0 |
| Fetch | 23 | 23 | 0 |
| **Verify** | **75** | **40** | **35** |
| **Synthesize** | **1** | **0** | **1** |

So: all claims were gathered, but **less than half were adversarially tested**, and nothing
was synthesized. The 40 completed verification votes clustered on five sources (8, 12, 17,
19, 21) — the Indian NGO and US-competitor material. Everything technical, legal and
academic went untested.

The surviving work was recovered from the run journal rather than regenerated, because a
re-run would hit the same exhausted quota. The 35 missing verifications were then done by
hand, by me, outside the failed budget pool.

### 0.3 The sourcing rule this dossier follows

`WebSearch` is **not available in this environment**. The verification subagents logged
`ValidationException: Tool 'web_search' not found`, and the same tool fails in the main
session. This matters because a model asked to search without a search tool will often
answer from recollection in a format that looks like retrieved results.

**Therefore:** nothing in this dossier is marked verified on the strength of recalled
knowledge. A claim is marked **verified** only when it was fetched from a known primary URL
and the supporting text was returned verbatim. Where a quote could not be retrieved, the
claim stays marked **unverified** even when I believe it is true. Where a fetch returned
text that contradicts the original claim, the refutation is recorded in full, including
against the project's own interests.

Three grades are used throughout:

- **Primary** — the regulation, the statute, the specification, the peer-reviewed paper,
  or the organisation's own live page.
- **Secondary** — journalism, Wikipedia, aggregators.
- **Vendor/blog** — company marketing pages and engineering blogs. Useful for *what a
  company claims about itself*, worthless as evidence that the claim is true.

The distinction is load-bearing. Several of the project's "this is novel" arguments rest on
the *absence* of a feature from a competitor's marketing page, which is weaker evidence
than its presence would be. That asymmetry is flagged wherever it is relied on.

---

## 1. Verification ledger

Status of all 23 sources. ✅ verified against primary text · ⚠️ partly refuted ·
❌ refuted · ⏳ gathered but untested.

| # | Source | Grade | Status |
|---|---|---|---|
| 1 | PostgreSQL `CREATE FUNCTION` — `SECURITY DEFINER`, `search_path`, `pg_temp` | Primary | ✅ verified verbatim |
| 2 | Atwood, *Who Needs Stored Procedures, Anyways?* (28 Oct 2004) | Blog | ⏳ untested (low stakes) |
| 3 | PostgreSQL `FOR UPDATE` row locking | Primary | ✅ verified — **citation corrected** |
| 4 | Supabase, RLS performance and best practices | Vendor (primary for its own product) | ✅ verified verbatim, all benchmarks |
| 5 | PostgreSQL §5.9 Row Security Policies | Primary | ✅ verified verbatim |
| 6 | PostgreSQL `CREATE POLICY` | Primary | ✅ verified verbatim — **project's conclusion revised** |
| 7 | Averaging attack on geographic masks (12 Aug 2008) | Primary | ⏳ untested; substance cross-corroborated by 9 |
| 8 | No Food Waste (organisation website) | Primary | ⚠️ **core differentiator refuted** |
| 9 | Zandbergen, geomasking strategies review (29 Apr 2014) | Primary | ⏳ untested |
| 10 | Andrés et al., *Geo-Indistinguishability*, CCS'13 / arXiv:1212.1984 | Primary | ✅ metadata + optimality claim verified |
| 11 | WWW 2021 volunteer recommender, DOI 10.1145/3442381.3449787 | Primary | ⏳ untested |
| 12 | Feeding India by Zomato | Primary | ⚠️ one claim survived, two refuted |
| 13 | FSSAI *Save Food Share Food* / IFSA (29 Sep 2023) | Secondary | ⏳ untested |
| 14 | Michelini et al., *Ecological Economics* 145:205–217 (2018) | Primary | ⏳ untested |
| 15 | *Journal of Business Ethics* 167(2):299–331 (2020) | Primary | ⏳ untested |
| 16 | Global Food Donation Policy Atlas — India (June 2020) | Primary | ✅ verified verbatim |
| 17 | FSSAI surplus food notification, gazetted 30 Jul 2019 | Primary | ✅ identity verified |
| 18 | Too Good To Go (Wikipedia) | Secondary | ⏳ untested |
| 19 | Copia (gocopia.com) | Vendor | ⚠️ mostly verified, one inference refuted |
| 20 | Food Safety and Standards Act, 2006 (Act 34 of 2006) | Primary | ⏳ untested |
| 21 | Food Rescue US | Vendor | ⚠️ model survived, monetisation claim refuted |
| 22 | Atlas India legal guide (June 2020) | Primary | ✅ content verified at page level |
| 23 | FSSAI regulations index | Primary | ✅ corroborated by an independent counter-source |

**Score:** 9 sources fully verified, 4 partly refuted, 10 still untested. The untested
block is concentrated in exactly two places — the **geomasking literature** and the
**Indian statute** — which are, inconveniently, the two areas where the project makes its
boldest claims. Sections 2 and 5 treat them accordingly.

---

## 2. The one finding that changes the project's story

Before the defence material, the single most consequential result of the verification
round, because it invalidates a differentiator that appears in the project's own framing.

### 2.1 "No Food Waste is phone-coordinated charity, not an app platform" — **refuted**

The claim was that India's established surplus-rescue NGOs operate by hotline and
volunteer WhatsApp coordination, leaving a software-platform gap for Food4All to fill.

A verifier refuted this directly. Wikipedia (revision 1349780188, 18 April 2026) states:

> "Apart from a hotline, they also developed an app on which anyone who has excess food can
> log in... The volunteer then collects the food after connecting via app... The app also
> identifies hunger spots by crowdsourcing data"

citing *Hindustan Times* (10 July 2016) and *The Hindu* (17 October 2015). *Asia Times*
(2017) adds: "Started in 2014, it now operates in eight Indian cities."

A donor-facing app with volunteer dispatch and demand-side mapping existed in India in
2016. **The "first app for this in India" framing is dead and must not be used in the
viva.** Section 3.1 rebuilds the novelty argument on ground that survived.

A second differentiator weakened at the same time. The claim that Indian NGOs publish no
compliance posture fails against No Food Waste's own site: a nine-point food safety
section, 12AA and 80G certificates, ECOSOC consultative status, Global FoodBanking Network
candidacy, and the description of itself as an *"FSSAI empanelled FoSTaC training
partner"* operating *"in association with FSSAI"*.

What *is* true, and defensible: the site is decaying. Sitemap `lastmod` is 2022-08-08, and
`/about`, `/chapters` and `/faq` now return 404. "An app existed in 2016" and "a maintained
platform exists in 2026" are different statements, and only the first is established.

---

## 3. The location-privacy claim is the weakest part of the project

This section is deliberately hostile to the project's own design, because an examiner who
knows the geoprivacy literature will be, and it is better to arrive having already said it.

### 3.1 What the code actually does

From `supabase/migrations/0002_rls.sql:126`:

```sql
case when public.can_see_exact(d) then d.pickup_lat else round(d.pickup_lat, 2) end as pickup_lat,
case when public.can_see_exact(d) then d.pickup_lng else round(d.pickup_lng, 2) end as pickup_lng,
```

Coordinates are rounded to two decimal places for anyone not entitled to the exact
location, inside a `security_invoker` view. 0.01° of latitude is about 1.11 km; 0.01° of
longitude is about 0.98–1.08 km across the latitudes where most of India lives. So the
published point is the centre of a roughly 1.1 km × 1.0 km cell on a fixed global lattice.

That gives measurable properties, and they are worth stating numerically rather than as
"about a kilometre of fuzz":

| Property | Value |
|---|---|
| Maximum displacement | ≈ 0.75 km (corner of cell to centre) |
| Mean displacement | ≈ 0.40 km |
| **Minimum displacement** | **0 km** |
| Randomness | none — fully deterministic |
| Formal privacy guarantee | none |

### 3.2 Four findings from the literature, each against the project

All four come from Zandbergen (2014), *Ensuring Confidentiality of Geocoded Health Data:
Assessing Geographic Masking Strategies for Individual-Level Data*, *Advances in Medicine*
vol. 2014, pp. 1–14, DOI 10.1155/2014/567049 — a single-author review with 82 references,
cited 114 times, CC BY 3.0, NIEHS-funded. Verified from the PubMed Central full text
(PMC4590956) on 4 October 2026.

**Finding 1 — rounding is not masking. It is aggregation.** The review defines the field as
perturbation:

> "geographic masking has become largely synonymous with applying random perturbation to
> coordinates."

and explicitly excludes relocation-to-a-shared-point techniques:

> "Technically speaking, however, these techniques are microspatial aggregation methods"

because

> "several original locations may end up at the same 'masked' location"

Rounding to a lattice is exactly that: every donor in a cell collapses onto one published
point. So the correct description of `round(lat, 2)` is **microspatial aggregation**, not
geographic masking, and the project should stop calling it masking.

**Finding 2 — a fixed displacement is the wrong shape of answer.**

> "it is widely agreed upon that the amount of displacement should be inversely proportional
> to the local population density"

> "This parameter should be scaled inversely proportional to local population density
> (expressed as people per unit area)."

A fixed 0.01° lattice applies the same spatial uncertainty to a dense urban ward and a
sparse district. In the dense case the cell may contain thousands of candidate buildings
and the privacy is generous; in the sparse case it may contain one plausible restaurant and
the privacy is nil. The current design cannot distinguish these, because the grid is a
constant and density is not an input. *(The specific Indian density range that makes this
bite should be cited from Census 2011 district tables — not yet fetched, so it is left
unsourced here rather than asserted.)*

**Finding 3 — there is no minimum displacement, and that is the sharpest flaw.** The review
names the techniques that fix this and says why they are preferred:

> "a smaller internal circle is utilized within which displacement is not allowed"

> "this sets a minimum and maximum level for the displacement"

> "Both approaches enforce a minimum amount of displacement."

> "donut masking and bimodal Gaussian displacement are preferred over other techniques since
> they enforce a minimum amount"

Rounding enforces no minimum. A donor whose true coordinates happen to sit near a lattice
intersection is published essentially **at their own address**. Nothing in the code detects
or prevents this, and it is not a rare edge case — it is a fixed fraction of all donors,
determined only by where the arbitrary lattice falls.

**Finding 4 — the metric the project should be reporting.** Risk is measured, not asserted:

> spatial k-anonymity "provides a quantitative estimate of the probability of discovery"

via

> the "'nth nearest neighbor number' method" — "the number of potential residential locations
> which are in closer proximity to the masked location than the original"

with a caveat that matters a great deal in India:

> "it relies upon the availability of high resolution residential address points or buildings."

So the honest position is: the right metric exists, the project does not compute it, and
computing it for Indian cities needs building-footprint data the project does not have.

### 3.3 Two findings that are *kinder* than expected

Being adversarial cuts both ways, and two results reduce the severity.

**The averaging attack does not apply here.** The review confirms the attack exists:

> "Confidentiality may be breached by releasing multiple versions of the same masked datasets"

> "the average location of a large number of masked locations will start to approximate the
> original location."

But it applies to *random* perturbation released repeatedly. Rounding is deterministic, so
repeated reads return the identical point and leak nothing additional. The project is immune
to this specific attack — not by design, but as a side effect of being aggregation rather
than masking. The review also notes the attack literature is thin:
> "very limited empirical testing has been carried out."

**There is no standard to be measured against.**

> "Despite this recent progress, at the present time there is no universally accepted or
> endorsed geographic masking method."

> "Research and funding agencies do not provide any guidance on what masking methods to use
> or how to use them."

This is genuinely useful in a viva. No examiner can say "you failed to use the standard
technique", because the review's own conclusion is that no such standard exists. What they
*can* say is that the project used a method the literature does not classify as masking at
all — which Finding 1 concedes.

### 3.4 The threat model nobody has written down

A flaw worth naming before anyone else does: the masking protects **unclaimed donations from
unauthenticated browsing only**. Once an NGO claims a donation, `can_see_exact` opens and the
precise address is released by design. So the mechanism does not defend against a malicious
*verified* NGO — such an account can claim a donation and read the address immediately. The
real control against that is NGO verification and the audit log, not the coordinate rounding.

Stating this clearly is stronger than leaving it to be discovered, because it reframes the
rounding as what it actually is: a reduction in casual, bulk, pre-authentication exposure.
Judged as that, it is reasonable. Judged as a privacy mechanism with a guarantee, it fails.

---

## 4. Who is liable if someone is poisoned?

This is the question most likely to decide how seriously the project is taken, and it has a
precise answer in Indian law. Every quotation below is from the as-enacted text of the
**Food Safety and Standards Act, 2006 (Act 34 of 2006)**, retrieved 4 October 2026 from an
Internet Archive capture of the India Code gazette PDF
(`indiacode.nic.in/bitstream/123456789/2027/1/a2006-34.pdf`, capture 2022-09-28, 351 KB,
`application/pdf`) and extracted with `pdftotext -layout`. The FSSAI website could not be
used: every path on `fssai.gov.in` returns the same 3,221-byte JavaScript shell.

*I am not a lawyer and this is not legal advice. It is a reading of the statutory text,
offered so that the project's design decisions can be defended with reference to specific
provisions rather than to general intuitions about food safety.*

### 4.1 Charitable giving is a food business. There is no carve-out.

Section 3(1)(n) settles it in its first eight words:

> "(n) 'food business' means any undertaking, **whether for profit or not** and whether public
> or private, carrying out any of the activities related to any stage of manufacture,
> processing, packaging, storage, transportation, distribution of food, import and includes
> food services, catering services, sale of food or food ingredients;"

and section 3(1)(o) attaches the duty to a person:

> "(o) 'food business operator' in relation to food business means a person by whom the
> business is carried on or owned and is responsible for ensuring the compliance of this Act,
> rules and regulations made thereunder;"

Licensing follows, with no charitable exemption:

> "31. Licensing and registration of food business.—(1) No person shall commence or carry on
> any food business except under a licence."

Sub-section (2) softens this only for scale, not for purpose — "a petty manufacturer...
petty retailer, hawker, itinerant vendor or a temporary stall holder or small scale or cottage
or such other industries... or tiny food business operator" must instead "register themselves".

**Consequence for the project:** a participating NGO is a food business operator and needs at
minimum registration. This is a deployment blocker, not a legal detail (see §8).

### 4.2 "Distributes" is an offence verb in its own right

The project's entire activity is distribution without sale, so the question is whether the
penal sections reach it. They do, twice, and the word is explicit.

> "59. Punishment for unsafe food.—Any person who, whether by himself or by any other person
> on his behalf, manufactures for sale or stores or sells or **distributes** or imports any
> article of food for human consumption which is unsafe, shall be punishable,—"

Note the grammar: "for sale" qualifies only "manufactures". *Stores*, *sells* and
*distributes* each stand alone, so distribution without consideration is caught. The tiers:

| Outcome | Imprisonment | Fine |
|---|---|---|
| No injury | up to 6 months | up to ₹1 lakh |
| Non-grievous injury | up to 1 year | up to ₹3 lakh |
| Grievous injury | up to 6 years | up to ₹5 lakh |
| **Death** | **not less than 7 years, up to life** | **not less than ₹10 lakh** |

Compensation is separate and uses the same verb:

> "65. ... if any person whether by himself or by any other person on his behalf, manufactures
> or **distributes** or sells or imports any article of food causing injury to the consumer or
> his death, it shall be lawful for the Adjudicating Officer or as the case may be, the court
> to direct him to pay compensation"

### 4.3 Not knowing who gave you the food is itself a ground of liability

This is the provision that justifies the project's architecture more directly than anything
else in the statute. Section 27 makes *unidentifiability of the source* an independent head of
liability:

> "(2) The wholesaler or distributor shall be liable under this Act for any article of food
> which is— ... **(d) unidentifiable of manufacturer from whom the article of food have been
> received**; or"

> "(3) The seller shall be liable under this Act for any article of food which is— ...
> **(d) unidentifiable of the manufacturer or the distributors from whom such articles of food
> were received**; or"

and the same section independently penalises expiry and storage failures:

> "(2)(a) supplied after the date of its expiry; or (b) stored or supplied in violation of the
> safety instructions of the manufacturer; or (c) unsafe or misbranded"

> "(3)(a) sold after the date of its expiry; or (b) handled or kept in unhygienic conditions"

Three design decisions stop being arbitrary at this point:

| Design decision | Statutory element it answers |
|---|---|
| Every handoff records who, when, and which donation | s.27(2)(d), s.27(3)(d) — identifiability of source |
| Expired donations are blocked from transition but **kept** on the record | s.27(2)(a), s.27(3)(a) — supply after expiry |
| State machine forbids `delivered` without a recorded pickup | s.28 recall, which requires knowing where food went |

### 4.4 Unincorporated volunteer groups are "companies" for this purpose

Section 66 extends liability to individuals, and its Explanation closes the obvious escape
route:

> "Explanation.—For the purpose of this section,—(a) 'company' means anybody corporate and
> includes a firm or **other association of individuals**"

> "(1) Where an offence under this Act which has been committed by a company, every person who
> at the time the offence was committed was in charge of, and was responsible to, the company
> for the conduct of the business of the company, as well as the company, shall be deemed to be
> guilty of the offence"

An informal NGO or a volunteer collective is therefore inside the provision, and named
individuals carry personal exposure. Two escapes exist, and both are about paperwork.

**Nomination:**

> "Provided that where a company has different establishments or branches or different units in
> any establishment or branch, the concerned Head or the person in-charge of such establishment,
> branch, unit **nominated by the company as responsible for food safety** shall be liable for
> contravention in respect of such establishment, branch or unit:"

**Due diligence, with the burden on the accused:**

> "Provided further that nothing contained in this sub-section shall render any such person
> liable to any punishment provided in this Act, **if he proves** that the offence was committed
> without his knowledge or that he exercised all due diligence to prevent the commission of such
> offence."

### 4.5 The audit log is the statutory defence, not a feature

Section 80(B) states the general defence, and the verb is *proved*:

> "(B) Defence of due diligence—(1) In any proceedings for an offence, it is a defence if it is
> **proved** that the person took all reasonable precautions and exercised all due diligence to
> prevent the commission of the offence by such person or by another person under the person's
> control."

Sub-clause (2) then enumerates what satisfies it, and two limbs describe a food-rescue chain
almost exactly:

> "(2) ... a person satisfies those requirements if it is proved—(a) that the commission of the
> offence was due to—(i) an act or default of another person; or (ii) **reliance on information
> supplied by another person**; and (b)(i) the person carried out all such checks of the food
> concerned as were reasonable in all the circumstances; or (ii) **it was reasonable in all the
> circumstances to rely on checks carried out by the person who supplied such food** to the
> person"

An NGO accepting restaurant surplus is, in statutory terms, relying on checks carried out by
the donor. That defence is only available if the donor can be named and the reliance
evidenced. A second limb matters too:

> "(3) In sub-clause (a) of clause (2), another person does not include a person who was—(a) an
> employee or agent of the defendant"

So the chain must run between genuinely independent parties — which donor → NGO → volunteer is,
and which a single vertically integrated operator would not be.

And compliance with a documented programme is itself a route:

> "(4) ... a person may satisfy those requirements by proving that—(a) in the case of an offence
> relating to a food business for which a food safety programme is required to be prepared in
> accordance with the regulations, the person complied..."

**This is the strongest argument the project has.** The immutable, append-only handoff record
is not defensive engineering taste; it is the evidentiary substrate of the only defence the Act
offers, in a scheme where the defendant bears the burden of proof.

### 4.6 Section 88 does not protect donors — and this is where the project's framing was wrong

Section 88 is sometimes read as India's good-faith shield. It is not:

> "88. Protection of action taken in good faith.—No suit, prosecution or other legal proceedings
> shall lie against the Central Government, the State Government, the Food Authority and other
> bodies constituted under this Act or any officer of the Central Government, the State
> Government or any member, officer or other employee of such Authority and bodies or any other
> officer acting under this Act for anything which is in good faith done or intended to be done
> under this Act..."

Every protected class is a regulator. **No donor, NGO or volunteer is anywhere in it.** Section
89 then removes the hope that some other statute helps:

> "89. Overriding effect of this Act over all other food related laws.—The provisions of this Act
> shall have effect notwithstanding anything inconsistent therewith contained in any other law for
> the time being in force"

This reading is independently corroborated by the **Global Food Donation Policy Atlas**, India
chapter (Harvard Law School FLPC with The Global FoodBanking Network, India research published
June 2020), verified by direct fetch on 4 October 2026: India has no federal liability protection
for food donors **or** for food recovery organisations, and the phrase "Good Samaritan" does not
appear anywhere on the page. The Atlas names intermediaries specifically as a class chilled by
this gap, records no tax incentives for donation and no specific tax barriers (with GST treatment
unclear), and no federal grants, public funding or recognition programmes.

Two independent sources — the statute and the Atlas — agree. That is the strongest-sourced claim
in this dossier.

### 4.7 The unresolved question: is the platform itself a food business operator?

Food4All never possesses food. The honest position is that this is genuinely unsettled, and the
dossier should not pretend otherwise.

**Argument that it is not an FBO:** section 3(1)(n) lists activities — manufacture, processing,
packaging, storage, transportation, distribution, import, food services, catering, sale. A
matching platform performs none of them. Section 3(1)(o) ties operator status to a person "by
whom the business is carried on or owned", and the business being carried on is the NGO's.

**Argument that it might be:** the clause reaches "any of the activities **related to** any stage
of... distribution of food", and "related to" is broad. A platform that decides which NGO receives
which donation, and which volunteer carries it, is arguably directing distribution.

**Status: unresolved, and it is deployment blocker #1.** It needs an opinion from a food-law
practitioner before any real food moves. It is also a good answer to give in a viva, because the
examiner is unlikely to know it either, and "here is the clause, here is why it cuts both ways,
here is who I would ask" is a stronger answer than a confident guess.

---

## 5. Why the business logic lives in the database

All quotations in this section are from the PostgreSQL 18 documentation and the Supabase
troubleshooting guide, each fetched directly and verified on 4 October 2026.

### 5.1 The limitation the project already identified — and it is correct

`supabase/migrations/0007_privilege_guards.sql:33` states the reason triggers were used instead
of policies:

> "an RLS policy cannot compare the old row to the new one (USING sees OLD, WITH CHECK sees NEW
> — never both), and 'you may update your row but not this one column' is exactly an OLD-vs-NEW
> comparison."

This is exactly right, and `CREATE POLICY` confirms it in two places:

> "Existing table rows are checked against the expression specified in `USING`, while new rows
> that would be created via `INSERT` or `UPDATE` are checked against the expression specified in
> `WITH CHECK`."

> "Note that the *check_expression* is evaluated against the proposed new contents of the row,
> not the original contents."

Since no policy expression is ever handed both versions of the row, two whole classes of rule
are inexpressible in RLS:

1. **Transition constraints** — "`available` may become `claimed`, but `delivered` may not become
   `available`" names two states of one row.
2. **Column-level immutability** — "you may edit your profile but not your own `role`" is the
   same comparison in disguise.

PostgreSQL's own documentation gives the worked example of the second case, and solves it by
restricting *values* rather than comparing versions:

```sql
CREATE POLICY user_mod ON passwd FOR UPDATE
  USING (current_user = user_name)
  WITH CHECK (current_user = user_name AND
              shell IN ('/bin/bash','/bin/sh','/bin/dash','/bin/zsh','/bin/tcsh'));
```

That works only because the permitted set is a fixed literal list. A state machine's permitted
set depends on the current state, so the technique does not transfer. **A trigger is not a
stylistic preference here; it is the only mechanism in PostgreSQL that can express the rule.**
This is the single strongest technical point the project has, and it is now sourced.

### 5.2 The correction: the layering is not in the order the project assumes

The project's shorthand is *"the RPC is a door; the trigger is a wall"*, with RLS implied as a
final backstop. `CREATE POLICY` states the real order, and it is the other way round:

> "For `INSERT`, `UPDATE`, and `MERGE` statements, `WITH CHECK` expressions are enforced **after**
> `BEFORE` triggers are fired, and before any actual data modifications are made. Thus a
> `BEFORE ROW` trigger may modify the data to be inserted, **affecting the result of the security
> policy check**. `WITH CHECK` expressions are enforced before any other constraints."

So the true sequence for an `UPDATE` is:

```
client statement
  -> BEFORE ROW trigger         (may RAISE; may rewrite NEW)
  -> RLS WITH CHECK             (sees the POST-trigger row)
  -> CHECK constraints, FK, unique
  -> row actually written
```

Four consequences, none of which are fatal but all of which change how the design should be
described and reviewed:

1. **The trigger is the outermost in-database layer, not the innermost.** "Wall" is right about
   its strength and wrong about its position. For an illegal transition the trigger raises and
   the statement aborts, so **RLS is never consulted at all**. RLS therefore cannot serve as a
   backstop for state-machine legality — that really is the trigger's sole responsibility, and if
   the trigger has a gap, nothing behind it closes the gap.
2. **RLS validates what the trigger produced, not what the client sent.** Any policy written in
   the belief that it is inspecting client input is mistaken. Food4All's triggers return `new`
   unmodified, so this is latent rather than live — but it is a real constraint on future
   triggers.
3. **A BEFORE trigger is a privilege-relevant component.** Because it can rewrite `NEW` before
   the policy check, a trigger bug can make a row pass a policy it should have failed. Triggers
   must be reviewed with the same care as policies.
4. **`CHECK` constraints are the genuine last line**, since they run after RLS. Anything that can
   be expressed as a row-local invariant is better placed in a `CHECK` than anywhere else.

### 5.3 RLS is not a boundary against privileged roles

Verbatim, from §5.9 Row Security Policies:

> "Superusers and roles with the `BYPASSRLS` attribute always bypass the row security system when
> accessing a table. Table owners normally bypass row security as well, though a table owner can
> choose to be subject to row security with `ALTER TABLE ... FORCE ROW LEVEL SECURITY`."

> "Operations that apply to the whole table, such as `TRUNCATE` and `REFERENCES`, are not subject
> to row security."

This has a direct, concrete consequence for the donor-privacy claim. `donations_public` is a
`security_invoker` view, so it masks according to the *caller's* RLS — and for `service_role`,
`postgres`, or any `SECURITY DEFINER` function running as owner, there is no RLS to apply.
**Every exact pickup address is readable by those roles, by design and unavoidably.**

Two things follow, and both are already project practice rather than new advice:

- `SUPABASE_SERVICE_ROLE_KEY` must never leave the server, because possessing it is equivalent to
  possessing every donor's address. It is correctly left empty in the gitignored `.env.local`.
- The end-to-end security test must use the **anon** key. Running those assertions under the
  service key would make every one of them vacuous, since the role being tested bypasses the
  mechanism under test.

One cheap hardening step is available and not yet taken: `ALTER TABLE ... FORCE ROW LEVEL
SECURITY` on `donations`, `profiles` and `ngos` would subject the table *owner* to its own
policies. It does not constrain `service_role`, but it removes the accidental-owner-query class
of mistake. There is also a testing aid worth knowing:

> "you can set the `row_security` configuration parameter to `off`. This does not in itself bypass
> row security; what it does is throw an error if any query's results would get filtered by a
> policy."

That turns "did a policy silently hide rows from this query?" into a loud failure, which is useful
in a test harness.

### 5.4 The covert channel, and a concrete way it could bite this schema

> "Referential integrity checks, such as unique or primary key constraints and foreign key
> references, **always bypass row security** to ensure that data integrity is maintained. Care must
> be taken when developing schemas and row level policies to avoid 'covert channel' leaks of
> information through such referential integrity checks."

The abstract warning has a specific form in this schema. Suppose a uniqueness constraint exists on
the claim relationship — one claim per donation. An attacker who cannot see a donation row can
still attempt to insert a claim against a guessed donation id, and distinguish the outcomes:

- a foreign-key violation means **no such donation exists**;
- a unique-violation means **the donation exists and is already claimed**;
- a policy failure means something else again.

The error code alone discloses the existence and claim-state of rows the attacker is forbidden to
read, and no policy can prevent it, because the constraint check runs outside RLS by design. This
is **not** currently proven against Food4All's schema — it is a test that should be written. The
mitigation is to ensure the error surfaced to the client is uniform regardless of cause, which
means catching the constraint violation inside the RPC rather than letting PostgREST translate it.







