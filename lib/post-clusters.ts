// Topic clusters for the guides. One data file drives the "Related guides"
// list on every post (explicit `related` first, then cluster siblings), the
// tool links on each post, and the guide lists on the state and hub pages.
// Add a slug to a cluster and every consumer picks it up.

import { POSTS, getPost, type Post } from "./posts";

export interface PostCluster {
  id: string;
  title: string;
  slugs: string[];
  /** Tools worth linking from any post in this cluster. */
  tools: Array<{ href: string; label: string }>;
}

export const POST_CLUSTERS: PostCluster[] = [
  {
    id: "fundamentals",
    title: "Snow load fundamentals",
    slugs: [
      "how-to-calculate-roof-snow-load",
      "ground-snow-load-explained",
      "ground-snow-load-vs-roof-snow-load",
      "exposure-thermal-importance-factors",
      "asce-7-22-snow-load-changes",
      "snow-load-calculation-worked-examples",
      "when-a-snow-load-calculator-is-not-enough",
      "roof-snow-load-calculation-report",
      "roof-load-calculator-dead-live-snow",
    ],
    tools: [
      { href: "/", label: "Roof snow load calculator" },
      { href: "/methodology", label: "How the calculation works" },
    ],
  },
  {
    id: "location",
    title: "Finding your ground snow load",
    slugs: [
      "ground-snow-load-by-state",
      "roof-snow-load-by-zip-code",
      "ground-snow-load-explained",
      "asce-7-22-snow-load-changes",
      "how-to-calculate-roof-snow-load",
    ],
    tools: [{ href: "/states", label: "Ground snow load by state" }],
  },
  {
    id: "roof-shapes",
    title: "Drift, sliding and special roofs",
    slugs: [
      "snow-drift-loads-on-roofs",
      "unbalanced-snow-load-gable-roofs",
      "sliding-snow-loads-asce-7",
      "roof-drift-vs-balanced-snow-load",
      "flat-roof-snow-problems",
      "metal-roof-snow-load-guide",
      "solar-panels-and-snow-load",
      "shed-garage-snow-load",
      "snow-load-for-decks-balconies",
      "designing-roofs-for-high-snow-loads",
    ],
    tools: [
      { href: "/drift", label: "Snow drift load calculator" },
      { href: "/calculators/pitched-roof-snow-load", label: "Pitched roof snow load calculator" },
      { href: "/calculators/flat-roof-snow-load", label: "Flat roof snow load calculator" },
    ],
  },
  {
    id: "homeowner",
    title: "Snow on your roof right now",
    slugs: [
      "how-much-snow-can-my-roof-hold",
      "safe-snow-load-for-my-roof",
      "how-much-does-snow-weigh",
      "estimate-roof-snow-weight-after-storm",
      "roof-snow-removal-when-and-how",
      "roof-collapse-warning-signs",
      "ice-dam-formation-and-prevention",
    ],
    tools: [{ href: "/", label: "Roof snow load calculator" }],
  },
  {
    id: "geometry",
    title: "Roof geometry and framing",
    slugs: [
      "roof-pitch-calculator-rise-to-angle",
      "decking-joist-spacing-calculator",
      "metal-roof-snow-load-guide",
      "roofing-squares-how-many-to-order",
      "rafter-calculator-rise-run-and-overhang",
    ],
    tools: [
      { href: "/calculators/roof-pitch-calculator", label: "Roof pitch calculator" },
      { href: "/calculators/rafter-length-calculator", label: "Rafter length calculator" },
      { href: "/calculators/joist-span-calculator", label: "Joist span calculator" },
    ],
  },
];

/** Guides to link from a post: its own `related` list first, then siblings from its clusters. */
export function relatedGuides(post: Post, max = 5): Post[] {
  const out: Post[] = [];
  const seen = new Set<string>([post.slug]);
  const push = (slug: string) => {
    if (out.length >= max || seen.has(slug)) return;
    const p = getPost(slug);
    if (!p) return;
    seen.add(slug);
    out.push(p);
  };
  for (const slug of post.related ?? []) push(slug);
  for (const c of POST_CLUSTERS) {
    if (!c.slugs.includes(post.slug)) continue;
    for (const slug of c.slugs) push(slug);
  }
  return out;
}

/** Tool links for the clusters a post belongs to, de-duplicated. */
export function toolsForPost(post: Post): Array<{ href: string; label: string }> {
  const out: Array<{ href: string; label: string }> = [];
  for (const c of POST_CLUSTERS) {
    if (!c.slugs.includes(post.slug)) continue;
    for (const t of c.tools) if (!out.some((o) => o.href === t.href)) out.push(t);
  }
  return out;
}

/** Guides for pages that are not themselves posts (state pages, hubs). */
export function guidesBySlugs(slugs: string[]): Post[] {
  return slugs.map((s) => getPost(s)).filter((p): p is Post => Boolean(p));
}

/** The five guides every state page links to. */
export const STATE_GUIDE_SLUGS = [
  "ground-snow-load-by-state",
  "roof-snow-load-by-zip-code",
  "ground-snow-load-explained",
  "how-to-calculate-roof-snow-load",
  "asce-7-22-snow-load-changes",
];

/** Posts that no cluster mentions; the test keeps this empty. */
export function orphanedPosts(): Post[] {
  const inCluster = new Set(POST_CLUSTERS.flatMap((c) => c.slugs));
  return POSTS.filter((p) => !inCluster.has(p.slug));
}
