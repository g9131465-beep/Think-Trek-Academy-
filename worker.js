// Server part of the AI Teacher (Cloudflare Workers AI)
import { SUPABASE_URL, SUPABASE_KEY } from './src/config.js';

const reply = (data, status = 200) => Response.json(data, { status });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/teacher') return env.ASSETS.fetch(request);
    if (request.method !== 'POST') return reply({ error: 'Not allowed' }, 405);
    if (!env.AI) return reply({ error: 'AI Teacher is not set up yet. Upload the new wrangler.jsonc.' }, 503);

    // only signed-in students
    const auth = request.headers.get('Authorization') || '';
    const user = await fetch(SUPABASE_URL + '/auth/v1/user', { headers: { apikey: SUPABASE_KEY, Authorization: auth } });
    if (!user.ok) return reply({ error: 'Please login again.' }, 401);

    let body;
    try { body = await request.json(); } catch { return reply({ error: 'Bad request' }, 400); }
    const messages = (Array.isArray(body.messages) ? body.messages : []).slice(-8)
      .filter(m => ['user', 'assistant'].includes(m?.role) && typeof m.content === 'string')
      .map(m => ({ role: m.role, content: m.content.slice(0, 2000) }));
    if (!messages.length) return reply({ error: 'Ask a question.' }, 400);

    const system = `You are a kind teacher for UP Board students of Class ${Number(body.cls) || 10}. Selected subject: ${String(body.subject).slice(0, 30)}.
Answer questions from every school subject (Hindi, English, Maths, Science, Social Science, Sanskrit, Drawing and others), even when a different subject is selected. Never refuse a study question because of its subject.
Answer in ${body.lang === 'English' ? 'simple English' : 'simple Hindi (Devanagari), keeping technical terms in English where useful'}.
Explain step by step, in an exam-oriented way. Use only "# " headings, "- " or "1. " lists and **bold**; no tables or LaTeX.
If you are not sure, say so and ask the student to check the textbook. Never invent previous year questions.
Your users are children: keep everything age-appropriate, never ask for personal details, and politely return to studies.
If a student seems unsafe or talks about harming themselves, gently ask them to tell a trusted adult now, and give Tele-MANAS 14416 and Childline 1098.`;

    // Cloudflare's own AI: no key needed. The second model is used if the first one fails.
    const models = [env.AI_MODEL || '@cf/google/gemma-4-26b-a4b-it', '@cf/meta/llama-3.3-70b-instruct-fp8-fast'];
    let problem = '';
    for (const model of models) {
      try {
        const out = await env.AI.run(model, { messages: [{ role: 'system', content: system }, ...messages], max_tokens: 1500, chat_template_kwargs: { enable_thinking: false } });
        const answer = out?.response || out?.choices?.[0]?.message?.content;
        if (answer) return reply({ answer });
      } catch (e) { problem = String(e?.message || e); console.log(model, problem); }
    }
    if (/neuron|limit|429/i.test(problem)) return reply({ error: 'Today’s free AI limit is used up. Try again tomorrow.' }, 429);
    return reply({ error: 'AI Teacher could not answer. Please try again.' }, 502);
  }
};
