import Link from "next/link";
import { Icon } from "@/components/icons";
import { Section, Container } from "@/components/section";
import { convexMutate } from "@/lib/convex-server";

export const metadata = {
  title: "Disiscrizione newsletter",
  robots: { index: false, follow: false },
};

/** Pagina dinamica: il token arriva dalla query string e viene consumato subito. */
export const instant = false;

/**
 * Disiscrizione in un click dal link presente in ogni email.
 * La disiscrizione è idempotente: se il token non esiste mostriamo un avviso.
 */
export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  let ok = false;
  let email: string | null = null;
  let error = "";

  if (!token) {
    error = "Link non valido: manca il codice di disiscrizione.";
  } else {
    try {
      const result = (await convexMutate("newsletter:unsubscribeByToken", { token })) as {
        ok: boolean;
        email: string | null;
      };
      ok = result.ok;
      email = result.email;
      if (!ok) error = "Questo link non è più valido: l'indirizzo potrebbe essere già stato disiscritto.";
    } catch {
      error = "Non è stato possibile completare la disiscrizione. Riprova più tardi o scrivici una email.";
    }
  }

  return (
    <Section className="pt-40 pb-24">
      <Container>
        <div className="mx-auto max-w-xl text-center">
          <span className="mb-6 flex h-14 w-14 items-center justify-center rounded-full border border-border mx-auto">
            <Icon name={ok ? "check" : "close"} size={22} />
          </span>
          <h1 className="font-heading text-[2rem] leading-[1.1] md:text-[2.7rem]">
            {ok ? "Disiscrizione completata" : "Disiscrizione non riuscita"}
          </h1>
          <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
            {ok
              ? "Non riceverai più le nostre newsletter. Se cambi idea puoi iscriverti di nuovo in qualsiasi momento dal form in fondo al sito."
              : error}
          </p>
          {ok && email && (
            <p className="mt-3 font-mono text-[11px] text-muted-foreground">{email}</p>
          )}
          <div className="mt-8 flex justify-center gap-3">
            <Link
              href="/"
              className="flex h-11 items-center rounded-full bg-foreground px-6 text-xs tracking-[0.02em] text-background transition-colors hover:bg-muted-foreground"
            >
              Torna al sito
            </Link>
            {!ok && (
              <a
                href="mailto:toni@andromediaweb.it?subject=Disiscrizione%20newsletter"
                className="flex h-11 items-center rounded-full border border-border px-6 text-xs tracking-[0.02em] text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
              >
                Scrivici
              </a>
            )}
          </div>
        </div>
      </Container>
    </Section>
  );
}
