/**
 * Sample book: farmer contracts and investor deposits so the platform can be explored as if it
 * were running. People and farms are fictional (random combinations of common names); prices and
 * payouts come from the real engine and real rainfall. Seeded, so every visitor and every test
 * sees the same book.
 */
import { INVESTMENT, PRACTICES, type Contract, type Deposit, type Tier } from '@safra/engine';
import { productById, type ProductId } from './products';

export const CURRENT_SEASON = '2026/27';

const FIRST_NAMES = [
  'Ana', 'João', 'Márcia', 'Luiz', 'Cláudia', 'Paulo', 'Simone', 'Ricardo', 'Fernanda', 'Edson',
  'Juliana', 'Marcos', 'Rosângela', 'Valdir', 'Patrícia', 'Gilmar', 'Luciana', 'Sérgio', 'Adriana', 'Ivo',
];
const SURNAMES = [
  'Bertoldi', 'Schmitt', 'Zanella', 'Oliveira', 'Kunz', 'Ferreira', 'Dalla Costa', 'Weber', 'Santos', 'Toledo',
  'Rodrigues', 'Bortolini', 'Machado', 'Fischer', 'Lima', 'Pereira', 'Spohr', 'Almeida', 'Rech', 'Moraes',
];

const FARM_NAMES = [
  'Fazenda Boa Vista',
  'Fazenda Santa Clara',
  'Sítio São José',
  'Fazenda Esperança',
  'Fazenda Três Irmãos',
  'Sítio Bela Vista',
  'Fazenda Primavera',
  'Fazenda Água Limpa',
  'Fazenda Santa Rita',
  'Sítio Recanto Verde',
  'Fazenda Monte Alegre',
  'Fazenda Sol Nascente',
  'Fazenda Paraíso',
  'Sítio Nova Aurora',
  'Fazenda Rio Claro',
  'Fazenda Campo Bom',
];

/** mulberry32: tiny deterministic PRNG. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface PoolSeedPlan {
  pool: ProductId;
  contracts: number;
  /** Deposits as a share of the capital the pool needs. */
  funding: number;
}

const PLAN: PoolSeedPlan[] = [
  { pool: 'multi', contracts: 28, funding: 0.82 },
  { pool: 'cw', contracts: 12, funding: 0.58 },
  { pool: 'rs', contracts: 14, funding: 1.04 },
];

const pad = (n: number, width = 3) => String(n).padStart(width, '0');

function seedBook(): { contracts: Contract[]; deposits: Deposit[] } {
  const rand = rng(2035);
  const pick = <T>(items: readonly T[]): T => items[Math.floor(rand() * items.length)]!;
  const practiceIds = PRACTICES.map((p) => p.id);
  const contracts: Contract[] = [];
  const deposits: Deposit[] = [];
  let farmer = 0;
  let investor = 0;

  for (const plan of PLAN) {
    const members = productById(plan.pool).members;
    let sumInsured = 0;
    for (let i = 0; i < plan.contracts; i++) {
      farmer += 1;
      const location = members[i % members.length]!;
      const areaHa = Math.round((40 + rand() * rand() * 860) / 10) * 10;
      const sumInsuredPerHa = pick([1200, 1500, 1500, 1800, 2000]);
      const practices = practiceIds.filter(() => rand() < 0.35);
      const day = 1 + Math.floor(rand() * 28);
      contracts.push({
        id: `SG-${pad(farmer, 4)}`,
        poolId: plan.pool,
        locationId: location.id,
        farmName: pick(FARM_NAMES),
        farmerName: `${pick(FIRST_NAMES)} ${pick(SURNAMES)}`,
        areaHa,
        sumInsuredPerHa,
        level: rand() < 0.75 ? 'standard' : 'essential',
        practices,
        season: CURRENT_SEASON,
        source: 'demo',
        createdAt: `2026-${rand() < 0.5 ? '09' : '10'}-${pad(day, 2)}`,
      });
      sumInsured += areaHa * sumInsuredPerHa;
    }

    // Investors fill the pool up to its planned funding level.
    const target = sumInsured * INVESTMENT.reinsuranceAttachment * plan.funding;
    let raised = 0;
    while (raised < target) {
      investor += 1;
      const tier: Tier = rand() < 0.55 ? 'senior' : 'junior';
      const size = pick([5_000, 10_000, 25_000, 50_000, 100_000, 250_000]);
      const amountBRL = Math.min(size, Math.ceil((target - raised) / 1000) * 1000);
      deposits.push({
        id: `DEP-${pad(investor, 4)}`,
        poolId: plan.pool,
        tier,
        amountBRL,
        investorName: `${pick(FIRST_NAMES)} ${pick(SURNAMES)}`,
        source: 'demo',
        createdAt: `2026-${pick(['08', '09', '10'])}-${pad(1 + Math.floor(rand() * 28), 2)}`,
      });
      raised += amountBRL;
    }
  }
  return { contracts, deposits };
}

export const SEED = seedBook();
