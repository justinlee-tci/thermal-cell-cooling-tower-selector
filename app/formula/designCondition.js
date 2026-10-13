/**
 * Design Condition RT -- the tonnage the duty actually demands at the user's
 * stated conditions and flow rate.
 *
 * This depends on the tower only through its FLOW TYPE (crossflow vs
 * counterflow), not through any individual model: the two use different
 * empirical constants, and the resulting tonnage differs by roughly 80-115%.
 * That is why the figure can be shown before a model is picked -- but also why
 * the assumed type must come from the catalogue rather than being hardcoded.
 *
 * Every input here is CANONICAL METRIC (\u00b0C, m\u00b3/hr). Callers holding values in
 * display units must convert first; the parameter names say so on purpose.
 */

import { calculateCoolingCapacity } from "./coolingTowerCalculations.js";

/** Used only when the catalogue is empty or still loading. */
export const FALLBACK_FLOW_TYPE = "Crossflow";

/**
 * The flow type to assume before the user has selected a model: whichever type
 * most of the catalogue uses. Today every model is Crossflow, but deriving it
 * means adding counterflow models later changes the estimate automatically
 * instead of silently reporting a figure that is ~86% out.
 */
export function dominantFlowType(types) {
  const counts = new Map();
  for (const t of types || []) {
    if (!t) continue;
    counts.set(t, (counts.get(t) || 0) + 1);
  }
  if (counts.size === 0) return FALLBACK_FLOW_TYPE;
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

/**
 * Required tonnage, or null when the inputs cannot support a calculation.
 *
 * Returns null rather than NaN or 0 so a half-filled form on Step 1 simply
 * shows nothing instead of a misleading number: the underlying solver needs
 * hot > cold > wet bulb to converge, and returns 0 when it cannot.
 */
export function designConditionRT(
  { hotWaterTempC, coldWaterTempC, wetBulbTempC, waterFlowRateM3h },
  flowType
) {
  const hot = Number(hotWaterTempC);
  const cold = Number(coldWaterTempC);
  const wet = Number(wetBulbTempC);
  const flow = Number(waterFlowRateM3h);

  if (![hot, cold, wet, flow].every(Number.isFinite)) return null;
  if (flow <= 0) return null;
  if (!(hot > cold && cold > wet)) return null;

  const rt = calculateCoolingCapacity(
    hot, cold, wet, flow, String(flowType || FALLBACK_FLOW_TYPE).toUpperCase()
  );
  return Number.isFinite(rt) && rt > 0 ? rt : null;
}
