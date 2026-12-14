import Link from "next/link";
import { SITE_NAME, TIKTOK_URL } from "@/lib/site";
import { ProfiliaMark } from "@/components/profilia-mark";

export function SiteFooter() {
  return (
    <footer className="border-t border-card-border/80 bg-card/40">
      <div className="mx-auto max-w-5xl px-6 py-10">
        <div className="flex flex-col gap-8 sm:flex-row sm:justify-between">
          <div className="max-w-sm">
            <p className="flex items-center gap-2 font-semibold tracking-tight">
              <ProfiliaMark size={20} className="shrink-0" />
              {SITE_NAME}
            </p>
            <p className="mt-2 text-sm text-muted">
              Tests de personnalité et de jugement situationnel en ligne,
              pour te connaître ou t&apos;entraîner avant un entretien de
              sélection.
            </p>
          </div>
          <nav className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
            <div className="flex flex-col">
              <p className="font-medium text-foreground/80">Le site</p>
              <Link href="/tests" className="py-2 text-muted hover:text-foreground">
                Tous les tests
              </Link>
              <Link href="/guides" className="py-2 text-muted hover:text-foreground">
                Guides
              </Link>
              <Link href="/blog" className="py-2 text-muted hover:text-foreground">
                Blog
              </Link>
              <Link
                href="/pricing"
                className="py-2 text-muted hover:text-foreground"
              >
                Abonnement
              </Link>
              <Link
                href="/signup"
                className="py-2 text-muted hover:text-foreground"
              >
                Créer un compte
              </Link>
              <a
                href={TIKTOK_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2 text-muted hover:text-foreground"
              >
                Profilia sur TikTok
              </a>
            </div>
            <div className="flex flex-col">
              <p className="font-medium text-foreground/80">Informations</p>
              <Link
                href="/mentions-legales"
                className="py-2 text-muted hover:text-foreground"
              >
                Mentions légales
              </Link>
              <Link
                href="/confidentialite"
                className="py-2 text-muted hover:text-foreground"
              >
                Confidentialité
              </Link>
              <Link href="/cgv" className="py-2 text-muted hover:text-foreground">
                CGV
              </Link>
            </div>
            <div className="flex flex-col">
              <p className="font-medium text-foreground/80">Ressources</p>
              <a
                href="https://creermoncv.fr"
                className="py-2 text-muted hover:text-foreground"
              >
                Créer ton CV en ligne
              </a>
              <a
                href="https://creermoncv.fr/guides/comment-faire-un-cv"
                className="py-2 text-muted hover:text-foreground"
              >
                Conseils pour ton CV
              </a>
            </div>
          </nav>
        </div>

        <p className="mt-10 max-w-2xl text-xs leading-relaxed text-muted-foreground">
          {SITE_NAME} propose des outils d&apos;entraînement conçus par des
          psychologues spécialisés en recrutement, inspirés de formats de
          tests utilisés en psychologie du travail et dans les processus de
          sélection de plusieurs secteurs, dont l&apos;aérien. Ce site est
          indépendant et n&apos;est affilié, sponsorisé ni approuvé par
          aucune compagnie aérienne ; les tests proposés sont des créations
          originales, inspirées de formats connus, et ne reproduisent aucun
          instrument propriétaire existant.
        </p>

        <p className="mt-6 text-xs text-muted-foreground">
          © {new Date().getFullYear()} {SITE_NAME}. Tous droits réservés.
        </p>
      </div>
    </footer>
  );
}
