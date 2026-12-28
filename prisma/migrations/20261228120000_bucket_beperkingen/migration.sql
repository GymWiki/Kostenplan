-- De bucket met foto's accepteert alleen afbeeldingen tot 10 MB (de app controleert dit ook zelf op de inhoud).
DO $$
BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    UPDATE storage.buckets
       SET file_size_limit = 10485760,
           allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp','image/gif','image/svg+xml','application/pdf']
     WHERE id = 'product-fotos';
  END IF;
END $$;
