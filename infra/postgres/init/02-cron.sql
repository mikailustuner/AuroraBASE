-- pg_cron extension'ı yüklü değilse hata vermemesi için
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule('nightly-vacuum', '0 2 * * *', 'VACUUM (ANALYZE) public.profiles;');
  ELSE
    RAISE NOTICE 'pg_cron extension not available, skipping cron job setup...';
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Error setting up cron job: %, skipping...', SQLERRM;
END $$;
