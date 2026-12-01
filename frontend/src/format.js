export function plural(n, one, few, many) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

export function valueHeader(algoKey) {
  return algoKey === "winrate" ? "Оценка" : "Рейтинг";
}

export function formatValue(row) {
  return row.value.toFixed(row.decimals) + (row.unit ?? "");
}

export function formatDelta(delta, decimals) {
  const abs = Math.abs(delta).toFixed(decimals);
  return delta >= 0 ? `+${abs}` : `−${abs}`;
}

// Короткая подпись под значением.
export function subValue(algoKey, row) {
  if (algoKey === "winrate") return `${row.wins} из ${row.games}`;
  if (algoKey === "glicko") return `± ${Math.round(row.rd)}`;
  return `${row.games} ${plural(row.games, "голос", "голоса", "голосов")}`;
}
