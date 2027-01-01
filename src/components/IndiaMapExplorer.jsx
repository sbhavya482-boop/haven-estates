import React, { useMemo, useState } from 'react';
import { MapPin, ArrowUpRight, Sparkles, TrendingUp } from 'lucide-react';
import { CITY_MARKET } from '../utils/wealthCalc.js';

// Stylized geographic SVG coordinates (viewBox 0 0 380 430)
const CITY_COORDS = {
  Gurugram: { x: 144, y: 120, align: 'left' },
  Noida: { x: 162, y: 127, align: 'right' },
  Mumbai: { x: 96, y: 248, align: 'left' },
  Pune: { x: 118, y: 263, align: 'right' },
  Goa: { x: 108, y: 298, align: 'left' },
  Hyderabad: { x: 168, y: 274, align: 'right' },
  Bengaluru: { x: 148, y: 336, align: 'left' },
  Chennai: { x: 196, y: 330, align: 'right' },
};

const INDIA_PATH =
  'M138,24 L156,28 L168,48 L162,68 L178,94 L208,118 L245,134 L272,130 L316,118 L342,134 L334,160 L306,174 L286,196 L268,180 L256,194 L252,218 L236,246 L216,274 L206,306 L196,338 L176,374 L154,404 L142,394 L126,356 L112,318 L96,278 L86,246 L68,218 L48,194 L66,176 L88,164 L96,136 L112,102 L120,70 L124,42 Z';

const HUB_ARCS = [
  ['Gurugram', 'Mumbai'],
  ['Mumbai', 'Bengaluru'],
  ['Bengaluru', 'Chennai'],
  ['Hyderabad', 'Pune'],
  ['Mumbai', 'Goa'],
  ['Noida', 'Hyderabad'],
];

export function IndiaMapExplorer({ properties, money, onPickCity, onOpenProperty }) {
  const cities = useMemo(() => {
    return Object.entries(CITY_COORDS).map(([city, coord]) => {
      const list = properties.filter(p => p.city === city);
      const featured = list[0] || null;
      const market = CITY_MARKET[city] || { appreciation: 0.075, rentalYield: 0.032 };
      return { city, ...coord, count: list.length, featured, market };
    });
  }, [properties]);

  const [activeCity, setActiveCity] = useState('Mumbai');
  const active = cities.find(c => c.city === activeCity) || cities[0];

  return (
    <div className="india-map-wrap">
      <div className="india-map-stage">
        <div className="imap-hud">
          <Sparkles size={12}/> Click any city pin to preview homes
        </div>
        <svg viewBox="0 0 380 426" className="india-svg" role="img" aria-label="Interactive map of India property hubs">
          <defs>
            <linearGradient id="indiaFill" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#e8ece4"/>
              <stop offset="100%" stopColor="#d5dcd2"/>
            </linearGradient>
            <filter id="pinGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3" result="blur"/>
              <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
          </defs>

          {/* Subtle lat/long editorial grid */}
          {[90, 180, 270, 360].map(y => (
            <line key={y} x1="16" y1={y} x2="364" y2={y} stroke="rgba(32,51,45,0.06)" strokeWidth="1" strokeDasharray="3 5"/>
          ))}

          {/* India silhouette */}
          <path d={INDIA_PATH} fill="url(#indiaFill)" stroke="#9fb0a3" strokeWidth="1.6" strokeLinejoin="round"/>

          {/* Connecting golden arcs between real estate hubs */}
          {HUB_ARCS.map(([a, b]) => {
            const c1 = CITY_COORDS[a];
            const c2 = CITY_COORDS[b];
            const mx = (c1.x + c2.x) / 2;
            const my = (c1.y + c2.y) / 2 - 14;
            return (
              <path
                key={a + b}
                d={`M ${c1.x} ${c1.y} Q ${mx} ${my} ${c2.x} ${c2.y}`}
                fill="none"
                stroke="#c4a269"
                strokeWidth="1.1"
                strokeDasharray="3 4"
                opacity="0.55"
              />
            );
          })}

          {/* Interactive City Pins */}
          {cities.map(c => {
            const selected = c.city === activeCity;
            const labelX = c.align === 'left' ? c.x - 12 : c.x + 12;
            const anchor = c.align === 'left' ? 'end' : 'start';
            return (
              <g
                key={c.city}
                className={'imap-pin ' + (selected ? 'active' : '')}
                onClick={() => setActiveCity(c.city)}
                onMouseEnter={() => setActiveCity(c.city)}
                style={{ cursor: 'pointer' }}
              >
                <circle cx={c.x} cy={c.y} r={selected ? 13 : 9} fill={selected ? 'rgba(196,162,105,0.34)' : 'rgba(32,51,45,0.16)'} className="imap-pulse"/>
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={selected ? 6.5 : 5}
                  fill={selected ? '#c4a269' : '#20332d'}
                  stroke="#fff"
                  strokeWidth="2"
                  filter={selected ? 'url(#pinGlow)' : undefined}
                />
                <text
                  x={labelX}
                  y={c.y + 3.5}
                  textAnchor={anchor}
                  fontSize={selected ? '11.5' : '10'}
                  fontWeight={selected ? '800' : '600'}
                  fill={selected ? '#182923' : '#405047'}
                  className="imap-label"
                >
                  {c.city}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Live Preview Card for Active City */}
      <aside className="india-map-panel">
        <div className="imap-panel-head">
          <div>
            <span className="eyebrow"><i/> MARKET HUB</span>
            <h3>{active.city}</h3>
          </div>
          <span className="imap-growth-badge">
            <TrendingUp size={13}/> +{(active.market.appreciation * 100).toFixed(1)}%/yr
          </span>
        </div>

        <div className="imap-stats">
          <div><small>Listings</small><strong>{active.count}</strong></div>
          <div><small>Rental Yield</small><strong>{(active.market.rentalYield * 100).toFixed(1)}%</strong></div>
          <div><small>Avg Growth</small><strong>+{(active.market.appreciation * 100).toFixed(1)}%</strong></div>
        </div>

        {active.featured && (
          <article className="imap-featured" onClick={() => onOpenProperty(active.featured)}>
            <img src={active.featured.image} alt={active.featured.name}/>
            <div className="imap-featured-body">
              <span className="type">{active.featured.beds} BHK · {active.featured.type}</span>
              <h4>{active.featured.name}</h4>
              <p><MapPin size={13}/> {active.featured.location}</p>
              <div className="imap-featured-foot">
                <strong>{money(active.featured.price)}</strong>
                <span>View home <ArrowUpRight size={14}/></span>
              </div>
            </div>
          </article>
        )}

        <div className="imap-city-pills">
          {cities.map(c => (
            <button
              key={c.city}
              type="button"
              className={c.city === activeCity ? 'active' : ''}
              onClick={() => setActiveCity(c.city)}
            >
              {c.city}
            </button>
          ))}
        </div>

        <button type="button" className="gold imap-explore-btn" onClick={() => onPickCity(active.city)}>
          Filter Homes in {active.city} <ArrowUpRight size={16}/>
        </button>
      </aside>
    </div>
  );
}
