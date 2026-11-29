import { describe, expect, it } from 'vitest';
import {
  UNLOCKTOOL_PRICING_TABLE,
  calculateLicensePriceMxn,
  estimateStripeFeeMxn,
  snapToMexicanPsychologicalPrice,
} from './mxnRules';

describe('UnlockGSMTools MXN pricing rules', () => {
  it('reproduces the exact UnlockTool 3, 6, and 12 months pricing table', () => {
    const m3 = calculateLicensePriceMxn(17.1, 0.64, 590);
    expect(m3.baseCostMxn).toBe(342);
    expect(m3.estimatedStripeFeeMxn).toBe(28);
    expect(m3.publicPriceMxn).toBe(590);
    expect(m3.estimatedNetProfitMxn).toBe(220);
    expect(m3.estimatedRoiPercent).toBe(64);

    const m6 = calculateLicensePriceMxn(25.1, 0.5, 790);
    expect(m6.baseCostMxn).toBe(502);
    expect(m6.estimatedStripeFeeMxn).toBe(37);
    expect(m6.publicPriceMxn).toBe(790);
    expect(m6.estimatedNetProfitMxn).toBe(251);
    expect(m6.estimatedRoiPercent).toBe(50);

    const m12 = calculateLicensePriceMxn(41.1, 0.38, 1190);
    expect(m12.baseCostMxn).toBe(822);
    expect(m12.estimatedStripeFeeMxn).toBe(53);
    expect(m12.publicPriceMxn).toBe(1190);
    expect(m12.estimatedNetProfitMxn).toBe(315);
    expect(m12.estimatedRoiPercent).toBe(38);

    expect(UNLOCKTOOL_PRICING_TABLE['3m'].priceCents).toBe(59000);
    expect(UNLOCKTOOL_PRICING_TABLE['6m'].priceCents).toBe(79000);
    expect(UNLOCKTOOL_PRICING_TABLE['12m'].priceCents).toBe(119000);
  });

  it('avoids psychological round-hundred barriers ($600, $800, $1,200) and snaps to $50/$80/$90', () => {
    expect(snapToMexicanPsychologicalPrice(585)).toBe(590);
    expect(snapToMexicanPsychologicalPrice(788)).toBe(790);
    expect(snapToMexicanPsychologicalPrice(1182)).toBe(1190);
    expect(snapToMexicanPsychologicalPrice(540)).toBe(550);
    expect(snapToMexicanPsychologicalPrice(572)).toBe(580);
    expect(estimateStripeFeeMxn(590)).toBe(28);
  });
});
