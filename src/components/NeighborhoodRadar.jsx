import React, { useMemo, useState } from 'react';
import { Train, Briefcase, GraduationCap, HeartPulse, Utensils, Plane, Sparkles, Clock, MapPin } from 'lucide-react';

const CITY_POIS = {
  Mumbai: [
    { name: 'Worli Sea Face Promenade', cat: 'leisure', mins: 4, km: 0.8, angle: 285 },
    { name: 'Coastal Road & Metro Line 3', cat: 'transit', mins: 5, km: 1.1, angle: 40 },
    { name: 'Podar / Hill Spring School', cat: 'family', mins: 9, km: 2.6, angle: 135 },
    { name: 'Breach Candy Hospital', cat: 'health', mins: 11, km: 3.4, angle: 215 },
    { name: 'Lower Parel Business Hub', cat: 'work', mins: 8, km: 2.2, angle: 85 },
    { name: 'Bandra-Kurla Complex (BKC)', cat: 'work', mins: 14, km: 7.5, angle: 18 },
    { name: 'Fine Dining & Art Cafes', cat: 'leisure', mins: 6, km: 1.4, angle: 335 },
    { name: 'Chhatrapati Shivaji Airport', cat: 'transit', mins: 26, km: 14, angle: 5 },
  ],
  Bengaluru: [
    { name: 'Whitefield Purple Line Metro', cat: 'transit', mins: 6, km: 1.5, angle: 260 },
    { name: 'ITPL Tech Park', cat: 'work', mins: 7, km: 1.9, angle: 35 },
    { name: 'Greenwood High School', cat: 'family', mins: 10, km: 3.1, angle: 130 },
    { name: 'Manipal Hospital Whitefield', cat: 'health', mins: 8, km: 2.4, angle: 205 },
    { name: 'Phoenix Marketcity & Dining', cat: 'leisure', mins: 12, km: 4.5, angle: 300 },
    { name: 'RMZ Ecoworld Corridor', cat: 'work', mins: 15, km: 6.8, angle: 155 },
    { name: 'Neighborhood Craft Cafes', cat: 'leisure', mins: 5, km: 1.1, angle: 15 },
  ],
  Gurugram: [
    { name: 'Rapid Metro Sector 54', cat: 'transit', mins: 5, km: 1.2, angle: 20 },
    { name: 'DLF CyberHub Offices', cat: 'work', mins: 12, km: 6.0, angle: 320 },
    { name: 'Pathways / Shri Ram School', cat: 'family', mins: 9, km: 2.9, angle: 140 },
    { name: 'Fortis Memorial Hospital', cat: 'health', mins: 11, km: 4.2, angle: 245 },
    { name: 'Golf Course & Clubhouses', cat: 'leisure', mins: 4, km: 0.9, angle: 90 },
    { name: 'One Horizon Center Dining', cat: 'leisure', mins: 7, km: 2.1, angle: 185 },
  ],
  Pune: [
    { name: 'Baner High Street Cafes', cat: 'leisure', mins: 5, km: 1.0, angle: 315 },
    { name: 'Pune Metro Line 3 Station', cat: 'transit', mins: 6, km: 1.6, angle: 45 },
    { name: 'Hinjawadi IT Park', cat: 'work', mins: 14, km: 6.5, angle: 250 },
    { name: 'Jupiter Hospital', cat: 'health', mins: 7, km: 2.2, angle: 110 },
    { name: 'Orchid / VIBGYOR School', cat: 'family', mins: 8, km: 2.5, angle: 175 },
    { name: 'Pashan Lake Trail', cat: 'leisure', mins: 11, km: 3.9, angle: 20 },
  ],
  Hyderabad: [
    { name: 'Gachibowli Financial District', cat: 'work', mins: 6, km: 1.8, angle: 230 },
    { name: 'Raidurg Metro Terminal', cat: 'transit', mins: 9, km: 3.6, angle: 65 },
    { name: 'Continental Hospitals', cat: 'health', mins: 8, km: 2.8, angle: 165 },
    { name: 'Oakridge International School', cat: 'family', mins: 10, km: 3.4, angle: 120 },
    { name: 'Durgam Cheruvu Lakefront', cat: 'leisure', mins: 11, km: 4.1, angle: 30 },
    { name: 'Inorbit Mall & Bistros', cat: 'leisure', mins: 10, km: 3.9, angle: 310 },
  ],
  Goa: [
    { name: 'Anjuna & Vagator Beaches', cat: 'leisure', mins: 9, km: 3.8, angle: 275 },
    { name: 'Assagao Artisanal Cafes', cat: 'leisure', mins: 4, km: 0.7, angle: 330 },
    { name: 'Mapusa Market & Transit', cat: 'transit', mins: 10, km: 4.2, angle: 95 },
    { name: 'St. Anthony Hospital', cat: 'health', mins: 12, km: 5.0, angle: 160 },
    { name: 'Greenfield Coworking Hub', cat: 'work', mins: 7, km: 2.1, angle: 30 },
    { name: 'International School North Goa', cat: 'family', mins: 13, km: 5.8, angle: 210 },
  ],
  Chennai: [
    { name: 'Adyar Eco Park & Coast', cat: 'leisure', mins: 6, km: 1.5, angle: 95 },
    { name: 'Thiruvanmiyur MRTS / Metro', cat: 'transit', mins: 7, km: 2.0, angle: 175 },
    { name: 'OMR IT Corridor Entry', cat: 'work', mins: 11, km: 4.4, angle: 225 },
    { name: 'Apollo Speciality Hospital', cat: 'health', mins: 10, km: 3.5, angle: 320 },
    { name: 'Sishya / Chettinad School', cat: 'family', mins: 6, km: 1.7, angle: 40 },
    { name: 'Besant Nagar Cafes', cat: 'leisure', mins: 8, km: 2.3, angle: 135 },
  ],
  Noida: [
    { name: 'Sector 148 Aqua Metro', cat: 'transit', mins: 6, km: 1.8, angle: 35 },
    { name: 'Shaheed Bhagat Singh Park', cat: 'leisure', mins: 4, km: 0.9, angle: 295 },
    { name: 'Noida Expressway Tech Zone', cat: 'work', mins: 9, km: 3.2, angle: 165 },
    { name: 'Jaypee Multi-Speciality Hospital', cat: 'health', mins: 12, km: 5.1, angle: 230 },
    { name: 'Lotus Valley / Pathways School', cat: 'family', mins: 8, km: 2.7, angle: 105 },
    { name: 'Sector 150 Sports Complex', cat: 'leisure', mins: 5, km: 1.2, angle: 350 },
  ],
};

const CAT_META = {
  all: { label: 'All Places', color: '#20332d', icon: Sparkles },
  transit: { label: 'Transit', color: '#2563eb', icon: Train },
  work: { label: 'Work Hubs', color: '#b79253', icon: Briefcase },
  family: { label: 'Schools', color: '#21854c', icon: GraduationCap },
  health: { label: 'Health', color: '#c04b3e', icon: HeartPulse },
  leisure: { label: 'Lifestyle', color: '#7c5cbf', icon: Utensils },
};

export function NeighborhoodRadar({ property }) {
  const [filter, setFilter] = useState('all');
  const pois = useMemo(() => CITY_POIS[property.city] || CITY_POIS.Mumbai, [property.city]);
  const [activePoi, setActivePoi] = useState(pois[0]);

  const visible = pois.filter(p => filter === 'all' || p.cat === filter);
  const within15 = pois.filter(p => p.mins <= 15).length;
  const walkScore = Math.min(98, Math.round(70 + (within15 / Math.max(1, pois.length)) * 28));

  const cx = 150;
  const cy = 150;
  const maxR = 122;

  return (
    <div className="radar-layout">
      <div className="radar-stage">
        <div className="radar-score-badge">
          <strong>{walkScore}</strong>
          <div><span>Life Score</span><small>{within15}/{pois.length} within 15 min</small></div>
        </div>

        <svg viewBox="0 0 300 300" className="radar-svg" role="img" aria-label={`15-minute neighborhood radar around ${property.name}`}>
          <defs>
            <linearGradient id="radarSweep" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(196,162,105,0)"/>
              <stop offset="100%" stopColor="rgba(196,162,105,0.34)"/>
            </linearGradient>
          </defs>

          {/* Concentric 5 / 10 / 15 min rings */}
          {[
            { r: 42, lbl: '5 min' },
            { r: 82, lbl: '10 min' },
            { r: 122, lbl: '15 min' },
          ].map(ring => (
            <g key={ring.r}>
              <circle cx={cx} cy={cy} r={ring.r} fill="none" stroke="rgba(32,51,45,0.16)" strokeWidth="1" strokeDasharray={ring.r === 122 ? 'none' : '3 4'}/>
              <text x={cx + 4} y={cy - ring.r + 11} fontSize="8.5" fontWeight="700" fill="#6f7c74">{ring.lbl}</text>
            </g>
          ))}
          <line x1={cx - maxR} y1={cy} x2={cx + maxR} y2={cy} stroke="rgba(32,51,45,0.08)" strokeWidth="1"/>
          <line x1={cx} y1={cy - maxR} x2={cx} y2={cy + maxR} stroke="rgba(32,51,45,0.08)" strokeWidth="1"/>

          {/* Gentle animated radar sweep beam */}
          <g className="radar-sweep-arm">
            <path d={`M ${cx} ${cy} L ${cx} ${cy - maxR} A ${maxR} ${maxR} 0 0 1 ${cx + maxR * 0.62} ${cy - maxR * 0.78} Z`} fill="url(#radarSweep)"/>
          </g>

          {/* Center Home Pin */}
          <circle cx={cx} cy={cy} r="9" fill="#20332d" stroke="#f2d69d" strokeWidth="2.5"/>
          <circle cx={cx} cy={cy} r="15" fill="none" stroke="#c4a269" strokeWidth="1.2" opacity="0.5" className="radar-home-ping"/>

          {/* Landmark Pins */}
          {visible.map(poi => {
            const distFrac = Math.min(1, poi.mins / 16);
            const r = Math.max(24, distFrac * maxR);
            const rad = ((poi.angle - 90) * Math.PI) / 180;
            const px = cx + Math.cos(rad) * r;
            const py = cy + Math.sin(rad) * r;
            const meta = CAT_META[poi.cat] || CAT_META.transit;
            const isActive = activePoi?.name === poi.name;

            return (
              <g
                key={poi.name}
                style={{ cursor: 'pointer' }}
                onClick={() => setActivePoi(poi)}
                onMouseEnter={() => setActivePoi(poi)}
              >
                {isActive && <circle cx={px} cy={py} r="12" fill={meta.color + '30'}/>}
                <circle cx={px} cy={py} r={isActive ? 7 : 5.5} fill={meta.color} stroke="#fff" strokeWidth="1.8"/>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="radar-side">
        <div className="radar-filters">
          {Object.entries(CAT_META).map(([key, meta]) => (
            <button key={key} type="button" className={filter === key ? 'active' : ''} onClick={() => setFilter(key)}>
              {meta.label}
            </button>
          ))}
        </div>

        {activePoi && (
          <div className="radar-active-card">
            <span className="status-badge" style={{ background: (CAT_META[activePoi.cat]?.color || '#20332d') + '20', color: CAT_META[activePoi.cat]?.color || '#20332d' }}>
              {CAT_META[activePoi.cat]?.label}
            </span>
            <h4>{activePoi.name}</h4>
            <div className="radar-poi-meta">
              <span><Clock size={13}/> {activePoi.mins} min drive</span>
              <span><MapPin size={13}/> {activePoi.km} km away</span>
            </div>
          </div>
        )}

        <ul className="radar-list">
          {visible.map(poi => {
            const meta = CAT_META[poi.cat] || CAT_META.transit;
            const Icon = meta.icon;
            return (
              <li
                key={poi.name}
                className={activePoi?.name === poi.name ? 'active' : ''}
                onClick={() => setActivePoi(poi)}
              >
                <span className="rl-icon" style={{ background: meta.color + '1c', color: meta.color }}><Icon size={14}/></span>
                <div>
                  <strong>{poi.name}</strong>
                  <small>{poi.km} km</small>
                </div>
                <b>{poi.mins}m</b>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
