// Vercel serverless function: POST /api/contact
// Receives the contact form and emails it to the site owner through Resend (HTTPS).
//
// Environment variables (set in the Vercel dashboard):
//   RESEND_API_KEY  - API key from resend.com (sending access)
//   NOTIFY_TO       - the address that should receive the messages
//   RESEND_FROM     - optional sender, defaults to Resend's test sender

const hits = new Map(); // simple per-instance rate limit: 5 messages / 10 minutes / IP

function rateLimited(ip) {
    const now = Date.now(), windowMs = 10 * 60 * 1000;
    const list = (hits.get(ip) || []).filter(function (t) { return now - t < windowMs; });
    if (list.length >= 5) { hits.set(ip, list); return true; }
    list.push(now); hits.set(ip, list);
    return false;
}

function clean(v, max) {
    return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
}

module.exports = async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({ detail: 'Method not allowed' });
    }

    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
    body = body || {};

    // honeypot: real visitors leave this empty, bots fill it
    if (clean(body.website, 50)) return res.status(201).json({ ok: true });

    const first = clean(body.first_name, 60);
    const last = clean(body.last_name, 60);
    const email = clean(body.email, 120);
    const message = clean(body.message, 4000);

    if (!first || message.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(422).json({ detail: 'Please fill in your first name, a valid email and a message.' });
    }

    const ip = String((req.headers['x-forwarded-for'] || '')).split(',')[0].trim() || 'unknown';
    if (rateLimited(ip)) {
        return res.status(429).json({ detail: 'Too many messages. Please try again later.' });
    }

    const key = process.env.RESEND_API_KEY;
    const to = process.env.NOTIFY_TO;
    if (!key || !to) {
        console.error('contact: RESEND_API_KEY or NOTIFY_TO is not configured');
        return res.status(500).json({ detail: 'Email is not configured.' });
    }

    const fullName = (first + ' ' + last).trim();
    try {
        const r = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + key,
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'User-Agent': 'portfolio-contact/1.0'
            },
            body: JSON.stringify({
                from: process.env.RESEND_FROM || 'Portfolio <onboarding@resend.dev>',
                to: [to],
                reply_to: email,
                subject: 'Portfolio message from ' + fullName,
                text: 'From: ' + fullName + ' <' + email + '>\n\n' + message
            })
        });
        if (!r.ok) {
            console.error('contact: resend failed', r.status, await r.text());
            return res.status(502).json({ detail: 'Could not send the message right now.' });
        }
    } catch (e) {
        console.error('contact: resend error', e);
        return res.status(502).json({ detail: 'Could not send the message right now.' });
    }

    return res.status(201).json({ ok: true, detail: 'Thank you! Your message has been sent.' });
};
