import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard, Building2, Mail, Palette, Plus, Pencil, Trash2,
  LogOut, ArrowLeft, Sparkles, Search, CheckCircle2, Clock, FolderKanban,
  TrendingUp, Layers, Users, ArrowRight, Home, Menu, X, Calendar, Kanban, List, Video, MapPin,
  Download, Link2, ExternalLink
} from 'lucide-react';
import { AnimatedStat, MagneticButton } from '../motion.jsx';

function exportToCSV(filename, headers, rows) {
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(','), ...rows.map(r => r.map(esc).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const STAGES = ['Concept', '3D Design', 'Execution', 'Handover'];
const STAGE_COLOR = {
  Concept: '#8b9992',
  '3D Design': '#b79253',
  Execution: '#2c6b59',
  Handover: '#217a48',
};

function BrandMark() {
  return (
    <span className="dash-brand">
      <span className="dash-brand-icon">
        <svg viewBox="0 0 42 42" fill="none" aria-hidden="true">
          <path d="M4 33V17L21 5l17 12v16M10 33V20L21 12l11 8v13M16 33V23l5-4 5 4v10M3 36h36" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>
        </svg>
      </span>
      <span>HAVEN<small>WORKSPACE</small></span>
    </span>
  );
}

/** Lightweight SVG Donut Chart */
function DonutChart({ segments, totalLabel, totalValue }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const sum = Math.max(1, segments.reduce((a, s) => a + s.value, 0));
  let cumulative = 0;

  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 140 140" className="donut-svg" aria-hidden="true">
        <circle cx="70" cy="70" r={radius} fill="none" stroke="#ebece4" strokeWidth="16"/>
        {segments.map(seg => {
          const dash = (seg.value / sum) * circumference;
          const offset = -(cumulative / sum) * circumference;
          cumulative += seg.value;
          return (
            <circle
              key={seg.label}
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth="16"
              strokeDasharray={`${dash} ${circumference}`}
              strokeDashoffset={offset}
              strokeLinecap="butt"
              transform="rotate(-90 70 70)"
              className="donut-arc"
            />
          );
        })}
      </svg>
      <div className="donut-center">
        <strong>{totalValue}</strong>
        <span>{totalLabel}</span>
      </div>
      <ul className="donut-legend">
        {segments.map(seg => (
          <li key={seg.label}>
            <i style={{ background: seg.color }}/>
            <span>{seg.label}</span>
            <b>{seg.value}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Lightweight horizontal bar chart */
function BarBreakdown({ items, formatValue }) {
  const max = Math.max(1, ...items.map(i => i.value));
  return (
    <div className="bar-chart">
      {items.map(item => (
        <div key={item.label} className="bar-row">
          <div className="bar-row-top">
            <span>{item.label}</span>
            <strong>{formatValue ? formatValue(item.value) : item.value}</strong>
          </div>
          <div className="bar-track">
            <i style={{ width: `${Math.max(4, (item.value / max) * 100)}%`, background: item.color || 'var(--gold)' }}/>
          </div>
        </div>
      ))}
    </div>
  );
}

function DashShell({ mode, title, subtitle, tabs, activeTab, setTab, onSwitchWorkspace, onHome, onLogout, actions, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className={'dash-shell dash-' + mode}>
      <aside className={'dash-sidebar ' + (sidebarOpen ? 'open' : '')}>
        <div className="dash-sidebar-head">
          <BrandMark/>
          <button type="button" className="dash-mobile-close" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar">
            <X size={20}/>
          </button>
        </div>

        <div className="dash-workspace-pill">
          {mode === 'admin' ? 'Property Admin' : 'Interior Studio'}
        </div>

        <nav className="dash-nav" aria-label="Dashboard navigation">
          {tabs.map(t => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                className={activeTab === t.id ? 'active' : ''}
                onClick={() => { setTab(t.id); setSidebarOpen(false); }}
              >
                <Icon size={18}/>
                <span>{t.label}</span>
                {t.badge > 0 && <em>{t.badge}</em>}
              </button>
            );
          })}
        </nav>

        <div className="dash-sidebar-foot">
          <button type="button" className="dash-switch" onClick={onSwitchWorkspace}>
            {mode === 'admin' ? <Palette size={16}/> : <Building2 size={16}/>}
            <span>{mode === 'admin' ? 'Interior Dashboard' : 'Property Admin'}</span>
          </button>
          <button type="button" className="dash-foot-link" onClick={onHome}>
            <ArrowLeft size={16}/> Back to website
          </button>
          {onLogout && (
            <button type="button" className="dash-foot-link danger" onClick={onLogout}>
              <LogOut size={16}/> Sign out
            </button>
          )}
        </div>
      </aside>

      {sidebarOpen && <div className="dash-scrim" onClick={() => setSidebarOpen(false)}/>}

      <div className="dash-main">
        <header className="dash-topbar">
          <div className="dash-topbar-left">
            <button type="button" className="dash-menu-btn" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
              <Menu size={22}/>
            </button>
            <div>
              <h1>{title}</h1>
              <p>{subtitle}</p>
            </div>
          </div>
          <div className="dash-topbar-actions">
            <button type="button" className="outline dash-site-btn" onClick={onHome}>
              <Home size={15}/> Live Site
            </button>
            {actions}
          </div>
        </header>

        <div className="dash-content">{children}</div>
      </div>
    </div>
  );
}

/* =========================================================
   1. PROPERTY ADMIN DASHBOARD (/admin)
   ========================================================= */
const blankListing = { name: '', location: '', city: '', type: 'House', price: '', beds: '', baths: '', area: '', description: '', image: '/images/estate.jpg', furnishing: 'Unfurnished', possession: 'Ready to move', amenities: [] };

const LEAD_STAGES = ['New', 'Contacted', 'Site Visit', 'Negotiation', 'Won'];
const LEAD_STAGE_COLORS = {
  New: '#64748b',
  Contacted: '#2b6cb0',
  'Site Visit': '#b79253',
  Negotiation: '#c05621',
  Won: '#217a48',
};
const VISIT_STATUSES = ['Confirmed', 'Completed', 'Rescheduled', 'Cancelled'];

export function PropertyAdminDashboard({ api, post, money, rupees, Modal, onExit, onOpenInteriorDash }) {
  const [data, setData] = useState({ properties: [], inquiries: [], visits: [], consultations: [] });
  const [tab, setTab] = useState('overview');
  const [leadView, setLeadView] = useState('kanban');
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [edit, setEdit] = useState(null);
  const [notice, setNotice] = useState('');
  const [noticeType, setNoticeType] = useState('ok');
  const [health, setHealth] = useState(null);

  const load = () => {
    api('/admin').then(setData).catch(e => { setNotice(e.message); setNoticeType('error'); });
    api('/health').then(setHealth).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  async function moveLeadStage(lead, targetStage) {
    if (!lead.id) return;
    try {
      await api('/admin/inquiries/' + lead.id, {
        method: 'PUT',
        body: JSON.stringify({ stage: targetStage }),
      });
      setNoticeType('ok');
      setNotice(`Moved ${lead.name} → ${targetStage}.`);
      load();
    } catch (err) { setNoticeType('error'); setNotice(err.message); }
  }

  async function updateVisitStatus(visit, status) {
    try {
      await api('/admin/visits/' + visit.id, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      setNoticeType('ok');
      setNotice(`Visit ${visit.id} marked ${status}.`);
      load();
    } catch (err) { setNoticeType('error'); setNotice(err.message); }
  }

  async function logout() { await post('/logout', {}); onExit(); }

  async function save(e) {
    e.preventDefault();
    const amenities = Array.isArray(edit.amenities)
      ? edit.amenities
      : String(edit.amenities || '').split(',').map(a => a.trim()).filter(Boolean);
    try {
      await api('/admin/properties' + (edit.id ? '/' + edit.id : ''), {
        method: edit.id ? 'PUT' : 'POST',
        body: JSON.stringify({ ...edit, amenities }),
      });
      setEdit(null);
      setNoticeType('ok');
      setNotice('Listing saved successfully.');
      load();
    } catch (err) { setNoticeType('error'); setNotice(err.message); }
  }

  async function remove(id) {
    if (!window.confirm('Delete this listing?')) return;
    try { await api('/admin/properties/' + id, { method: 'DELETE' }); setNoticeType('ok'); setNotice('Listing deleted.'); load(); }
    catch (err) { setNoticeType('error'); setNotice(err.message); }
  }

  async function draft() {
    try {
      const result = await post('/admin/draft', edit);
      setEdit(old => ({ ...old, description: result.description }));
      setNoticeType('ok');
      setNotice(result.mode === 'ai' ? 'AI description drafted.' : 'Template description generated.');
    } catch (err) { setNoticeType('error'); setNotice(err.message); }
  }

  const stats = useMemo(() => {
    const props = data.properties;
    const totalCr = props.reduce((s, p) => s + p.price, 0) / 10000000;
    const avgPsf = props.length ? Math.round(props.reduce((s, p) => s + p.price / p.area, 0) / props.length) : 0;
    const byCity = {};
    const byType = { Apartment: 0, Villa: 0, House: 0 };
    props.forEach(p => {
      byCity[p.city] = (byCity[p.city] || 0) + p.price / 10000000;
      byType[p.type] = (byType[p.type] || 0) + 1;
    });
    const cityBars = Object.entries(byCity)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([label, value]) => ({ label, value, color: 'linear-gradient(90deg,#20332d,#3b5c50)' }));
    const typeDonut = [
      { label: 'Apartments', value: byType.Apartment || 0, color: '#20332d' },
      { label: 'Villas', value: byType.Villa || 0, color: '#c4a269' },
      { label: 'Houses', value: byType.House || 0, color: '#6b8578' },
    ];
    return { totalCr, avgPsf, cityBars, typeDonut };
  }, [data.properties]);

  const filteredProps = data.properties.filter(p =>
    (typeFilter === 'All' || p.type === typeFilter) &&
    (!query || `${p.name} ${p.location} ${p.city}`.toLowerCase().includes(query.toLowerCase()))
  );

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'listings', label: 'Listings', icon: Building2, badge: data.properties.length },
    { id: 'inquiries', label: 'Lead Pipeline', icon: Kanban, badge: data.inquiries.length },
    { id: 'visits', label: 'Site Visits', icon: Calendar, badge: data.visits?.length || 0 },
    { id: 'consultations', label: 'Interior Leads', icon: Palette, badge: data.consultations?.length || 0 },
  ];

  return (
    <DashShell
      mode="admin"
      title={{ overview: 'Portfolio Overview', listings: 'Property Listings', inquiries: 'Lead Kanban Pipeline', visits: 'Site Visits Agenda', consultations: 'Interior Consultations' }[tab]}
      subtitle="Manage Indian real estate listings, buyer Kanban pipeline, and scheduled site visits."
      tabs={tabs}
      activeTab={tab}
      setTab={setTab}
      onSwitchWorkspace={onOpenInteriorDash}
      onHome={onExit}
      onLogout={logout}
      actions={
        <MagneticButton className="gold dash-primary-btn" onClick={() => setEdit({ ...blankListing })}>
          <Plus size={16}/> Add listing
        </MagneticButton>
      }
    >
      {notice && <div className={'dash-notice ' + (noticeType === 'error' ? 'is-error' : '')}>{notice}<button onClick={() => setNotice('')}>Dismiss</button></div>}

      {tab === 'overview' && (
        <>
          {/* AI Daily Command Brief */}
          <div className="ai-brief-card">
            <div className="ai-brief-icon"><Sparkles size={18} className="sparkle-live"/></div>
            <div className="ai-brief-copy">
              <strong>AI Daily Executive Brief</strong>
              <p>
                Portfolio stands at <b>₹{stats.totalCr.toFixed(2)} Cr</b> across <b>{data.properties.length} homes</b>, led by{' '}
                <b>{stats.cityBars[0]?.label || 'Mumbai'}</b>. You have <b>{data.inquiries.length}</b> active buyer{' '}
                {data.inquiries.length === 1 ? 'lead' : 'leads'} and <b>{data.visits?.length || 0}</b> scheduled site{' '}
                {(data.visits?.length || 0) === 1 ? 'visit' : 'visits'}.
                {data.inquiries[0] ? ` Top priority: follow up with ${data.inquiries[0].name} (${data.inquiries[0].stage || 'New'}).` : ' Share listings to start capturing leads.'}
              </p>
            </div>
            <button
              type="button"
              className="outline ai-brief-btn"
              onClick={() =>
                exportToCSV(
                  'haven-listings.csv',
                  ['Name', 'City', 'Type', 'BHK', 'Area (sqft)', 'Price (INR)', 'Possession'],
                  data.properties.map(p => [p.name, p.city, p.type, p.beds, p.area, p.price, p.possession])
                )
              }
            >
              <Download size={14}/> Export CSV
            </button>
          </div>

          <div className="kpi-grid">
            <div className="kpi-card">
              <span className="kpi-icon"><Building2 size={18}/></span>
              <small>Active Listings</small>
              <strong><AnimatedStat value={data.properties.length}/></strong>
              <span className="kpi-foot">Across {[...new Set(data.properties.map(p => p.city))].length} Indian cities</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon gold"><TrendingUp size={18}/></span>
              <small>Portfolio Value</small>
              <strong><AnimatedStat value={stats.totalCr} prefix="₹" suffix=" Cr" decimals={2}/></strong>
              <span className="kpi-foot">Total listing valuation</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon"><Layers size={18}/></span>
              <small>Avg Price / sqft</small>
              <strong><AnimatedStat value={stats.avgPsf} prefix="₹"/></strong>
              <span className="kpi-foot">Weighted inventory average</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon"><Calendar size={18}/></span>
              <small>Scheduled Visits</small>
              <strong><AnimatedStat value={data.visits?.length || 0}/></strong>
              <span className="kpi-foot">{data.inquiries.length} leads in Kanban pipeline</span>
            </div>
          </div>

          <div className="dash-two-col">
            <section className="dash-panel">
              <div className="dash-panel-head">
                <h3>Portfolio Value by City</h3>
                <span>In ₹ Crores</span>
              </div>
              <BarBreakdown items={stats.cityBars} formatValue={v => `₹${v.toFixed(2)} Cr`}/>
            </section>
            <section className="dash-panel">
              <div className="dash-panel-head">
                <h3>Inventory Mix</h3>
                <span>By property type</span>
              </div>
              <DonutChart segments={stats.typeDonut} totalLabel="Homes" totalValue={data.properties.length}/>
            </section>
          </div>

          {health && (
            <div className="sys-health-strip">
              <span className="sh-dot"/>
              <span><strong>Database:</strong> {health.database?.toUpperCase()} ({health.connected === false ? 'Offline' : 'Live'})</span>
              <span><strong>Security:</strong> scrypt + RBAC Sessions</span>
              <span><strong>AI Chat:</strong> {health.aiCapabilities?.llm ? 'Cloud LLM Streaming' : 'Local Human AI Streaming'}</span>
              <span><strong>AI Renders:</strong> {health.aiCapabilities?.imageGen ? 'Cloud Image Gen Active' : 'Studio Filter Mode'}</span>
            </div>
          )}
        </>
      )}

      {tab === 'listings' && (
        <section className="dash-panel">
          <div className="dash-toolbar">
            <div className="dash-search">
              <Search size={16}/>
              <input placeholder="Search property, city, or locality…" value={query} onChange={e => setQuery(e.target.value)}/>
            </div>
            <div className="dash-filter-pills">
              {['All', 'Apartment', 'Villa', 'House'].map(t => (
                <button key={t} className={typeFilter === t ? 'active' : ''} onClick={() => setTypeFilter(t)}>{t}</button>
              ))}
              <button
                type="button"
                onClick={() =>
                  exportToCSV(
                    'haven-listings.csv',
                    ['Name', 'Location', 'City', 'Type', 'BHK', 'Area', 'Price'],
                    filteredProps.map(p => [p.name, p.location, p.city, p.type, p.beds, p.area, p.price])
                  )
                }
              >
                <Download size={12}/> CSV
              </button>
            </div>
          </div>

          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Property</th>
                  <th>Type</th>
                  <th>Config</th>
                  <th>Price</th>
                  <th>Possession</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProps.map(p => (
                  <tr key={p.id}>
                    <td>
                      <div className="tbl-prop">
                        <img src={p.image} alt=""/>
                        <div>
                          <strong>{p.name}</strong>
                          <small>{p.location}</small>
                        </div>
                      </div>
                    </td>
                    <td><span className="status-badge neutral">{p.type}</span></td>
                    <td className="tabular-nums">{p.beds} BHK · {p.area.toLocaleString('en-IN')} sqft</td>
                    <td className="tabular-nums"><strong>{money(p.price)}</strong></td>
                    <td><span className="status-badge ok">{p.possession || 'Ready to move'}</span></td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="tbl-actions">
                        <button className="icon-button" onClick={() => setEdit({ ...p })} aria-label="Edit listing"><Pencil size={15}/></button>
                        <button className="icon-button danger" onClick={() => remove(p.id)} aria-label="Delete listing"><Trash2 size={15}/></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'inquiries' && (
        <section className="dash-panel">
          <div className="dash-toolbar">
            <div className="fp-mode-toggle">
              <button type="button" className={leadView === 'kanban' ? 'active' : ''} onClick={() => setLeadView('kanban')}>
                <Kanban size={14}/> Kanban Board
              </button>
              <button type="button" className={leadView === 'list' ? 'active' : ''} onClick={() => setLeadView('list')}>
                <List size={14}/> List View
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                {data.inquiries.length} total buyer leads across {LEAD_STAGES.length} stages
              </span>
              <button
                type="button"
                className="outline"
                style={{ padding: '7px 12px', fontSize: 12 }}
                onClick={() =>
                  exportToCSV(
                    'haven-leads.csv',
                    ['Name', 'Email', 'Stage', 'Property', 'Message', 'Created'],
                    data.inquiries.map(i => [i.name, i.email, i.stage || 'New', data.properties.find(p => p.id === i.propertyId)?.name || 'General', i.message, i.createdAt])
                  )
                }
              >
                <Download size={13}/> Export Leads CSV
              </button>
            </div>
          </div>

          {leadView === 'kanban' ? (
            <div className="kanban-board">
              {LEAD_STAGES.map((stage, sIdx) => {
                const leads = data.inquiries.filter(i => (i.stage || 'New') === stage);
                const stageVal = leads.reduce((sum, i) => sum + (data.properties.find(p => p.id === i.propertyId)?.price || 0), 0);
                return (
                  <div key={stage} className="kanban-col">
                    <div className="kanban-col-head" style={{ borderTopColor: LEAD_STAGE_COLORS[stage] }}>
                      <div>
                        <strong>{stage}</strong>
                        <small>{leads.length} · {stageVal > 0 ? money(stageVal) : '—'}</small>
                      </div>
                    </div>
                    <div className="kanban-cards">
                      {leads.length ? leads.map(lead => {
                        const prop = data.properties.find(p => p.id === lead.propertyId);
                        return (
                          <article key={lead.id || lead.createdAt} className="kanban-card">
                            <div className="kc-top">
                              <strong>{lead.name}</strong>
                              {prop && <span className="status-badge gold">{money(prop.price)}</span>}
                            </div>
                            <small className="kc-prop">{prop ? prop.name : 'General inquiry'}</small>
                            <p>{lead.message}</p>
                            <div className="kc-actions">
                              {sIdx > 0 && (
                                <button type="button" onClick={() => moveLeadStage(lead, LEAD_STAGES[sIdx - 1])}>
                                  <ArrowLeft size={12}/> {LEAD_STAGES[sIdx - 1]}
                                </button>
                              )}
                              {sIdx < LEAD_STAGES.length - 1 && (
                                <button type="button" className="next" onClick={() => moveLeadStage(lead, LEAD_STAGES[sIdx + 1])}>
                                  {LEAD_STAGES[sIdx + 1]} <ArrowRight size={12}/>
                                </button>
                              )}
                            </div>
                          </article>
                        );
                      }) : (
                        <div className="kanban-empty">No leads</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            data.inquiries.length ? (
              <div className="lead-list">
                {data.inquiries.map((i, idx) => (
                  <article key={i.id || idx} className="lead-card">
                    <div className="lead-head">
                      <div>
                        <strong>{i.name}</strong>
                        <span>{i.email}</span>
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <span className="status-badge" style={{ background: (LEAD_STAGE_COLORS[i.stage || 'New'] || '#64748b') + '22', color: LEAD_STAGE_COLORS[i.stage || 'New'] }}>{i.stage || 'New'}</span>
                        <span className="status-badge ok">{data.properties.find(p => p.id === i.propertyId)?.name || 'General inquiry'}</span>
                      </div>
                    </div>
                    <p>{i.message}</p>
                    <small>{new Date(i.createdAt).toLocaleString('en-IN')}</small>
                  </article>
                ))}
              </div>
            ) : (
              <div className="dash-empty">No property inquiries yet. Leads submitted from any listing modal or site visit form appear here.</div>
            )
          )}
        </section>
      )}

      {tab === 'visits' && (
        <section className="dash-panel">
          {data.visits?.length ? (
            <div className="lead-list">
              {data.visits.map(v => {
                const prop = data.properties.find(p => p.id === v.propertyId);
                return (
                  <article key={v.id} className="lead-card visit-admin-card">
                    <div className="lead-head">
                      <div className="tbl-prop">
                        {prop && <img src={prop.image} alt={prop.name}/>}
                        <div>
                          <strong>{v.name} · <span className="vt-ref">{v.id}</span></strong>
                          <span>{v.email}{v.phone ? ` · ${v.phone}` : ''}</span>
                        </div>
                      </div>
                      <select
                        value={v.status}
                        onChange={e => updateVisitStatus(v, e.target.value)}
                        className="visit-status-select"
                        aria-label="Update visit status"
                      >
                        {VISIT_STATUSES.map(st => <option key={st}>{st}</option>)}
                      </select>
                    </div>
                    <div className="vt-chips">
                      <span><Building2 size={12}/> {prop?.name || v.propertyId}</span>
                      <span><Calendar size={12}/> {v.date}</span>
                      <span><Clock size={12}/> {v.slot}</span>
                      <span>{v.mode === 'Video Tour' ? <Video size={12}/> : <MapPin size={12}/>} {v.mode}</span>
                    </div>
                    {v.notes && <p className="lead-note">“{v.notes}”</p>}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="dash-empty">No site visits booked yet. Buyers can book In-Person or Video Tours directly inside any property modal.</div>
          )}
        </section>
      )}

      {tab === 'consultations' && (
        <section className="dash-panel">
          {data.consultations?.length ? (
            <div className="lead-list">
              {data.consultations.map(c => (
                <article key={c.id} className="lead-card">
                  <div className="lead-head">
                    <div>
                      <strong>{c.name}</strong>
                      <span>{c.email}{c.phone ? ` · ${c.phone}` : ''}</span>
                    </div>
                    <span className="status-badge gold">{c.city || 'India'} · {c.tier}</span>
                  </div>
                  <p>
                    Estimated budget: <strong>{money(c.budget)}</strong> for {c.area.toLocaleString('en-IN')} sqft.
                    {c.rooms?.length ? ` Spaces: ${c.rooms.join(', ')}.` : ''}
                  </p>
                  {c.notes && <p className="lead-note">“{c.notes}”</p>}
                  <small>{new Date(c.createdAt).toLocaleString('en-IN')}</small>
                </article>
              ))}
            </div>
          ) : (
            <div className="dash-empty">No interior consultations yet. Requests submitted in the Interior Studio show up here automatically.</div>
          )}
        </section>
      )}

      {edit && (
        <Modal title={edit.id ? 'Edit listing' : 'Add listing'} close={() => setEdit(null)}>
          <form className="stack" onSubmit={save}>
            {['name','city','location','price','beds','baths','area','image'].map(k => (
              <label key={k}>{{ name: 'Property name', city: 'City', location: 'Locality, city and state', price: 'Sale price (₹, full amount)', beds: 'BHK', baths: 'Bathrooms', area: 'Area (sqft)', image: 'Image path or URL' }[k]}
                <input required type={['price','beds','baths','area'].includes(k) ? 'number' : 'text'} min="1" value={edit[k] || ''} onChange={e => setEdit({ ...edit, [k]: e.target.value })}/>
              </label>
            ))}
            {[['type', ['House','Villa','Apartment']], ['furnishing', ['Fully furnished','Semi furnished','Unfurnished','Not specified']], ['possession', ['Ready to move','Under construction','Not specified']]].map(([k, values]) => (
              <label key={k}>{k[0].toUpperCase() + k.slice(1)}
                <select value={edit[k] || values[0]} onChange={e => setEdit({ ...edit, [k]: e.target.value })}>{values.map(t => <option key={t}>{t}</option>)}</select>
              </label>
            ))}
            <label>Amenities (comma separated)<input value={Array.isArray(edit.amenities) ? edit.amenities.join(', ') : edit.amenities || ''} onChange={e => setEdit({ ...edit, amenities: e.target.value })}/></label>
            <label>Description<textarea required value={edit.description} onChange={e => setEdit({ ...edit, description: e.target.value })}/></label>
            <button type="button" className="outline" onClick={draft}><Sparkles size={16}/> Generate description</button>
            <button className="gold">Save listing</button>
          </form>
        </Modal>
      )}
    </DashShell>
  );
}

/* =========================================================
   2. INTERIOR DESIGN DASHBOARD (/interior-dashboard)
   ========================================================= */
const blankProject = { title: '', client: '', city: 'Mumbai', styleId: 'warm-minimal', tier: 'signature', area: 2000, budget: 5000000, stage: 'Concept', progress: 15, designer: 'Meera Nair', dueDate: '2027-04-30', rooms: 5 };

export function InteriorDashboard({ api, post, money, Modal, onHome, onLogout, onOpenAdmin, onOpenStudio, onOpenPortal }) {
  const [data, setData] = useState({ styles: [], projects: [], consultations: [] });
  const [tab, setTab] = useState('overview');
  const [stageFilter, setStageFilter] = useState('All');
  const [edit, setEdit] = useState(null);
  const [notice, setNotice] = useState('');
  const [noticeType, setNoticeType] = useState('ok');

  const showNotice = (msg, type = 'ok') => { setNotice(msg); setNoticeType(type); };
  const load = () => api('/interiors/dashboard').then(setData).catch(e => showNotice(e.message + ' — Restart npm run dev so the updated server runs on port 4000.', 'error'));
  useEffect(() => { load(); }, []);

  const copyPortalLink = async projectId => {
    const url = `${window.location.origin}/project/${projectId}`;
    try {
      await navigator.clipboard.writeText(url);
      showNotice(`Client portal link copied! ${url}`);
    } catch {
      showNotice(`Share this link: ${url}`);
    }
  };

  async function saveProject(e) {
    e.preventDefault();
    try {
      await api('/interiors/projects' + (edit.id ? '/' + edit.id : ''), {
        method: edit.id ? 'PUT' : 'POST',
        body: JSON.stringify(edit),
      });
      setEdit(null);
      setNotice('Interior project saved.');
      load();
    } catch (err) { setNotice(err.message); }
  }

  async function advanceStage(proj) {
    const idx = STAGES.indexOf(proj.stage);
    const nextStage = STAGES[Math.min(STAGES.length - 1, idx + 1)];
    const nextProgress = Math.min(100, [25, 50, 78, 100][Math.min(STAGES.length - 1, idx + 1)]);
    try {
      await api('/interiors/projects/' + proj.id, {
        method: 'PUT',
        body: JSON.stringify({ ...proj, stage: nextStage, progress: nextProgress }),
      });
      setNotice(`Moved “${proj.title}” to ${nextStage}.`);
      load();
    } catch (err) { setNotice(err.message); }
  }

  async function deleteProject(id) {
    if (!window.confirm('Remove this interior project?')) return;
    try { await api('/interiors/projects/' + id, { method: 'DELETE' }); setNotice('Project removed.'); load(); }
    catch (err) { setNotice(err.message); }
  }

  const stats = useMemo(() => {
    const projs = data.projects;
    const pipelineCr = projs.reduce((s, p) => s + p.budget, 0) / 10000000;
    const avgProg = projs.length ? Math.round(projs.reduce((s, p) => s + p.progress, 0) / projs.length) : 0;
    const stageCounts = STAGES.map(label => ({
      label,
      value: projs.filter(p => p.stage === label).length,
      color: STAGE_COLOR[label],
    }));
    const styleBudgets = data.styles.map(s => ({
      label: s.name,
      value: projs.filter(p => p.styleId === s.id).reduce((sum, p) => sum + p.budget / 10000000, 0),
      color: 'linear-gradient(90deg,#a68247,#dfc089)',
    })).sort((a, b) => b.value - a.value);
    const designerMap = {};
    projs.forEach(p => {
      const name = p.designer || 'Studio Team';
      if (!designerMap[name]) designerMap[name] = { count: 0, load: 0 };
      designerMap[name].count += 1;
      designerMap[name].load += p.stage === 'Handover' ? 20 : 38;
    });
    const workload = Object.entries(designerMap).map(([label, d]) => ({
      label: `${label} (${d.count} project${d.count === 1 ? '' : 's'})`,
      value: Math.min(100, d.load),
      color: d.load >= 75 ? 'linear-gradient(90deg,#c05621,#e07a47)' : 'linear-gradient(90deg,#20332d,#457263)',
    }));
    return { pipelineCr, avgProg, stageCounts, styleBudgets, workload };
  }, [data]);

  const visibleProjects = data.projects.filter(p => stageFilter === 'All' || p.stage === stageFilter);

  const tabs = [
    { id: 'overview', label: 'Studio Overview', icon: LayoutDashboard },
    { id: 'projects', label: 'Active Projects', icon: FolderKanban, badge: data.projects.length },
    { id: 'styles', label: 'Style Library', icon: Palette, badge: data.styles.length },
    { id: 'consultations', label: 'Consultations', icon: Mail, badge: data.consultations.length },
  ];

  return (
    <DashShell
      mode="interior"
      title={{ overview: 'Interior Studio Overview', projects: 'Active Design Projects', styles: 'Curated Style Library', consultations: 'Client Consultations' }[tab]}
      subtitle="Track residential interior projects, budgets, mood palettes, and walkthrough bookings."
      tabs={tabs}
      activeTab={tab}
      setTab={setTab}
      onSwitchWorkspace={onOpenAdmin}
      onHome={onHome}
      onLogout={post && onLogout ? async () => { await post('/logout', {}); onLogout(); } : undefined}
      actions={
        <div className="dash-action-pair">
          <button type="button" className="outline dash-site-btn" onClick={onOpenStudio}>
            <Palette size={15}/> Studio
          </button>
          <MagneticButton className="gold dash-primary-btn" onClick={() => setEdit({ ...blankProject })}>
            <Plus size={16}/> New project
          </MagneticButton>
        </div>
      }
    >
      {notice && <div className={'dash-notice ' + (noticeType === 'error' ? 'is-error' : '')}>{notice}<button onClick={() => setNotice('')}>Dismiss</button></div>}

      {tab === 'overview' && (
        <>
          {/* AI Daily Command Brief */}
          <div className="ai-brief-card">
            <div className="ai-brief-icon"><Sparkles size={18} className="sparkle-live"/></div>
            <div className="ai-brief-copy">
              <strong>AI Daily Executive Brief</strong>
              <p>
                Portfolio stands at <b>₹{stats.totalCr.toFixed(2)} Cr</b> across <b>{data.properties.length} homes</b>, led by{' '}
                <b>{stats.cityBars[0]?.label || 'Mumbai'}</b>. You have <b>{data.inquiries.length}</b> active buyer{' '}
                {data.inquiries.length === 1 ? 'lead' : 'leads'} and <b>{data.visits?.length || 0}</b> scheduled site{' '}
                {(data.visits?.length || 0) === 1 ? 'visit' : 'visits'}.
                {data.inquiries[0] ? ` Top priority: follow up with ${data.inquiries[0].name} (${data.inquiries[0].stage || 'New'}).` : ' Share listings to start capturing leads.'}
              </p>
            </div>
            <button
              type="button"
              className="outline ai-brief-btn"
              onClick={() =>
                exportToCSV(
                  'haven-listings.csv',
                  ['Name', 'City', 'Type', 'BHK', 'Area (sqft)', 'Price (INR)', 'Possession'],
                  data.properties.map(p => [p.name, p.city, p.type, p.beds, p.area, p.price, p.possession])
                )
              }
            >
              <Download size={14}/> Export CSV
            </button>
          </div>

          <div className="kpi-grid">
            <div className="kpi-card">
              <span className="kpi-icon gold"><FolderKanban size={18}/></span>
              <small>Active Projects</small>
              <strong><AnimatedStat value={data.projects.length}/></strong>
              <span className="kpi-foot">{data.projects.filter(p => p.stage === 'Execution').length} currently in execution</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon"><TrendingUp size={18}/></span>
              <small>Design Pipeline</small>
              <strong><AnimatedStat value={stats.pipelineCr} prefix="₹" suffix=" Cr" decimals={2}/></strong>
              <span className="kpi-foot">Active turnkey contracts</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon"><CheckCircle2 size={18}/></span>
              <small>Avg Completion</small>
              <strong><AnimatedStat value={stats.avgProg} suffix="%"/></strong>
              <span className="kpi-foot">Across all active rooms</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon"><Clock size={18}/></span>
              <small>Consultations</small>
              <strong><AnimatedStat value={data.consultations.length}/></strong>
              <span className="kpi-foot">New studio briefs</span>
            </div>
          </div>

          <div className="dash-two-col">
            <section className="dash-panel">
              <div className="dash-panel-head">
                <h3>Projects by Stage</h3>
                <span>Live workflow mix</span>
              </div>
              <DonutChart segments={stats.stageCounts} totalLabel="Projects" totalValue={data.projects.length}/>
            </section>
            <section className="dash-panel">
              <div className="dash-panel-head">
                <h3>Budget Allocation by Style</h3>
                <span>In ₹ Crores</span>
              </div>
              <BarBreakdown items={stats.styleBudgets} formatValue={v => `₹${v.toFixed(2)} Cr`}/>
            </section>
          </div>

          <div className="dash-two-col" style={{ marginTop: 20 }}>
            <section className="dash-panel">
              <div className="dash-panel-head">
                <h3>Upcoming Handovers</h3>
                <button type="button" className="text-link" onClick={() => setTab('projects')}>View all projects <ArrowRight size={14}/></button>
              </div>
              <div className="project-mini-list">
                {[...data.projects].sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 4).map(p => (
                  <div key={p.id} className="project-mini-row">
                    <div>
                      <strong>{p.title}</strong>
                      <small>{p.client} · {p.city} · Lead: {p.designer}</small>
                    </div>
                    <div className="project-mini-prog">
                      <span className="status-badge" style={{ background: STAGE_COLOR[p.stage] + '20', color: STAGE_COLOR[p.stage] }}>{p.stage}</span>
                      <div className="mini-bar"><i style={{ width: `${p.progress}%`, background: STAGE_COLOR[p.stage] }}/></div>
                      <b>{p.progress}%</b>
                    </div>
                    <span className="tabular-nums due-date">{p.dueDate}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="dash-panel">
              <div className="dash-panel-head">
                <h3>Designer Workload</h3>
                <span>Capacity %</span>
              </div>
              <BarBreakdown items={stats.workload} formatValue={v => `${v}%`}/>
            </section>
          </div>
        </>
      )}

      {tab === 'projects' && (
        <section className="dash-panel">
          <div className="dash-toolbar">
            <div className="dash-filter-pills">
              {['All', ...STAGES].map(s => (
                <button key={s} className={stageFilter === s ? 'active' : ''} onClick={() => setStageFilter(s)}>{s}</button>
              ))}
            </div>
          </div>

          <div className="project-cards-grid">
            {visibleProjects.map(p => {
              const style = data.styles.find(s => s.id === p.styleId);
              const isFinal = p.stage === 'Handover';
              return (
                <article key={p.id} className="proj-card">
                  <div className="proj-card-head">
                    {style && <img src={style.image} alt={style.name}/>}
                    <span className="proj-stage-badge" style={{ background: STAGE_COLOR[p.stage] }}>{p.stage}</span>
                  </div>
                  <div className="proj-card-body">
                    <div className="proj-card-title">
                      <h3>{p.title}</h3>
                      <strong>{money(p.budget)}</strong>
                    </div>
                    <p>{p.client} · {p.city}</p>
                    <div className="proj-meta-row">
                      <span>{style?.name || 'Custom'}</span>
                      <span>{p.area.toLocaleString('en-IN')} sqft</span>
                      <span>{p.rooms} spaces</span>
                    </div>
                    <div className="proj-progress">
                      <div><span>Progress</span><b>{p.progress}%</b></div>
                      <div className="mini-bar"><i style={{ width: `${p.progress}%`, background: STAGE_COLOR[p.stage] }}/></div>
                    </div>
                    <div className="proj-card-foot">
                      <small>Lead: {p.designer} · Due {p.dueDate}</small>
                      <div className="tbl-actions">
                        <button className="icon-button" onClick={() => copyPortalLink(p.id)} title="Copy client link" aria-label="Copy client portal link"><Link2 size={14}/></button>
                        {onOpenPortal && (
                          <button className="icon-button" onClick={() => onOpenPortal(p.id)} title="Open Client Portal" aria-label="Open client portal"><ExternalLink size={14}/></button>
                        )}
                        {!isFinal && (
                          <button className="stage-advance-btn" onClick={() => advanceStage(p)} title="Advance stage">
                            Next <ArrowRight size={12}/>
                          </button>
                        )}
                        <button className="icon-button" onClick={() => setEdit({ ...p })} aria-label="Edit project"><Pencil size={14}/></button>
                        <button className="icon-button danger" onClick={() => deleteProject(p.id)} aria-label="Delete project"><Trash2 size={14}/></button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {tab === 'styles' && (
        <div className="style-matrix">
          {data.styles.map(s => (
            <article key={s.id} className="dash-panel style-matrix-card">
              <img src={s.image} alt={s.name}/>
              <div className="style-matrix-body">
                <h3>{s.name}</h3>
                <p>{s.tagline}</p>
                <div className="palette-row">
                  {s.palette.map(sw => (
                    <div key={sw.hex} className="swatch-chip">
                      <i style={{ background: sw.hex }}/>
                      <span>{sw.name}</span>
                    </div>
                  ))}
                </div>
                <div className="rate-pills">
                  <span>Essential <b>₹{s.rates.essential}/sqft</b></span>
                  <span>Signature <b>₹{s.rates.signature}/sqft</b></span>
                  <span>Bespoke <b>₹{s.rates.bespoke}/sqft</b></span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === 'consultations' && (
        <section className="dash-panel">
          {data.consultations.length ? (
            <div className="lead-list">
              {data.consultations.map(c => (
                <article key={c.id} className="lead-card">
                  <div className="lead-head">
                    <div>
                      <strong>{c.name}</strong>
                      <span>{c.email}{c.phone ? ` · ${c.phone}` : ''}</span>
                    </div>
                    <span className="status-badge gold">{c.city || 'India'} · {c.tier}</span>
                  </div>
                  <p>
                    Style: <strong>{data.styles.find(s => s.id === c.styleId)?.name || c.styleId}</strong> · Budget: <strong>{money(c.budget)}</strong> · {c.area.toLocaleString('en-IN')} sqft.
                  </p>
                  {c.rooms?.length > 0 && <small className="lead-rooms">Rooms: {c.rooms.join(', ')}</small>}
                  {c.notes && <p className="lead-note">“{c.notes}”</p>}
                  <small>{new Date(c.createdAt).toLocaleString('en-IN')}</small>
                </article>
              ))}
            </div>
          ) : (
            <div className="dash-empty">No consultation requests yet. Book a walkthrough in the Interior Studio to see live client leads here.</div>
          )}
        </section>
      )}

      {edit && (
        <Modal title={edit.id ? 'Edit interior project' : 'New interior project'} close={() => setEdit(null)}>
          <form className="stack" onSubmit={saveProject}>
            <label>Project title<input required value={edit.title} onChange={e => setEdit({ ...edit, title: e.target.value })}/></label>
            <label>Client name<input required value={edit.client} onChange={e => setEdit({ ...edit, client: e.target.value })}/></label>
            <div className="consult-row">
              <label>City<input required value={edit.city} onChange={e => setEdit({ ...edit, city: e.target.value })}/></label>
              <label>Lead designer<input required value={edit.designer} onChange={e => setEdit({ ...edit, designer: e.target.value })}/></label>
            </div>
            <div className="consult-row">
              <label>Style
                <select value={edit.styleId} onChange={e => setEdit({ ...edit, styleId: e.target.value })}>
                  {data.styles.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>
              <label>Tier
                <select value={edit.tier} onChange={e => setEdit({ ...edit, tier: e.target.value })}>
                  <option value="essential">Essential</option>
                  <option value="signature">Signature</option>
                  <option value="bespoke">Bespoke</option>
                </select>
              </label>
            </div>
            <div className="consult-row">
              <label>Area (sqft)<input required type="number" min="200" value={edit.area} onChange={e => setEdit({ ...edit, area: Number(e.target.value) })}/></label>
              <label>Budget (₹)<input required type="number" min="100000" value={edit.budget} onChange={e => setEdit({ ...edit, budget: Number(e.target.value) })}/></label>
            </div>
            <div className="consult-row">
              <label>Stage
                <select value={edit.stage} onChange={e => setEdit({ ...edit, stage: e.target.value })}>
                  {STAGES.map(s => <option key={s}>{s}</option>)}
                </select>
              </label>
              <label>Progress (%)<input type="number" min="0" max="100" value={edit.progress} onChange={e => setEdit({ ...edit, progress: Number(e.target.value) })}/></label>
            </div>
            <div className="consult-row">
              <label>Rooms<input type="number" min="1" max="20" value={edit.rooms} onChange={e => setEdit({ ...edit, rooms: Number(e.target.value) })}/></label>
              <label>Target handover<input type="date" value={edit.dueDate} onChange={e => setEdit({ ...edit, dueDate: e.target.value })}/></label>
            </div>
            <button className="gold">Save project</button>
          </form>
        </Modal>
      )}
    </DashShell>
  );
}
