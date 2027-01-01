const DIRECTIONS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

const VASTU_RULES = {
  kitchen: {
    ideal: ['SE'],
    good: ['NW', 'E'],
    idealLabel: 'SE (Agni)',
    remedy: 'Place warm terracotta/amber backsplash lighting and keep stove facing East; avoid dark blue on the cooking counter.',
  },
  master: {
    ideal: ['SW'],
    good: ['S', 'W'],
    idealLabel: 'SW (Stability)',
    remedy: 'Anchor the bed headboard toward the South or West wall with earthy oak/taupe tones and avoid a mirror facing the bed.',
  },
  living: {
    ideal: ['N', 'NE', 'E'],
    good: ['NW', 'C'],
    idealLabel: 'N / NE / E',
    remedy: 'Keep heavy seating along South/West edges and open the North/East side with sheer curtains and a subtle water/plant accent.',
  },
  balcony: {
    ideal: ['N', 'NE', 'E'],
    good: ['NW'],
    idealLabel: 'NE / E (Light)',
    remedy: 'Add lush green planters and warm low-glare uplighting; keep the balcony uncluttered to invite fresh morning airflow.',
  },
  foyer: {
    ideal: ['N', 'E', 'NE'],
    good: ['NW', 'C'],
    idealLabel: 'N / E / NE',
    remedy: 'Add bright 3000K welcoming lighting, a clutter-free shoe bench, and a brass accent or mirror on the North/East wall.',
  },
  bath: {
    ideal: ['NW', 'W'],
    good: ['SE', 'S'],
    idealLabel: 'NW / W',
    remedy: 'Keep the door closed, ensure strong exhaust ventilation, and style with crisp stone tones plus a bowl of rock salt.',
  },
  bedroom: {
    ideal: ['W', 'NW', 'S'],
    good: ['SW', 'E'],
    idealLabel: 'W / NW / S',
    remedy: 'Use calming sage, ivory, or soft blue linen with the headboard positioned on the South or East wall for restful sleep.',
  },
};

function getRule(zone) {
  const id = String(zone.id || '').toLowerCase();
  const label = String(zone.label || '').toLowerCase();
  if (label.includes('pooja') || label.includes('temple')) {
    return {
      ideal: ['NE'],
      good: ['E', 'N'],
      idealLabel: 'NE (Ishanya)',
      remedy: 'Orient the altar facing East or West while praying; use warm brass backlit jaali paneling and serene ivory surfaces.',
    };
  }
  if (id === 'kitchen') return VASTU_RULES.kitchen;
  if (id === 'master') return VASTU_RULES.master;
  if (id === 'living') return VASTU_RULES.living;
  if (id === 'balcony') return VASTU_RULES.balcony;
  if (id === 'foyer') return VASTU_RULES.foyer;
  if (id === 'bath') return VASTU_RULES.bath;
  return VASTU_RULES.bedroom;
}

/**
 * Computes real-time compass quadrant (N/NE/E/SE/S/SW/W/NW/C) of a floorplan zone
 * given the flat's North rotation offset in degrees (0 = top edge is North).
 */
export function getZoneQuadrant(zone, northOffsetDeg = 0) {
  const cx = zone.x + zone.w / 2 - 50;
  const cy = zone.y + zone.h / 2 - 33;
  const dist = Math.hypot(cx, cy);
  if (dist < 6.5) return 'C';
  // Screen angle: 0° = up (top edge), 90° = right, 180° = down, 270° = left
  let angle = (Math.atan2(cx, -cy) * 180) / Math.PI;
  angle = ((angle + northOffsetDeg) % 360 + 360) % 360;
  const idx = Math.round(angle / 45) % 8;
  return DIRECTIONS[idx];
}

export function getFacingLabel(northOffsetDeg = 0) {
  const norm = ((northOffsetDeg % 360) + 360) % 360;
  const idx = Math.round(norm / 45) % 8;
  return DIRECTIONS[idx];
}

/**
 * Evaluates Vastu alignment across all rooms with practical interior remedies.
 */
export function evaluateVastu(zones = [], northOffsetDeg = 0) {
  if (!zones.length) {
    return { overallScore: 0, grade: 'N/A', facing: getFacingLabel(northOffsetDeg), rooms: [] };
  }

  const rooms = zones.map(zone => {
    const quadrant = getZoneQuadrant(zone, northOffsetDeg);
    const rule = getRule(zone);
    let status = 'remedy';
    let score = 58;
    if (rule.ideal.includes(quadrant)) {
      status = 'ideal';
      score = 98;
    } else if (rule.good.includes(quadrant)) {
      status = 'good';
      score = 84;
    }
    return {
      id: zone.id,
      name: zone.label,
      quadrant,
      idealLabel: rule.idealLabel,
      status,
      score,
      tip: status === 'ideal'
        ? `Aligned in ${quadrant} — ideal for ${zone.label.toLowerCase()}. Enhance with natural light and clutter-free lines.`
        : rule.remedy,
    };
  });

  const overallScore = Math.round(rooms.reduce((s, r) => s + r.score, 0) / rooms.length);
  const grade = overallScore >= 88
    ? 'Excellent Vastu'
    : overallScore >= 78
      ? 'Harmonious'
      : overallScore >= 68
        ? 'Balanced'
        : 'Remedy Advised';

  return {
    overallScore,
    grade,
    facing: getFacingLabel(northOffsetDeg),
    idealCount: rooms.filter(r => r.status === 'ideal').length,
    remedyCount: rooms.filter(r => r.status === 'remedy').length,
    rooms,
  };
}

/**
 * Computes realistic Indian solar geometry, color temperature, shadow angle,
 * and mood phase for a continuous hour slider from 6.0 (6 AM) to 20.0 (8 PM).
 */
export function getSunState(hour = 10) {
  const h = Math.max(6, Math.min(20, Number(hour) || 10));
  const wholeH = Math.floor(h);
  const mins = Math.round((h - wholeH) * 60);
  const suffix = wholeH >= 12 ? 'PM' : 'AM';
  const displayH = wholeH % 12 === 0 ? 12 : wholeH % 12;
  const timeLabel = `${displayH}:${String(mins).padStart(2, '0')} ${suffix}`;

  // Daylight runs 6:00 → 18:15
  const isEvening = h >= 18.25;
  const dayProgress = Math.max(0, Math.min(1, (h - 6) / 12.25));
  const elevation = isEvening ? 0 : Math.sin(dayProgress * Math.PI); // 0 -> 1 -> 0
  const azimuthDeg = 90 + dayProgress * 180; // East 90° -> South 180° -> West 270°

  // Sun orb placement on the 3D viewport (percentage coordinates)
  const orbX = 8 + dayProgress * 84;
  const orbY = isEvening ? 86 : 68 - elevation * 56;

  // Determine mood band
  let phase = 'Morning Light';
  let mood = 'day';
  let sunColor = '#ffe4a8';
  let bg = 'radial-gradient(circle at 30% 20%, #f5f6f0 0%, #dde2d9 62%, #cbd2c6 100%)';

  if (h < 8.5) {
    phase = 'Dawn · East Sun';
    mood = 'golden';
    sunColor = '#ffd29a';
    bg = 'radial-gradient(circle at 80% 35%, #f9e6cb 0%, #e7d8c5 55%, #cfc5b8 100%)';
  } else if (h >= 8.5 && h < 15.2) {
    phase = h < 11.5 ? 'Bright Morning' : 'Midday Zenith';
    mood = 'day';
    sunColor = '#fff7db';
    bg = 'radial-gradient(circle at 50% 18%, #f8faf7 0%, #e2e7e0 60%, #ced5cb 100%)';
  } else if (h >= 15.2 && h < 18.25) {
    phase = 'Golden Hour · West Sun';
    mood = 'golden';
    sunColor = '#ffbe73';
    bg = 'radial-gradient(circle at 18% 24%, #fae0b4 0%, #e7cba0 52%, #c5ad8c 100%)';
  } else {
    phase = 'Evening · Warm Lamps';
    mood = 'evening';
    sunColor = '#d8c39b';
    bg = 'radial-gradient(circle at 50% 22%, #243631 0%, #14201d 58%, #0d1513 100%)';
  }

  // Directional shadow offset in px (falls opposite the sun!)
  const rad = ((azimuthDeg - 180) * Math.PI) / 180;
  const shadowLen = isEvening ? 10 : Math.round((1 - elevation * 0.65) * 28 + 6);
  const shadowX = Math.round(-Math.sin(rad) * shadowLen);
  const shadowY = Math.round(Math.cos(rad) * shadowLen * 0.6 + 8);

  return {
    hour: h,
    timeLabel,
    phase,
    mood,
    isEvening,
    elevation,
    azimuthDeg: Math.round(azimuthDeg),
    orbX,
    orbY,
    sunColor,
    bg,
    shadowX,
    shadowY,
  };
}
