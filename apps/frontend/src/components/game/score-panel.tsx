import type { Rules, ScoreResult, StepKind } from '@api-starter-kit/engine';

const fmt = (n: number) =>
  Number.isInteger(n) ? n.toLocaleString('fr-FR') : n.toLocaleString('fr-FR', { maximumFractionDigits: 2 });

// Classes écrites en entier : Tailwind ne génère que les noms qu'il lit tels quels dans le code.
const STEP_BORDER: Record<StepKind, string> = {
  hand: 'border-primary',
  card: 'border-blue-custom',
  suit: 'border-red-custom',
  total: 'border-white font-black',
};

interface Props {
  result: ScoreResult;
  rules: Rules;
  /** Vrai pendant la sélection : le calcul est un aperçu, rien n'est encore posé. */
  preview: boolean;
}

/** Le calcul d'une main, étape par étape : base de la main + points des cartes = score. */
export function ScorePanel({ result, rules, preview }: Props) {
  const handLabel = result.hand ? rules.hands[result.hand].label : '—';

  return (
    <section className="min-w-0" aria-label="Calcul du score">
      <header className="flex flex-col gap-2">
        <span className="font-display text-3xl leading-none text-primary uppercase">
          {preview ? `Aperçu · ${handLabel}` : handLabel}
        </span>
        <div className="flex flex-wrap items-center gap-2.5 font-display text-3xl">
          <span className="rounded-md border-3 border-white bg-blue-custom px-3 font-sans text-xl font-black tabular-nums">
            {fmt(result.base)}
          </span>
          <span>+</span>
          <span className="rounded-md border-3 border-white bg-red-custom px-3 font-sans text-xl font-black tabular-nums">
            {fmt(result.cardPoints)}
          </span>
          <span>=</span>
          <span className="text-5xl leading-none text-primary tabular-nums [text-shadow:0_3px_0_#000]">
            {fmt(result.score)}
          </span>
        </div>
      </header>

      {result.steps.length > 0 ? (
        // Le détail prend trop de place sur téléphone : on ne garde que la formule.
        <ol className="mt-3.5 flex max-h-48 flex-col gap-0.5 overflow-y-auto text-sm max-md:hidden">
          {result.steps.map((s, i) => (
            <li
              key={i}
              className={`grid grid-cols-[minmax(0,1fr)_auto_90px] gap-2.5 border-l-4 bg-white/5 px-2 py-1 ${STEP_BORDER[s.kind]}`}
            >
              <span className="truncate">{s.label}</span>
              <span className="text-muted-foreground">{s.effect}</span>
              <span className="text-right tabular-nums">{fmt(s.points)}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">Sélectionne des cartes pour voir le calcul.</p>
      )}
    </section>
  );
}
