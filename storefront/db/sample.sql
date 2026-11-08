INSERT INTO garments VALUES
('gul','Gul Anarkali','Anarkali','Deep maroon',5400,'A sweeping maroon silhouette scattered with gold floral embroidery, with a matching sheer dupatta.',ARRAY['New Arrivals','Festive Wear'],1,true),
('noor','Noor Zari Saree','Saree','Ivory',6200,'An ivory drape with delicate gold motifs and a broad woven border.',ARRAY['New Arrivals','Bestsellers','Festive Wear'],2,true),
('tara','Tara Floral Kurta','Kurta','Sage',2800,'A softly structured sage kurta with pale floral detailing along the neckline and sleeves.',ARRAY['New Arrivals','Trending'],3,true)
ON CONFLICT (slug) DO NOTHING;
