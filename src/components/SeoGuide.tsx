import Link from "next/link";
import type { Guide } from "@/data/seo-pages";
import { NearbyCanvas } from "@/features/p2p/NearbyCanvas";
import { GlobalWorkbench } from "@/features/vault/GlobalWorkbench";
import { CodeStudio } from "@/features/studio/CodeStudio";
import { absoluteUrl } from "@/lib/site";

export function SeoGuide({ guide, prefix }: { guide: Guide; prefix: string }) {
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faqs.map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };

  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "BlinkDrop", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: prefix, item: absoluteUrl(`/${prefix}`) },
      {
        "@type": "ListItem",
        position: 3,
        name: guide.title,
        item: absoluteUrl(`/${prefix}/${guide.slug}`),
      },
    ],
  };

  return (
    <main>
      <article>
        <header className="mx-auto max-w-[960px] px-5 pb-10 pt-12 text-center">
          <nav className="eyebrow" aria-label="Breadcrumb">
            <Link href="/">BLINKDROP</Link> / {prefix.toUpperCase()} / {guide.slug.toUpperCase()}
          </nav>
          <h1 className="mb-0 mt-5 text-balance text-4xl font-medium leading-tight tracking-[-.05em] md:text-5xl">
            {guide.title}
          </h1>
          <p className="mx-auto mt-5 max-w-[750px] text-pretty text-[13px] leading-7 text-secondary">
            {guide.intro}
          </p>
        </header>

        <div className="px-4 md:px-8">
          {guide.workbench === "nearby" ? (
            <NearbyCanvas />
          ) : guide.workbench === "code" ? (
            <CodeStudio />
          ) : (
            <GlobalWorkbench />
          )}
        </div>

        <div className="mx-auto max-w-[960px] px-5">
          <dl className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-hairline bg-hairline sm:grid-cols-2 lg:grid-cols-4">
            {guide.facts.map(([term, value]) => (
              <div key={term} className="bg-surface p-4">
                <dt className="eyebrow">{term}</dt>
                <dd className="m-0 mt-2 text-[11px] leading-5 text-secondary">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-16 grid gap-10 md:grid-cols-2">
            {guide.sections.map((section, index) => (
              <section key={section.heading}>
                <p className="eyebrow">0{index + 1} / FIELD NOTES</p>
                <h2 className="mb-0 mt-3 text-2xl font-medium tracking-[-.035em]">
                  {section.heading}
                </h2>
                <p className="text-pretty text-[12px] leading-7 text-secondary">{section.body}</p>
                {section.bullets && (
                  <ul className="mt-4 space-y-2 pl-4 text-[11px] leading-6 text-muted">
                    {section.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          {guide.comparison && (
            <section className="mt-16">
              <p className="eyebrow">CAPABILITY COMPARISON</p>
              <h2 className="mb-0 mt-3 text-2xl font-medium tracking-[-.035em]">
                {guide.comparison.caption}
              </h2>
              <div className="mt-5 overflow-x-auto rounded-2xl border border-hairline bg-surface p-2">
                <table className="w-full min-w-[580px] border-collapse text-left text-[11px]">
                  <thead>
                    <tr>
                      {guide.comparison.headers.map((header) => (
                        <th key={header} className="border-b border-hairline p-3 font-medium text-muted">
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {guide.comparison.rows.map((row) => (
                      <tr key={row[0]}>
                        {row.map((cell, index) => (
                          <td
                            key={index}
                            className={`border-b border-hairline p-3 last:border-0 ${
                              index === 0 ? "text-primary" : "text-secondary"
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-[9px] leading-5 text-muted">
                Factual product-orientation summary, not a guarantee or independent security audit.
                Review vendor documentation and current plans for your requirements.
              </p>
            </section>
          )}

          <section className="mt-16">
            <p className="eyebrow">FAQ / {guide.slug.toUpperCase()}</p>
            <div className="mt-4 border-t border-hairline">
              {guide.faqs.map(([question, answer]) => (
                <details key={question} className="group border-b border-hairline py-5">
                  <summary className="cursor-pointer list-none text-[13px] font-medium text-primary">
                    {question}
                    <span className="float-right text-muted transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mb-0 mt-3 max-w-2xl text-pretty text-[12px] leading-6 text-secondary">
                    {answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        </div>
      </article>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs) }}
      />
    </main>
  );
}
