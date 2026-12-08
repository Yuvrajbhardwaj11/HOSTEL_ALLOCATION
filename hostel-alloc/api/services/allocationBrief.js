const RULE = 'Auto-allocation considers room status, capacity, gender, accessibility, and room type. It currently considers pending students only.';

async function makeBrief(facts, { key, model, request = fetch } = {}) {
  const demand = facts.pending + facts.waitlisted;
  const manualReview = facts.waitlisted ? 'Review waitlisted applications separately.' : '';
  const fallback = {
    mode: 'snapshot',
    text: `${facts.pending} pending and ${facts.waitlisted} waitlisted for ${facts.openBeds} open beds. ` +
      (demand > facts.openBeds ? `Demand exceeds open beds by at least ${demand - facts.openBeds}. ` : '') +
      'Check room eligibility before assigning places. ' + manualReview,
  };
  if (!key) return fallback;
  try {
    const response = await request('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        model: model || 'gpt-4o-mini',
        max_completion_tokens: 300,
        messages: [
          { role: 'system', content: `Write a short operational briefing for a hostel warden using only the supplied counts and rule. Open beds are not proof of eligibility. Never claim that a room has been assigned. Give one concrete next check. ${RULE}` },
          { role: 'user', content: JSON.stringify(facts) },
        ],
      }),
    });
    if (!response.ok) return fallback;
    const data = await response.json();
    const text = data.choices?.[0]?.message?.content?.trim();
    return text ? { mode: 'ai', text } : fallback;
  } catch {
    return fallback;
  }
}

module.exports = { makeBrief };
