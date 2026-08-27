// Abramowitz & Stegun 7.1.26 approximation of the error function.
function erf(x) {
  const sign = x < 0 ? -1 : 1;
  x = Math.abs(x);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;
  const t = 1 / (1 + p * x);
  const y = 1 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  return sign * y;
}

function normalCdf(z) {
  return 0.5 * (1 + erf(z / Math.sqrt(2)));
}

// Two-proportion z-test comparing conversion rate of a variant against a control.
// Returns null if either sample is too small to say anything meaningful.
export function compareVariants(control, challenger) {
  const { visits: n1, conversions: x1 } = control;
  const { visits: n2, conversions: x2 } = challenger;
  if (n1 < 30 || n2 < 30) {
    return { ready: false, reason: "Need at least 30 visits per variant before this means anything." };
  }
  const p1 = x1 / n1;
  const p2 = x2 / n2;
  const pooled = (x1 + x2) / (n1 + n2);
  const se = Math.sqrt(pooled * (1 - pooled) * (1 / n1 + 1 / n2));
  if (se === 0) {
    return { ready: false, reason: "No conversions yet on either variant." };
  }
  const z = (p2 - p1) / se;
  const pValue = 2 * (1 - normalCdf(Math.abs(z)));
  const significant = pValue < 0.05;
  return {
    ready: true,
    controlRate: p1,
    challengerRate: p2,
    relativeLift: p1 === 0 ? null : (p2 - p1) / p1,
    zScore: z,
    pValue,
    significant,
    winner: significant ? (p2 > p1 ? "challenger" : "control") : null,
  };
}
