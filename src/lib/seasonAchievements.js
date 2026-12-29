import {recordSeason} from './seasonIdentity.js';
// Read-only copy of the existing App.jsx achievements and thresholds.
import {computeMatchRating as matchRating} from './rating.js';
import {isOfficialMode} from './sportsConfig.js';
const onlyOfficialMatches=matches=>matches.filter(m=>isOfficialMode(m.mode));
export function computeAchievements(player, matches, votes={}) {
  // Los logros se calculan únicamente con partidos oficiales (F8/F9).
  matches = onlyOfficialMatches(matches);
  let maxGoalsMatch = 0, maxAssistsMatch = 0, mvpCount = 0, mvpStreak = 0, maxMvpStreak = 0, cleanSheets = 0, prevMvp = false, bestRating = 0;
  let goalStreak = 0, maxGoalStreak = 0, hasPerfectMatch = false;
  [...matches].sort((a, b) => new Date(a.date) - new Date(b.date)).forEach((m) => {
    const part = m.participants.find((p) => p.playerId === player.id);
    if (!part) return;
    const partGoals = Number(part.goals) || 0;
    const partAssists = Number(part.assists) || 0;
    maxGoalsMatch = Math.max(maxGoalsMatch, partGoals);
    maxAssistsMatch = Math.max(maxAssistsMatch, partAssists);
    if (partGoals > 0) {
      goalStreak++;
      maxGoalStreak = Math.max(maxGoalStreak, goalStreak);
    } else {
      goalStreak = 0;
    }
    const mv = votes[m.id] || {};
    const counts = {};
    Object.values(mv).forEach((v) => (counts[v] = (counts[v] || 0) + 1));
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    const isMvpThisMatch = top && top[0] === player.id && top[1] > 0;
    if (isMvpThisMatch) {
      mvpCount++;
      mvpStreak = prevMvp ? mvpStreak + 1 : 1;
      maxMvpStreak = Math.max(maxMvpStreak, mvpStreak);
      prevMvp = true;
      if (partGoals > 0 && partAssists > 0) hasPerfectMatch = true;
    } else {
      mvpStreak = 0;
      prevMvp = false;
    }
    const r = matchRating(m, player.id, mv);
    if (r) {
      if (r.cleanSheet) cleanSheets++;
      bestRating = Math.max(bestRating, r.rating);
    }
  });
  const totalGoals = matches.reduce((s, m) => {
    const part = m.participants.find((p) => p.playerId === player.id);
    return s + (Number(part?.goals) || 0);
  }, 0);
  const totalAssists = matches.reduce((s, m) => {
    const part = m.participants.find((p) => p.playerId === player.id);
    return s + (Number(part?.assists) || 0);
  }, 0);
  const mvpVotesTotal = matches.reduce((s, m) => {
    const mv = votes[m.id] || {};
    return s + Object.values(mv).filter((v) => v === player.id).length;
  }, 0);
  const isLeyenda = mvpCount >= 3 && totalGoals + totalAssists >= 25;
  const list = [
    { id: "gol1", label: "Primer gol", unlocked: totalGoals >= 1, color: "#10b981" },
    { id: "hat", label: "Hat-trick", unlocked: maxGoalsMatch >= 3, color: "#FFD54F" },
    { id: "poker", label: "Póker (4 goles en un partido)", unlocked: maxGoalsMatch >= 4, color: "#FFD54F" },
    { id: "manita", label: "Manita (5 goles en un partido)", unlocked: maxGoalsMatch >= 5, color: "#FFD54F" },
    { id: "depredador", label: "Depredador (goles históricos)", unlocked: totalGoals >= 20, color: "#EF4444" },
    { id: "asist1", label: "Primer pase gol", unlocked: totalAssists >= 1, color: "#00C853" },
    { id: "maestro", label: "Maestro del pase (3 asist. en un partido)", unlocked: maxAssistsMatch >= 3, color: "#00C853" },
    { id: "asistHist", label: "Asistente histórico", unlocked: totalAssists >= 10, color: "#00C853" },
    { id: "potm", label: "Jugador del partido", unlocked: mvpCount >= 1, color: "#FFD54F" },
    { id: "streak", label: "Racha de MVP", unlocked: maxMvpStreak >= 2, color: "#10b981" },
    { id: "perfecto", label: "Partido perfecto (MVP + gol + asistencia)", unlocked: hasPerfectMatch, color: "#10b981" },
    { id: "def", label: "Mejor defensor", unlocked: cleanSheets >= 2, color: "#00C853" },
    { id: "leyenda", label: "Leyenda Mercenarios", unlocked: isLeyenda, color: "#FFD54F" },
    { id: "keeper", label: "Mejor arquero", unlocked: false, comingSoon: true, color: "#6b7280" },
  ];
  return { list, maxGoalsMatch, maxAssistsMatch, maxMvpStreak, maxGoalStreak, bestRating, cleanSheets, totalGoals, totalAssists, mvpVotesTotal };
}


export const PRESENCE_MILESTONES=[10,25,50,100];
export function achievementJourney(player,matches,votes={},year=Math.max(2026,...matches.map(m=>recordSeason(m)).filter(Number.isInteger))){const official=onlyOfficialMatches(matches).filter(m=>recordSeason(m)<=year).sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));const before=official.filter(m=>recordSeason(m)<year),past=new Set(computeAchievements(player,before,votes).list.filter(a=>a.unlocked).map(a=>a.id)),all=computeAchievements(player,official,votes).list;const appearances=official.filter(m=>m.participants.some(p=>p.playerId===player.id));return {count:appearances.length,existing:all.map(a=>({...a,newThisYear:a.unlocked&&!past.has(a.id)})),milestones:PRESENCE_MILESTONES.map(n=>({target:n,unlocked:appearances.length>=n,date:appearances[n-1]?.date,newThisYear:recordSeason(appearances[n-1])===Number(year)})),next:PRESENCE_MILESTONES.find(n=>n>appearances.length)||null};}
