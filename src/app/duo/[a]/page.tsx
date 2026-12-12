import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DuoStart } from "@/components/duo";
import { getPcmAttempt, readDuoToken } from "@/lib/duo";

export const metadata: Metadata = {
  title: "Vous deux : comparez vos façons de fonctionner",
  robots: { index: false, follow: false },
};

export default async function DuoInvitePage(props: PageProps<"/duo/[a]">) {
  const { a } = await props.params;
  const id = readDuoToken(a);
  const inviter = id ? await getPcmAttempt(id) : null;
  if (!inviter) notFound();

  return (
    <div className="mx-auto max-w-md px-6 py-16 text-center">
      <h1 className="text-2xl font-bold">Quelqu&apos;un veut comparer sa façon de fonctionner avec la tienne</h1>
      <p className="mt-4 text-sm text-foreground/80">
        Fais le test « Six façons ». Vous verrez ensuite ce qui vous rapproche, tous les deux.
      </p>
      <div className="mt-6">
        <DuoStart token={a} />
      </div>
      <p className="mt-4 text-xs text-muted">
        En continuant, tu acceptes que la personne qui t&apos;invite voie ta base de personnalité et, si le rapport à
        deux est débloqué, ta phase actuelle et tes signaux de stress. Tes réponses détaillées restent privées.
      </p>
    </div>
  );
}
