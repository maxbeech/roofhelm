// Internal-link integrity for the guide clusters: every slug resolves, every
// post sits in a cluster and gets at least four related guides, and every tool
// link points at a real route.
import { POSTS, getPost } from "../lib/posts";
import { POST_CLUSTERS, relatedGuides, toolsForPost, orphanedPosts, STATE_GUIDE_SLUGS } from "../lib/post-clusters";
import { ROOF_TYPES } from "../lib/roof-types";
import { TOOLS } from "../lib/tools";

let pass = 0, fail = 0;
function check(name: string, condition: boolean, detail = "") {
  if (condition) { pass++; console.log(`  ok   ${name}`); }
  else { fail++; console.error(`  FAIL ${name}${detail ? `: ${detail}` : ""}`); }
}

const known = new Set(POSTS.map((p) => p.slug));
for (const c of POST_CLUSTERS) {
  const missing = c.slugs.filter((s) => !known.has(s));
  check(`cluster ${c.id} slugs all exist`, missing.length === 0, missing.join(", "));
}
check("STATE_GUIDE_SLUGS all exist", STATE_GUIDE_SLUGS.every((s) => known.has(s)));
check("no post is outside every cluster", orphanedPosts().length === 0, orphanedPosts().map((p) => p.slug).join(", "));

const staticRoutes = new Set(["/", "/methodology", "/states", "/drift", "/calculators", "/blog"]);
const calcSlugs = new Set([...ROOF_TYPES.map((r) => r.slug), ...TOOLS.map((t) => t.slug)]);
for (const c of POST_CLUSTERS) {
  for (const t of c.tools) {
    const ok = staticRoutes.has(t.href) || (t.href.startsWith("/calculators/") && calcSlugs.has(t.href.slice("/calculators/".length)));
    check(`tool link ${t.href} resolves`, ok);
  }
}

for (const p of POSTS) {
  const rel = relatedGuides(p, 5);
  check(`${p.slug} has at least 4 related guides`, rel.length >= 4, String(rel.length));
  check(`${p.slug} does not link to itself`, !rel.some((r) => r.slug === p.slug));
  check(`${p.slug} has at least one tool link`, toolsForPost(p).length >= 1);
}
check("getPost round-trips", Boolean(getPost(POSTS[0].slug)));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
