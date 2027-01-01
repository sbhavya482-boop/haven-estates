import test from 'node:test';
import assert from 'node:assert/strict';
import { recommend, chatConcierge } from './concierge.js';
import { properties } from './properties.js';
import { interiorStyles } from './interiors.js';

test('matches a specific home and recognizes formatted budgets', () => {
  const result = recommend('4 BHK apartment in Mumbai under ₹5 crore', properties);
  assert.deepEqual(result.ids, ['mumbai']);
});
test('returns clearly labeled alternatives when preferences conflict', () => {
  const result = recommend('5 BHK villa in Pune under ₹80 lakh', properties);
  assert.ok(result.ids.length);
  assert.ok(result.ids.every(id => result.differences[id].length > 0));
});
test('recognizes word counts and apartment synonyms', () => {
  assert.deepEqual(recommend('three bedroom apartment in Hyderabad under ₹1.5 crore', properties).ids, ['hyderabad']);
  assert.deepEqual(recommend('2 BHK apartment in Noida under 95 lakh', properties).ids, ['noida']);
  assert.deepEqual(recommend('4 BHK villa in Bangalore under ₹3 crore', properties).ids, ['bengaluru']);
});
test('chatConcierge handles greetings, interiors, and affordable queries', () => {
  const greet = chatConcierge('Hello', properties, [], interiorStyles);
  assert.equal(greet.intent, 'greeting');
  assert.ok(greet.suggestions.length >= 3);

  const interior = chatConcierge('Suggest coastal interior design styles', properties, [], interiorStyles);
  assert.equal(interior.intent, 'interiors');
  assert.ok(interior.styleIds.includes('coastal-airy'));
  assert.equal(interior.action.route, '/interiors');

  const cheap = chatConcierge('Show cheapest homes', properties, [], interiorStyles);
  assert.equal(cheap.intent, 'affordable');
  assert.equal(cheap.ids[0], 'noida');
});
test('chatConcierge talks like a human on hii, smalltalk, and vague chat without dumping properties', () => {
  for (const msg of ['hii', 'hiii', 'heyy', 'helloo', 'hlo', 'Namaste!']) {
    const res = chatConcierge(msg, properties, [], interiorStyles);
    assert.equal(res.intent, 'greeting', `Expected greeting for "${msg}"`);
    assert.deepEqual(res.ids, []);
  }
  const smalltalk = chatConcierge('How are you?', properties, [], interiorStyles);
  assert.equal(smalltalk.intent, 'smalltalk');
  assert.deepEqual(smalltalk.ids, []);

  const hinglish = chatConcierge('kaise ho', properties, [], interiorStyles);
  assert.equal(hinglish.intent, 'smalltalk');
  assert.deepEqual(hinglish.ids, []);

  const vague = chatConcierge('I want a house', properties, [], interiorStyles);
  assert.equal(vague.intent, 'clarify');
  assert.deepEqual(vague.ids, []);

  const random = chatConcierge('tell me a joke', properties, [], interiorStyles);
  assert.equal(random.intent, 'conversation');
  assert.deepEqual(random.ids, []);
});
