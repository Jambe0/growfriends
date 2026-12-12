-- Public read access for anon catalog browsing (no private tables exposed)

GRANT SELECT ON public.public_profiles TO anon;

DROP POLICY IF EXISTS "items_select_public_available" ON public.items;
CREATE POLICY "items_select_public_available"
  ON public.items FOR SELECT
  TO anon
  USING (is_removed = false AND status = 'AVAILABLE');

DROP POLICY IF EXISTS "item_images_select_public_available" ON public.item_images;
CREATE POLICY "item_images_select_public_available"
  ON public.item_images FOR SELECT
  TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.items i
      WHERE i.id = item_id
        AND i.is_removed = false
        AND i.status = 'AVAILABLE'
    )
  );

DROP POLICY IF EXISTS "needs_select_public_open" ON public.needs;
CREATE POLICY "needs_select_public_open"
  ON public.needs FOR SELECT
  TO anon
  USING (status = 'OPEN');
