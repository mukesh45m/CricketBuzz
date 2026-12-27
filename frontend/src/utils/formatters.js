export function formatMatchDate(dateString) {
  if (!dateString) return 'TBA';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return 'TBA';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDate(dateString) {
  if (!dateString) return 'TBA';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return 'TBA';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export const MATCH_STATUS_META = {
  live: { label: 'LIVE', tone: 'red', pulse: true },
  paused: { label: 'PAUSED', tone: 'amber', pulse: false },
  upcoming: { label: 'UPCOMING', tone: 'blue', pulse: false },
  toss_done: { label: 'TOSS DONE', tone: 'amber', pulse: false },
  completed: { label: 'RESULT', tone: 'green', pulse: false },
  cancelled: { label: 'CANCELLED', tone: 'slate', pulse: false },
};

export function getTeamScoreDisplay(match, teamId) {
  if (!match?.innings?.length || !teamId) return null;
  const teamInnings = match.innings.filter((inn) => String(inn.battingTeamId) === String(teamId));
  if (!teamInnings.length) return null;
  const latest = teamInnings[teamInnings.length - 1];
  return {
    score: `${latest.totalRuns}/${latest.wickets}`,
    overs: `${latest.overs} ov`,
    isCurrent: latest.inningsNumber === match.currentInningsNumber && match.status === 'live',
    allScores: teamInnings.map((inn) => `${inn.totalRuns}/${inn.wickets}`).join(' & '),
  };
}
