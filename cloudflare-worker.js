export default {
  async fetch(request, env) {
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,x-api-key'
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: cors });
    }

    const url = new URL(request.url);

    if (url.pathname === '/health') {
      return json({ ok: Boolean(env.WHATSAPP_TOKEN && env.PHONE_NUMBER_ID), mode: 'business' }, 200, cors);
    }

    if (url.pathname !== '/send' || request.method !== 'POST') {
      return json({ ok: false, error: 'Ruta no encontrada' }, 404, cors);
    }

    if (env.API_KEY && request.headers.get('x-api-key') !== env.API_KEY) {
      return json({ ok: false, error: 'No autorizado' }, 401, cors);
    }

    const body = await request.json().catch(() => null);
    if (!body?.telefono || !body?.mensaje) {
      return json({ ok: false, error: 'Faltan telefono o mensaje' }, 400, cors);
    }

    const phone = normalizePhone(body.telefono);
    if (!phone) {
      return json({ ok: false, error: 'Número inválido. Usa 3154137032 o 573154137032.' }, 400, cors);
    }

    if (!env.WHATSAPP_TOKEN || !env.PHONE_NUMBER_ID) {
      return json({ ok: false, error: 'Faltan secretos WHATSAPP_TOKEN o PHONE_NUMBER_ID' }, 500, cors);
    }

    const response = await fetch(`https://graph.facebook.com/v23.0/${env.PHONE_NUMBER_ID}/messages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${env.WHATSAPP_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: phone,
        type: 'text',
        text: { body: String(body.mensaje).slice(0, 4096) }
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return json({ ok: false, error: data.error?.message || 'Error enviando a WhatsApp', details: data }, 500, cors);
    }

    return json({ ok: true, to: phone, id: data.messages?.[0]?.id || null }, 200, cors);
  }
};

function normalizePhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('57') && digits.length === 12) return digits;
  if (digits.length === 10) return `57${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `57${digits.slice(1)}`;
  return digits;
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...extraHeaders }
  });
}
