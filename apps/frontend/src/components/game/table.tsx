import { useEffect, useEffectEvent, useState, type Dispatch, type ReactNode } from 'react';
import { matchOver, roundDone, scoreHand, total, winner } from '@api-starter-kit/engine';
import type { Card as CardT, MatchAction, MatchState, PlayerId, Rules } from '@api-starter-kit/engine';
import { Button } from '@components/ui/button';
import { Card } from './card';
import { ScorePanel } from './score-panel';

const NAMES = ['Joueur 1', 'Joueur 2'] as const;
const fmt = (n: number) => n.toLocaleString('fr-FR');
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// Couleur de chaque joueur. Classes écrites en entier : `text-${c}` ne serait jamais généré par Tailwind.
const P_TEXT = ['text-blue-custom', 'text-red-custom'] as const;
const P_BG = ['bg-blue-custom', 'bg-red-custom'] as const;
const P_BORDER = ['border-blue-custom', 'border-red-custom'] as const;

// Sans couleur de bordure : chaque usage ajoute la sienne (deux `border-<couleur>` se contrediraient).
const PANEL = 'rounded-[14px] border-4 bg-dark-custom/85 shadow-[8px_8px_0_#000] backdrop-blur-[3px]';
const GHOST =
  'cursor-pointer rounded-md border-2 border-white bg-dark-custom/75 px-3 py-1 font-display text-lg tracking-wider uppercase transition hover:-translate-y-px';
const SHADOW_TEXT = '[text-shadow:0_2px_0_#000]';

interface Props {
  rules: Rules;
  match: MatchState;
  dispatch: Dispatch<MatchAction>;
  onNewMatch: () => void;
  /** Appelé à chaque pose (ou fin de chrono) : point d'accroche de l'arène et des danses, plus tard. */
  onPlayed?: (p: PlayerId) => void;
}

/**
 * Un seul écran pour deux joueurs : on joue à tour de rôle, avec un écran « Prêt ? » entre les deux
 * pour ne pas voir la main de l'autre. Le moteur, lui, laisse chaque joueur jouer indépendamment
 * (en réseau, les deux joueront en même temps sur leur appareil).
 */
export function Table({ rules, match, dispatch, onNewMatch, onPlayed }: Props) {
  const { maxPlay, maxDiscards, maxDiscardCards, rounds, turnSeconds } = rules.game;

  // Tour en cours : à qui, dans quelle manche. Null entre deux tours.
  const [turn, setTurn] = useState<{ p: PlayerId; round: number } | null>(null);
  // Temps restant au joueur actif, en millisecondes.
  const [leftMs, setLeftMs] = useState(0);
  // Joueur dont on montre la main qui vient d'être posée.
  const [showing, setShowing] = useState<PlayerId | null>(null);

  // Qui commence alterne à chaque manche.
  const first = (match.round % 2) as PlayerId;
  const order: PlayerId[] = [first, (1 - first) as PlayerId];
  const active = order.find((p) => match.players[p].played === null) ?? null;
  const done = roundDone(match);
  const over = matchOver(match, rules);

  // L'écran affiché se déduit de l'état : rien à garder en double.
  let mode: 'ready' | 'turn' | 'result' | 'round';
  if (showing !== null) mode = 'result';
  else if (active === null) mode = 'round';
  else if (turn && turn.p === active && turn.round === match.round) mode = 'turn';
  else mode = 'ready';

  const commit = (p: PlayerId, type: 'play' | 'timeout') => {
    dispatch({ type, p, rules });
    setTurn(null);
    setShowing(p);
    onPlayed?.(p);
  };

  // Lu par l'intervalle sans le relancer à chaque rendu : il voit toujours la dernière version de `commit`.
  const onTimeout = useEffectEvent((p: PlayerId) => commit(p, 'timeout'));

  // Chrono du joueur actif. L'heure se lit ici, dans l'effet, jamais pendant le rendu (qui doit rester pur) :
  // l'échéance est fixée au démarrage du tour, puis un tick toutes les 200 ms met à jour le temps restant
  // et force la pose quand il tombe à zéro.
  useEffect(() => {
    if (!turn) return;
    const deadline = Date.now() + turnSeconds * 1000;
    const id = window.setInterval(() => {
      const rest = deadline - Date.now();
      setLeftMs(Math.max(0, rest));
      if (rest <= 0) onTimeout(turn.p);
    }, 200);
    return () => window.clearInterval(id);
  }, [turn, turnSeconds]);

  const start = () => {
    if (active === null) return;
    setLeftMs(turnSeconds * 1000);
    setTurn({ p: active, round: match.round });
  };

  const left = mode === 'turn' ? Math.ceil(leftMs / 1000) : turnSeconds;
  const fraction = mode === 'turn' ? leftMs / (turnSeconds * 1000) : 1;

  // Ce qu'on montre dans le panneau de calcul : la sélection en cours, ou la main posée.
  const me = mode === 'turn' && active !== null ? match.players[active] : null;
  const selectedCards = me ? me.selected.map((id) => me.hand.find((c) => c.id === id)).filter((c) => c !== undefined) : [];
  const shownP: PlayerId | null = mode === 'result' ? showing : mode === 'turn' ? active : null;
  const shownPl = shownP !== null ? match.players[shownP] : null;
  const shown: CardT[] = mode === 'result' ? (shownPl?.played ?? []) : selectedCards.slice(0, maxPlay);
  const result = scoreHand(shown, rules);
  // Colonne de droite du tapis : le calcul (pendant le tour, ou d'une main posée), ou le bilan de manche.
  const side = mode === 'turn' || mode === 'round' || (mode === 'result' && shown.length > 0);

  const totals = match.players.map(total);
  const best = Math.max(1, ...totals);
  const win = winner(match, rules);

  const n = me?.selected.length ?? 0;
  const discardsLeft = me ? Math.max(0, maxDiscards - me.discardsUsed) : 0;
  const canDiscard = !!me && n > 0 && n <= maxDiscardCards && discardsLeft > 0 && me.drawPile.length >= n;
  const canPlay = !!me && n > 0 && n <= maxPlay;
  const maxSelect = Math.max(maxPlay, maxDiscardCards);

  return (
    <div className="flex flex-1 flex-col gap-5 text-white">
      {/* ─── HUD : deux barres façon jeu de combat, chrono au centre ─── */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-3 sm:gap-6">
        {([0, 1] as const).map((p) => (
          <div
            key={p}
            className={`flex min-w-0 flex-col gap-1 ${p === 0 ? 'col-start-1' : 'col-start-3 text-right'} row-start-1`}
          >
            <div
              className={`flex items-baseline justify-between font-display text-base tracking-wider uppercase sm:text-2xl ${SHADOW_TEXT} ${p === 1 ? 'flex-row-reverse' : ''}`}
            >
              <span>{NAMES[p]}</span>
              <b className="text-xl font-normal text-primary tabular-nums sm:text-3xl">{fmt(totals[p])}</b>
            </div>
            <div
              className={`flex h-3.5 border-2 bg-dark-custom/70 shadow-[4px_4px_0_#000] sm:h-5.5 sm:border-3 ${p === 1 ? 'justify-end' : ''} ${active === p && mode === 'turn' ? 'border-primary' : 'border-white'}`}
            >
              <div
                className={`h-full transition-[width] duration-500 ${P_BG[p]}`}
                style={{ width: `${(totals[p] / best) * 100}%` }}
              />
            </div>
            <div className={`font-display text-sm tracking-wider text-white/80 uppercase sm:text-base ${SHADOW_TEXT}`}>
              Défausses{' '}
              <b className="font-normal text-white tabular-nums">
                {Math.max(0, maxDiscards - match.players[p].discardsUsed)}/{maxDiscards}
              </b>
            </div>
          </div>
        ))}

        <div className="col-start-2 row-start-1 flex min-w-[70px] flex-col items-center sm:min-w-[120px]">
          <div className={`font-display text-sm tracking-widest text-white/80 uppercase sm:text-lg ${SHADOW_TEXT}`}>
            Manche{' '}
            <b className="font-normal text-white tabular-nums">
              {Math.min(match.round + 1, rounds)}/{rounds}
            </b>
          </div>
          <div
            className={`px-3 font-display text-4xl leading-none tabular-nums [text-shadow:0_4px_0_#000] sm:text-6xl ${
              mode !== 'turn' ? 'text-white/50' : left <= 5 ? 'animate-pulse text-red-custom' : 'text-primary'
            }`}
          >
            {clock(left)}
          </div>
          <div className="h-1.5 w-full bg-white/15">
            <div className="h-full bg-primary transition-[width] duration-200 ease-linear" style={{ width: `${fraction * 100}%` }} />
          </div>
        </div>
      </div>

      {/* ─── Le tapis : tableau des manches et cartes posées à gauche, calcul ou bilan à droite ─── */}
      <section
        className={`${PANEL} mx-auto grid w-full gap-x-6 gap-y-3 border-white p-3.5 ${side ? 'max-w-4xl md:grid-cols-2' : 'max-w-2xl'}`}
      >
        <div className="flex min-w-0 flex-col gap-3">
          <Scoreboard match={match} rounds={rounds} />

          {(mode === 'turn' || mode === 'result') && shownP !== null && (
            <>
              <div className={`border-t-2 border-white/20 pt-2 font-display text-2xl tracking-wider uppercase ${P_TEXT[shownP]}`}>
                {NAMES[shownP]}
                {mode === 'result' && shownPl?.timedOut ? ' · temps écoulé' : ''}
              </div>
              <div className="flex min-h-16 flex-wrap items-center justify-center gap-1.5" aria-label="Cartes posées">
                {shown.length === 0 ? (
                  <p className="font-display text-xl tracking-wider text-muted-foreground uppercase">
                    {mode === 'turn' ? `Choisis jusqu'à ${maxPlay} cartes` : 'Aucune carte posée : 0'}
                  </p>
                ) : (
                  shown.map((c) => (
                    <Card
                      key={c.id}
                      card={c}
                      suit={rules.suits[c.suit]}
                      size="played"
                      scoring={result.scoringIds.includes(c.id)}
                      dimmed={!result.scoringIds.includes(c.id)}
                    />
                  ))
                )}
              </div>
            </>
          )}
        </div>

        {side && mode !== 'round' && <ScorePanel result={result} rules={rules} preview={mode === 'turn'} />}
        {mode === 'round' && <RoundRecap match={match} rules={rules} />}
      </section>

      {/* ─── En bas : la main du joueur actif, ou l'écran entre deux tours ─── */}
      <section className="mx-auto mt-auto flex w-full max-w-5xl flex-col gap-3 pb-4">
        {mode === 'turn' && me && active !== null ? (
          <>
            <div
              className="flex min-h-[104px] justify-center gap-2.5 pt-[18px] max-sm:gap-0 max-sm:-space-x-1.5 sm:min-h-[158px]"
              aria-label={`Main de ${NAMES[active]}`}
            >
              {me.hand.map((c) => {
                const idx = me.selected.indexOf(c.id);
                return (
                  <Card
                    key={c.id}
                    card={c}
                    suit={rules.suits[c.suit]}
                    selected={idx >= 0}
                    order={idx >= 0 ? idx + 1 : undefined}
                    onClick={() => dispatch({ type: 'toggle', p: active, id: c.id, max: maxSelect })}
                  />
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button type="button" className={GHOST} onClick={() => dispatch({ type: 'sort', p: active, by: 'rank' })}>
                Trier rang
              </button>
              <button type="button" className={GHOST} onClick={() => dispatch({ type: 'sort', p: active, by: 'suit' })}>
                Trier famille
              </button>
              <span className="w-6 max-sm:hidden" />
              <span
                className={`min-w-[52px] rounded-md border-3 px-2.5 py-1.5 text-center font-display text-xl leading-none tabular-nums shadow-[0_5px_0_#000] ${
                  discardsLeft === 0 ? 'border-red-custom text-red-custom' : 'border-blue-custom text-white'
                } bg-dark-custom`}
                aria-label={`${discardsLeft} défausses restantes sur ${maxDiscards}`}
              >
                {discardsLeft}/{maxDiscards}
              </span>
              <Button
                variant="secondary"
                size="lg"
                className="font-display tracking-wider uppercase"
                disabled={!canDiscard}
                onClick={() => dispatch({ type: 'discard', p: active, rules })}
              >
                Défausser{n > 0 ? ` (${n})` : ''}
              </Button>
              <Button
                variant="alternative"
                size="lg"
                className="font-display tracking-wider"
                disabled={!canPlay}
                onClick={() => commit(active, 'play')}
              >
                Poser{n > 0 ? ` (${Math.min(n, maxPlay)})` : ''}
              </Button>
            </div>

            {n > maxPlay && (
              <p className={`text-center text-sm text-primary ${SHADOW_TEXT}`}>
                Plus de {maxPlay} cartes : tu peux défausser, pas poser.
              </p>
            )}
          </>
        ) : (
          <Gate>
            {mode === 'ready' && active !== null && (
              <div className={`${PANEL} ${P_BORDER[active]} flex flex-col items-center gap-2.5 px-7 py-4.5 text-center`}>
                <div className={`font-display text-3xl leading-none uppercase sm:text-4xl ${P_TEXT[active]}`}>
                  Manche {match.round + 1} · {NAMES[active]}
                </div>
                <p className="text-sm text-white/80">
                  {turnSeconds} secondes pour choisir, défausser et poser. L'autre joueur regarde ailleurs !
                </p>
                <Button variant="alternative" size="lg" className="font-display tracking-wider" onClick={start} autoFocus>
                  C'est parti
                </Button>
              </div>
            )}

            {mode === 'result' && (
              <Button
                variant="alternative"
                size="lg"
                className="font-display tracking-wider"
                onClick={() => setShowing(null)}
                autoFocus
              >
                {active !== null ? `Au tour de ${NAMES[active]}` : 'Bilan de la manche'}
              </Button>
            )}

            {mode === 'round' && over && (
              <div className={`${PANEL} border-white flex flex-col items-center gap-2.5 px-7 py-4.5 text-center`}>
                <div className={`font-display text-3xl leading-none uppercase sm:text-4xl ${win === null ? '' : P_TEXT[win]}`}>
                  {win === null ? 'Égalité !' : `${NAMES[win]} gagne !`} {fmt(totals[0])} – {fmt(totals[1])}
                </div>
                <Button variant="alternative" size="lg" className="font-display tracking-wider" onClick={onNewMatch} autoFocus>
                  Nouveau match
                </Button>
              </div>
            )}

            {mode === 'round' && !over && (
              <Button
                variant="alternative"
                size="lg"
                className="font-display tracking-wider"
                disabled={!done}
                onClick={() => dispatch({ type: 'nextRound', rules })}
                autoFocus
              >
                Manche {match.round + 2}
              </Button>
            )}
          </Gate>
        )}
      </section>
    </div>
  );
}

function Gate({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex max-w-xl flex-col items-center">{children}</div>;
}

function Scoreboard({ match, rounds }: { match: MatchState; rounds: number }) {
  return (
    <table className="w-full table-fixed border-collapse text-xs sm:text-sm" aria-label="Scores par manche">
      <thead>
        <tr>
          <th className="w-8" />
          {Array.from({ length: rounds }, (_, r) => (
            <th
              key={r}
              className={`px-1 py-0.5 text-[11px] font-bold tracking-wider ${r === match.round ? 'text-primary' : 'text-muted-foreground'}`}
            >
              M{r + 1}
            </th>
          ))}
          <th className="px-1 py-0.5 text-[11px] font-bold tracking-wider text-muted-foreground">Total</th>
        </tr>
      </thead>
      <tbody>
        {([0, 1] as const).map((p) => (
          <tr key={p}>
            <th className={`font-display text-lg font-normal ${P_TEXT[p]}`}>J{p + 1}</th>
            {Array.from({ length: rounds }, (_, r) => {
              const s = match.players[p].scores[r];
              return (
                <td key={r} className="border-2 border-dark-custom bg-white/5 px-1 py-0.5 text-center tabular-nums">
                  {s === undefined ? '·' : fmt(s)}
                </td>
              );
            })}
            <td className="border-2 border-dark-custom bg-white/5 px-1 py-0.5 text-center text-primary tabular-nums">
              <b>{fmt(total(match.players[p]))}</b>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function RoundRecap({ match, rules }: { match: MatchState; rules: Rules }) {
  const s = ([0, 1] as const).map((p) => match.players[p].scores[match.round] ?? 0);
  const lead = s[0] === s[1] ? null : s[0] > s[1] ? 0 : 1;
  return (
    <div className="flex flex-col gap-1.5 border-t-2 border-white/20 pt-2.5 md:border-t-0 md:pt-0">
      <div className="font-display text-2xl tracking-wide text-primary uppercase">
        Manche {match.round + 1} · {lead === null ? 'égalité' : `${NAMES[lead]} la remporte`}
      </div>
      {([0, 1] as const).map((p) => {
        const pl = match.players[p];
        const res = scoreHand(pl.played ?? [], rules);
        const what = pl.played?.length ? (res.hand ? rules.hands[res.hand].label : '—') : 'rien posé';
        return (
          <div
            key={p}
            className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-baseline gap-2.5 border-l-4 bg-white/5 px-2.5 py-1.5 ${P_BORDER[p]}`}
          >
            <span className="font-display text-xl uppercase">{NAMES[p]}</span>
            <span className="truncate text-sm text-muted-foreground">
              {what}
              {pl.timedOut ? ' · temps écoulé' : ''}
            </span>
            <b className="text-xl tabular-nums">{fmt(s[p])}</b>
          </div>
        );
      })}
    </div>
  );
}
