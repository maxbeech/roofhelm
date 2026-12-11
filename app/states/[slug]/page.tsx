import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Calculator from "@/components/Calculator";
import Breadcrumbs from "@/components/Breadcrumbs";
import TownSnowList from "@/components/TownSnowList";
import { STATE_SNOW, getStateSnow, snowBand } from "@/lib/ground-snow";
import { getTownSnowTable } from "@/lib/town-snow";
import { ROOF_TYPES } from "@/lib/roof-types";
import { STATE_GUIDE_SLUGS, guidesBySlugs } from "@/lib/post-clusters";

export const dynamicParams = false;
// 1-week ISR (see app/page.tsx for the reasoning).
export const revalidate = 604800;

export function generateStaticParams() {
  return STATE_SNOW.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = getStateSnow(slug);
  if (!s) return {};
  return {
    title: { absolute: stateTitle(s) },
    description: `${s.name} ground snow load runs about ${s.lowPg} to ${s.highPg} psf (${snowBand(s.typicalPg)}). Use the free ASCE 7-22 calculator for your ${s.name} roof, then confirm the site value with your building department.`,
    alternates: { canonical: `/states/${s.slug}` },
  };
}

// Under 60 characters so the number survives truncation: the range is the
// part a searcher is looking for. Falls back to shorter forms for long names.
function stateTitle(s: { name: string; lowPg: number; highPg: number }): string {
  const range = s.lowPg === s.highPg ? `${s.lowPg} psf` : `${s.lowPg} to ${s.highPg} psf`;
  const forms = [
    `${s.name} Snow Load: ${range} Ground Value + Roof Calculator`,
    `${s.name} Snow Load: ${range} and Roof Calculator`,
    `${s.name} Snow Load: ${range}`,
  ];
  return forms.find((f) => f.length <= 60) ?? forms[forms.length - 1];
}

const linkCls = "border border-ink-200 bg-paper px-3 py-1.5 text-sm text-ink-500 transition hover:border-frost-500 hover:text-ink-900";

export default async function StatePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = getStateSnow(slug);
  if (!s) notFound();
  // Only states whose code sets a value per town have a table (see lib/town-snow.ts).
  const towns = getTownSnowTable(s.slug);
  const guides = guidesBySlugs(STATE_GUIDE_SLUGS);
  // Neighbours by load rather than the first twelve alphabetically: the states a
  // reader in this band is most likely to compare against.
  const similar = STATE_SNOW.filter((x) => x.slug !== s.slug)
    .sort((a, b) => Math.abs(a.typicalPg - s.typicalPg) - Math.abs(b.typicalPg - s.typicalPg) || a.name.localeCompare(b.name))
    .slice(0, 12);

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "By state", href: "/states" }, { name: s.name, href: `/states/${s.slug}` }]} />

      <h1 className="font-display text-3xl font-semibold tracking-tight text-ink-900 sm:text-[2.6rem]">{s.name} Roof Snow Load Calculator</h1>
      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-500">
        Ground snow load across the populated parts of {s.name} runs roughly{" "}
        <strong className="text-ink-700">{s.lowPg} to {s.highPg} psf</strong> ({snowBand(s.typicalPg)}). The
        calculator below is pre-loaded with a typical {s.name} value of <strong className="text-ink-700">{s.typicalPg} psf</strong>.
        Change it to your confirmed site value and adjust the roof.
      </p>

      {s.caseStudy ? (
        <div className="mt-4 border-l-2 border-load-500 bg-load-50 p-4 text-sm text-ink-700">
          <strong className="text-load-700">Case-study state.</strong> {s.note}
        </div>
      ) : (
        <div className="mt-4 border-l-2 border-frost-500 bg-frost-50 p-4 text-sm text-ink-700">{s.note}</div>
      )}

      <div className="mt-8"><Calculator seed={{ pg: s.typicalPg }} /></div>

      <section className="mt-10 border border-ink-200 bg-paper p-6 text-sm leading-relaxed text-ink-600">
        <h2 className="font-display text-lg font-semibold text-ink-900">Finding your exact {s.name} ground snow load</h2>
        <p className="mt-2">
          The number above is a planning value, not a permit value. For {s.name}, get your site&apos;s design
          ground snow load from the <a href="https://ascehazardtool.org" target="_blank" rel="noopener noreferrer" className="font-medium text-frost-700 hover:underline">ASCE 7 Hazard Tool</a> or
          your local building department. Many {s.name} jurisdictions adopt a published county or town value.
          {s.caseStudy && " Because elevation drives the value here, two nearby sites can differ a lot, so always use the value for your exact address."}
        </p>
        {s.authority && (
          <p className="mt-3">
            <strong className="font-medium text-ink-700">Governing source.</strong> {s.authority.text}{" "}
            <a href={s.authority.href} target="_blank" rel="noopener noreferrer" className="font-medium text-frost-700 hover:underline">{s.authority.linkText}</a>
          </p>
        )}
      </section>

      {towns && <TownSnowList table={towns} stateName={s.name} />}

      <section className="mt-8">
        <h2 className="text-sm font-semibold text-ink-700">Calculate by roof type</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {ROOF_TYPES.map((rt) => (
            <Link key={rt.slug} href={`/calculators/${rt.slug}`} className={linkCls}>{rt.name}</Link>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-semibold text-ink-700">{s.name} snow load guides</h2>
        <ul className="mt-3 space-y-1.5 text-[15px] leading-6">
          {guides.map((g) => (
            <li key={g.slug}>
              <Link href={`/blog/${g.slug}`} className="font-medium text-ink-900 underline decoration-ink-300 underline-offset-4 hover:decoration-frost-500">{g.title}</Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-semibold text-ink-700">States with a similar ground snow load</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {similar.map((x) => (
            <Link key={x.slug} href={`/states/${x.slug}`} className={linkCls}>{x.name}</Link>
          ))}
          <Link href="/states" className={linkCls}>All states</Link>
        </div>
      </section>
    </div>
  );
}
