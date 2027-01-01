import React, { useMemo } from 'react';
import { ArrowLeftRight, X, Check, Trophy, Sparkles, Calendar, Trash2 } from 'lucide-react';
import { simulateWealth } from '../utils/wealthCalc.js';
import { MagneticButton } from '../motion.jsx';

export function CompareDock({ selectedIds, properties, onOpenCompare, onRemove, onClear }) {
  const items = selectedIds.map(id => properties.find(p => p.id === id)).filter(Boolean);
  if (!items.length) return null;

  return (
    <div className="compare-dock" role="region" aria-label="Property comparison bar">
      <div className="compare-dock-items">
        {items.map(p => (
          <div key={p.id} className="compare-dock-chip">
            <img src={p.image} alt={p.name}/>
            <span>{p.name}</span>
            <button type="button" onClick={() => onRemove(p.id)} aria-label={`Remove ${p.name}`}>
              <X size={12}/>
            </button>
          </div>
        ))}
      </div>
      <div className="compare-dock-actions">
        <button type="button" className="compare-clear" onClick={onClear} title="Clear comparison">
          <Trash2 size={14}/>
        </button>
        <MagneticButton
          className="gold compare-go-btn"
          onClick={onOpenCompare}
          disabled={items.length < 2}
        >
          <ArrowLeftRight size={15}/> Compare ({items.length}/3)
        </MagneticButton>
      </div>
    </div>
  );
}

export function CompareModal({ selectedIds, properties, money, Modal, close, onRemove, onBookVisit, onDesignFlat }) {
  const homes = useMemo(
    () =>
      selectedIds
        .map(id => properties.find(p => p.id === id))
        .filter(Boolean)
        .map(p => {
          const psf = Math.round(p.price / p.area);
          const sim = simulateWealth({
            price: p.price,
            area: p.area,
            city: p.city,
            horizonYears: 10,
            includeInterior: true,
            interiorTier: 'signature',
          });
          return { p, psf, sim };
        }),
    [selectedIds, properties]
  );

  if (homes.length < 2) {
    return (
      <Modal title="Compare Properties" close={close}>
        <p>Select at least 2 properties using the Compare button on any listing card to view a side-by-side analysis.</p>
      </Modal>
    );
  }

  const bestPsf = Math.min(...homes.map(h => h.psf));
  const bestArea = Math.max(...homes.map(h => h.p.area));
  const best10Yr = Math.max(...homes.map(h => h.sim.active.projectedValue));
  const allAmenities = [...new Set(homes.flatMap(h => h.p.amenities || []))];

  return (
    <Modal title="Side-by-Side Home Comparison" close={close} wide>
      <div className="compare-table-wrap">
        <table className="compare-table">
          <thead>
            <tr>
              <th className="cmp-metric-col">Metric</th>
              {homes.map(({ p }) => (
                <th key={p.id}>
                  <div className="cmp-head-card">
                    <button type="button" className="cmp-rm" onClick={() => onRemove(p.id)} aria-label="Remove">
                      <X size={13}/>
                    </button>
                    <img src={p.image} alt={p.name}/>
                    <strong>{p.name}</strong>
                    <span>{p.city} · {p.type}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Sale Price</td>
              {homes.map(({ p }) => (
                <td key={p.id} className="tabular-nums"><strong>{money(p.price)}</strong></td>
              ))}
            </tr>
            <tr>
              <td>Price / sqft</td>
              {homes.map(({ p, psf }) => (
                <td key={p.id} className={'tabular-nums ' + (psf === bestPsf ? 'cmp-best' : '')}>
                  ₹{psf.toLocaleString('en-IN')}
                  {psf === bestPsf && <em><Trophy size={11}/> Best value</em>}
                </td>
              ))}
            </tr>
            <tr>
              <td>BHK & Bathrooms</td>
              {homes.map(({ p }) => <td key={p.id}>{p.beds} BHK · {p.baths} baths</td>)}
            </tr>
            <tr>
              <td>Carpet Area</td>
              {homes.map(({ p }) => (
                <td key={p.id} className={'tabular-nums ' + (p.area === bestArea ? 'cmp-best' : '')}>
                  {p.area.toLocaleString('en-IN')} sqft
                  {p.area === bestArea && <em><Trophy size={11}/> Largest</em>}
                </td>
              ))}
            </tr>
            <tr>
              <td>Monthly EMI (20% down)</td>
              {homes.map(({ p, sim }) => (
                <td key={p.id} className="tabular-nums">{money(sim.emi)}/mo</td>
              ))}
            </tr>
            <tr>
              <td>10-Yr Value (AI Interior)</td>
              {homes.map(({ p, sim }) => (
                <td key={p.id} className={'tabular-nums ' + (sim.active.projectedValue === best10Yr ? 'cmp-best' : '')}>
                  <strong>{money(sim.active.projectedValue)}</strong>
                  {sim.active.projectedValue === best10Yr && <em><Trophy size={11}/> Top growth</em>}
                </td>
              ))}
            </tr>
            <tr>
              <td>Est. Signature Interior</td>
              {homes.map(({ p, sim }) => (
                <td key={p.id} className="tabular-nums">{money(sim.interiorCost)}</td>
              ))}
            </tr>
            <tr>
              <td>Furnishing / Status</td>
              {homes.map(({ p }) => (
                <td key={p.id}>{p.furnishing || '—'} · {p.possession || 'Ready'}</td>
              ))}
            </tr>
            <tr>
              <td>Amenities</td>
              {homes.map(({ p }) => (
                <td key={p.id}>
                  <div className="cmp-amen">
                    {allAmenities.map(a => {
                      const has = (p.amenities || []).includes(a);
                      return (
                        <span key={a} className={has ? 'yes' : 'no'}>
                          {has ? <Check size={11}/> : '—'} {a}
                        </span>
                      );
                    })}
                  </div>
                </td>
              ))}
            </tr>
            <tr>
              <td>Next Step</td>
              {homes.map(({ p }) => (
                <td key={p.id}>
                  <div className="cmp-cta-col">
                    <button type="button" className="gold" onClick={() => onBookVisit(p)}>
                      <Calendar size={14}/> Book Visit
                    </button>
                    <button type="button" className="outline" onClick={() => onDesignFlat(p)}>
                      <Sparkles size={14}/> AI Design Flat
                    </button>
                  </div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </Modal>
  );
}
