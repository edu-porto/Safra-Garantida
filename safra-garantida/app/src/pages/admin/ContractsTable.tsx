import { useMemo, useState } from 'react';
import { COVERAGE_LEVELS, contractPayoutBRL, type LedgerScenario, type PricedContract } from '@safra/engine';
import { OPEN_PRODUCTS, productById } from '../../data/products';
import { formatBRL } from '../../lib/format';

interface Props {
  contracts: PricedContract[];
  scenario: LedgerScenario;
}

/** Every farmer contract, filterable, with what it pays in the chosen season. */
export function ContractsTable({ contracts, scenario }: Props) {
  const [pool, setPool] = useState('');
  const [municipality, setMunicipality] = useState('');
  const [query, setQuery] = useState('');

  const municipalities = useMemo(
    () => [...new Set(contracts.map((c) => c.municipality))].sort((a, b) => a.localeCompare(b)),
    [contracts],
  );
  const q = query.trim().toLowerCase();
  const rows = contracts
    .filter((c) => !pool || c.poolId === pool)
    .filter((c) => !municipality || c.municipality === municipality)
    .filter((c) => !q || `${c.id} ${c.farmName} ${c.farmerName}`.toLowerCase().includes(q))
    .slice()
    .reverse();
  const paying = rows.filter((c) => contractPayoutBRL(c, scenario) > 0).length;

  return (
    <section className="card" aria-labelledby="contracts-title">
      <div className="card__head">
        <h2 id="contracts-title">Contracts ({contracts.length})</h2>
      </div>
      <p className="muted">Priced by the engine from real rainfall at each municipality.</p>
      <div className="filters" role="group" aria-label="Filter contracts">
        <div className="field">
          <label htmlFor="f-pool">Pool</label>
          <select id="f-pool" value={pool} onChange={(e) => setPool(e.target.value)}>
            <option value="">All pools</option>
            {OPEN_PRODUCTS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="f-muni">Municipality</label>
          <select id="f-muni" value={municipality} onChange={(e) => setMunicipality(e.target.value)}>
            <option value="">All municipalities</option>
            {municipalities.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="f-q">Search</label>
          <input
            id="f-q"
            type="search"
            placeholder="Farm, farmer or contract ID"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>
      <p className="muted" aria-live="polite">
        Showing {rows.length} of {contracts.length} contracts ·{' '}
        {scenario === 'expected'
          ? 'payout column shows each contract’s expected (average) payout.'
          : `${paying} would pay out with ${scenario} rainfall.`}
      </p>
      <div className="table-wrap table-wrap--tall" role="region" aria-label="Contracts table" tabIndex={0}>
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Contract</th>
              <th scope="col">Farm</th>
              <th scope="col">Farmer</th>
              <th scope="col">Municipality</th>
              <th scope="col">Pool</th>
              <th scope="col">Area</th>
              <th scope="col">Cover</th>
              <th scope="col">Level</th>
              <th scope="col">Premium</th>
              <th scope="col">{scenario === 'expected' ? 'Expected payout' : `Payout ${scenario}`}</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={10} className="muted">
                  No contracts match these filters.
                </td>
              </tr>
            )}
            {rows.map((c) => {
              const payout = contractPayoutBRL(c, scenario);
              return (
                <tr key={c.id} className={c.source === 'user' ? 'is-new' : undefined}>
                  <td>{c.id}</td>
                  <td>
                    {c.farmName} {c.source === 'user' && <span className="pill pill--new">New</span>}
                  </td>
                  <td>{c.farmerName}</td>
                  <td>
                    {c.municipality} ({c.state})
                  </td>
                  <td>{productById(c.poolId).name}</td>
                  <td>{c.areaHa.toLocaleString('en-US')} ha</td>
                  <td>{formatBRL(c.sumInsuredBRL)}</td>
                  <td>{COVERAGE_LEVELS[c.level].label}</td>
                  <td>{formatBRL(c.premiumBRL)}</td>
                  <td className={payout > 0 ? 'cell--paid' : undefined}>{formatBRL(payout)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
