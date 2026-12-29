// Competition season is independent of the calendar date of the match.
export function validSeasonYear(year) {
 return Number.isInteger(year) && year >= 2020 && year <= 2099;
}
export function recordSeason(row) {
 if (validSeasonYear(row?.seasonYear)) return row.seasonYear;
 return row?.date ? Number(String(row.date).slice(0,4)) : Number(row?.year);
}
export const inSeason = (row, year) => recordSeason(row) === Number(year);
