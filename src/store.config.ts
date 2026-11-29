import type { DeepPartial, SiteConfig } from './config';

/**
 * Configuración oficial de UnlockGSMTools (México).
 * Moneda en pesos mexicanos (MXN), sin envío físico para licencias digitales.
 */
export const storeOverrides: DeepPartial<SiteConfig> = {
  storeName: 'UnlockGSMTools',
  currency: 'mxn',
  timeZone: 'America/Mexico_City',
  shipping: {
    enabled: false,
    zones: [
      {
        countries: ['MX', '*'],
        rates: [{ label: 'Entrega Digital Inmediata', amountCents: 0 }],
        freeOverCents: 0,
      },
    ],
  },
};
