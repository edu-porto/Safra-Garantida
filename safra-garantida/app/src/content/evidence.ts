/**
 * Sourced facts used in the UI. Every number here has a named source.
 * Anything not in this file and not computed by /backtest is labelled illustrative in the UI.
 */

export interface Fact {
  value: string;
  claim: string;
  source: string;
}

export const PROBLEM_FACTS: Fact[] = [
  {
    value: '−120 kcal',
    claim: 'per person, per day, for every +1°C of warming (about 4.4% of food production).',
    source: 'Hultgren et al., Nature (2025)',
  },
  {
    value: '+13%',
    claim:
      'growth in global consumption of agricultural and fish commodities by 2034, almost all in low- and middle-income countries.',
    source: 'OECD-FAO Agricultural Outlook 2025-2034',
  },
  {
    value: '~3%',
    claim: "of Brazil's planted area is insured. Insured farmland fell from 13.45M ha (2021) to 3.2M ha (2025).",
    source: 'CNseg / FGV',
  },
];

export const CONTEXT_FACTS: Fact[] = [
  {
    value: '~800M',
    claim: 'people fed by Brazilian agriculture, roughly 10% of the world.',
    source: 'Embrapa estimate',
  },
  {
    value: 'R$36.14bn',
    claim: 'estimated soy and corn losses in the 2021/22 Rio Grande do Sul drought.',
    source: 'FecoAgro/RS',
  },
  {
    value: '8 of 10',
    claim: "of Rio Grande do Sul's last ten soy harvests came in below expected yields because of weather.",
    source: 'Embrapa',
  },
  {
    value: '−8.8%',
    claim: 'fall in rural insurance premiums in 2025, to R$12.9bn, as the federal premium subsidy (PSR) was cut.',
    source: 'CNseg / FGV',
  },
];

export const PRECEDENTS: Fact[] = [
  {
    value: '46,000+',
    claim: 'women paid automatically by SEWA’s parametric heat insurance in India after the May 2024 heatwaves.',
    source: 'SEWA',
  },
  {
    value: 'Kenya',
    claim: 'Etherisc has run parametric crop insurance for smallholder farmers in Kenya.',
    source: 'Etherisc',
  },
  {
    value: '−1 pp',
    claim: 'Plano Safra 2026/27 cuts loan interest by up to 1 percentage point, up to 0.5 of it for a regular CAR.',
    source: 'Plano Safra 2026/27',
  },
];
