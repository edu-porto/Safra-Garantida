/**
 * The platform's book in the browser: the seeded sample book + what the visitor adds.
 * Visitor records persist in localStorage, so a deposit made on the Pools screen or a
 * contract bought in the farmer flow shows up on the Admin screen.
 */
import { useMemo, useSyncExternalStore } from 'react';
import { priceContract, type Contract, type Deposit, type PricedContract } from '@safra/engine';
import { baseline, locations } from '../data/backtest';
import { CURRENT_SEASON, SEED } from '../data/seed';

const KEY = 'safra-garantida.book.v1';

interface UserBook {
  contracts: Contract[];
  deposits: Deposit[];
}

const EMPTY: UserBook = { contracts: [], deposits: [] };

function load(): UserBook {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<UserBook>;
    return { contracts: parsed.contracts ?? [], deposits: parsed.deposits ?? [] };
  } catch {
    return EMPTY;
  }
}

let state: UserBook = typeof window === 'undefined' ? EMPTY : load();
const listeners = new Set<() => void>();

function commit(next: UserBook) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage may be unavailable (private mode); the session still works in memory.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      state = load();
      listener();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

const nowIso = () => new Date().toISOString();
const pad = (n: number) => String(n).padStart(4, '0');

export const YOU = 'You';

export function addDeposit(input: Pick<Deposit, 'poolId' | 'tier' | 'amountBRL'>): Deposit {
  const deposit: Deposit = {
    ...input,
    id: `DEP-U${pad(state.deposits.length + 1)}`,
    investorName: YOU,
    source: 'user',
    createdAt: nowIso(),
  };
  commit({ ...state, deposits: [...state.deposits, deposit] });
  return deposit;
}

export function addContract(
  input: Pick<Contract, 'poolId' | 'locationId' | 'areaHa' | 'sumInsuredPerHa' | 'level' | 'practices'>,
): Contract {
  const n = state.contracts.length + 1;
  const contract: Contract = {
    ...input,
    id: `SG-U${pad(n)}`,
    farmName: 'Your farm',
    farmerName: YOU,
    season: CURRENT_SEASON,
    source: 'user',
    createdAt: nowIso(),
  };
  commit({ ...state, contracts: [...state.contracts, contract] });
  return contract;
}

export function resetUserRecords() {
  commit(EMPTY);
}

const histories = new Map(locations.map((l) => [l.id, l]));

export interface Book {
  contracts: PricedContract[];
  deposits: Deposit[];
  userDeposits: Deposit[];
  userContracts: Contract[];
}

/** Seed + visitor records, priced by the engine. */
export function useBook(): Book {
  const user = useSyncExternalStore(
    subscribe,
    () => state,
    () => EMPTY,
  );
  return useMemo(() => {
    const all = [...SEED.contracts, ...user.contracts];
    const contracts = all.flatMap((c) => {
      try {
        return [priceContract(c, histories, baseline)];
      } catch {
        return []; // a stale record from an older version: skip it rather than break the page
      }
    });
    return {
      contracts,
      deposits: [...SEED.deposits, ...user.deposits],
      userDeposits: user.deposits,
      userContracts: user.contracts,
    };
  }, [user]);
}
