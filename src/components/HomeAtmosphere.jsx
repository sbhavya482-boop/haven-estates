import React from 'react';
import { TrendingUp, Home, Waves, Briefcase, Users, Sparkles, Sun, Sunset, Moon } from 'lucide-react';
import { CITY_MARKET } from '../utils/wealthCalc.js';

export const LIFESTYLE_PERSONAS = [
  { id: 'all', label: 'All Homes', icon: Home },
  { id: 'family', label: 'Family & Garden', icon: Users },
  { id: 'wfh', label: 'WFH & Airy', icon: Briefcase },
  { id: 'coastal', label: 'Coastal Luxury', icon: Waves },
  { id: 'investor', label: 'High-Yield Investor', icon: TrendingUp },
];

export function scoreLifestyleMatch(p, personaId) {
  if (!personaId || personaId === 'all') return null;
  const hay = [...(p.amenities || []), p.description || '', p.type || '', p.city || ''].join(' ').toLowerCase();
  const market = CITY_MARKET[p.city] || { appreciation: 0.075, rentalYield: 0.032 };

  if (personaId === 'family') {
    let score = 74;
    const reasons = [];
    if (p.beds >= 3) { score += 10; reasons.push(`${p.beds} spacious BHK`); }
    if (/garden|terrace|clubhouse|park|security/.test(hay)) { score += 12; reasons.push('outdoor & family amenities'); }
    if (p.area >= 2000) score += 3;
    return { score: Math.min(99, score), reason: reasons.slice(0, 2).join(' · ') || 'Comfortable family layout' };
  }
  if (personaId === 'wfh') {
    let score = 72;
    const reasons = [];
    if (/balcony|light|airy|open|quiet/.test(hay)) { score += 13; reasons.push('bright & airy workspace vibe'); }
    if (p.city === 'Bengaluru' || p.city === 'Hyderabad' || p.city === 'Pune') { score += 10; reasons.push('top tech hub'); }
    if (p.furnishing === 'Fully furnished' || p.furnishing === 'Semi furnished') score += 4;
    return { score: Math.min(99, score), reason: reasons.slice(0, 2).join(' · ') || 'Work-friendly modern layout' };
  }
  if (personaId === 'coastal') {
    let score = 68;
    const reasons = [];
    if (p.city === 'Goa' || p.city === 'Mumbai' || p.city === 'Chennai') { score += 16; reasons.push(`${p.city} coastal living`); }
    if (/pool|sea view|resort|balcony/.test(hay)) { score += 14; reasons.push('pool / sea-view lifestyle'); }
    return { score: Math.min(99, score), reason: reasons.slice(0, 2).join(' · ') || 'Indoor-outdoor resort feel' };
  }
  if (personaId === 'investor') {
    const score = Math.min(99, Math.round(68 + (market.appreciation * 100 - 6) * 5 + (market.rentalYield * 100 - 2.5) * 6));
    return {
      score,
      reason: `${(market.appreciation * 100).toFixed(1)}%/yr growth · ${(market.rentalYield * 100).toFixed(1)}% yield`,
    };
  }
  return null;
}

export function CityPulseTicker({ onPickCity }) {
  const entries = Object.entries(CITY_MARKET);
  // Duplicate for seamless continuous CSS marquee loop
  const looped = [...entries, ...entries];

  return (
    <div className="pulse-ticker" aria-label="India real estate market pulse">
      <div className="pulse-label"><Sparkles size={12}/> INDIA PULSE</div>
      <div className="pulse-viewport">
        <div className="pulse-track">
          {looped.map(([city, m], idx) => (
            <button
              key={`${city}-${idx}`}
              type="button"
              className="pulse-item"
              onClick={() => onPickCity(city)}
              title={`Explore homes in ${city}`}
            >
              <strong>{city}</strong>
              <span className="pulse-up">+{(m.appreciation * 100).toFixed(1)}%/yr</span>
              <span className="pulse-yield">Yield {(m.rentalYield * 100).toFixed(1)}%</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AtmosphereSwitcher({ theme, setTheme }) {
  const opts = [
    { id: 'day', label: 'Day', icon: Sun },
    { id: 'sunset', label: 'Sunset', icon: Sunset },
    { id: 'night', label: 'Night', icon: Moon },
  ];
  return (
    <div className="atmo-switch" role="group" aria-label="Website time-of-day atmosphere">
      {opts.map(o => {
        const Icon = o.icon;
        return (
          <button
            key={o.id}
            type="button"
            className={theme === o.id ? 'active' : ''}
            onClick={() => setTheme(o.id)}
            title={`${o.label} atmosphere`}
          >
            <Icon size={13}/>
            <span>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
