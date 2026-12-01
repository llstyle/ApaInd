export const key = "elo";
export const title = "Эло";

export const DEFAULT_RATING = 1500;
export const K_FACTOR = 32;

export function expectedScore(ratingA, ratingB) {
  return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
}

export function initial() {
  return { rating: DEFAULT_RATING };
}

export function update(winner, loser, kFactor = K_FACTOR) {
  const expectedWinner = expectedScore(winner.rating, loser.rating);
  const expectedLoser = 1 - expectedWinner;

  return {
    winner: { rating: winner.rating + kFactor * (1 - expectedWinner) },
    loser: { rating: loser.rating + kFactor * (0 - expectedLoser) },
  };
}

export function score(state) {
  return state.rating;
}

export function describe(state) {
  return { value: state.rating, decimals: 0 };
}
