-- Pastikan Jus Mix tersedia pada database yang sudah pernah dibuat sebelumnya.
INSERT INTO products (id, name, description, price, image_url, tags, badge, accent_color, is_best, is_available, sort_order)
VALUES ('mix', 'Jus Mix', 'Racikan beberapa buah, penuh variasi.', 15000, '/assets/mix.webp', ARRAY['Manis', 'Segar', 'Creamy'], NULL, '#6ab0d8', false, true, 8)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price = EXCLUDED.price,
  image_url = EXCLUDED.image_url,
  tags = EXCLUDED.tags,
  accent_color = EXCLUDED.accent_color,
  is_available = true,
  sort_order = EXCLUDED.sort_order,
  updated_at = now();
