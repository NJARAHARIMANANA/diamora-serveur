const crypto = require('node:crypto');

function hashCode(phone, purpose, code) {
  const secret = process.env.OTP_SECRET || process.env.DIAMORA_ADMIN_TOKEN || 'diamora-otp-dev';
  return crypto.createHmac('sha256', secret).update(`${phone}|${purpose}|${code}`).digest('hex');
}

async function dispatchSms(toPhone, message) {
  const url = process.env.SMS_API_URL || '';
  const apiKey = process.env.SMS_API_KEY || '';
  if (!url) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[SMS ANDRANA -> ${toPhone}] ${message}`);
      return { simulated: true };
    }
    throw Object.assign(new Error('Tsy mbola napetraka ny SMS_API_URL.'), { status: 503 });
  }
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {})
    },
    body: JSON.stringify({ to: toPhone, message })
  });
  if (!res.ok) {
    throw Object.assign(new Error('Tsy lasa ny SMS fanamarinana.'), { status: 502 });
  }
  return { sent: true };
}

async function sendOtp(pool, { phone, purpose }) {
  if (!phone || phone.length < 8) {
    return { status: 400, data: { error: 'Laharana finday tsy mety.' } };
  }
  if (!['register', 'reset_pass', 'change_phone'].includes(purpose)) {
    return { status: 400, data: { error: 'Karazana OTP tsy mety.' } };
  }

  const recent = await pool.query(
    `SELECT COUNT(*)::int AS cnt FROM otp_codes
     WHERE phone = $1 AND created_at >= NOW() - INTERVAL '15 minutes'`,
    [phone]
  );
  if ((recent.rows[0]?.cnt || 0) >= 3) {
    return { status: 429, data: { error: 'Be loatra ny fangatahana kaody SMS. Andraso 15 minitra.' } };
  }

  const code = String(crypto.randomInt(100000, 999999));
  const id = 'OTP-' + crypto.randomBytes(5).toString('hex').toUpperCase();
  const codeHash = hashCode(phone, purpose, code);

  await pool.query(
    `INSERT INTO otp_codes (id, phone, purpose, code_hash, expires_at)
     VALUES ($1, $2, $3, $4, NOW() + INTERVAL '5 minutes')`,
    [id, phone, purpose, codeHash]
  );

  await dispatchSms(phone, `DiaMora: Ny kaody fanamarinana anao dia ${code} (manankery 5 minitra).`);
  return { status: 200, data: { ok: true, expiresInSec: 300 } };
}

async function verifyOtp(clientOrPool, { phone, purpose, code }) {
  const cleanCode = String(code || '').trim();
  if (!/^\d{6}$/.test(cleanCode)) return false;

  const res = await clientOrPool.query(
    `SELECT * FROM otp_codes
     WHERE phone = $1 AND purpose = $2 AND used_at IS NULL AND expires_at > NOW()
     ORDER BY created_at DESC LIMIT 1`,
    [phone, purpose]
  );
  const row = res.rows[0];
  if (!row || row.attempts >= 5) return false;

  const expected = Buffer.from(row.code_hash, 'hex');
  const actual = Buffer.from(hashCode(phone, purpose, cleanCode), 'hex');
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
    await clientOrPool.query('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = $1', [row.id]);
    return false;
  }

  await clientOrPool.query('UPDATE otp_codes SET used_at = NOW() WHERE id = $1', [row.id]);
  return true;
}

function verifyWebhookSignature(rawBody, signatureHeader) {
  const secret = process.env.MOMO_WEBHOOK_SECRET || '';
  if (!secret) return false;
  const given = String(signatureHeader || '').replace(/^sha256=/i, '').trim();
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  if (!given || given.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

async function processMobileMoneyWebhook(pool, { rawBody, signature, payload, normPhoneFn }) {
  if (!verifyWebhookSignature(rawBody, signature)) {
    return { status: 403, data: { error: 'Sonia webhook tsy manankery.' } };
  }

  const txId = String(payload.txId || payload.transaction_id || payload.reference || '').trim();
  const senderPhone = normPhoneFn(payload.senderPhone || payload.msisdn || payload.phone || '');
  const amount = Math.floor(Number(payload.amount) || 0);
  const operator = String(payload.operator || process.env.MOBILE_MONEY_OPERATOR || 'MobileMoney').slice(0, 40);
  const expectedPrice = Math.max(1, Number(process.env.DIAMORA_SUBSCRIPTION_PRICE) || 10000);

  if (!txId || !senderPhone || amount < expectedPrice) {
    return { status: 400, data: { error: 'Angona fandoavam-bola tsy feno na tsy ampy ny sarany.' } };
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const dup = await client.query('SELECT tx_id FROM payment_webhooks WHERE tx_id = $1 FOR UPDATE', [txId]);
    if (dup.rows.length) {
      await client.query('COMMIT');
      return { status: 200, data: { ok: true, duplicate: true } };
    }

    const accRes = await client.query('SELECT id, role, sub_until FROM accounts WHERE phone = $1 FOR UPDATE', [senderPhone]);
    const acc = accRes.rows[0];
    if (!acc) {
      await client.query('ROLLBACK');
      return { status: 404, data: { error: 'Tsy hita ny kaonty mifandray amin’io laharana io.' } };
    }

    const months = Math.max(1, Math.floor(amount / expectedPrice));
    const daysAdded = Math.min(366, months * 30);
    const baseTime = acc.sub_until && Date.parse(acc.sub_until) > Date.now() ? Date.parse(acc.sub_until) : Date.now();
    const newSubUntil = new Date(baseTime + daysAdded * 86400000).toISOString();

    await client.query('UPDATE accounts SET sub_until = $1, updated_at = NOW() WHERE id = $2', [newSubUntil, acc.id]);
    await client.query(
      `INSERT INTO payment_webhooks (tx_id, operator, sender_phone, amount, account_id, days_added, raw_payload)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
      [txId, operator, senderPhone, amount, acc.id, daysAdded, JSON.stringify(payload)]
    );
    await client.query(
      'INSERT INTO audit_logs (id, actor_id, actor_role, action, target) VALUES ($1,$2,$3,$4,$5)',
      ['A-' + crypto.randomBytes(5).toString('hex').toUpperCase(), 'webhook', 'system', 'momo_license_activated', `${acc.id} (+${daysAdded}d / ${txId})`]
    );

    await client.query('COMMIT');
    return { status: 200, data: { ok: true, accountId: acc.id, daysAdded, subUntil: newSubUntil } };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { sendOtp, verifyOtp, processMobileMoneyWebhook };