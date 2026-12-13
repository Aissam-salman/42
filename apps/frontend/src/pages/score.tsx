import { useEffect, useState } from 'react'
import { Check, Trophy } from 'lucide-react'
import { getUserStats } from '@lib/api'
import { assetUrl } from '@lib/client'
import { useUserStore } from '@stores/auth-store'

const MATCH_ACHIEVEMENTS = [1, 10, 50] as const

type StatsData = NonNullable<Awaited<ReturnType<typeof getUserStats>>[0]>['data']
type MatchResult = StatsData['history'][number]['result']

const RESULT_STYLE: Record<MatchResult, { label: string; border: string; text: string }> = {
  WIN: { label: 'Victoire', border: 'border-yellow-custom', text: 'text-yellow-custom' },
  LOSS: { label: 'Défaite', border: 'border-red-custom', text: 'text-red-custom' },
  DRAW: { label: 'Égalité', border: 'border-blue-custom', text: 'text-blue-custom' },
}

const DATE_FORMAT = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

function formatDate(iso: string | null): string {
  if (!iso) return '—'
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '—' : DATE_FORMAT.format(date)
}

const Score = () => {
  const user = useUserStore((state) => state.user)
  const [stats, setStats] = useState<StatsData | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getUserStats().then(([res, err]) => {
      if (!active) return
      if (err || !res) {
        setError('Impossible de charger vos statistiques.')
        return
      }
      setStats(res.data)
    })
    return () => {
      active = false
    }
  }, [])

  return (
    <main className="relative isolate flex flex-1 flex-col items-center gap-6 overflow-y-auto p-6">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="background_split" />
      </div>

      <h1 className="text-center text-6xl text-white uppercase shadow_custom sm:text-8xl">
        Score
      </h1>

      <section className="panel flex w-full max-w-2xl flex-col gap-6 border-yellow-custom p-6 text-white">
        {error ? (
          <p role="alert" className="py-8 text-center font-bold text-red-custom">
            {error}
          </p>
        ) : !stats ? (
          <p className="py-8 text-center text-white/70">Chargement…</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border-2 border-white/15 bg-white/5 p-4 text-center">
                <p className="font-display text-4xl text-white tabular-nums">{stats.matches}</p>
                <p className="font-display text-lg tracking-wide text-white/70 uppercase">
                  Parties
                </p>
              </div>
              <div className="rounded-lg border-2 border-yellow-custom/40 bg-white/5 p-4 text-center">
                <p className="font-display text-4xl text-yellow-custom tabular-nums">
                  {stats.wins}
                </p>
                <p className="font-display text-lg tracking-wide text-white/70 uppercase">
                  Victoires
                </p>
              </div>
              <div className="rounded-lg border-2 border-red-custom/40 bg-white/5 p-4 text-center">
                <p className="font-display text-4xl text-red-custom tabular-nums">{stats.losses}</p>
                <p className="font-display text-lg tracking-wide text-white/70 uppercase">
                  Défaites
                </p>
              </div>
              <div className="rounded-lg border-2 border-blue-custom/40 bg-white/5 p-4 text-center">
                <p className="font-display text-4xl text-blue-custom tabular-nums">{stats.draws}</p>
                <p className="font-display text-lg tracking-wide text-white/70 uppercase">
                  Égalités
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <h2 className="text-2xl tracking-wide text-yellow-custom uppercase">Succès</h2>
              <div className="grid grid-cols-3 gap-3">
                {MATCH_ACHIEVEMENTS.map((target) => {
                  const done = stats.matches >= target
                  const progress = Math.min(stats.matches, target)
                  return (
                    <div
                      key={target}
                      className={`flex flex-col items-center gap-1 rounded-lg border-2 p-3 text-center ${
                        done
                          ? 'border-yellow-custom bg-yellow-custom/15 text-yellow-custom'
                          : 'border-white/15 bg-white/5 text-white/60'
                      }`}
                    >
                      {done ? <Check className="size-5" /> : <Trophy className="size-5" />}
                      <p className="font-display text-2xl leading-none tabular-nums">
                        {done ? 'Validé' : `${progress} / ${target}`}
                      </p>
                      <p className="text-xs uppercase">{target} parties</p>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <h2 className="text-2xl tracking-wide text-yellow-custom uppercase">
                Derniers matchs
              </h2>

              {stats.history.length === 0 ? (
                <p className="py-4 text-center text-white/70">
                  Aucune partie terminée pour le moment.
                </p>
              ) : (
                <ul className="flex flex-col gap-2" aria-label="Derniers matchs">
                  {stats.history.map((match) => {
                    const style = RESULT_STYLE[match.result]
                    return (
                      <li
                        key={match.gameId}
                        className={`flex items-center gap-3 border-l-4 ${style.border} bg-white/5 px-4 py-3`}
                      >
                        {match.opponent?.avatarUrl ? (
                          <img
                            src={assetUrl(match.opponent.avatarUrl)}
                            alt=""
                            className="size-10 shrink-0 rounded-full object-cover"
                          />
                        ) : (
                          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/15 font-bold uppercase">
                            {match.opponent?.initials ?? '?'}
                          </span>
                        )}

                        <div className="min-w-0 flex-1">
                          <p className="truncate font-display text-2xl leading-tight uppercase">
                            vs {match.opponent?.nickname ?? 'Compte supprimé'}
                          </p>
                          <p className="text-xs text-white/60">
                            {formatDate(match.finishedAt ?? match.startedAt)}
                          </p>
                        </div>

                        <span
                          className={`shrink-0 font-display text-2xl tracking-wide uppercase ${style.text}`}
                        >
                          {style.label}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>

            <div className="flex flex-col gap-3">
              <h2 className="text-2xl tracking-wide text-yellow-custom uppercase">Classement</h2>

              {stats.leaderboard.length === 0 ? (
                <p className="py-4 text-center text-white/70">
                  Aucun joueur classé pour le moment.
                </p>
              ) : (
                <ul className="flex flex-col gap-2" aria-label="Classement">
                  {stats.leaderboard.map((entry, index) => {
                    const isSelf = entry.id === user?.id
                    const hasGap = index > 0 && entry.rank > stats.leaderboard[index - 1].rank + 1
                    return (
                      <li key={entry.id} className="flex flex-col gap-2">
                        {hasGap && (
                          <span
                            aria-hidden="true"
                            className="text-center text-sm tracking-widest text-white/40"
                          >
                            ···
                          </span>
                        )}
                        <div
                          className={`flex items-center gap-3 border-l-4 px-4 py-3 ${
                            isSelf
                              ? 'border-yellow-custom bg-yellow-custom/15'
                              : 'border-white/30 bg-white/5'
                          }`}
                        >
                          <span className="w-8 shrink-0 font-display text-2xl text-yellow-custom tabular-nums">
                            #{entry.rank}
                          </span>
                          {entry.avatarUrl ? (
                            <img
                              src={assetUrl(entry.avatarUrl)}
                              alt=""
                              className="size-10 shrink-0 rounded-full object-cover"
                            />
                          ) : (
                            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/15 font-bold uppercase">
                              {entry.initials}
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-display text-2xl leading-tight uppercase">
                              {entry.nickname}
                              {isSelf ? ' (Vous)' : ''}
                            </p>
                            <p className="text-xs text-white/60">
                              {entry.matches} {entry.matches > 1 ? 'parties' : 'partie'}
                            </p>
                          </div>
                          <span className="shrink-0 font-display text-2xl tracking-wide text-yellow-custom uppercase tabular-nums">
                            {entry.wins} {entry.wins > 1 ? 'victoires' : 'victoire'}
                          </span>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </>
        )}
      </section>
    </main>
  )
}

export default Score
