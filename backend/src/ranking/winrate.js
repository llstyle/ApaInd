// Сортировка по нижней границе интервала Уилсона, а не по wins/games:
// иначе 1 из 1 (100%) оказалось бы выше 45 из 50.

export const key = "winrate";
export const title = "Winrate";

export const Z = 1.96; // 95%

export function initial() {
  return { wins: 0, games: 0 };
}

export function update(winner, loser) {
  return {
    winner: { wins: winner.wins + 1, games: winner.games + 1 },
    loser: { wins: loser.wins, games: loser.games + 1 },
  };
}

export function wilsonLowerBound(wins, games, z = Z) {
  if (games === 0) return 0;
  const p = wins / games;
  const z2 = z * z;
  const centre = p + z2 / (2 * games);
  const margin = z * Math.sqrt((p * (1 - p)) / games + z2 / (4 * games * games));
  return (centre - margin) / (1 + z2 / games);
}

export function score(state) {
  return wilsonLowerBound(state.wins, state.games);
}

export function describe(state) {
  return {
    value: wilsonLowerBound(state.wins, state.games) * 100,
    decimals: 1,
    unit: "%",
    raw: state.games > 0 ? (state.wins / state.games) * 100 : null,
    wins: state.wins,
  };
}
