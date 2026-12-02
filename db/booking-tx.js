async function createBookingTx(pool, { tripId, actor, bookingInput, count45Fn, licensedFn }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Hidiana ny andalana trip mba tsy hisy fampidirana seza miaraka
    const tripRes = await client.query(
      'SELECT * FROM trips WHERE id = $1 FOR UPDATE',
      [tripId]
    );
    const t = tripRes.rows[0];
    if (!t) {
      await client.query('ROLLBACK');
      return { status: 404, error: 'Tsy hita ny dia.' };
    }
    if (!licensedFn(actor)) {
      await client.query('ROLLBACK');
      return { status: 402, error: 'Lany ny licence.' };
    }
    if (actor.role !== 'guichet' || t.coop !== actor.coop) {
      await client.query('ROLLBACK');
      return { status: 403, error: 'Tsy mahazo manova ity dia ity.' };
    }

    const seats = (bookingInput.seat || []).map(Number);
    const existingRes = await client.query(
      "SELECT seats FROM bookings WHERE trip_id = $1 AND status = 'confirmed'",
      [tripId]
    );
    const occupied = existingRes.rows.flatMap((r) => Array.isArray(r.seats) ? r.seats : []);

    if (
      !bookingInput.phone ||
      !seats.length ||
      new Set(seats).size !== seats.length ||
      seats.some((n) => !Number.isInteger(n) || n < 1 || n > t.seats || occupied.includes(n))
    ) {
      await client.query('ROLLBACK');
      return { status: 409, error: 'Seza na laharana tsy mety, na efa voafandrika.' };
    }

    const count45 = await count45Fn(client, bookingInput.phone);
    const accRes = await client.query(
      "SELECT sub_until FROM accounts WHERE phone = $1 AND role = 'passenger' LIMIT 1",
      [bookingInput.phone]
    );
    const subUntil = accRes.rows[0]?.sub_until ? Date.parse(accRes.rows[0].sub_until) : 0;
    if (count45 >= 6 && subUntil <= Date.now()) {
      await client.query('ROLLBACK');
      return { status: 402, error: 'Efa mihoatra ny 6 réservation tao anatin’ny 45 andro. Mila abonnement.' };
    }

    const booking = {
      id: 'R-' + Date.now() + '-' + Math.floor(Math.random() * 900 + 100),
      trip_id: tripId,
      passenger_name: String(bookingInput.name || '').slice(0, 100),
      passenger_phone: bookingInput.phone,
      seats,
      seat_count: seats.length,
      paid: Math.max(0, Number(bookingInput.paid) || 0),
      cin: String(bookingInput.cin || '').slice(0, 30),
      address: String(bookingInput.address || '').slice(0, 150),
      status: 'confirmed',
      created_at: new Date().toISOString()
    };

    await client.query(
      `INSERT INTO bookings
        (id, trip_id, passenger_name, passenger_phone, seats, seat_count, paid, cin, address, status, created_at)
       VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9,$10,$11)`,
      [
        booking.id, booking.trip_id, booking.passenger_name, booking.passenger_phone,
        JSON.stringify(booking.seats), booking.seat_count, booking.paid,
        booking.cin, booking.address, booking.status, booking.created_at
      ]
    );

    await client.query(
      'INSERT INTO audit_logs (id, actor_id, actor_role, action, target) VALUES ($1,$2,$3,$4,$5)',
      ['A-' + Date.now(), actor.id, actor.role, 'booking_confirmed', booking.id]
    );

    await client.query('COMMIT');
    return { status: 201, booking };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { createBookingTx };