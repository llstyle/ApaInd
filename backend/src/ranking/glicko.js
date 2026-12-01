// Glicko-1. Каждый голос — отдельный рейтинговый период; оба участника
// пересчитываются по значениям до голоса.

export const key = "glicko";
export const title = "Glicko";

export const DEFAULT_RATING = 1500;
export const DEFAULT_RD = 350;
// Без нижней границы RD → 0 и рейтинг перестаёт меняться.
export const MIN_RD = 30;

const Q = Math.LN10 / 400;

export function g(rd) {
  return 1 / Math.sqrt(1 + (3 * Q * Q * rd * rd) / (Math.PI * Math.PI));
}

export function expected(r, rj, rdj) {
  return 1 / (1 + Math.pow(10, (-g(rdj) * (r - rj)) / 400));
}

function updateOne(player, opponent, s) {
  const gj = g(opponent.rd);
  const e = expected(player.rating, opponent.rating, opponent.rd);
  const dSquared = 1 / (Q * Q * gj * gj * e * (1 - e));
  const denom = 1 / (player.rd * player.rd) + 1 / dSquared;

  return {
    rating: player.rating + (Q / denom) * gj * (s - e),
    rd: Math.max(MIN_RD, Math.sqrt(1 / denom)),
  };
}

export function initial() {
  return { rating: DEFAULT_RATING, rd: DEFAULT_RD };
}

export function update(winner, loser) {
  return {
    winner: updateOne(winner, loser, 1),
    loser: updateOne(loser, winner, 0),
  };
}

export function score(state) {
  return state.rating;
}

export function describe(state) {
  return { value: state.rating, decimals: 0, rd: state.rd };
}
