CREATE TABLE customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT '',
  email text UNIQUE CHECK(email = lower(email)),
  phone text UNIQUE,
  google_sub text UNIQUE,
  password_hash text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (email IS NOT NULL OR phone IS NOT NULL OR google_sub IS NOT NULL)
);
CREATE TABLE customer_addresses (
  customer_id uuid PRIMARY KEY REFERENCES customers ON DELETE CASCADE,
  street text NOT NULL, locality text NOT NULL, region text NOT NULL,
  postal_code text NOT NULL, country text NOT NULL
);
CREATE TABLE customer_sessions (
  token_hash text PRIMARY KEY, customer_id uuid NOT NULL REFERENCES customers ON DELETE CASCADE,
  method text NOT NULL CHECK(method IN ('password','phone','google')), expires_at timestamptz NOT NULL
);
CREATE INDEX customer_sessions_owner ON customer_sessions(customer_id);
CREATE TABLE auth_challenges (
  token_hash text PRIMARY KEY, purpose text NOT NULL, target text NOT NULL,
  customer_id uuid REFERENCES customers ON DELETE CASCADE, payload jsonb NOT NULL,
  proof text NOT NULL, attempts int NOT NULL DEFAULT 0, expires_at timestamptz NOT NULL
);
CREATE INDEX auth_challenges_expiry ON auth_challenges(expires_at);
CREATE TABLE auth_limits (
  bucket text PRIMARY KEY, hits integer NOT NULL, expires_at timestamptz NOT NULL
);