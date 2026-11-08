ALTER TABLE categories ADD enabled boolean NOT NULL DEFAULT true;
ALTER TABLE garments ADD gallery_captions jsonb NOT NULL DEFAULT '{}';
CREATE VIEW public_catalogue AS
SELECT g.*, c.enabled AS category_enabled,
       EXISTS (SELECT FROM variants v WHERE v.product=g.slug AND v.stock>0) AS in_stock
FROM garments g JOIN categories c ON c.name=g.category
WHERE g.published;
