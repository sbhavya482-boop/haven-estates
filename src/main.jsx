import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowRight, ArrowUpRight, ArrowUp, BedDouble, Bath, Maximize, MapPin, Search,
  Sparkles, Heart, Menu, X, SlidersHorizontal, LockKeyhole, Building2,
  Mail, ChevronDown, Palette, LayoutDashboard, ArrowLeftRight, Calendar, Map as MapIcon, LayoutGrid, Download, Trophy, Wallet
} from 'lucide-react';
import {
  LivingHero, TiltCard, KenBurnsImage, AnimatedStat, CityFilterBar,
  MagneticButton, ParallaxStory, useScrollState, useRevealObserver
} from './motion.jsx';
import { Chatbox } from './components/Chatbox.jsx';
import { InteriorStudio } from './components/InteriorStudio.jsx';
import { PropertyAdminDashboard, InteriorDashboard } from './components/Dashboards.jsx';
import { WealthTimeMachine } from './components/WealthTimeMachine.jsx';
import { CompareDock, CompareModal } from './components/CompareModal.jsx';
import { SiteVisitTab } from './components/SiteVisitTab.jsx';
import { ClientPortal } from './components/ClientPortal.jsx';
import { AtmosphereSwitcher, CityPulseTicker, LIFESTYLE_PERSONAS, scoreLifestyleMatch } from './components/HomeAtmosphere.jsx';
import { IndiaMapExplorer } from './components/IndiaMapExplorer.jsx';
import { NeighborhoodRadar } from './components/NeighborhoodRadar.jsx';
import { CommandPalette } from './components/CommandPalette.jsx';
import { ToastStack } from './components/Toast.jsx';
import { AffordabilityFinder } from './components/AffordabilityFinder.jsx';
import { exportPropertyBrochure } from './utils/exportPropertyPdf.js';
import './style.css';

const rupees = n => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
const money = n => n >= 10000000 ? '₹' + (n / 10000000).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + ' Cr' :
  n >= 100000 ? '₹' + (n / 100000).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + ' L' : rupees(n);

async function api(path, options = {}) {
  const response = await fetch('/api' + path, { ...options, headers: { 'Content-Type': 'application/json', ...options.headers } });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}
const post = (path, data) => api(path, { method: 'POST', body: JSON.stringify(data) });

function Brand() {
  return (
    <span className="brand">
      <span className="brand-mark">
        <svg viewBox="0 0 42 42" fill="none" aria-hidden="true">
          <path className="brand-stroke" d="M4 33V17L21 5l17 12v16M10 33V20L21 12l11 8v13M16 33V23l5-4 5 4v10M3 36h36" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
        </svg>
      </span>
      <span>HAVEN<span className="brand-sub">ESTATES</span></span>
    </span>
  );
}

function Modal({ title, close, children, wide = false }) {
  const [closing, setClosing] = useState(false);
  const timerRef = useRef(0);

  const requestClose = useCallback(() => {
    if (closing) return;
    setClosing(true);
    timerRef.current = window.setTimeout(() => close(), 200);
  }, [closing, close]);

  useEffect(() => {
    const listener = e => { if (e.key === 'Escape') requestClose(); };
    window.addEventListener('keydown', listener);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', listener);
      document.body.style.overflow = '';
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [requestClose]);

  return (
    <div className={'backdrop ' + (closing ? 'closing' : '')} onMouseDown={requestClose}>
      <section role="dialog" aria-modal="true" aria-label={title} className={'modal ' + (wide ? 'wide ' : '') + (closing ? 'closing' : '')} onMouseDown={e => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-button" onClick={requestClose} aria-label="Close"><X size={20}/></button>
        </div>
        {children}
      </section>
    </div>
  );
}

function Card({ p, saved, toggle, open, compared, toggleCompare, match = null, index = 0 }) {
  const [burst, setBurst] = useState(false);
  const timerRef = useRef(0);

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  const handleToggle = e => {
    e.stopPropagation();
    toggle(p.id);
    setBurst(false);
    requestAnimationFrame(() => {
      setBurst(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setBurst(false), 560);
    });
  };

  return (
    <TiltCard style={{ animationDelay: `${Math.min(index, 6) * 70}ms` }}>
      <div className="card-image" onClick={() => open(p)}>
        <img src={p.image} alt={p.name} loading="lazy"/>
        <span className="tag">
          {match ? `${match.score}% Match · ${p.tag}` : `For sale · ${p.tag}`}
        </span>
        <button
          type="button"
          className={'compare-btn ' + (compared ? 'active' : '')}
          aria-label={compared ? 'Remove from comparison' : 'Compare property'}
          title={compared ? 'Added to compare' : 'Add to compare (max 3)'}
          onClick={e => { e.stopPropagation(); toggleCompare(p.id); }}
        >
          <ArrowLeftRight size={14}/>
        </button>
        <button className={'heart ' + (saved ? 'active ' : '') + (burst ? 'burst' : '')} aria-label={saved ? 'Remove from saved' : 'Save property'} onClick={handleToggle}>
          <Heart size={18} fill={saved ? 'currentColor' : 'none'}/>
        </button>
      </div>
      <div className="card-body">
        <div className="card-top">
          <span className="type">{p.beds} BHK · {p.type}</span>
          <strong>{money(p.price)}</strong>
        </div>
        <button className="card-title" onClick={() => open(p)}>
          {p.name}<ArrowUpRight size={19}/>
        </button>
        <div className="location"><MapPin size={15}/>{p.location}</div>
        {match?.reason && <div className="match-reason"><Sparkles size={11}/> {match.reason}</div>}
        <div className="card-stats">
          <span><BedDouble size={17}/> {p.beds} BHK</span>
          <span><Bath size={17}/> {p.baths} baths</span>
          <span><Maximize size={16}/> {p.area.toLocaleString('en-IN')} sqft</span>
        </div>
      </div>
    </TiltCard>
  );
}

const resolveRoute = pathname => {
  if (pathname === '/interiors') return 'interiors';
  if (pathname === '/interior-dashboard') return 'interior-dashboard';
  if (pathname === '/admin') return 'admin';
  if (pathname.startsWith('/project/')) return 'portal';
  return 'home';
};

function getInitialTheme() {
  try {
    const savedTheme = localStorage.getItem('haven-theme');
    if (['day', 'sunset', 'night'].includes(savedTheme)) return savedTheme;
  } catch { /* ignore */ }
  const h = new Date().getHours();
  if (h >= 19 || h < 6) return 'night';
  if (h >= 16) return 'sunset';
  return 'day';
}

function App() {
  const [route, setRoute] = useState(() => resolveRoute(window.location.pathname));
  const [portalProjectId, setPortalProjectId] = useState(() =>
    window.location.pathname.startsWith('/project/') ? window.location.pathname.slice(9) : ''
  );
  const [theme, setTheme] = useState(getInitialTheme);
  const [persona, setPersona] = useState('all');
  const [properties, setProperties] = useState([]);
  const [interiorStyles, setInteriorStyles] = useState([]);
  const [stylesError, setStylesError] = useState('');
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ location: '', type: '', maxPrice: '' });
  const [applied, setApplied] = useState({});
  const [saved, setSaved] = useState(() => {
    try { return JSON.parse(localStorage.getItem('haven-saved') || '[]'); } catch { return []; }
  });
  const [compareIds, setCompareIds] = useState([]);
  const [modal, setModal] = useState(() => window.location.pathname === '/login' ? 'login' : '');
  const [propTab, setPropTab] = useState('overview');
  const [chatOpen, setChatOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [selected, setSelected] = useState(null);

  const pushToast = useCallback((text, kind = 'ok') => {
    const id = 't-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
    setToasts(old => [...old.slice(-2), { id, text, kind }]);
    window.setTimeout(() => setToasts(old => old.filter(t => t.id !== id)), 3000);
  }, []);
  const [designFlatId, setDesignFlatId] = useState('');
  const [menu, setMenu] = useState(false);
  const [authUser, setAuthUser] = useState(null);
  const [loginTarget, setLoginTarget] = useState('/admin');
  const [collectionView, setCollectionView] = useState('grid'); // 'grid' | 'map'
  const [savedOnly, setSavedOnly] = useState(false);
  const { scrolled, progress } = useScrollState();

  const refresh = () => api('/properties').then(d => setProperties(d.properties)).catch(e => setError(e.message));
  const loadInteriors = () => api('/interiors').then(d => { setInteriorStyles(d.styles || []); setStylesError(''); }).catch(e => setStylesError(e.message));
  const checkAuth = () => api('/me').then(d => setAuthUser(d.user || null)).catch(() => setAuthUser(null));

  useEffect(() => { refresh(); loadInteriors(); checkAuth(); }, []);
  useRevealObserver(`${route}-${authUser?.role || ''}-${properties.length}-${interiorStyles.length}`);

  useEffect(() => {
    const syncRouteAuth = () => {
      const next = resolveRoute(window.location.pathname);
      setRoute(next);
      if (next === 'admin' || next === 'interior-dashboard') {
        api('/me').then(d => {
          const user = d.user || null;
          setAuthUser(user);
          const allowed = next === 'admin' ? user?.role === 'admin' : ['admin', 'designer'].includes(user?.role);
          if (!allowed) { setLoginTarget('/' + next); setModal('login'); }
          else setModal('');
        }).catch(() => { setLoginTarget('/' + next); setModal('login'); });
      } else {
        setModal(window.location.pathname === '/login' ? 'login' : '');
      }
    };
    if (window.location.pathname === '/admin' || window.location.pathname === '/interior-dashboard') {
      syncRouteAuth();
    }
    window.addEventListener('popstate', syncRouteAuth);
    return () => window.removeEventListener('popstate', syncRouteAuth);
  }, []);

  useEffect(() => { localStorage.setItem('haven-saved', JSON.stringify(saved)); }, [saved]);
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('haven-theme', theme); } catch { /* ignore */ }
  }, [theme]);

  const goTo = useCallback(path => {
    setMenu(false);
    const next = resolveRoute(path);
    if (path.startsWith('/project/')) setPortalProjectId(path.slice(9));
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    if (next === 'admin' || next === 'interior-dashboard') {
      api('/me')
        .then(d => {
          const user = d.user || null;
          setAuthUser(user);
          const allowed = next === 'admin' ? user?.role === 'admin' : ['admin', 'designer'].includes(user?.role);
          if (allowed) { setRoute(next); setModal(''); }
          else { setLoginTarget(path); setRoute('home'); setModal('login'); }
        })
        .catch(() => { setLoginTarget(path); setRoute('home'); setModal('login'); });
      return;
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const toggle = id => setSaved(old => {
    const exists = old.includes(id);
    const prop = properties.find(p => p.id === id);
    pushToast(exists ? `Removed ${prop?.name || 'home'} from saved` : `Saved ${prop?.name || 'home'} to shortlist`, exists ? 'info' : 'ok');
    return exists ? old.filter(x => x !== id) : [...old, id];
  });
  const toggleCompare = id => setCompareIds(old => {
    const prop = properties.find(p => p.id === id);
    if (old.includes(id)) {
      pushToast(`Removed ${prop?.name || 'home'} from compare`, 'info');
      return old.filter(x => x !== id);
    }
    pushToast(`Added ${prop?.name || 'home'} to compare (${Math.min(3, old.length + 1)}/3)`, 'ai');
    return old.length >= 3 ? [...old.slice(1), id] : [...old, id];
  });
  const close = () => {
    setModal('');
    if (['/login', '/admin', '/interior-dashboard'].includes(window.location.pathname) && !authUser) {
      window.history.replaceState({}, '', '/');
    }
  };
  const scrollToCollection = () => {
    if (route !== 'home') {
      goTo('/');
      setTimeout(() => document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' }), 120);
    } else {
      document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
    }
  };
  const search = e => { e?.preventDefault(); setApplied(filters); setSavedOnly(false); scrollToCollection(); };
  const reset = () => { setFilters({ location: '', type: '', maxPrice: '' }); setApplied({}); setSavedOnly(false); };
  const open = (p, tab = 'overview') => { setSelected(p); setPropTab(tab); setModal('property'); };
  const showSaved = () => { setSavedOnly(true); setApplied({}); setMenu(false); scrollToCollection(); };

  const visible = properties.filter(p =>
    (!savedOnly || saved.includes(p.id)) &&
    (!applied.location || p.location.toLowerCase().includes(applied.location.toLowerCase())) &&
    (!applied.type || p.type === applied.type) &&
    (!applied.maxPrice || p.price <= Number(applied.maxPrice))
  );
  const filtered = savedOnly || Object.values(applied).some(Boolean);
  const cities = useMemo(() => [...new Set(properties.map(p => p.city))], [properties]);
  const portfolioStats = useMemo(() => {
    const totalCr = properties.reduce((sum, p) => sum + p.price, 0) / 10000000;
    const readyCount = properties.filter(p => p.possession === 'Ready to move').length;
    return { homes: properties.length, cities: cities.length, totalCr, ready: readyCount };
  }, [properties, cities]);

  const matchedVisible = useMemo(() => {
    if (persona === 'all') return visible.map(p => ({ p, match: null }));
    return visible
      .map(p => ({ p, match: scoreLifestyleMatch(p, persona) }))
      .sort((a, b) => (b.match?.score || 0) - (a.match?.score || 0));
  }, [visible, persona]);

  /* Dedicated Client Progress Portal (/project/:id) */
  if (route === 'portal' && portalProjectId) {
    return (
      <ClientPortal
        projectId={portalProjectId}
        api={api}
        post={post}
        money={money}
        onHome={() => goTo('/')}
        onOpenDash={() => goTo('/interior-dashboard')}
      />
    );
  }

  /* Dedicated Separate Dashboards (role-protected) */
  if (route === 'admin' && authUser?.role === 'admin') {
    return (
      <PropertyAdminDashboard
        api={api}
        post={post}
        money={money}
        rupees={rupees}
        Modal={Modal}
        onExit={() => { setAuthUser(null); goTo('/'); refresh(); }}
        onOpenInteriorDash={() => goTo('/interior-dashboard')}
      />
    );
  }

  if (route === 'interior-dashboard' && ['designer', 'admin'].includes(authUser?.role)) {
    return (
      <InteriorDashboard
        api={api}
        post={post}
        money={money}
        Modal={Modal}
        onHome={() => goTo('/')}
        onLogout={() => { setAuthUser(null); goTo('/'); }}
        onOpenStudio={() => goTo('/interiors')}
        onOpenAdmin={() => goTo('/admin')}
        onOpenPortal={id => goTo('/project/' + id)}
      />
    );
  }

  const cardsToShow = filtered || persona !== 'all' ? matchedVisible : matchedVisible.slice(0, 3);
  const filterKey = `${savedOnly}-${persona}-${applied.location || ''}-${applied.type || ''}-${applied.maxPrice || ''}`;

  return (
    <>
      <header className={'site-header ' + (scrolled ? 'scrolled' : '')}>
        <div className="scroll-progress" style={{ transform: `scaleX(${progress.toFixed(4)})` }} aria-hidden="true"/>
        <div className="nav-wrap">
          <button className="brand-button" onClick={() => goTo('/')} aria-label="Haven Estates home"><Brand/></button>
          <nav className={menu ? 'nav open' : 'nav'}>
            <button onClick={() => goTo('/')} className={route === 'home' ? 'nav-current' : ''}>Home</button>
            <button onClick={() => { reset(); scrollToCollection(); }}>Properties</button>
            <button onClick={() => goTo('/interiors')} className={route === 'interiors' ? 'nav-current' : ''}>
              <Palette size={15}/> Interiors
            </button>
            <button onClick={() => { setMenu(false); setChatOpen(true); }}>
              <Sparkles size={15} className="sparkle-live"/> AI Chat
            </button>
          </nav>
          <div className="nav-actions">
            <button type="button" className="cmd-trigger" onClick={() => setCmdOpen(true)} title="Quick search & commands (Ctrl+K)" aria-label="Open command palette">
              <Search size={14}/><span>Search</span><kbd>⌘K</kbd>
            </button>
            <AtmosphereSwitcher theme={theme} setTheme={next => { setTheme(next); pushToast(`Switched to ${next[0].toUpperCase() + next.slice(1)} atmosphere`, 'ai'); }}/>
            <button className="saved-nav" onClick={showSaved} aria-label="Saved properties" title="Saved homes">
              <Heart size={19}/>{saved.length > 0 && <span key={saved.length}>{saved.length}</span>}
            </button>
            <button className="dash-nav-btn" onClick={() => goTo('/interior-dashboard')}>
              <LayoutDashboard size={15}/> Design Board
            </button>
            <button className="login-btn" onClick={() => goTo('/admin')}>
              Admin <ArrowUpRight size={15}/>
            </button>
            <button className="mobile-menu" onClick={() => setMenu(!menu)} aria-label="Toggle menu"><Menu size={23}/></button>
          </div>
        </div>
      </header>

      {route === 'interiors' ? (
        <main>
          <InteriorStudio
            properties={properties}
            styles={interiorStyles}
            stylesError={stylesError}
            onRetryLoad={loadInteriors}
            initialFlatId={designFlatId}
            goTo={goTo}
            openChat={() => setChatOpen(true)}
            money={money}
          />
        </main>
      ) : (
        <main>
          <LivingHero>
            {copyWrapRef => (
              <>
                <div ref={copyWrapRef} className="hero-copy">
                  <div className="eyebrow light"><i/> INDIA PROPERTY & INTERIOR COLLECTION</div>
                  <h1>
                    <span className="hero-line delay-1"><span>Find your place</span></span>
                    <span className="hero-line delay-2"><span><em>in India.</em></span></span>
                  </h1>
                  <p>Explore distinctive homes across India, pair them with turnkey interior design, and chat live with our AI Concierge.</p>
                </div>
                <form className="search-panel" onSubmit={search}>
                  <label>
                    <span>Location</span>
                    <div className="field"><MapPin size={18}/><input placeholder="City or state" value={filters.location} onChange={e => setFilters({ ...filters, location: e.target.value })}/></div>
                  </label>
                  <label>
                    <span>Property type</span>
                    <div className="field"><Building2 size={18}/><select value={filters.type} onChange={e => setFilters({ ...filters, type: e.target.value })}><option value="">Any type</option>{['Villa','House','Apartment'].map(x => <option key={x}>{x}</option>)}</select><ChevronDown size={14}/></div>
                  </label>
                  <label>
                    <span>Budget in ₹</span>
                    <div className="field"><SlidersHorizontal size={17}/><select value={filters.maxPrice} onChange={e => setFilters({ ...filters, maxPrice: e.target.value })}><option value="">Any price</option><option value="10000000">Up to ₹1 Cr</option><option value="20000000">Up to ₹2 Cr</option><option value="30000000">Up to ₹3 Cr</option><option value="50000000">Up to ₹5 Cr</option></select><ChevronDown size={14}/></div>
                  </label>
                  <MagneticButton className="gold search-btn" type="submit"><Search size={19}/> Search properties</MagneticButton>
                </form>
              </>
            )}
          </LivingHero>

          {/* Live India City Market Pulse Ticker */}
          <CityPulseTicker
            onPickCity={city => {
              setFilters({ location: city, type: '', maxPrice: '' });
              setApplied({ location: city });
              setSavedOnly(false);
              scrollToCollection();
            }}
          />

          <section className="collection content" id="collection">
            <div className="section-heading reveal">
              <div>
                <div className="eyebrow reveal-line"><i/> THE COLLECTION</div>
                <h2>{savedOnly ? 'Saved properties' : filtered ? 'Search results' : 'Homes for sale in India'}</h2>
                <p>{savedOnly ? 'Your personal shortlist of residences.' : filtered ? 'Explore properties matching your preferences.' : 'Explore apartments, villas and independent homes across Indian cities.'}</p>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <div className="fp-mode-toggle" role="group" aria-label="Collection view mode">
                  <button type="button" className={collectionView === 'grid' ? 'active' : ''} onClick={() => setCollectionView('grid')}>
                    <LayoutGrid size={14}/> Grid
                  </button>
                  <button type="button" className={collectionView === 'map' ? 'active' : ''} onClick={() => setCollectionView('map')}>
                    <MapIcon size={14}/> India Map
                  </button>
                </div>
                <button className="outline" onClick={() => setModal('afford')} title="Reverse calculate which homes fit your monthly salary">
                  <Wallet size={14}/> My Budget
                </button>
                <button className="outline" onClick={() => { if (filtered) reset(); else setModal('all'); }}>
                  {filtered ? 'Clear filters' : 'View all'} <ArrowRight size={16}/>
                </button>
              </div>
            </div>

            {collectionView === 'map' ? (
              <IndiaMapExplorer
                properties={properties}
                money={money}
                onPickCity={city => {
                  setFilters({ location: city, type: '', maxPrice: '' });
                  setApplied({ location: city });
                  setSavedOnly(false);
                  setCollectionView('grid');
                }}
                onOpenProperty={open}
              />
            ) : (
              <>
            <CityFilterBar
              cities={cities}
              activeCity={cities.includes(applied.location) ? applied.location : ''}
              onSelect={city => {
                if (applied.location === city) { reset(); return; }
                setFilters({ location: city, type: '', maxPrice: '' });
                setApplied({ location: city });
                setSavedOnly(false);
              }}
            />

            {/* Match My Lifestyle Quiz Strip */}
            <div className="lifestyle-strip" role="group" aria-label="Match my lifestyle">
              <span className="ls-title"><Sparkles size={13}/> Match lifestyle:</span>
              {LIFESTYLE_PERSONAS.map(lp => {
                const Icon = lp.icon;
                return (
                  <button
                    key={lp.id}
                    type="button"
                    className={persona === lp.id ? 'active' : ''}
                    onClick={() => setPersona(lp.id)}
                  >
                    <Icon size={13}/> {lp.label}
                  </button>
                );
              })}
            </div>

            <p className="sample-note">Sample sale listings · Prices in Indian rupees · Photos are illustrative</p>
            {error && <p className="error">{error} <button onClick={refresh}>Retry</button></p>}
            <div className="cards" key={filterKey}>
              {cardsToShow.map(({ p, match }, i) => (
                <Card key={p.id} p={p} index={i} match={match} saved={saved.includes(p.id)} toggle={toggle} compared={compareIds.includes(p.id)} toggleCompare={toggleCompare} open={open}/>
              ))}
            </div>
            {!visible.length && !error && <p className="empty">{properties.length ? 'No matching properties found.' : 'Loading properties…'}</p>}
              </>
            )}
          </section>

          {/* Interior Design Showcase Preview Band */}
          <section className="interior-teaser">
            <div className="content interior-teaser-grid reveal">
              <div className="interior-teaser-copy">
                <div className="eyebrow reveal-line"><i/> HAVEN INTERIORS</div>
                <h2>Curated interior design, made effortless.</h2>
                <p>Pair your new home with bespoke interiors. Preview live lighting moods, inspect material palettes, calculate turnkey INR estimates, and track every stage inside our dedicated Interior Design Dashboard.</p>
                <div className="teaser-actions">
                  <MagneticButton className="gold" onClick={() => goTo('/interiors')}>
                    <Palette size={17}/> Explore Interior Studio <ArrowRight size={16}/>
                  </MagneticButton>
                  <button className="outline" onClick={() => goTo('/interior-dashboard')}>
                    <LayoutDashboard size={16}/> Open Design Dashboard
                  </button>
                </div>
              </div>
              <div className="interior-teaser-cards">
                {interiorStyles.slice(0, 2).map((s, idx) => (
                  <article key={s.id} className={'teaser-style-card c-' + idx} onClick={() => goTo('/interiors')}>
                    <img src={s.image} alt={s.name}/>
                    <div className="teaser-style-meta">
                      <strong>{s.name}</strong>
                      <span>₹{s.rates.essential.toLocaleString('en-IN')}+/sqft</span>
                      <div className="teaser-swatches">
                        {s.palette.map(sw => <i key={sw.hex} style={{ background: sw.hex }}/>)}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <ParallaxStory id="about">
            <div className="content story-inner reveal">
              <div className="story-top">
                <div>
                  <div className="eyebrow light reveal-line"><i/> OUR APPROACH</div>
                  <h2>Real estate, thoughtfully curated.</h2>
                  <p>Chat live with our AI Concierge to compare homes across India, explore interior design styles, or open dedicated dashboards for properties and studio projects.</p>
                </div>
                <MagneticButton className="gold" onClick={() => setChatOpen(true)}>
                  <Sparkles size={18} className="sparkle-live"/> Open AI Concierge
                </MagneticButton>
              </div>
              {properties.length > 0 && (
                <div className="story-stats">
                  <div className="story-stat">
                    <strong><AnimatedStat value={portfolioStats.homes}/></strong>
                    <span>Curated Residences</span>
                  </div>
                  <div className="story-stat">
                    <strong><AnimatedStat value={portfolioStats.cities}/></strong>
                    <span>Indian Cities</span>
                  </div>
                  <div className="story-stat">
                    <strong><AnimatedStat value={portfolioStats.totalCr} prefix="₹" suffix=" Cr" decimals={1}/></strong>
                    <span>Portfolio Value</span>
                  </div>
                  <div className="story-stat">
                    <strong><AnimatedStat value={interiorStyles.length || 4}/></strong>
                    <span>Interior Styles</span>
                  </div>
                </div>
              )}
            </div>
          </ParallaxStory>
        </main>
      )}

      <footer>
        <Brand/>
        <div className="footer-links">
          <button onClick={() => goTo('/')}>Properties</button>
          <button onClick={() => goTo('/interiors')}>Interior Studio</button>
          <button onClick={() => goTo('/interior-dashboard')}>Design Dashboard</button>
          <button onClick={() => goTo('/admin')}>Admin</button>
        </div>
        <span>© {new Date().getFullYear()} Haven Estates</span>
      </footer>

      {/* Floating Compare Dock */}
      {route === 'home' && !modal && (
        <CompareDock
          selectedIds={compareIds}
          properties={properties}
          onOpenCompare={() => setModal('compare')}
          onRemove={id => setCompareIds(old => old.filter(x => x !== id))}
          onClear={() => setCompareIds([])}
        />
      )}

      {/* Universal Ctrl+K / ⌘K Command Palette */}
      <CommandPalette
        open={cmdOpen}
        setOpen={setCmdOpen}
        properties={properties}
        styles={interiorStyles}
        money={money}
        goTo={goTo}
        openProperty={open}
        openChat={() => setChatOpen(true)}
        onOpenAfford={() => setModal('afford')}
        onPickCity={city => {
          setFilters({ location: city, type: '', maxPrice: '' });
          setApplied({ location: city });
          setSavedOnly(false);
          setCollectionView('grid');
          scrollToCollection();
        }}
        setTheme={setTheme}
      />

      {/* Subtle Scroll-to-Top Button */}
      {scrolled && !chatOpen && (
        <button
          type="button"
          className="scroll-top-btn"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll to top"
        >
          <ArrowUp size={18}/>
        </button>
      )}

      {/* Floating Glass Toast Notifications */}
      <ToastStack toasts={toasts} onDismiss={id => setToasts(old => old.filter(t => t.id !== id))}/>

      {/* Floating Live AI Chatbox */}
      <Chatbox
        open={chatOpen}
        setOpen={setChatOpen}
        properties={properties}
        styles={interiorStyles}
        saved={saved}
        toggleSaved={toggle}
        openProperty={open}
        goTo={goTo}
        money={money}
      />

      {modal === 'all' && (
        <Modal title="All properties" close={close} wide>
          <div className="cards modal-cards">
            {properties.map((p, i) => <Card key={p.id} p={p} index={i} saved={saved.includes(p.id)} toggle={toggle} compared={compareIds.includes(p.id)} toggleCompare={toggleCompare} open={open}/>)}
          </div>
        </Modal>
      )}
      {modal === 'afford' && (
        <Modal title="Home Affordability & Reverse Budget Finder" close={close} wide>
          <AffordabilityFinder properties={properties} money={money} onOpenProperty={p => open(p, 'wealth')}/>
        </Modal>
      )}
      {modal === 'compare' && (
        <CompareModal
          selectedIds={compareIds}
          properties={properties}
          money={money}
          Modal={Modal}
          close={close}
          onRemove={id => setCompareIds(old => old.filter(x => x !== id))}
          onBookVisit={p => open(p, 'visit')}
          onDesignFlat={p => { setDesignFlatId(p.id); close(); goTo('/interiors'); }}
        />
      )}
      {modal === 'property' && selected && (
        <PropertyModal
          p={selected}
          allProperties={properties}
          initialTab={propTab}
          close={close}
          saved={saved.includes(selected.id)}
          toggle={toggle}
          onOpenInteriors={() => { setDesignFlatId(selected.id); close(); goTo('/interiors'); }}
          onBrochure={() => { exportPropertyBrochure(selected); pushToast(`Generated brochure PDF for ${selected.name}`, 'ok'); }}
        />
      )}
      {modal === 'login' && (
        <Login
          target={loginTarget}
          close={close}
          onLogin={user => {
            setAuthUser(user);
            setModal('');
            const dest = user.role === 'designer' ? '/interior-dashboard' : (loginTarget === '/interior-dashboard' ? '/interior-dashboard' : '/admin');
            window.history.pushState({}, '', dest);
            setRoute(resolveRoute(dest));
          }}
        />
      )}
    </>
  );
}

function PropertyModal({ p, allProperties = [], initialTab = 'overview', close, saved, toggle, onOpenInteriors, onBrochure }) {
  const [inquiry, setInquiry] = useState(false), [status, setStatus] = useState('');
  const [tab, setTab] = useState(initialTab);
  useEffect(() => { setTab(initialTab); }, [initialTab, p.id]);

  // Authentic real portfolio badge computed from active database
  const portfolioBadge = useMemo(() => {
    if (!allProperties.length) return null;
    const minPsf = Math.min(...allProperties.map(x => Math.round(x.price / x.area)));
    const maxArea = Math.max(...allProperties.map(x => x.area));
    const thisPsf = Math.round(p.price / p.area);
    if (thisPsf === minPsf) return 'Best Value · Lowest ₹/sqft in collection';
    if (p.area === maxArea) return 'Largest Floorplan in collection';
    if (p.price === Math.min(...allProperties.map(x => x.price))) return 'Most Accessible Entry Price';
    return null;
  }, [allProperties, p]);
  async function submit(e) {
    e.preventDefault(); const form = new FormData(e.currentTarget);
    try { await post('/inquiries', { ...Object.fromEntries(form), propertyId: p.id }); setStatus('Your inquiry has been sent. Our team will be in touch.'); }
    catch (err) { setStatus(err.message); }
  }
  return (
    <Modal title={p.name} close={close} wide={tab === 'wealth' || tab === 'radar'}>
      <div className="prop-modal-tabs" role="tablist">
        <button type="button" className={tab === 'overview' ? 'active' : ''} onClick={() => setTab('overview')}>
          Overview
        </button>
        <button type="button" className={tab === 'radar' ? 'active' : ''} onClick={() => setTab('radar')}>
          <MapPin size={13}/> 15-Min Radar
        </button>
        <button type="button" className={tab === 'visit' ? 'active' : ''} onClick={() => setTab('visit')}>
          <Calendar size={13}/> Book Visit
        </button>
        <button type="button" className={tab === 'wealth' ? 'active' : ''} onClick={() => setTab('wealth')}>
          <Sparkles size={13}/> Wealth Time Machine
        </button>
      </div>

      {tab === 'wealth' ? (
        <WealthTimeMachine property={p} money={money} onOpenInteriors={onOpenInteriors}/>
      ) : tab === 'radar' ? (
        <NeighborhoodRadar property={p}/>
      ) : tab === 'visit' ? (
        <SiteVisitTab property={p} post={post}/>
      ) : (
        <>
          <KenBurnsImage src={p.image} alt={p.name}/>
          <div className="detail-price">{money(p.price)} <span className="sale-label">For sale</span></div>
          {portfolioBadge && (
            <div className="portfolio-insight-pill"><Trophy size={12}/> {portfolioBadge}</div>
          )}
          <div className="location"><MapPin size={16}/>{p.location}</div>
          <div className="card-stats">
            <span><BedDouble size={17}/>{p.beds} BHK</span>
            <span><Bath size={17}/>{p.baths} baths</span>
            <span><Maximize size={16}/>{p.area.toLocaleString('en-IN')} sqft</span>
          </div>
          <div className="detail-grid">
            <div><small>Sale price</small><strong>{rupees(p.price)}</strong></div>
            <div><small>Price per sqft</small><strong>{rupees(Math.round(p.price / p.area))}</strong></div>
            <div><small>Furnishing</small><strong>{p.furnishing || 'Not specified'}</strong></div>
            <div><small>Possession</small><strong>{p.possession || 'Not specified'}</strong></div>
          </div>
          <p>{p.description}</p>
          {!!p.amenities?.length && <div className="amenities">{p.amenities.map(a => <span key={a}>{a}</span>)}</div>}
          <p className="demo">Sample listing. Photos are illustrative. Confirm availability and details with the listing team.</p>
          <div className="row">
            <MagneticButton className="gold" onClick={() => setTab('visit')}><Calendar size={16}/> Book Visit</MagneticButton>
            <button className="outline" onClick={() => setInquiry(!inquiry)}><Mail size={16}/> Enquire</button>
            <button className="outline" onClick={() => setTab('wealth')}>Wealth Forecast</button>
            <button className="outline" onClick={() => (onBrochure ? onBrochure() : exportPropertyBrochure(p))}><Download size={15}/> Brochure PDF</button>
            <button className="outline" onClick={onOpenInteriors}><Sparkles size={16}/> AI Design</button>
            <button className="outline" onClick={() => toggle(p.id)}><Heart size={16} fill={saved ? 'currentColor' : 'none'}/>{saved ? 'Saved' : 'Save'}</button>
          </div>
          {inquiry && (
            <form className="stack" onSubmit={submit}>
              <input name="name" placeholder="Your name" required/>
              <input name="email" type="email" placeholder="Email address" required/>
              <textarea name="message" placeholder="Tell us what you need" required/>
              <button className="gold">Send inquiry</button>
              {status && <p>{status}</p>}
            </form>
          )}
        </>
      )}
    </Modal>
  );
}

function Login({ target = '/admin', close, onLogin }) {
  const [error, setError] = useState('');
  const [email, setEmail] = useState(target === '/interior-dashboard' ? 'designer@havenestates.com' : 'admin@havenestates.com');
  const [password, setPassword] = useState('');
  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      const user = await post('/login', { email, password });
      onLogin(user);
    } catch (err) { setError(err.message); }
  }
  const fillDemo = (e, p) => { setEmail(e); setPassword(p); setError(''); };
  return (
    <Modal title={target === '/interior-dashboard' ? 'Interior Studio Login' : 'Workspace Login'} close={close}>
      <div className="concierge-intro">
        <LockKeyhole size={22}/>
        <p>Secured with scrypt password hashing & Neon PostgreSQL sessions. Sign in as Property Admin or Interior Designer.</p>
      </div>
      <div className="demo-role-pills">
        <button type="button" onClick={() => fillDemo('admin@havenestates.com', 'HavenDemo2027')}>Fill Admin Demo</button>
        <button type="button" onClick={() => fillDemo('designer@havenestates.com', 'DesignDemo2027')}>Fill Designer Demo</button>
      </div>
      <form className="stack" onSubmit={submit}>
        <label>Email<input type="email" name="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="username"/></label>
        <label>Password<input type="password" name="password" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password"/></label>
        {error && <p className="error">{error}</p>}
        <MagneticButton className="gold" type="submit">Sign in securely <ArrowRight size={17}/></MagneticButton>
      </form>
      <p className="demo">Admin: admin@havenestates.com / HavenDemo2027<br/>Designer: designer@havenestates.com / DesignDemo2027</p>
    </Modal>
  );
}

createRoot(document.getElementById('root')).render(<App/>);
