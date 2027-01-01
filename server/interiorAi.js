const FEATURE_KEYWORDS = [
  { key: 'pooja', match: /\b(pooja|puja|temple|mandir|prayer)\b/, label: 'Pooja Niche', cost: 145000, tip: 'Backlit CNC jaali panel in matte brass with concealed drawer storage for diyas and brassware.' },
  { key: 'study', match: /\b(study|office|wfh|work from home|desk|library)\b/, label: 'WFH Study Nook', cost: 165000, tip: 'Ergonomic floating oak desk facing natural daylight with acoustic slat backing and cable raceway.' },
  { key: 'bar', match: /\b(bar|wine|cocktail|lounge corner)\b/, label: 'Home Bar Unit', cost: 190000, tip: 'Fluted glass backlit cabinetry with dark stone counter and warm 2700K shelf wash LEDs.' },
  { key: 'plants', match: /\b(plant|plants|green|biophilic|garden|nature|indoor garden)\b/, label: 'Biophilic Corners', cost: 68000, tip: 'Layered indoor planters (Areca palm, Monstera, Fiddle leaf) with terracotta pots and grow-safe spots.' },
  { key: 'ceiling', match: /\b(wood ceiling|wooden ceiling|false ceiling|cove|rafter)\b/, label: 'Architectural Ceiling', cost: 155000, tip: 'Warm slatted timber ceiling baffle paired with dimmable perimeter cove lighting.' },
  { key: 'marble', match: /\b(marble|italian marble|statuario|stone)\b/, label: 'Feature Stone Cladding', cost: 240000, tip: 'Book-matched veined stone TV backdrop or foyer wall sealed with matte stain-resistant finish.' },
  { key: 'theater', match: /\b(theater|theatre|cinema|projector|tv wall|media)\b/, label: 'Media Wall & Acoustics', cost: 210000, tip: 'Acoustic wall fabric panels, floating low console, and hidden surround-sound conduits.' },
  { key: 'kids', match: /\b(kid|kids|children|nursery|bunk)\b/, label: 'Kids Studio Room', cost: 225000, tip: 'Rounded-edge study bunk, wipeable low-VOC pastel paint, and modular toy storage cubbies.' },
  { key: 'storage', match: /\b(storage|compact|wardrobe|walk-in|minimal clutter|smart)\b/, label: 'Smart Concealed Storage', cost: 185000, tip: 'Floor-to-ceiling handleless wardrobes with hydraulic bed storage and hidden foyer shoe bench.' },
  { key: 'balcony', match: /\b(balcony|terrace|deck|sit-out|swing|jhoola)\b/, label: 'Balcony Retreat', cost: 115000, tip: 'Weather-treated deck tiles, cane seating or jhoola swing, and warm festoon/spike uplighting.' },
];

const PALETTE_OVERRIDES = [
  { match: /\b(emerald|sage|olive|forest|green)\b/, name: 'Sage / Emerald', hex: '#496356' },
  { match: /\b(pastel|blush|soft pink|peach|lavender)\b/, name: 'Muted Terracotta Blush', hex: '#d8b7aa' },
  { match: /\b(dark|moody|noir|black|charcoal)\b/, name: 'Smoked Charcoal', hex: '#262b2d' },
  { match: /\b(navy|blue|coastal|ocean|teal)\b/, name: 'Coastal Slate Blue', hex: '#2b4760' },
  { match: /\b(gold|brass|luxury|royal|champagne)\b/, name: 'Antique Brass', hex: '#c8a363' },
  { match: /\b(terracotta|rust|earthy|boho|clay)\b/, name: 'Warm Terracotta', hex: '#b36b4a' },
  { match: /\b(white|ivory|cream|beige|neutral|japandi)\b/, name: 'Chalk Ivory', hex: '#f0ece2' },
];

const CONCEPT_ADJECTIVES = {
  'warm-minimal': ['Serene', 'Linen & Oak', 'Quiet Limestone', 'Sunlit'],
  'coastal-airy': ['Breezy', 'Coastal Horizon', 'Salt & Teak', 'Open Sky'],
  'architectural-dusk': ['Noir Walnut', 'Architectural Velvet', 'Amber Glass', 'Modern Dusk'],
  'modern-heritage': ['Courtyard', 'Cedar & Stone', 'Urban Sanctuary', 'Modern Heritage'],
};

const MOOD_FILTERS = {
  'warm-minimal': 'sepia(0.14) saturate(1.12) brightness(1.03) contrast(1.04)',
  'coastal-airy': 'brightness(1.07) saturate(1.08) hue-rotate(-6deg) contrast(1.02)',
  'architectural-dusk': 'brightness(0.84) contrast(1.14) saturate(1.12) sepia(0.18)',
  'modern-heritage': 'sepia(0.18) contrast(1.08) saturate(1.15) brightness(0.98)',
};

function detectStyle(text, preferredStyleId, styles) {
  if (preferredStyleId && styles.some(s => s.id === preferredStyleId)) {
    return styles.find(s => s.id === preferredStyleId);
  }
  if (/\b(coastal|beach|goa|airy|linen|cane|breezy|blue|white)\b/.test(text)) {
    return styles.find(s => s.id === 'coastal-airy') || styles[0];
  }
  if (/\b(dark|moody|walnut|luxury|penthouse|evening|dramatic|gold|marble|theater)\b/.test(text)) {
    return styles.find(s => s.id === 'architectural-dusk') || styles[0];
  }
  if (/\b(heritage|cedar|courtyard|terracotta|earthy|villa|indian|traditional|boho)\b/.test(text)) {
    return styles.find(s => s.id === 'modern-heritage') || styles[0];
  }
  return styles.find(s => s.id === 'warm-minimal') || styles[0];
}

function buildFloorplan(bhk, totalSqft, hasStudy, hasPooja) {
  // Normalized 100x66 architectural blueprint grid
  if (bhk <= 1) {
    return [
      { id: 'living', label: 'Living & Dining', x: 4, y: 5, w: 50, h: 36, sqft: Math.round(totalSqft * 0.36), accent: '#c9a76a' },
      { id: 'kitchen', label: 'Open Kitchen', x: 54, y: 5, w: 42, h: 24, sqft: Math.round(totalSqft * 0.2), accent: '#6d8a7e' },
      { id: 'master', label: 'Master Suite', x: 4, y: 41, w: 48, h: 21, sqft: Math.round(totalSqft * 0.26), accent: '#8ca196' },
      { id: 'bath', label: 'Bath & Utility', x: 52, y: 41, w: 22, h: 21, sqft: Math.round(totalSqft * 0.1), accent: '#8899aa' },
      { id: 'balcony', label: hasPooja ? 'Balcony & Pooja' : 'Balcony Deck', x: 54, y: 29, w: 42, h: 12, sqft: Math.round(totalSqft * 0.08), accent: '#b7c7a8' },
    ];
  }
  if (bhk === 2) {
    return [
      { id: 'living', label: 'Living & Dining', x: 4, y: 5, w: 48, h: 34, sqft: Math.round(totalSqft * 0.31), accent: '#c9a76a' },
      { id: 'kitchen', label: 'Modular Kitchen', x: 52, y: 5, w: 24, h: 24, sqft: Math.round(totalSqft * 0.14), accent: '#6d8a7e' },
      { id: 'balcony', label: hasPooja ? 'Balcony / Pooja' : 'Balcony Deck', x: 76, y: 5, w: 20, h: 24, sqft: Math.round(totalSqft * 0.08), accent: '#b7c7a8' },
      { id: 'master', label: 'Master Suite', x: 4, y: 39, w: 38, h: 23, sqft: Math.round(totalSqft * 0.2), accent: '#8ca196' },
      { id: 'bedroom2', label: hasStudy ? 'Study & Guest Room' : 'Bedroom 2', x: 42, y: 39, w: 32, h: 23, sqft: Math.round(totalSqft * 0.17), accent: '#a89f8d' },
      { id: 'bath', label: 'Baths (2)', x: 74, y: 29, w: 22, h: 33, sqft: Math.round(totalSqft * 0.1), accent: '#8899aa' },
    ];
  }
  if (bhk === 3) {
    return [
      { id: 'living', label: 'Grand Living & Dining', x: 4, y: 5, w: 46, h: 31, sqft: Math.round(totalSqft * 0.27), accent: '#c9a76a' },
      { id: 'kitchen', label: 'Island Kitchen', x: 50, y: 5, w: 26, h: 21, sqft: Math.round(totalSqft * 0.12), accent: '#6d8a7e' },
      { id: 'balcony', label: hasPooja ? 'Terrace & Pooja' : 'Sit-Out Balcony', x: 76, y: 5, w: 20, h: 21, sqft: Math.round(totalSqft * 0.07), accent: '#b7c7a8' },
      { id: 'foyer', label: hasStudy ? 'Foyer + Study Nook' : 'Foyer & Lounge', x: 50, y: 26, w: 46, h: 10, sqft: Math.round(totalSqft * 0.07), accent: '#d2b98a' },
      { id: 'master', label: 'Master Suite', x: 4, y: 36, w: 32, h: 26, sqft: Math.round(totalSqft * 0.17), accent: '#8ca196' },
      { id: 'bedroom2', label: 'Bedroom 2', x: 36, y: 36, w: 26, h: 26, sqft: Math.round(totalSqft * 0.12), accent: '#a89f8d' },
      { id: 'bedroom3', label: 'Bedroom 3', x: 62, y: 36, w: 21, h: 26, sqft: Math.round(totalSqft * 0.11), accent: '#9ea89e' },
      { id: 'bath', label: 'Baths (3)', x: 83, y: 36, w: 13, h: 26, sqft: Math.round(totalSqft * 0.07), accent: '#8899aa' },
    ];
  }
  return [
    { id: 'living', label: 'Formal Living & Dining', x: 4, y: 5, w: 44, h: 30, sqft: Math.round(totalSqft * 0.25), accent: '#c9a76a' },
    { id: 'kitchen', label: 'Chef Kitchen & Pantry', x: 48, y: 5, w: 26, h: 20, sqft: Math.round(totalSqft * 0.11), accent: '#6d8a7e' },
    { id: 'balcony', label: 'Wrap Deck / Lounge', x: 74, y: 5, w: 22, h: 20, sqft: Math.round(totalSqft * 0.08), accent: '#b7c7a8' },
    { id: 'foyer', label: hasStudy ? 'Gallery + Study' : (hasPooja ? 'Foyer + Pooja Room' : 'Gallery Foyer'), x: 48, y: 25, w: 48, h: 10, sqft: Math.round(totalSqft * 0.06), accent: '#d2b98a' },
    { id: 'master', label: 'Primary Suite + Walk-in', x: 4, y: 35, w: 28, h: 27, sqft: Math.round(totalSqft * 0.16), accent: '#8ca196' },
    { id: 'bedroom2', label: 'Suite 2', x: 32, y: 35, w: 20, h: 27, sqft: Math.round(totalSqft * 0.1), accent: '#a89f8d' },
    { id: 'bedroom3', label: 'Suite 3', x: 52, y: 35, w: 20, h: 27, sqft: Math.round(totalSqft * 0.1), accent: '#9ea89e' },
    { id: 'bedroom4', label: 'Suite 4 / Media', x: 72, y: 35, w: 14, h: 27, sqft: Math.round(totalSqft * 0.08), accent: '#8f8479' },
    { id: 'bath', label: 'Baths (4)', x: 86, y: 35, w: 10, h: 27, sqft: Math.round(totalSqft * 0.06), accent: '#8899aa' },
  ];
}

function estimateDimensions(sqft) {
  const w = Math.max(7, Math.round(Math.sqrt(sqft * 0.82)));
  const l = Math.max(8, Math.round(sqft / w));
  return `${l} ft × ${w} ft`;
}

export function generateInteriorPlan(input = {}, properties = [], styles = []) {
  const prompt = String(input.prompt || '').trim();
  const text = prompt.toLowerCase();
  const linkedFlat = input.flatId ? properties.find(p => p.id === input.flatId) : null;

  const bhkMatch = text.match(/\b([1-5])\s*[-]?\s*(?:bhk|bed|bedroom|br)\b/);
  const bhk = Math.max(1, Math.min(5, Number(input.bhk) || linkedFlat?.beds || (bhkMatch ? Number(bhkMatch[1]) : 3)));
  const area = Math.max(550, Math.min(8000, Number(input.area) || linkedFlat?.area || bhk * 650));

  const style = detectStyle(text, input.styleId, styles);
  const budgetCap = Number(input.budgetCap) || 0;

  let tier = ['essential', 'signature', 'bespoke'].includes(input.tier) ? input.tier : 'signature';
  if (input.tier === 'auto' || !input.tier) {
    if (budgetCap > 0) {
      const capPerSqft = budgetCap / area;
      tier = capPerSqft >= 3400 ? 'bespoke' : capPerSqft >= 2250 ? 'signature' : 'essential';
    } else if (/\b(luxury|royal|bespoke|italian|villa|penthouse|premium|high end)\b/.test(text)) {
      tier = 'bespoke';
    } else if (/\b(budget|affordable|simple|minimal cost|economical|low budget)\b/.test(text)) {
      tier = 'essential';
    } else {
      tier = 'signature';
    }
  }

  const matchedFeatures = FEATURE_KEYWORDS.filter(f => f.match.test(text));
  const hasStudy = matchedFeatures.some(f => f.key === 'study');
  const hasPooja = matchedFeatures.some(f => f.key === 'pooja');

  // Build customized palette merging style base + user-requested tones
  const customSwatches = PALETTE_OVERRIDES.filter(p => p.match.test(text)).slice(0, 2);
  const palette = [
    ...customSwatches.map(s => ({ name: s.name, hex: s.hex })),
    ...style.palette,
  ].filter((sw, i, arr) => arr.findIndex(x => x.hex.toLowerCase() === sw.hex.toLowerCase()) === i).slice(0, 5);

  const baseRate = style.rates[tier] || 2650;
  const featureAddOnTotal = matchedFeatures.reduce((sum, f) => sum + f.cost, 0);
  const totalBudget = Math.round(area * baseRate * 0.92 + featureAddOnTotal);
  const effectiveRate = Math.round(totalBudget / area);
  const timelineWeeks = Math.max(6, (style.weeks[tier] || 11) + (matchedFeatures.length >= 3 ? 2 : 0));

  const floorplan = buildFloorplan(bhk, area, hasStudy, hasPooja);

  const roomStyleMap = {
    living: {
      wall: `${palette[0]?.name || 'Warm Ivory'} limewash textured plaster`,
      floor: tier === 'bespoke' ? 'Honed Italian marble slabs' : 'Large-format matte porcelain tiles',
      lighting: '2700K recessed cove + sculptural pendant',
      kelvin: '2700K Warm',
      furniture: [
        { item: 'Custom 3-seater linen sectional', price: Math.round(totalBudget * 0.085) },
        { item: 'Solid wood coffee table & rug', price: Math.round(totalBudget * 0.035) },
        { item: 'Architectural TV console & paneling', price: Math.round(totalBudget * 0.065) },
      ],
      tip: 'Keep circulation path at least 36 inches wide behind the sofa to amplify openness and natural airflow.',
    },
    kitchen: {
      wall: 'Matte acrylic cabinetry + fluted glass uppers',
      floor: 'Anti-skid satin vitrified stone tile',
      lighting: '4000K neutral under-cabinet task strips',
      kelvin: '4000K Crisp',
      furniture: [
        { item: 'Modular soft-close kitchen carcasses', price: Math.round(totalBudget * 0.12) },
        { item: 'Quartz countertop & seamless backsplash', price: Math.round(totalBudget * 0.045) },
        { item: 'Tall pantry & built-in appliance tower', price: Math.round(totalBudget * 0.035) },
      ],
      tip: 'Follow the ergonomic work triangle between hob, sink, and fridge with warm brass edge pulls.',
    },
    master: {
      wall: `${palette[1]?.name || 'Natural Oak'} fluted headboard wall`,
      floor: 'Engineered herringbone oak flooring',
      lighting: '3000K bedside pendants + dimmable cove',
      kelvin: '3000K Soft',
      furniture: [
        { item: 'Upholstered king bed with hydraulic base', price: Math.round(totalBudget * 0.055) },
        { item: 'Floor-to-ceiling tinted glass wardrobe', price: Math.round(totalBudget * 0.075) },
        { item: 'Floating dresser & sheer + blackout drapery', price: Math.round(totalBudget * 0.032) },
      ],
      tip: 'Layer sheer day curtains with blackout linings to soften harsh afternoon Indian sunlight.',
    },
    balcony: {
      wall: 'Exterior textured paint & vertical timber slats',
      floor: 'Interlocking WPC outdoor deck planks',
      lighting: '2400K weatherproof spike uplights',
      kelvin: '2400K Amber',
      furniture: [
        { item: 'Weatherproof cane lounge pair & side table', price: Math.round(totalBudget * 0.025) },
        { item: 'Architectural planters with drip trays', price: Math.round(totalBudget * 0.014) },
      ],
      tip: 'Use warm low-glare uplighting on foliage so the balcony reads like an illuminated evening oasis.',
    },
    foyer: {
      wall: 'Fluted console backdrop with bronze mirror',
      floor: 'Inlaid stone border transition',
      lighting: '2700K directional gallery spotlight',
      kelvin: '2700K Warm',
      furniture: [
        { item: 'Slim shoe bench & brass coat hooks', price: Math.round(totalBudget * 0.022) },
        { item: 'Statement full-height arched mirror', price: Math.round(totalBudget * 0.014) },
      ],
      tip: 'A tall mirror directly opposite the entry light doubles perceived foyer depth immediately.',
    },
    bath: {
      wall: 'Large-format stone tile + framed niche',
      floor: 'Matte textured anti-slip basalt tile',
      lighting: '3500K backlit vanity mirror',
      kelvin: '3500K Neutral',
      furniture: [
        { item: 'Floating vanity with stone basin', price: Math.round(totalBudget * 0.03) },
        { item: 'Toughened glass shower partition & fittings', price: Math.round(totalBudget * 0.035) },
      ],
      tip: 'Recess shampoo niches directly into the wet-zone wall with subtle IP65 warm strip lighting.',
    },
  };

  const rooms = floorplan.map(zone => {
    const templateKey = zone.id.startsWith('bedroom') ? 'master' : (roomStyleMap[zone.id] ? zone.id : 'living');
    const tpl = roomStyleMap[templateKey];
    const roomBudget = Math.round((zone.sqft / Math.max(1, area)) * totalBudget);
    return {
      id: zone.id,
      name: zone.label,
      areaSqft: zone.sqft,
      dimensions: estimateDimensions(zone.sqft),
      budget: roomBudget,
      share: Math.round((zone.sqft / Math.max(1, area)) * 100),
      wall: tpl.wall,
      floor: tpl.floor,
      lighting: tpl.lighting,
      kelvin: tpl.kelvin,
      furniture: tpl.furniture,
      tip: tpl.tip,
    };
  });

  // Append explicit requested special zones/tips into matching room cards
  matchedFeatures.forEach(feat => {
    const target = feat.key === 'balcony' ? rooms.find(r => r.id === 'balcony')
      : feat.key === 'study' ? (rooms.find(r => r.id === 'foyer') || rooms.find(r => r.id === 'bedroom2') || rooms[0])
      : rooms[0];
    if (target) {
      target.furniture = [...target.furniture, { item: feat.label + ' (AI requested)', price: feat.cost }];
      target.tip = feat.tip;
    }
  });

  const adj = (CONCEPT_ADJECTIVES[style.id] || ['Modern'])[prompt.length % (CONCEPT_ADJECTIVES[style.id]?.length || 1)];
  const locationLabel = linkedFlat ? `${linkedFlat.name} (${linkedFlat.city})` : `${bhk} BHK Residence`;
  const conceptName = `${adj} ${style.name.split(' ')[0]} · ${bhk} BHK`;

  const featureSentence = matchedFeatures.length
    ? ` Tailored specifically with ${matchedFeatures.slice(0, 3).map(f => f.label.toLowerCase()).join(', ')}.`
    : ' Focused on serene circulation, timeless natural materials, and layered architectural lighting.';

  const visionSummary = `AI-curated ${tier} concept for ${locationLabel} (${area.toLocaleString('en-IN')} sqft), blending ${style.tagline.toLowerCase()}${featureSentence}`;

  const phasePlan = [
    { phase: 'Space Planning & Concept', weeks: `Wk 1–${Math.max(1, Math.round(timelineWeeks * 0.16))}`, status: 'Design', detail: 'Laser site measurement, Vastu/airflow layout, mood board sign-off.' },
    { phase: '3D Renders & Material Lock', weeks: `Wk ${Math.max(2, Math.round(timelineWeeks * 0.17))}–${Math.round(timelineWeeks * 0.34)}`, status: 'Approval', detail: 'Photorealistic room views, laminate/stone samples, final BOQ.' },
    { phase: 'Civil, Electrical & HVAC', weeks: `Wk ${Math.round(timelineWeeks * 0.35)}–${Math.round(timelineWeeks * 0.58)}`, status: 'Build', detail: 'Conduits, false ceiling framing, plumbing & waterproofing.' },
    { phase: 'Factory Joinery & Painting', weeks: `Wk ${Math.round(timelineWeeks * 0.59)}–${Math.round(timelineWeeks * 0.86)}`, status: 'Craft', detail: 'Modular kitchen, wardrobes, paneling & low-VOC final coats.' },
    { phase: 'Lighting, Styling & Handover', weeks: `Wk ${Math.round(timelineWeeks * 0.87)}–${timelineWeeks}`, status: 'Ready', detail: 'Fixtures, soft furnishings, snag check & deep clean.' },
  ];

  const budgetFit = budgetCap > 0
    ? (totalBudget <= budgetCap
        ? { status: 'within', label: `Fits comfortably within your ₹${(budgetCap / 100000).toFixed(1)} L cap` }
        : { status: 'over', label: `₹${((totalBudget - budgetCap) / 100000).toFixed(1)} L above target — switch to Essential tier to save` })
    : null;

  return {
    id: 'ai-' + Date.now(),
    conceptName,
    visionSummary,
    prompt: prompt || `Design my ${bhk} BHK flat in ${style.name} style`,
    flatName: linkedFlat?.name || `${bhk} BHK Custom Flat`,
    city: linkedFlat?.city || input.city || 'Mumbai',
    bhk,
    area,
    styleId: style.id,
    styleName: style.name,
    tier,
    ratePerSqft: effectiveRate,
    totalBudget,
    timelineWeeks,
    image: linkedFlat?.image || style.image,
    afterFilter: MOOD_FILTERS[style.id] || MOOD_FILTERS['warm-minimal'],
    palette,
    requestedFeatures: matchedFeatures.map(f => f.label),
    budgetFit,
    scores: {
      daylight: style.id === 'coastal-airy' ? 96 : style.id === 'warm-minimal' ? 92 : 84,
      sustainability: matchedFeatures.some(f => f.key === 'plants') ? 95 : 88,
      spaceEfficiency: bhk <= 2 ? 94 : 90,
    },
    floorplan,
    rooms,
    phasePlan,
    mode: 'local-ai',
  };
}
