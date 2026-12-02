CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('guichet', 'driver', 'parcelDriver', 'passenger')),
  coop TEXT NOT NULL DEFAULT '',
  workplace TEXT NOT NULL DEFAULT '',
  vehicle TEXT NOT NULL DEFAULT '',
  selfie TEXT NOT NULL DEFAULT '',
  id_front TEXT NOT NULL DEFAULT '',
  id_back TEXT NOT NULL DEFAULT '',
  coop_authorization TEXT NOT NULL DEFAULT '',
  driver_license TEXT NOT NULL DEFAULT '',
  vehicle_photo TEXT NOT NULL DEFAULT '',
  salt TEXT NOT NULL,
  hash TEXT NOT NULL,
  approved BOOLEAN NOT NULL DEFAULT FALSE,
  trial_until TIMESTAMPTZ,
  sub_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_accounts_coop_vehicle ON accounts (coop, vehicle);

CREATE TABLE IF NOT EXISTS trips (
  id TEXT PRIMARY KEY,
  coop TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('taxi', 'parcel')),
  from_place TEXT NOT NULL,
  to_place TEXT NOT NULL,
  trip_date TEXT NOT NULL,
  trip_time TEXT NOT NULL DEFAULT '',
  call_time TEXT NOT NULL DEFAULT '',
  vehicle TEXT NOT NULL,
  driver_name TEXT NOT NULL,
  driver_id TEXT NOT NULL REFERENCES accounts(id),
  seats INTEGER NOT NULL DEFAULT 0,
  per_bench INTEGER NOT NULL DEFAULT 0,
  fare BIGINT NOT NULL DEFAULT 0,
  share_pct INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trips_coop_date ON trips (coop, trip_date);

CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  passenger_name TEXT NOT NULL DEFAULT '',
  passenger_phone TEXT NOT NULL,
  seats JSONB NOT NULL DEFAULT '[]'::jsonb,
  seat_count INTEGER NOT NULL DEFAULT 1,
  paid BIGINT NOT NULL DEFAULT 0,
  cin TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  cancelled_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_bookings_trip_status ON bookings (trip_id, status);
CREATE INDEX IF NOT EXISTS idx_bookings_phone_created ON bookings (passenger_phone, created_at);

CREATE TABLE IF NOT EXISTS parcels (
  id TEXT PRIMARY KEY,
  coop TEXT NOT NULL,
  trip_id TEXT NOT NULL REFERENCES trips(id),
  item TEXT NOT NULL,
  weight TEXT NOT NULL DEFAULT '',
  from_name TEXT NOT NULL DEFAULT '',
  sender_phone TEXT NOT NULL,
  to_name TEXT NOT NULL DEFAULT '',
  place TEXT NOT NULL DEFAULT '',
  price BIGINT NOT NULL DEFAULT 0,
  paid BIGINT NOT NULL DEFAULT 0,
  photo TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_parcels_coop_trip ON parcels (coop, trip_id);
CREATE INDEX IF NOT EXISTS idx_parcels_sender_phone ON parcels (sender_phone);

CREATE TABLE IF NOT EXISTS license_requests (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES accounts(id),
  phone TEXT NOT NULL,
  amount BIGINT NOT NULL DEFAULT 0,
  reference TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Miandry fanamarinana',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);