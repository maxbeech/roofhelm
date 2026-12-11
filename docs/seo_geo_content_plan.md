# RoofHelm: SEO & GEO content plan

Reviewed 20 October 2026. Explain snow loading, roof geometry and related planning calculators with assumptions and model limits visible. A calculator output is not a stamped structural design.

Prior art adopted: README.md, lib/tools registry, methodology and existing blog registry. The retained untracked July plan was read without modifying its checkout; fresh terms below replace unverified carry-forward figures.

Research: Google Ads Keyword Planner connector, captured 20 October 2026, latest returned monthly series October 2025–September 2026. The connector did not return geography/language metadata, so these are connector-default figures, not asserted as country-specific. Competition below is paid-ad competition, not organic SEO difficulty. **unverified** means no figure was returned, never zero. Editorial priority follows product fit and verifiable usefulness, not search volume alone.

## 1. Authority Pillars

| Keyword | Average searches/month | Paid competition | Entity focus |
|---|---:|---|---|
| roof pitch calculator | 22200 | LOW | Roof geometry calculator |
| rafter calculator | 6600 | LOW | Framing geometry calculator |
| snow load calculator | 1600 | LOW | Structural loading estimate |
| roof snow load calculator | 260 | LOW | Roof snow loading model |
| roof replacement cost calculator | 4400 | MEDIUM | Planning cost estimate |
| insulation calculator | 5400 | LOW | Thermal planning tool |
| hvac load calculator | 3600 | MEDIUM | Preliminary cooling-load estimate |
| roof truss calculator | 2400 | LOW | Framing quantity calculator |

Each pillar should explain inputs, limitations, a worked source-grounded method and the relevant existing product action. Proposed content is an editorial opportunity, not a shipped feature claim.

## 2. Zero-Click & GEO Champions

- **How do rise and run become roof pitch?** Connected entities: Slope ratio, angle, roof factor, units. Volume unverified. Start with a concise sourced answer, then explain the assumptions and exceptions.
- **Why is ground snow load different from roof snow load?** Connected entities: Exposure, thermal condition, roof slope, risk category, applicable standard. Volume unverified. Start with a concise sourced answer, then explain the assumptions and exceptions.
- **When is a calculator insufficient?** Connected entities: Site conditions, local code, manufacturer data, licensed engineer. Volume unverified. Start with a concise sourced answer, then explain the assumptions and exceptions.

## 3. High-Intent Closers

- **roof snow load calculation report** — unverified searches/month. Explain the existing workflow, useful output and explicit failure state before asking for payment.
- **roof replacement estimate calculator** — unverified searches/month. Explain the existing workflow, useful output and explicit failure state before asking for payment.

## 4. Hidden Gems

- **roof drift versus balanced snow load** — volume unverified. Use only if the actual repository and cited source support a useful answer; do not infer demand or claim an unsupported capability.
- **roof pitch angle and slope percentage** — volume unverified. Use only if the actual repository and cited source support a useful answer; do not infer demand or claim an unsupported capability.

## 5. Semantic Clusters

- Geometry: reuse the existing tool registry for pitch, rafters and truss counts.
- Snow: connect ground load, balanced/unbalanced loads, drift, diagrams and the methodology.
- Planning: distinguish cost, insulation and quick HVAC estimates from quotes, permit calculations or Manual J.

Before adding a page, check the existing content registry and target URL to prevent cannibalisation. Reuse the existing directory, components and canonical/sitemap generators. Prefer improving a relevant existing page to publishing a near duplicate. Static editorial content should use the host’s existing static build or long revalidation policy; keep authenticated data private and uncached.

Sources and verification:

- https://www.asce.org/publications-and-news/asce-7
- Product capabilities: the repository paths named in the adoption note. Recheck current code before promising a feature.
- Keyword metrics: real connector response captured 20 October 2026. Unreturned phrases remain unverified. Preserve provenance and capture date when cataloguing.

Publish only when the Growth Profile budget permits. Do not mistake sitemap size, sampled URL inspections or pages with impressions for a verified total of indexed URLs. Measure current Search Console clicks separately from planning keywords; no traffic, conversion or ranking uplift is promised.

---

## 6. Search Console and Keyword Planner check (2026-12-11)

Search Console, 90 days to 2026-12-10: about 330 impressions and 1 click across 49 URLs. The site is new, so these are early signals, not rankings. Query data is sparse (24 queries survive anonymisation).

| Signal | Reading |
|---|---|
| /states/* pages hold most impressions (Minnesota 36 at pos 5.6, Connecticut 30 at pos 6.4, Washington 13 at pos 77) | State pages are the entry point today, not the calculators |
| roof snow load calculator: 13 impressions at pos 51; snow load calculator: 11 at pos 20 | Home page had a generic title, now leads with the head term |
| king county roof snow load requirements: 7 impressions at pos 90 | County and town intent exists; only Connecticut has a town table. Add counties only where an official table can be cited |
| michigan / wisconsin / utah snow load (map) | State pages answer these; titles now carry the psf range |
| ground snow load calculator, what is ground snow load | Ground-snow-load guide retitled "What Is Ground Snow Load?" |

**Keyword Planner (US, 12 months to Nov 2026):** roof pitch calculator 14,800 · snow load calculator 1,300 (9,900 in Dec 2025, 260 in Nov 2026: winter-seasonal) · how much snow can a roof hold 390 (2,900 in Jan 2026) · roof load calculator 390 · roof snow load calculator 260 · snow load by zip code 260 · snow load map 210 · ground snow load map 70 · utah snow load 90 · michigan snow load 40 · roof dead load calculator 40 · king county snow load 10. Minnesota, Wisconsin, Washington and Connecticut snow load: no figure returned.

### Corrections to earlier picks
- **Pillar table is geometry-led** (roof pitch, rafter, truss, insulation, HVAC) but every impression so far is snow load. Snow load stays the pillar; geometry is the second cluster.
- **Seasonality:** snow terms peak December to February. Pages should be indexed and linked before the season, so internal links and titles matter more than new posts now.
- **Tool owns the head term, guides own the question.** `/` owns "roof snow load calculator" and "snow load calculator"; `/calculators/pitched-roof-snow-load` and `/calculators/flat-roof-snow-load` own the roof-type variants; guides own "how to", "what is" and "how much" intents.
- **"roof load calculator" (390) and "roof dead load calculator" (40)** are unserved. The calculator covers snow load only. Do not claim dead load until a dead-load tool exists; a guide on dead plus live plus snow combinations is the honest page.

### Internal link structure (data-driven)
`lib/post-clusters.ts` defines five guide clusters. Every guide shows its explicit `related` list first, then cluster siblings (at least four), plus tool links for its cluster. State pages link five location guides and states with a similar load (not the first twelve alphabetically). `/states` and `/calculators` list the guides that explain them. `test/post-clusters.test.mts` fails if a guide is outside every cluster or a link breaks.

### Done 2026-12-11
- [x] Home title and description retargeted; 51 state titles now carry the psf range and stay under 60 characters.
- [x] Cluster links on 31 guides, 51 state pages and two hubs.
- [ ] Open: county or town tables beyond Connecticut (needs official sources); dead-load guide; proposals in `docs/link-keyword-sweep-2026-12-11.md`.
