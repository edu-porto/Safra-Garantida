/**
 * The insurance pools offered on the platform (the "products").
 * Each pool backs farmer contracts in a set of municipalities. Backtested numbers come
 * from the engine applied to REAL NASA POWER rainfall; the pool structure is illustrative.
 */
import {
  COVERAGE_LEVEL_FOR_POOLS,
  INVESTMENT,
  investmentOutlook,
  poolHistory,
  type InvestmentOutlook,
  type LocationHistory,
  type PoolSeason,
  type Tier,
} from '@safra/engine';
import { baseline, locations } from './backtest';

export type ProductId = 'multi' | 'rs' | 'cw' | 'corn';

export interface Product {
  id: ProductId;
  name: string;
  crop: string;
  blurb: string;
  status: 'open' | 'soon';
  /** Shown on the card when the data shows a real weakness. */
  warning?: string;
  members: LocationHistory[];
}

const byIds = (...ids: string[]) => locations.filter((l) => ids.includes(l.id));

export const PRODUCTS: readonly Product[] = [
  {
    id: 'multi',
    name: 'Brazil Soy Multi-Region',
    crop: 'Soy',
    blurb: 'Farms in RS, PR, GO and MT. Droughts rarely hit all four regions in the same season.',
    status: 'open',
    members: locations,
  },
  {
    id: 'cw',
    name: 'Centre-West Soy',
    crop: 'Soy',
    blurb: 'Rio Verde (GO) and Sorriso (MT): the heart of Brazilian soy, with an earlier crop window.',
    status: 'open',
    members: byIds('rio_verde', 'sorriso'),
  },
  {
    id: 'rs',
    name: 'Rio Grande do Sul Soy',
    crop: 'Soy',
    blurb: 'Five neighbouring municipalities in the north-west of RS.',
    status: 'open',
    warning: 'Concentrated: one drought hits every farm at once. Even the senior tier lost money on average.',
    members: locations.filter((l) => l.pool === 'rs'),
  },
  {
    id: 'corn',
    name: 'Brazil Safrinha Corn',
    crop: 'Corn',
    blurb: 'Second-crop corn in MT, PR and MS. Needs its own crop window and backtest before it opens.',
    status: 'soon',
    members: [],
  },
];

export const OPEN_PRODUCTS = PRODUCTS.filter((p) => p.status === 'open');

export function productById(id: string): Product {
  const p = PRODUCTS.find((x) => x.id === id);
  if (!p) throw new Error(`unknown product ${id}`);
  return p;
}

export interface ProductBacktest {
  history: PoolSeason[];
  outlook: Record<Tier, InvestmentOutlook>;
}

const cache = new Map<ProductId, ProductBacktest>();

/** Backtested per-R$ outcomes of a pool's tiers (35 seasons of real rainfall). */
export function productBacktest(id: ProductId, amountBRL: number = INVESTMENT.minimumBRL): ProductBacktest {
  const product = productById(id);
  if (product.status !== 'open') throw new Error(`${id} is not open`);
  if (amountBRL === INVESTMENT.minimumBRL && cache.has(id)) return cache.get(id)!;
  const history = poolHistory(product.members, baseline, COVERAGE_LEVEL_FOR_POOLS);
  const result = {
    history,
    outlook: {
      senior: investmentOutlook(history, 'senior', amountBRL),
      junior: investmentOutlook(history, 'junior', amountBRL),
    },
  };
  if (amountBRL === INVESTMENT.minimumBRL) cache.set(id, result);
  return result;
}
