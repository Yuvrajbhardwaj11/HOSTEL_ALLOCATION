const router = require('express').Router();
const guidance = {
  apply: 'Ask the hostel office how to apply and which documents are required. Confirm the room type you are requesting.',
  waitlist: 'Ask the hostel office to confirm your status. Ask whether a different room type may fit your needs and when to check again.',
  accessibility: 'Tell the hostel office privately which accessibility features you need. Ask them to confirm the room and floor before accepting.',
};
const cache = new Map();

async function checklist(text) {
  if (process.env.OPENAI_API_KEY) {
    try {
      const result = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        signal: AbortSignal.timeout(7000),
        headers: { Authorization: 'Bearer ' + process.env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: process.env.OPENAI_BRIEF_MODEL || 'gpt-4o-mini',
          max_completion_tokens: 180,
          messages: [
            { role: 'system', content: 'Turn the supplied text into a short student checklist. Add no dates, eligibility claims or official rules.' },
            { role: 'user', content: text },
          ],
        }),
      });
      if (result.ok) {
        const body = await result.json();
        const draft = body.choices?.[0]?.message?.content?.trim();
        if (draft) return { text: draft, mode: 'ai' };
      }
    } catch {
      // Use the verified static guidance when generation is unavailable.
    }
  }
  return { text, mode: 'guide' };
}

router.get('/:topic', async (req, res) => {
  const topic = req.params.topic;
  if (!Object.hasOwn(guidance, topic)) return res.sendStatus(404);
  if (!cache.has(topic) || cache.get(topic).expires < Date.now()) {
    cache.set(topic, { expires: Date.now() + 900000, draft: checklist(guidance[topic]) });
  }
  res.set('Cache-Control', 'public, max-age=300');
  res.json(await cache.get(topic).draft);
});

module.exports = router;
