
import { Link } from 'react-router-dom';
import {
  Calendar,
  ChevronRight,
  MapPin,
  Trophy,
} from 'lucide-react';

import { Badge, Button, Card, StatusDot } from './ui';
import { TeamLogo } from './TeamLogo';

import {
  formatMatchDate,
  getTeamScoreDisplay,
  MATCH_STATUS_META,
} from '../utils/formatters';

function TeamRow({ team, scoreInfo, isWinner }) {
  return (
    <div className="flex items-center justify-between gap-3">

      {/* TEAM INFORMATION */}
      <div className="flex min-w-0 items-center gap-3">
        <TeamLogo team={team} size="md" />

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={`truncate text-sm font-bold ${
                isWinner ? 'text-white' : 'text-gray-200'
              }`}
            >
              {team?.name || 'TBA'}
            </span>

            {scoreInfo?.isCurrent && (
              <StatusDot color="green" pulse />
            )}
          </div>

          <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-wider text-gray-500">
            {team?.shortName || 'TBA'}
          </span>
        </div>
      </div>

      {/* SCORE */}
      {scoreInfo ? (
        <div className="shrink-0 text-right tabular-nums-score">

          <div
            className={`text-base font-extrabold tracking-tight ${
              isWinner
                ? 'text-[#00E676]'
                : scoreInfo.isCurrent
                  ? 'text-[#00E676]'
                  : 'text-white'
            }`}
          >
            {scoreInfo.allScores}
          </div>

          <div className="mt-0.5 text-[11px] font-medium text-gray-500">
            {scoreInfo.overs}
          </div>
        </div>
      ) : (
        <span className="shrink-0 text-xs font-medium text-gray-600">
          Yet to bat
        </span>
      )}
    </div>
  );
}

export function MatchCard({ match, featured = false }) {
  const statusMeta =
    MATCH_STATUS_META[match.status] || MATCH_STATUS_META.upcoming;

  const teamAScore = getTeamScoreDisplay(match, match.teamA?.id);
  const teamBScore = getTeamScoreDisplay(match, match.teamB?.id);

  const winnerId = match.result?.winnerTeamId;

  const isLive = match.status === 'live';
  const isCompleted = match.status === 'completed';
  const isUpcoming = match.status === 'upcoming';

  const footerText =
    match.result?.summary ||
    (isLive && match.target
      ? `Target: ${match.target}`
      : isLive && match.currentInningsNumber
        ? `Innings ${match.currentInningsNumber} in progress`
        : match.toss?.winnerTeamId
          ? `Toss done — ${
              match.toss.decision === 'bat'
                ? 'elected to bat'
                : 'elected to bowl'
            }`
          : formatMatchDate(match.matchDate));

  return (
    <Card
      className={`
        group relative flex h-full flex-col justify-between
        overflow-hidden rounded-2xl border border-white/[0.08]
        bg-[#101612] p-4
        transition-all duration-300
        hover:-translate-y-1 hover:border-[#00E676]/30
        hover:shadow-[0_12px_35px_rgba(0,0,0,0.25)]
        ${featured ? 'border-[#00E676]/25 bg-[#121A17]' : ''}
      `}
    >

      {/* FEATURED ACCENT */}
      {featured && (
        <div className="absolute left-0 top-0 h-0.5 w-full bg-gradient-to-r from-transparent via-[#00E676] to-transparent opacity-70" />
      )}

      <div>

        {/* MATCH HEADER */}
        <div className="mb-4 flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3">

          <div className="flex min-w-0 items-center gap-2">

            <Badge tone={statusMeta.tone}>
              <StatusDot
                color={
                  statusMeta.tone === 'red'
                    ? 'red'
                    : statusMeta.tone === 'amber'
                      ? 'amber'
                      : statusMeta.tone === 'green'
                        ? 'green'
                        : 'slate'
                }
                pulse={statusMeta.pulse}
              />
              {statusMeta.label}
            </Badge>

            <span className="shrink-0 rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-gray-400">
              {match.format}
              {match.format === 'Custom'
                ? ` ${match.oversPerInnings}ov`
                : ''}
            </span>
          </div>

          {match.seriesName && (
            <span className="max-w-[110px] truncate text-right text-[10px] font-medium text-gray-500">
              {match.seriesName}
            </span>
          )}
        </div>

        {/* TEAMS AND SCORES */}
        <div className="space-y-4">

          <TeamRow
            team={match.teamA}
            scoreInfo={teamAScore}
            isWinner={Boolean(
              winnerId && winnerId === match.teamA?.id
            )}
          />

          <div className="border-t border-dashed border-white/[0.08]" />

          <TeamRow
            team={match.teamB}
            scoreInfo={teamBScore}
            isWinner={Boolean(
              winnerId && winnerId === match.teamB?.id
            )}
          />

        </div>
      </div>

      {/* MATCH FOOTER */}
      <div className="mt-5 space-y-3 border-t border-white/[0.08] pt-3">

        {/* RESULT / MATCH INFORMATION */}
        <div className="space-y-2">

          <div className="flex items-start gap-2">

            {isCompleted && (
              <Trophy className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00E676]" />
            )}

            {isLive && (
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-red-500" />
            )}

            <p
              className={`line-clamp-2 text-xs font-semibold leading-5 ${
                isCompleted
                  ? 'text-[#00E676]'
                  : isLive
                    ? 'text-gray-200'
                    : 'text-gray-300'
              }`}
            >
              {footerText}
            </p>
          </div>

          {/* VENUE AND DATE */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] text-gray-500">

            {match.venue && (
              <span className="inline-flex min-w-0 items-center gap-1">
                <MapPin className="h-3 w-3 shrink-0" />
                <span className="truncate">{match.venue}</span>
              </span>
            )}

            {isUpcoming && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3 w-3 shrink-0" />
                {formatMatchDate(match.matchDate)}
              </span>
            )}

          </div>
        </div>

        {/* VIEW MATCH BUTTON */}
        <Link to={`/matches/${match.id}`} className="block">
          <Button
            variant="secondary"
            size="sm"
            className="w-full justify-between border border-white/10 bg-white/[0.03] transition-all hover:border-[#00E676]/40 hover:bg-[#00E676]/[0.06]"
          >
            <span>
              {isLive
                ? 'View Live Score'
                : isUpcoming
                  ? 'Match Details'
                  : 'View Scorecard'}
            </span>

            <ChevronRight className="h-4 w-4 text-[#00E676] transition-transform duration-200 group-hover:translate-x-1" />
          </Button>
        </Link>

      </div>
    </Card>
  );
}
