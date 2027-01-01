import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search, Building2, Palette, Sparkles, MapPin, Sun, Sunset, Moon,
  LayoutDashboard, ArrowRight, Command, Wand2, Calendar, TrendingUp
} from 'lucide-react';

export function CommandPalette({
  open,
  setOpen,
  properties,
  styles,
  money,
  goTo,
  openProperty,
  openChat,
  onOpenAfford,
  onPickCity,
  setTheme,
}) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    const onGlobalKey = e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(v => !v);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [open, setOpen]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [];

    // Quick actions
    const actions = [
      { id: 'act-ai-studio', group: 'Quick Actions', label: 'Open AI Interior Architect', sub: '3D Dollhouse, Sun Path, Vastu & PDF', icon: Wand2, run: () => goTo('/interiors') },
      { id: 'act-afford', group: 'Quick Actions', label: 'Check Home Affordability (Salary → Homes)', sub: 'Reverse EMI calculator & comfort match', icon: TrendingUp, run: () => onOpenAfford?.() },
      { id: 'act-chat', group: 'Quick Actions', label: 'Ask Voice AI Concierge', sub: 'Speak or chat live with streaming AI', icon: Sparkles, run: () => openChat() },
      { id: 'act-admin', group: 'Quick Actions', label: 'Open Property Admin Dashboard', sub: 'Kanban leads, visits & listings CRUD', icon: LayoutDashboard, run: () => goTo('/admin') },
      { id: 'act-design', group: 'Quick Actions', label: 'Open Interior Design Dashboard', sub: 'Projects, designer workload & client portal', icon: Palette, run: () => goTo('/interior-dashboard') },
      { id: 'act-day', group: 'Atmosphere', label: 'Switch to Daylight Atmosphere', sub: 'Warm limestone daytime theme', icon: Sun, run: () => setTheme('day') },
      { id: 'act-sunset', group: 'Atmosphere', label: 'Switch to Sunset Atmosphere', sub: 'Golden-hour amber glow', icon: Sunset, run: () => setTheme('sunset') },
      { id: 'act-night', group: 'Atmosphere', label: 'Switch to Night Atmosphere', sub: 'Architectural emerald dark mode', icon: Moon, run: () => setTheme('night') },
    ];

    actions.forEach(a => {
      if (!q || `${a.label} ${a.sub} ${a.group}`.toLowerCase().includes(q)) list.push(a);
    });

    // Properties
    properties.forEach(p => {
      if (!q || `${p.name} ${p.city} ${p.location} ${p.type} ${p.beds} bhk`.toLowerCase().includes(q)) {
        list.push({
          id: 'prop-' + p.id,
          group: 'Properties',
          label: p.name,
          sub: `${p.city} · ${p.beds} BHK ${p.type} · ${money(p.price)}`,
          icon: Building2,
          run: () => openProperty(p, 'overview'),
        });
        if (q) {
          list.push({
            id: 'prop-wealth-' + p.id,
            group: 'Properties',
            label: `${p.name} — Wealth Forecast`,
            sub: `15-year ROI, EMI & Rent vs Buy chart`,
            icon: TrendingUp,
            run: () => openProperty(p, 'wealth'),
          });
          list.push({
            id: 'prop-visit-' + p.id,
            group: 'Properties',
            label: `${p.name} — Book Site Visit`,
            sub: `Schedule In-Person or Video Tour`,
            icon: Calendar,
            run: () => openProperty(p, 'visit'),
          });
        }
      }
    });

    // Cities
    const cities = [...new Set(properties.map(p => p.city))];
    cities.forEach(city => {
      if (!q || city.toLowerCase().includes(q)) {
        list.push({
          id: 'city-' + city,
          group: 'Cities',
          label: `Explore ${city}`,
          sub: `Filter homes in ${city}`,
          icon: MapPin,
          run: () => onPickCity(city),
        });
      }
    });

    // Interior Styles
    styles.forEach(s => {
      if (!q || `${s.name} ${s.tagline}`.toLowerCase().includes(q)) {
        list.push({
          id: 'style-' + s.id,
          group: 'Interior Styles',
          label: s.name,
          sub: `From ₹${s.rates.essential.toLocaleString('en-IN')}/sqft`,
          icon: Palette,
          run: () => goTo('/interiors'),
        });
      }
    });

    return list.slice(0, 14);
  }, [query, properties, styles, money, goTo, openProperty, openChat, onPickCity, setTheme]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!open) return null;

  const runItem = item => {
    if (!item) return;
    setOpen(false);
    item.run();
  };

  const onKeyDown = e => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx(i => (i + 1) % Math.max(1, items.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx(i => (i - 1 + Math.max(1, items.length)) % Math.max(1, items.length));
    } else if (e.key === 'Enter' && items[activeIdx]) {
      e.preventDefault();
      runItem(items[activeIdx]);
    }
  };

  return (
    <div className="cmd-backdrop" onMouseDown={() => setOpen(false)}>
      <div className="cmd-modal" role="dialog" aria-modal="true" aria-label="Quick command palette" onMouseDown={e => e.stopPropagation()}>
        <div className="cmd-input-row">
          <Search size={18}/>
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search homes, cities, AI Designer, themes, dashboards…"
          />
          <kbd>ESC</kbd>
        </div>

        <div className="cmd-list" role="listbox">
          {items.length ? items.map((item, idx) => {
            const Icon = item.icon;
            const prevGroup = idx > 0 ? items[idx - 1].group : '';
            return (
              <React.Fragment key={item.id}>
                {item.group !== prevGroup && <div className="cmd-group">{item.group}</div>}
                <button
                  type="button"
                  role="option"
                  aria-selected={idx === activeIdx}
                  className={'cmd-item ' + (idx === activeIdx ? 'active' : '')}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => runItem(item)}
                >
                  <span className="cmd-icon"><Icon size={16}/></span>
                  <div className="cmd-text">
                    <strong>{item.label}</strong>
                    <small>{item.sub}</small>
                  </div>
                  <ArrowRight size={14} className="cmd-arrow"/>
                </button>
              </React.Fragment>
            );
          }) : (
            <div className="cmd-empty">No matching homes or commands for “{query}”.</div>
          )}
        </div>

        <div className="cmd-foot">
          <span><Command size={11}/> <b>Ctrl+K</b> anywhere</span>
          <span><b>↑↓</b> navigate · <b>Enter</b> open</span>
        </div>
      </div>
    </div>
  );
}
