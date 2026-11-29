/**
 * Reglas Oficiales de Precios y Tabulador — UnlockGSMTools (México)
 *
 * Estándar de negocio aplicable a todo el catálogo de Licencias Digitales y Créditos de Servidor:
 * 1. Tipo de cambio fijo redondeado: 1 USD = $20 MXN (colchón cambiario y números enteros limpios).
 * 2. Absorción de comisiones de Stripe México:
 *    - Tarifa estándar Stripe MX: 3.6% + $3.00 MXN + 16% IVA sobre la comisión
 *      (~4.176% del monto cobrado + $3.48 MXN por transacción).
 * 3. Psicología de precios para el mercado mexicano:
 *    - Evitar precios cerrados que crucen barreras mentales ($600, $800, $1,200).
 *    - Usar terminaciones estratégicas en $50, $80 o $90 (preferentemente $90: $590, $790, $1,190).
 *    - Mantener saltos atractivos entre duraciones (ej. +$200 MXN para duplicar de 3 a 6 meses).
 */

export const FIXED_EXCHANGE_RATE_MXN_PER_USD = 20;

/** Comisión Stripe México estimada con IVA incluido: ~4.2% + $3.50 MXN por transacción. */
export const STRIPE_MX_PERCENT_WITH_IVA = 0.042;
export const STRIPE_MX_FIXED_MXN_WITH_IVA = 3.5;

export interface LicensePriceBreakdown {
  /** Costo proveedor en dólares (USD). */
  supplierUsd: number;
  /** Costo base en MXN al tipo de cambio fijo ($20 MXN/USD), redondeado a entero. */
  baseCostMxn: number;
  /** Precio público final en MXN (entero, sin centavos, terminación psicológica). */
  publicPriceMxn: number;
  /** Precio en centavos para almacenamiento en D1 y cobro en Stripe (`publicPriceMxn * 100`). */
  priceCents: number;
  /** Comisión estimada de Stripe México (redondeada a entero MXN). */
  estimatedStripeFeeMxn: number;
  /** Ganancia neta estimada después de costo base y comisión Stripe (MXN). */
  estimatedNetProfitMxn: number;
  /** Retorno sobre inversión estimado (Ganancia Neta / Costo Base) en porcentaje entero. */
  estimatedRoiPercent: number;
}

/** Tabulador oficial validado para el producto piloto UnlockTool. */
export const UNLOCKTOOL_PRICING_TABLE: Record<'3m' | '6m' | '12m', LicensePriceBreakdown> = {
  '3m': {
    supplierUsd: 17.1,
    baseCostMxn: 342,
    publicPriceMxn: 590,
    priceCents: 59000,
    estimatedStripeFeeMxn: 28,
    estimatedNetProfitMxn: 220,
    estimatedRoiPercent: 64,
  },
  '6m': {
    supplierUsd: 25.1,
    baseCostMxn: 502,
    publicPriceMxn: 790,
    priceCents: 79000,
    estimatedStripeFeeMxn: 37,
    estimatedNetProfitMxn: 251,
    estimatedRoiPercent: 50,
  },
  '12m': {
    supplierUsd: 41.1,
    baseCostMxn: 822,
    publicPriceMxn: 1190,
    priceCents: 119000,
    estimatedStripeFeeMxn: 53,
    estimatedNetProfitMxn: 315,
    estimatedRoiPercent: 38,
  },
};

/** Calcula la comisión estimada de Stripe México (con IVA) redondeada a pesos enteros. */
export function estimateStripeFeeMxn(publicPriceMxn: number): number {
  return Math.round(publicPriceMxn * STRIPE_MX_PERCENT_WITH_IVA + STRIPE_MX_FIXED_MXN_WITH_IVA);
}

/**
 * Redondea un precio objetivo al escalón psicológico mexicano inmediato ($50, $80 o $90),
 * priorizando terminación $90 sin cruzar barreras cerradas de centena ($600, $800, $1,200).
 */
export function snapToMexicanPsychologicalPrice(rawTargetMxn: number): number {
  const clean = Math.max(50, Math.ceil(rawTargetMxn));
  const hundreds = Math.floor(clean / 100) * 100;
  const remainder = clean - hundreds;

  if (remainder <= 50) return hundreds + 50;
  if (remainder <= 80) return hundreds + 80;
  if (remainder <= 90) return hundreds + 90;
  // Si supera X90 (ej. 594), salta a (X+1)50 o (X+1)90 evitando el número cerrado (X+1)00
  return hundreds + 150;
}

/**
 * Calcula automáticamente el desglose financiero y precio público sugerido en MXN
 * para cualquier futura licencia digital a partir del costo del proveedor en USD.
 *
 * @param supplierUsd Costo del proveedor en USD
 * @param targetRoi ROI objetivo sobre costo base (default: 0.50 = 50%; ~0.64 para planes cortos, ~0.38 anuales)
 * @param overridePublicPriceMxn Precio público fijo opcional si se desea forzar un escalón específico
 */
export function calculateLicensePriceMxn(
  supplierUsd: number,
  targetRoi = 0.5,
  overridePublicPriceMxn?: number,
): LicensePriceBreakdown {
  const baseCostMxn = Math.round(supplierUsd * FIXED_EXCHANGE_RATE_MXN_PER_USD);
  const desiredNet = baseCostMxn * (1 + targetRoi);
  // P - (P * 0.04176 + 3.48) = desiredNet  =>  P = (desiredNet + 3.48) / (1 - 0.04176)
  const rawGross = (desiredNet + STRIPE_MX_FIXED_MXN_WITH_IVA) / (1 - STRIPE_MX_PERCENT_WITH_IVA);
  const publicPriceMxn =
    overridePublicPriceMxn !== undefined
      ? Math.round(overridePublicPriceMxn)
      : snapToMexicanPsychologicalPrice(rawGross);

  const estimatedStripeFeeMxn = estimateStripeFeeMxn(publicPriceMxn);
  const estimatedNetProfitMxn = publicPriceMxn - baseCostMxn - estimatedStripeFeeMxn;
  const estimatedRoiPercent =
    baseCostMxn > 0 ? Math.round((estimatedNetProfitMxn / baseCostMxn) * 100) : 0;

  return {
    supplierUsd,
    baseCostMxn,
    publicPriceMxn,
    priceCents: publicPriceMxn * 100,
    estimatedStripeFeeMxn,
    estimatedNetProfitMxn,
    estimatedRoiPercent,
  };
}
