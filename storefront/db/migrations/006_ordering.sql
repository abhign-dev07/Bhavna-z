ALTER TABLE storefront_settings ADD COLUMN IF NOT EXISTS cod_limit_rupees integer CHECK (cod_limit_rupees IS NULL OR cod_limit_rupees >= 0);

CREATE TABLE IF NOT EXISTS cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid REFERENCES customers(id) ON DELETE CASCADE,
  cart_token text,
  product text NOT NULL REFERENCES garments(slug) ON DELETE CASCADE,
  size text NOT NULL,
  colour text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (customer_id IS NOT NULL OR cart_token IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS cart_items_customer_idx ON cart_items(customer_id);
CREATE INDEX IF NOT EXISTS cart_items_token_idx ON cart_items(cart_token);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text UNIQUE NOT NULL,
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'Placed' CHECK (status IN ('Placed','Confirmed','Shipped','Delivered','Cancelled')),
  payment_method text NOT NULL CHECK (payment_method IN ('razorpay','cod')),
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending','paid','failed')),
  subtotal_rupees integer NOT NULL CHECK (subtotal_rupees >= 0),
  discount_rupees integer NOT NULL DEFAULT 0 CHECK (discount_rupees >= 0),
  delivery_rupees integer NOT NULL DEFAULT 0 CHECK (delivery_rupees >= 0),
  total_rupees integer NOT NULL CHECK (total_rupees >= 0),
  customer_name text NOT NULL,
  customer_phone text NOT NULL,
  customer_email text NOT NULL,
  address_line text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  pin_code text NOT NULL,
  razorpay_order_id text UNIQUE,
  razorpay_payment_id text UNIQUE,
  idempotency_key text UNIQUE,
  stock_deducted boolean NOT NULL DEFAULT false,
  source text NOT NULL DEFAULT 'cart' CHECK (source IN ('cart','buy_now')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS orders_customer_idx ON orders(customer_id, created_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product text NOT NULL REFERENCES garments(slug) ON DELETE RESTRICT,
  product_name text NOT NULL,
  size text NOT NULL,
  colour text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price_rupees integer NOT NULL CHECK (unit_price_rupees >= 0),
  line_total_rupees integer NOT NULL CHECK (line_total_rupees >= 0)
);

CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items(order_id);
