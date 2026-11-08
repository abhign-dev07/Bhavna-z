CREATE TABLE IF NOT EXISTS garments (
  slug text PRIMARY KEY, name text NOT NULL, category text NOT NULL, colour text NOT NULL,
  price_rupees integer NOT NULL CHECK (price_rupees > 0), description text NOT NULL,
  collections text[] NOT NULL, display_order integer NOT NULL, is_sample boolean NOT NULL
);
