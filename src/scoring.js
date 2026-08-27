// A transparent, explainable heuristic for comparing product candidates
// you've found elsewhere (AliExpress, an ad-spy tool, TikTok Creative
// Center). This is NOT a prediction that a product will sell — it just
// turns "cost/price/sold-count/rating" into one sortable number so
// comparing five candidates takes seconds instead of gut-feel.
//
// Weighting: margin matters most (that's the money you actually make),
// supplier sold-count and rating are a weak signal of existing demand and
// quality, weighted lower because they're easy to game and don't measure
// YOUR audience.
function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

export function scoreCandidate({ cost, price, supplierSoldCount, supplierRating }) {
  const marginPct = price > 0 ? (price - cost) / price : 0;
  const marginScore = clamp(marginPct / 0.7, 0, 1) * 60; // 70%+ margin maxes this out

  const sold = Number(supplierSoldCount) || 0;
  const proofScore = clamp(Math.log10(sold + 1) / 4, 0, 1) * 25; // ~10,000+ sold maxes this out

  const rating = Number(supplierRating) || 0;
  const ratingScore = clamp((rating - 3) / 2, 0, 1) * 15; // 3.0 -> 0, 5.0 -> max

  const score = Math.round(marginScore + proofScore + ratingScore);
  return {
    score,
    marginPct,
    breakdown: {
      margin: Math.round(marginScore),
      proof: Math.round(proofScore),
      rating: Math.round(ratingScore),
    },
  };
}
