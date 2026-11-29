import Link from "next/link";
import type { Blok, JuridischDocument } from "@/app/lib/juridisch/types";

// Zet e-mailadressen en autoriteitpersoonsgegevens.nl in de tekst om in links.
const LINKS = /([\w.+-]+@[\w-]+(?:\.[\w-]+)+|autoriteitpersoonsgegevens\.nl)/g;
const linkKlasse = "font-medium text-primary hover:underline";

function Tekst({ t }: { t: string }) {
  return (
    <>
      {t.split(LINKS).map((deel, i) =>
        i % 2 === 0 ? (
          deel
        ) : deel.includes("@") ? (
          <a key={i} href={`mailto:${deel}`} className={linkKlasse}>
            {deel}
          </a>
        ) : (
          <a key={i} href={`https://www.${deel}`} className={linkKlasse} rel="noopener noreferrer" target="_blank">
            {deel}
          </a>
        )
      )}
    </>
  );
}

function BlokWeergave({ blok }: { blok: Blok }) {
  switch (blok.k) {
    case "p":
      return (
        <p>
          <Tekst t={blok.t} />
        </p>
      );
    case "clause":
      return (
        <p className="grid grid-cols-[3rem_minmax(0,1fr)] gap-x-2 sm:grid-cols-[3.5rem_minmax(0,1fr)]">
          <span className="font-semibold tabular-nums text-foreground">{blok.nr}</span>
          <span>
            <Tekst t={blok.t} />
          </span>
        </p>
      );
    case "list":
      return (
        <ul className="list-disc space-y-1.5 pl-6">
          {blok.items.map((x) => (
            <li key={x}>
              <Tekst t={x} />
            </li>
          ))}
        </ul>
      );
    case "def":
      return (
        <dl className="grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)]">
          {blok.items.map(([term, tekst]) => (
            <div key={term} className="contents">
              <dt className="font-semibold text-foreground">{term}</dt>
              <dd className="mb-2 sm:mb-0">
                <Tekst t={tekst} />
              </dd>
            </div>
          ))}
        </dl>
      );
    case "citaat":
      return (
        <blockquote className="rounded-lg border-l-4 border-primary bg-secondary/50 px-4 py-3">
          <Tekst t={blok.t} />
        </blockquote>
      );
    case "tabel":
      return (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[34rem] border-collapse text-left text-sm sm:text-base">
            <thead className="bg-secondary/60">
              <tr>
                {blok.kop.map((k) => (
                  <th key={k} scope="col" className="px-3 py-2 font-semibold text-foreground">
                    {k}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {blok.rijen.map((rij) => (
                <tr key={rij[0]} className="align-top">
                  {rij.map((cel, i) =>
                    i === 0 ? (
                      <th key={i} scope="row" className="px-3 py-2 font-semibold text-foreground">
                        {cel}
                      </th>
                    ) : (
                      <td key={i} className="px-3 py-2">
                        <Tekst t={cel} />
                      </td>
                    )
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

export function JuridischDocumentWeergave({ doc, inhoudsopgave = false }: { doc: JuridischDocument; inhoudsopgave?: boolean }) {
  const hoofd = doc.secties.filter((s) => s.niveau === 2);
  return (
    <>
      <div className="border-b border-border pb-8">
        <h1 className="text-3xl font-bold tracking-tight text-balance text-foreground sm:text-4xl">{doc.titel}</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Versie {doc.versie} · geldig vanaf <time dateTime={doc.geldigVanaf.iso}>{doc.geldigVanaf.tekst}</time>
        </p>
      </div>

      {inhoudsopgave && (
        <nav aria-label="Inhoud" className="mt-8 rounded-lg border border-border bg-secondary/30 p-4">
          <p className="text-sm font-semibold text-foreground">Inhoud</p>
          <ol className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            {hoofd.map((s) => (
              <li key={s.id}>
                <Link href={`#${s.id}`} className="inline-flex min-h-8 items-center text-foreground/90 hover:text-primary hover:underline">
                  {s.titel}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div className="mt-10 flex flex-col gap-10">
        {doc.secties.map((s) => {
          const Kop = s.niveau === 2 ? "h2" : "h3";
          return (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-kop`} className={s.niveau === 3 ? "-mt-4" : undefined}>
              <Kop id={`${s.id}-kop`} className={s.niveau === 2 ? "text-xl font-semibold text-foreground sm:text-2xl" : "text-lg font-semibold text-foreground"}>
                {s.titel}
              </Kop>
              <div className="mt-3 flex flex-col gap-4 text-base leading-relaxed text-foreground/90">
                {s.blokken.map((b, i) => (
                  <BlokWeergave key={i} blok={b} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
