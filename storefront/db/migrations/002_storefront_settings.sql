CREATE TABLE storefront_settings (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  whatsapp_number text CHECK (whatsapp_number ~ '^[1-9][0-9]{6,14}$'),
  instagram_handle text CHECK (instagram_handle ~ '^[A-Za-z0-9._]{1,30}$'),
  welcome_discount_percent integer CHECK (welcome_discount_percent BETWEEN 1 AND 100)
);
INSERT INTO storefront_settings (welcome_discount_percent) VALUES (10);
