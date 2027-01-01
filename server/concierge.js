const ALIASES = { bangalore: 'bengaluru', bombay: 'mumbai', madras: 'chennai', gurgaon: 'gurugram', hyd: 'hyderabad', blr: 'bengaluru', del: 'noida' };
const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
const AMENITY_HINTS = ['pool', 'sea view', 'garden', 'balcony', 'gym', 'parking', 'terrace', 'lift', 'security', 'clubhouse', 'furnished', 'ready to move'];

const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const formatPrice = n =>
  n >= 10000000
    ? `₹${(n / 10000000).toLocaleString('en-IN', { maximumFractionDigits: 2 })} Cr`
    : `₹${(n / 100000).toLocaleString('en-IN', { maximumFractionDigits: 2 })} L`;

function parsePreferences(message, properties) {
  const text = message.toLowerCase().replace(/,/g, '');
  const cities = [...new Set(properties.map(p => p.city.toLowerCase()))];
  const alias = Object.keys(ALIASES).find(c => new RegExp(`\\b${c}\\b`).test(text));
  const city = cities.find(c => text.includes(c)) || (alias && ALIASES[alias]) ||
    text.match(/\b(?:in|near|around)\s+([a-z]+(?:\s+[a-z]+)?)(?=\s+(?:under|below|with|for|and|up to)\b|[.!?]|$)/)?.[1]?.trim() || null;
  const type = /\b(villa|villas)\b/.test(text) ? 'villa' :
    /\b(apartment|apartments|condo|condos|penthouse|flat|flats)\b/.test(text) ? 'apartment' :
    /\b(house|houses|independent)\b/.test(text) ? 'house' : null;
  const amount = text.match(/(?:₹|rs\.?|inr)\s*(\d+(?:\.\d+)?)\s*(crores?|cr\b|lakhs?|lacs?|l\b)?/) ||
    text.match(/\b(\d+(?:\.\d+)?)\s*(crores?|cr\b|lakhs?|lacs?|l\b)\b/);
  const unit = amount?.[2] || '';
  const budget = amount ? Number(amount[1]) * (/^(crores?|cr)$/.test(unit) ? 10000000 : /^(lakhs?|lacs?|l)$/.test(unit) ? 100000 : 1) : null;
  const bedMatch = text.match(/\b(\d+|one|two|three|four|five|six)\s*[- ]?\s*(?:bedrooms?|beds?|br|bhk)\b/);
  const beds = bedMatch ? (WORDS[bedMatch[1]] || Number(bedMatch[1])) : null;
  const amenities = AMENITY_HINTS.filter(a => text.includes(a));
  return { text, city, type, budget, beds, amenities };
}

export function recommend(message, properties) {
  const { city, type, budget, beds } = parsePreferences(message, properties);
  const checks = [
    ...(city ? [{ label: 'location', test: p => p.city.toLowerCase() === city }] : []),
    ...(type ? [{ label: 'property type', test: p => p.type.toLowerCase() === type }] : []),
    ...(budget ? [{ label: 'budget', test: p => p.price <= budget }] : []),
    ...(beds ? [{ label: 'bedroom count', test: p => p.beds >= beds }] : []),
  ];
  const ranked = properties.map(p => ({ p, missed: checks.filter(c => !c.test(p)).map(c => c.label) }))
    .sort((a, b) => a.missed.length - b.missed.length || a.p.price - b.p.price);
  const exact = ranked.filter(x => !x.missed.length);
  if (exact.length) {
    return {
      message: exact.length === 1
        ? `I found a great match for you — **${exact[0].p.name}** in ${exact[0].p.city} at ${formatPrice(exact[0].p.price)}. Take a look below!`
        : `I found ${exact.length} homes that fit what you're looking for! Have a look at these options:`,
      ids: exact.map(x => x.p.id),
      mode: 'local',
    };
  }
  if (!ranked.length) return { message: 'There are no active listings right now.', ids: [], mode: 'local' };
  return {
    message: 'I couldn’t find an exact match for all of those criteria, so I picked the closest options for you. I’ve noted what differs on each card:',
    ids: ranked.slice(0, 3).map(x => x.p.id),
    differences: Object.fromEntries(ranked.slice(0, 3).map(x => [x.p.id, x.missed])),
    mode: 'local',
  };
}

/**
 * Human-like conversational AI concierge.
 * Naturally handles casual greetings ("hii", "heyy", "how are you", Hinglish),
 * follow-ups, clarifications, real-estate guidance, and interior design ideas
 * WITHOUT dumping all properties on casual chat.
 */
export function chatConcierge(message, properties, history = [], styles = []) {
  const clean = String(message || '').trim();
  const text = clean.toLowerCase().replace(/[^\w\s₹.]/g, ' ').replace(/\s+/g, ' ').trim();
  const compact = text.replace(/([a-z])\1{1,}/g, '$1'); // normalizes "hiii" -> "hi", "heyyy" -> "hey", "helloo" -> "helo"

  // 1. Casual greetings (handles hi, hii, hiii, hy, hey, heyy, hello, helloo, hlo, namaste, good morning, etc.)
  const isGreeting =
    /^(h+i+|h+y+|h+e+y+|h+e+l+o+|h+l+o+|hola|namaste|namaskar|salam|yo+|sup|wassup|whatsup|gm|gn|good\s+(morning|afternoon|evening|night))(\s+(there|bro|dude|friend|sir|maam|team|ai|bot|haven))?$/.test(text) ||
    /^(hi|hy|hey|helo|hlo|yo)$/.test(compact);

  if (isGreeting) {
    return {
      intent: 'greeting',
      message: pick([
        'Hey there! 👋 Good to hear from you. How’s your day going? Looking to explore a home, or dreaming up an interior design for a flat?',
        'Hii! Welcome to Haven Estates 😊 Tell me what’s on your mind — a new home in India, interior ideas for your flat, or just browsing around?',
        'Hello! Glad you stopped by. I’m here like a friendly property & interior advisor — which city or home vibe are you curious about today?',
      ]),
      ids: [],
      suggestions: ['Looking for a 3 BHK flat', 'Design my flat with AI', 'Best cities you have', 'Show cheapest homes'],
      mode: 'local',
    };
  }

  // 2. Human small talk: "how are you", "kaise ho", "what's up"
  if (/^(how are you|how r u|hw r u|how do you do|whats up|what is up|kya haal|kaise ho|how s it going|all good|how you doing)\b/.test(text)) {
    return {
      intent: 'smalltalk',
      message: pick([
        'Doing great, thanks for asking! 😊 Always excited to talk homes and great interiors. How are you doing? Thinking about buying a place or upgrading a room?',
        'I’m doing awesome — just helping folks discover lovely homes and plan warm interiors across India. What can I help you explore today?',
      ]),
      ids: [],
      suggestions: ['Find a home in Mumbai', '3 BHK in Pune under ₹2 Cr', 'Plan my flat interiors'],
      mode: 'local',
    };
  }

  // 3. Identity / capabilities
  if (/\b(who are you|your name|what can you do|how can you help|what do you do|are you real|are you human|are you ai)\b/.test(text) || text === 'help') {
    return {
      intent: 'about',
      message: 'I’m the Haven Estates AI Concierge! Think of me as your real estate & interior buddy. I can:\n• Chat and help you shortlist homes across India by city, BHK & budget\n• Compare options (affordable vs luxury, pools, sea views)\n• Suggest interior design styles, rough costs per sqft, and guide you to our AI Flat Designer & floorplan studio\nJust talk to me naturally — what would you like to start with?',
      ids: [],
      suggestions: ['Show all cities', 'Luxury villas with pool', 'Explore Interior Studio'],
      mode: 'local',
    };
  }

  // 4. Short acknowledgements & reactions (ok, nice, cool, hmm, accha)
  if (/^(ok|okay|okk|okie|k|kk|hmm+|accha|acha|nice|cool|good|great|awesome|perfect|alright|got it|sure|fine|haha|lol|thanks|thank you|thx|ty|shukriya|dhanyawad|bye|goodbye|see you|take care)(\s+(bro|buddy|thanks|thank you|dear|ai|bot))?$/.test(text)) {
    if (/\b(thanks|thank you|thx|ty|shukriya|dhanyawad)\b/.test(text)) {
      return {
        intent: 'closing',
        message: 'Anytime at all! 😊 If you ever want to compare another city or try a fresh interior design idea, just ping me.',
        ids: [],
        suggestions: ['Explore Interior Studio', 'Show luxury villas', 'Show all cities'],
        mode: 'local',
      };
    }
    if (/\b(bye|goodbye|see you|take care)\b/.test(text)) {
      return {
        intent: 'closing',
        message: 'Take care and have a wonderful day! I’ll be right here whenever you’re ready to explore homes again. 👋',
        ids: [],
        suggestions: ['Show all cities', 'Explore Interior Studio'],
        mode: 'local',
      };
    }
    return {
      intent: 'ack',
      message: 'Sounds good! Want to narrow things down by city, budget, or try designing a flat’s interior with AI?',
      ids: [],
      suggestions: ['3 BHK under ₹2 Cr', 'Sea-view home in Mumbai', 'Design my flat with AI'],
      mode: 'local',
    };
  }

  // 5. Interior design & AI flat design queries
  if (/\b(interior|interiors|design|decor|renovate|renovation|kitchen|living room|bedroom|mood|palette|wardrobe|sofa|furniture|sqft rate|style|pooja|ceiling|marble|floorplan)\b/.test(text)) {
    const matchedStyles = styles.filter(s =>
      text.includes(s.name.toLowerCase().split(' ')[0]) ||
      (text.includes('minimal') && s.id === 'warm-minimal') ||
      (text.includes('coastal') && s.id === 'coastal-airy') ||
      (text.includes('wood') && s.id === 'architectural-dusk') ||
      (text.includes('villa') && s.id === 'modern-heritage')
    );
    const chosen = (matchedStyles.length ? matchedStyles : styles).slice(0, 2);
    return {
      intent: 'interiors',
      message: matchedStyles.length
        ? `Ooh, great taste! **${chosen[0].name}** is one of our favorite aesthetics — ${chosen[0].tagline.toLowerCase()} Turnkey pricing starts around ₹${chosen[0].rates.essential.toLocaleString('en-IN')}/sqft up to ₹${chosen[0].rates.bespoke.toLocaleString('en-IN')}/sqft.\n\nWant to actually generate a custom 2D floorplan & Before/After visual for your flat? Open our **AI Flat Designer** below!`
        : 'I’d love to help you design your space! Our **AI Flat Designer** can take any Haven flat (or a photo of your own room) and build a complete mood board, 2D floorplan, furniture list, and budget breakdown. Here are two popular styles to spark ideas:',
      ids: [],
      styleIds: chosen.map(s => s.id),
      action: { label: 'Open AI Flat Designer', route: '/interiors' },
      suggestions: ['Estimate 2,000 sqft interior', 'Open Interior Dashboard', 'Show luxury villas'],
      mode: 'local',
    };
  }

  // 6. Interior budget quick estimate
  if (/\b(estimate|cost|budget)\b/.test(text) && /\b(sqft|sq ft|interior|design|flat)\b/.test(text) && !/\b(buy|purchase|sale|bhk\s+in)\b/.test(text)) {
    const areaMatch = text.match(/(\d[\d,]*)\s*(?:sqft|sq\s*ft)/);
    const area = areaMatch ? Number(areaMatch[1].replace(/,/g, '')) : 2000;
    const estLow = (area * 1850 / 100000).toFixed(1);
    const estMid = (area * 2700 / 100000).toFixed(1);
    const estHigh = (area * 3950 / 100000).toFixed(1);
    return {
      intent: 'interior-estimate',
      message: `For roughly **${area.toLocaleString('en-IN')} sqft**, turnkey interiors in India usually come to:\n• Essential: ~₹${estLow} L\n• Signature: ~₹${estMid} L\n• Bespoke: ~₹${estHigh} L\nIf you hop into the AI Flat Designer, you can pick exact rooms and get a full room-by-room furniture breakdown!`,
      ids: [],
      action: { label: 'Customize Estimate', route: '/interiors' },
      suggestions: ['Show Warm Minimalist style', 'Open Interior Dashboard', 'Homes under ₹2 Cr'],
      mode: 'local',
    };
  }

  // 7. Cities / inventory overview
  if (/\b(which cities|what cities|all cities|where do you|show all|list all|inventory|available homes|what homes|best cities)\b/.test(text)) {
    const cities = [...new Set(properties.map(p => p.city))];
    return {
      intent: 'overview',
      message: `We currently have **${properties.length} curated homes** across ${cities.length} cities: ${cities.join(', ')}. Prices start at ₹92 L (Noida) and go up to ₹4.25 Cr (Mumbai).\n\nHere are a few favorites to kick things off — tell me if any city catches your eye!`,
      ids: properties.slice(0, 3).map(p => p.id),
      suggestions: ['Luxury villas with pool', 'Cheapest apartment', '3 BHK under ₹2 Cr'],
      mode: 'local',
    };
  }

  // 8. Cheapest / most affordable
  if (/\b(cheapest|lowest|most affordable|budget friendly|lowest price|under 1 cr|below 1 cr|cheap)\b/.test(text)) {
    const sorted = [...properties].sort((a, b) => a.price - b.price).slice(0, 3);
    return {
      intent: 'affordable',
      message: 'Good call keeping an eye on value! Here are our 3 most pocket-friendly homes right now, starting from the lowest price:',
      ids: sorted.map(x => x.id),
      suggestions: ['Show most expensive homes', 'Any villas under ₹3 Cr?', 'Suggest interior design styles'],
      mode: 'local',
    };
  }

  // 9. Luxury / most expensive
  if (/\b(luxury|most expensive|premium|highest|posh|top end|best villa|lavish)\b/.test(text)) {
    const sorted = [...properties].sort((a, b) => b.price - a.price).slice(0, 3);
    return {
      intent: 'luxury',
      message: 'If you’re after something truly special, these are our flagship luxury residences across India — generous layouts and standout locations:',
      ids: sorted.map(x => x.id),
      suggestions: ['Show coastal interior styles', 'Cheapest homes', 'Any homes with pool?'],
      mode: 'local',
    };
  }

  // 10. Parse concrete property preferences
  const parsed = parsePreferences(clean, properties);
  const explicitTypeAsk = /\b(show|list|find|see|any|only)\b/.test(text) && Boolean(parsed.type);
  const hasRealFilter = Boolean(parsed.city || parsed.budget || parsed.beds || parsed.amenities.length || explicitTypeAsk || (parsed.type === 'villa' && text.length < 25));

  // Vague intent like "I want a flat" or "need a house" or "looking for property"
  if (!hasRealFilter) {
    if (/\b(buy|home|house|property|flat|apartment|villa|recommend|suggest|ghar|makan|show me)\b/.test(text)) {
      return {
        intent: 'clarify',
        message: 'I’d love to help you find the right place! 😊 Could you share a little more?\n• Which city are you leaning toward? (e.g., Mumbai, Pune, Bengaluru, Goa)\n• How many BHK do you need?\n• Roughly what budget feels comfortable (in Lakh or Cr)?',
        ids: [],
        suggestions: ['3 BHK in Pune under ₹2 Cr', 'Sea-view home in Mumbai', 'Luxury villa in Goa', 'Cheapest homes'],
        mode: 'local',
      };
    }
    // Completely conversational / unrecognized human message — respond politely instead of dumping 8 listings!
    return {
      intent: 'conversation',
      message: 'Got you! I’m mostly focused on Indian homes, real estate budgets, and AI interior design. If you tell me a city, BHK, or an interior vibe you’re imagining, I’ll pull up tailored ideas right away. What are you in the mood to check out?',
      ids: [],
      suggestions: ['Show all cities', '3 BHK in Pune under ₹2 Cr', 'Design my flat with AI', 'Cheapest homes'],
      mode: 'local',
    };
  }

  // Amenity-only search
  if (parsed.amenities.length && !parsed.city && !parsed.beds && !parsed.budget && !parsed.type) {
    const amenityMatches = properties.filter(p =>
      parsed.amenities.every(a =>
        [...(p.amenities || []), p.furnishing || '', p.possession || '', p.description || ''].join(' ').toLowerCase().includes(a)
      )
    );
    if (amenityMatches.length) {
      return {
        intent: 'amenities',
        message: `Nice pick — here ${amenityMatches.length === 1 ? 'is the home' : `are ${amenityMatches.length} homes`} I found with **${parsed.amenities.join(', ')}**:`,
        ids: amenityMatches.slice(0, 3).map(p => p.id),
        suggestions: ['Show cheapest among these', 'Suggest matching interiors', 'Show villas in Goa'],
        mode: 'local',
      };
    }
  }

  // Combine short follow-ups ("cheaper", "villa instead", "bigger") with previous user context
  let combinedQuery = clean;
  if (history.length > 0 && /\b(cheaper|villa|apartment|house|instead|smaller|bigger|more|less)\b/.test(text) && !parsed.city && !parsed.budget) {
    const lastUser = [...history].reverse().find(m => m.role === 'user' && m.text !== clean);
    if (lastUser) combinedQuery = `${lastUser.text} ${clean}`;
  }

  const base = recommend(combinedQuery, properties);
  const followUps = base.ids.length
    ? ['Suggest interiors for these', 'Show cheaper options', 'Luxury villas with pool']
    : ['Show all cities', 'Cheapest homes', 'Design my flat with AI'];

  return { ...base, intent: 'search', suggestions: followUps };
}
