const fs = require('node:fs');
const path = require('node:path');
const { Pool } = require('pg');

const storePath = path.resolve(__dirname, '..', 'data', 'store.json');

async function migrate() {
  if (!process.env.DATABASE_URL) {
    throw new Error('Apetraho aloha ny DATABASE_URL (ohatra: postgres://user:pass@localhost:5432/diamora).');
  }
  if (!fs.existsSync(storePath)) {
    throw new Error('Tsy hita ny ' + storePath);
  }

  const raw = JSON.parse(fs.readFileSync(storePath, 'utf8'));
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    for (const a of raw.accounts || []) {
      await client.query(
        `INSERT INTO accounts (
          id, name, phone, role, coop, workplace, vehicle,
          selfie, id_front, id_back, coop_authorization, driver_license, vehicle_photo,
          salt, hash, approved, trial_until, sub_until, created_at, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
        ON CONFLICT (id) DO NOTHING`,
        [
          a.id, a.name || '', a.phone || '', a.role || 'passenger',
          a.coop || '', a.workplace || '', a.vehicle || '',
          a.selfie || '', a.idFront || '', a.idBack || '',
          a.coopAuthorization || '', a.driverLicense || '', a.vehiclePhoto || '',
          a.salt || '', a.hash || '', Boolean(a.approved),
          a.trialUntil || null, a.subUntil || null,
          a.createdAt || new Date().toISOString(), a.updatedAt || null
        ]
      );
    }

    for (const t of raw.trips || []) {
      await client.query(
        `INSERT INTO trips (
          id, coop, kind, from_place, to_place, trip_date, trip_time, call_time,
          vehicle, driver_name, driver_id, seats, per_bench, fare, share_pct, created_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
        ON CONFLICT (id) DO NOTHING`,
        [
          t.id, t.coop || '', t.kind === 'parcel' ? 'parcel' : 'taxi',
          t.from || '', t.to || '', t.date || '', t.time || '', t.call || '',
          t.vehicle || '', t.driver || '', t.driverId || null,
          Number(t.seats) || 0, Number(t.perBench) || 0,
          Number(t.fare) || 0, Number(t.share) || 0,
          t.createdAt || new Date().toISOString()
        ]
      );

      for (const b of t.bookings || []) {
        const seatsArr = Array.isArray(b.seat) ? b.seat.map(Number) : [];
        await client.query(
          `INSERT INTO bookings (
            id, trip_id, passenger_name, passenger_phone, seats, seat_count,
            paid, cin, address, status, created_at, cancelled_at
          ) VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9,$10,$11,$12)
          ON CONFLICT (id) DO NOTHING`,
          [
            b.id || ('R-' + Math.random().toString(36).slice(2, 10)),
            t.id, b.name || '', b.phone || '',
            JSON.stringify(seatsArr), Number(b.count) || seatsArr.length || 1,
            Number(b.paid) || 0, b.cin || '', b.address || '',
            b.status === 'cancelled' ? 'cancelled' : 'confirmed',
            b.createdAt || new Date().toISOString(), b.cancelledAt || null
          ]
        );
      }
    }

    for (const p of raw.parcels || []) {
      await client.query(
        `INSERT INTO parcels (
          id, coop, trip_id, item, weight, from_name, sender_phone, to_name,
          place, price, paid, photo, status, updated_at, updated_by
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
        ON CONFLICT (id) DO NOTHING`,
        [
          p.id, p.coop || '', p.trip || null, p.item || '', p.weight || '',
          p.from || '', p.senderPhone || p.phone || '', p.to || '',
          p.place || '', Number(p.price) || 0, Number(p.paid) || 0,
          p.photo || '', p.status || 'Voaray tao amin’ny guichet',
          p.updated || new Date().toISOString(), p.updatedBy || ''
        ]
      );
    }

    for (const r of raw.licenseRequests || []) {
      await client.query(
        `INSERT INTO license_requests (
          id, account_id, phone, amount, reference, status, created_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7)
        ON CONFLICT (id) DO NOTHING`,
        [
          r.id, r.account || null, r.phone || '',
          Number(r.amount) || 0, r.reference || '',
          r.status || 'Miandry fanamarinana',
          r.createdAt || new Date().toISOString()
        ]
      );
    }

    for (const log of raw.audit || []) {
      await client.query(
        `INSERT INTO audit_logs (
          id, actor_id, actor_role, action, target, created_at
        ) VALUES ($1,$2,$3,$4,$5,$6)
        ON CONFLICT (id) DO NOTHING`,
        [
          log.id, log.actor || 'system', log.role || 'system',
          log.action || '', log.target || '',
          log.at || new Date().toISOString()
        ]
      );
    }

    await client.query('COMMIT');
    console.log('Vita soa aman-tsara ny fifindran’ny angona avy amin’ny store.json mankany PostgreSQL.');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((err) => {
  console.error('Tsy tontosa ny fifindrana:', err.message);
  process.exit(1);
});