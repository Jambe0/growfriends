-- GrowFriends Row Level Security & Atomic Workflow Functions

-- ============================================================================
-- SECURITY HELPER FUNCTIONS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'ADMIN'
      AND is_suspended = false
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND is_suspended = false
  );
$$;

-- Restrict public_profiles view to authenticated users (not anonymous scrapers)
REVOKE ALL ON public.public_profiles FROM anon, public;
GRANT SELECT ON public.public_profiles TO authenticated;

-- ============================================================================
-- ENABLE ROW LEVEL SECURITY ON ALL APPLICATION TABLES
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.needs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.need_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 1. PROFILES POLICIES
-- Private profile fields (email, NIM, WhatsApp) are only readable by owner or admin.
-- Other authenticated students read public campus identity through public.public_profiles.
-- ============================================================================
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id AND is_suspended = false)
  WITH CHECK (auth.uid() = id AND role = 'STUDENT' AND is_suspended = false);

DROP POLICY IF EXISTS "profiles_update_admin" ON public.profiles;
CREATE POLICY "profiles_update_admin"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- 2. CATEGORIES POLICIES
-- ============================================================================
DROP POLICY IF EXISTS "categories_select_all" ON public.categories;
CREATE POLICY "categories_select_all"
  ON public.categories FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "categories_insert_admin" ON public.categories;
CREATE POLICY "categories_insert_admin"
  ON public.categories FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "categories_update_admin" ON public.categories;
CREATE POLICY "categories_update_admin"
  ON public.categories FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "categories_delete_admin" ON public.categories;
CREATE POLICY "categories_delete_admin"
  ON public.categories FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 3. ITEMS POLICIES
-- ============================================================================
DROP POLICY IF EXISTS "items_select_authenticated" ON public.items;
CREATE POLICY "items_select_authenticated"
  ON public.items FOR SELECT
  TO authenticated
  USING (
    is_removed = false
    OR owner_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "items_insert_owner" ON public.items;
CREATE POLICY "items_insert_owner"
  ON public.items FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = owner_id
    AND public.is_active_user()
    AND is_removed = false
  );

DROP POLICY IF EXISTS "items_update_owner" ON public.items;
CREATE POLICY "items_update_owner"
  ON public.items FOR UPDATE
  TO authenticated
  USING (auth.uid() = owner_id AND public.is_active_user())
  WITH CHECK (auth.uid() = owner_id AND public.is_active_user() AND is_removed = false);

DROP POLICY IF EXISTS "items_update_admin" ON public.items;
CREATE POLICY "items_update_admin"
  ON public.items FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "items_delete_owner_or_admin" ON public.items;
CREATE POLICY "items_delete_owner_or_admin"
  ON public.items FOR DELETE
  TO authenticated
  USING ((auth.uid() = owner_id AND public.is_active_user()) OR public.is_admin());

-- ============================================================================
-- 4. ITEM_IMAGES POLICIES
-- ============================================================================
DROP POLICY IF EXISTS "item_images_select_authenticated" ON public.item_images;
CREATE POLICY "item_images_select_authenticated"
  ON public.item_images FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.items i
      WHERE i.id = item_id
        AND (i.is_removed = false OR i.owner_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "item_images_insert_owner" ON public.item_images;
CREATE POLICY "item_images_insert_owner"
  ON public.item_images FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_user()
    AND EXISTS (
      SELECT 1 FROM public.items i
      WHERE i.id = item_id AND i.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "item_images_update_owner" ON public.item_images;
CREATE POLICY "item_images_update_owner"
  ON public.item_images FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.items i
      WHERE i.id = item_id AND (i.owner_id = auth.uid() OR public.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.items i
      WHERE i.id = item_id AND (i.owner_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "item_images_delete_owner_or_admin" ON public.item_images;
CREATE POLICY "item_images_delete_owner_or_admin"
  ON public.item_images FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.items i
      WHERE i.id = item_id AND (i.owner_id = auth.uid() OR public.is_admin())
    )
  );

-- ============================================================================
-- 5. NEEDS POLICIES
-- ============================================================================
DROP POLICY IF EXISTS "needs_select_authenticated" ON public.needs;
CREATE POLICY "needs_select_authenticated"
  ON public.needs FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "needs_insert_owner" ON public.needs;
CREATE POLICY "needs_insert_owner"
  ON public.needs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = owner_id AND public.is_active_user());

DROP POLICY IF EXISTS "needs_update_owner_or_admin" ON public.needs;
CREATE POLICY "needs_update_owner_or_admin"
  ON public.needs FOR UPDATE
  TO authenticated
  USING ((auth.uid() = owner_id AND public.is_active_user()) OR public.is_admin())
  WITH CHECK ((auth.uid() = owner_id AND public.is_active_user()) OR public.is_admin());

DROP POLICY IF EXISTS "needs_delete_owner_or_admin" ON public.needs;
CREATE POLICY "needs_delete_owner_or_admin"
  ON public.needs FOR DELETE
  TO authenticated
  USING ((auth.uid() = owner_id AND public.is_active_user()) OR public.is_admin());

-- ============================================================================
-- 6. ITEM_REQUESTS POLICIES
-- Only requester, owner, or admin can read.
-- Mutations are executed through verified SECURITY DEFINER workflow functions below.
-- ============================================================================
DROP POLICY IF EXISTS "item_requests_select_involved" ON public.item_requests;
CREATE POLICY "item_requests_select_involved"
  ON public.item_requests FOR SELECT
  TO authenticated
  USING (
    requester_id = auth.uid()
    OR owner_id = auth.uid()
    OR public.is_admin()
  );

-- ============================================================================
-- 7. NEED_RESPONSES POLICIES
-- Visible to responder, need owner, and admins so contact notes stay private.
-- ============================================================================
DROP POLICY IF EXISTS "need_responses_select_involved" ON public.need_responses;
CREATE POLICY "need_responses_select_involved"
  ON public.need_responses FOR SELECT
  TO authenticated
  USING (
    responder_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.needs n
      WHERE n.id = need_id AND n.owner_id = auth.uid()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "need_responses_delete_own_or_admin" ON public.need_responses;
CREATE POLICY "need_responses_delete_own_or_admin"
  ON public.need_responses FOR DELETE
  TO authenticated
  USING (responder_id = auth.uid() OR public.is_admin());

-- ============================================================================
-- 8. TRANSACTIONS POLICIES
-- Only involved parties and admins can view; transitions occur via atomic RPCs.
-- ============================================================================
DROP POLICY IF EXISTS "transactions_select_involved" ON public.transactions;
CREATE POLICY "transactions_select_involved"
  ON public.transactions FOR SELECT
  TO authenticated
  USING (
    owner_id = auth.uid()
    OR requester_id = auth.uid()
    OR public.is_admin()
  );

-- ============================================================================
-- 9. NOTIFICATIONS POLICIES
-- Users can ONLY read and update (mark read) their own notifications.
-- ============================================================================
DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
CREATE POLICY "notifications_select_own"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ============================================================================
-- 10. REPORTS POLICIES
-- Authenticated active users can create reports; only reporter/admin can view;
-- only admin can update/review.
-- ============================================================================
DROP POLICY IF EXISTS "reports_insert_authenticated" ON public.reports;
CREATE POLICY "reports_insert_authenticated"
  ON public.reports FOR INSERT
  TO authenticated
  WITH CHECK (
    reporter_id = auth.uid()
    AND public.is_active_user()
    AND status = 'OPEN'
  );

DROP POLICY IF EXISTS "reports_select_own_or_admin" ON public.reports;
CREATE POLICY "reports_select_own_or_admin"
  ON public.reports FOR SELECT
  TO authenticated
  USING (reporter_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "reports_update_admin" ON public.reports;
CREATE POLICY "reports_update_admin"
  ON public.reports FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- ATOMIC WORKFLOW RPCs (Race-condition safe with FOR UPDATE row locks)
-- ============================================================================

-- 1) Submit item request (DONATION / BORROWING / EXCHANGE)
CREATE OR REPLACE FUNCTION public.create_item_request(
  p_item_id uuid,
  p_message text,
  p_borrow_start_date date DEFAULT NULL,
  p_borrow_end_date date DEFAULT NULL,
  p_exchange_item_title text DEFAULT NULL,
  p_exchange_item_description text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_item public.items%ROWTYPE;
  v_requester_name text;
  v_request_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan.';
  END IF;

  IF NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Akun Anda sedang ditangguhkan dan tidak dapat mengajukan permintaan.';
  END IF;

  -- Lock item row to prevent concurrent invalid state transitions
  SELECT * INTO v_item
  FROM public.items
  WHERE id = p_item_id
  FOR UPDATE;

  IF NOT FOUND OR v_item.is_removed THEN
    RAISE EXCEPTION 'Barang tidak ditemukan.';
  END IF;

  IF v_item.owner_id = v_uid THEN
    RAISE EXCEPTION 'Anda tidak dapat mengajukan permintaan untuk barang milik sendiri.';
  END IF;

  IF v_item.status <> 'AVAILABLE' THEN
    RAISE EXCEPTION 'Barang ini sedang tidak tersedia untuk diminta.';
  END IF;

  IF v_item.sharing_method = 'BORROWING' THEN
    IF p_borrow_start_date IS NULL OR p_borrow_end_date IS NULL THEN
      RAISE EXCEPTION 'Tanggal mulai dan tanggal pengembalian wajib diisi untuk peminjaman.';
    END IF;
    IF p_borrow_start_date < current_date THEN
      RAISE EXCEPTION 'Tanggal mulai peminjaman tidak boleh di masa lalu.';
    END IF;
    IF p_borrow_end_date < p_borrow_start_date THEN
      RAISE EXCEPTION 'Tanggal pengembalian harus sama atau setelah tanggal mulai.';
    END IF;
    IF v_item.borrow_max_days IS NOT NULL AND (p_borrow_end_date - p_borrow_start_date) > v_item.borrow_max_days THEN
      RAISE EXCEPTION 'Durasi peminjaman melebihi batas maksimal (% hari).', v_item.borrow_max_days;
    END IF;
  END IF;

  IF v_item.sharing_method = 'EXCHANGE' THEN
    IF char_length(trim(coalesce(p_exchange_item_title, ''))) < 2
       OR char_length(trim(coalesce(p_exchange_item_description, ''))) < 5 THEN
      RAISE EXCEPTION 'Nama dan deskripsi barang yang ditawarkan untuk tukar wajib diisi.';
    END IF;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.item_requests
    WHERE item_id = p_item_id
      AND requester_id = v_uid
      AND status IN ('PENDING', 'APPROVED')
  ) THEN
    RAISE EXCEPTION 'Anda sudah memiliki permintaan aktif untuk barang ini.';
  END IF;

  INSERT INTO public.item_requests (
    item_id,
    requester_id,
    owner_id,
    sharing_method,
    status,
    message,
    borrow_start_date,
    borrow_end_date,
    exchange_item_title,
    exchange_item_description
  )
  VALUES (
    v_item.id,
    v_uid,
    v_item.owner_id,
    v_item.sharing_method,
    'PENDING',
    trim(p_message),
    CASE WHEN v_item.sharing_method = 'BORROWING' THEN p_borrow_start_date ELSE NULL END,
    CASE WHEN v_item.sharing_method = 'BORROWING' THEN p_borrow_end_date ELSE NULL END,
    CASE WHEN v_item.sharing_method = 'EXCHANGE' THEN trim(p_exchange_item_title) ELSE NULL END,
    CASE WHEN v_item.sharing_method = 'EXCHANGE' THEN trim(p_exchange_item_description) ELSE NULL END
  )
  RETURNING id INTO v_request_id;

  SELECT full_name INTO v_requester_name FROM public.profiles WHERE id = v_uid;

  INSERT INTO public.notifications (user_id, type, title, body, link_url)
  VALUES (
    v_item.owner_id,
    'REQUEST_RECEIVED',
    'Permintaan baru untuk barang Anda',
    coalesce(v_requester_name, 'Seorang mahasiswa') || ' mengajukan permintaan untuk "' || v_item.title || '".',
    '/requests/' || v_request_id::text
  );

  RETURN v_request_id;
END;
$$;

-- 2) Approve request (locks item + request, creates transaction, rejects competing pending requests)
CREATE OR REPLACE FUNCTION public.approve_item_request(
  p_request_id uuid,
  p_owner_note text DEFAULT NULL,
  p_handover_note text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_req public.item_requests%ROWTYPE;
  v_item public.items%ROWTYPE;
  v_other record;
  v_tx_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan.';
  END IF;

  SELECT * INTO v_req
  FROM public.item_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Permintaan tidak ditemukan.';
  END IF;

  IF v_req.owner_id <> v_uid THEN
    RAISE EXCEPTION 'Hanya pemilik barang yang dapat menyetujui permintaan.';
  END IF;

  IF v_req.status <> 'PENDING' THEN
    RAISE EXCEPTION 'Hanya permintaan berstatus menunggu yang dapat disetujui.';
  END IF;

  SELECT * INTO v_item
  FROM public.items
  WHERE id = v_req.item_id
  FOR UPDATE;

  IF NOT FOUND OR v_item.is_removed THEN
    RAISE EXCEPTION 'Barang tidak lagi tersedia.';
  END IF;

  IF v_item.status <> 'AVAILABLE' THEN
    RAISE EXCEPTION 'Barang sedang diproses untuk permintaan lain.';
  END IF;

  -- Approve target request
  UPDATE public.item_requests
  SET status = 'APPROVED',
      owner_note = nullif(trim(coalesce(p_owner_note, '')), ''),
      handover_note = nullif(trim(coalesce(p_handover_note, '')), '')
  WHERE id = v_req.id;

  -- Mark item as PENDING while handover/borrowing is in progress
  UPDATE public.items
  SET status = 'PENDING'
  WHERE id = v_item.id;

  -- Create transaction record
  INSERT INTO public.transactions (
    request_id,
    item_id,
    owner_id,
    requester_id,
    sharing_method,
    status,
    handover_location,
    expected_return_date
  )
  VALUES (
    v_req.id,
    v_item.id,
    v_req.owner_id,
    v_req.requester_id,
    v_req.sharing_method,
    'IN_PROGRESS',
    nullif(trim(coalesce(p_handover_note, v_item.location_note, '')), ''),
    v_req.borrow_end_date
  )
  RETURNING id INTO v_tx_id;

  -- Notify approved requester
  INSERT INTO public.notifications (user_id, type, title, body, link_url)
  VALUES (
    v_req.requester_id,
    'REQUEST_APPROVED',
    'Permintaan Anda disetujui',
    'Pemilik menyetujui permintaan untuk "' || v_item.title || '". Silakan koordinasikan serah terima.',
    '/requests/' || v_req.id::text
  );

  -- Auto-reject competing pending requests for the same item
  FOR v_other IN
    SELECT id, requester_id
    FROM public.item_requests
    WHERE item_id = v_item.id
      AND id <> v_req.id
      AND status = 'PENDING'
    FOR UPDATE
  LOOP
    UPDATE public.item_requests
    SET status = 'REJECTED',
        owner_note = 'Barang telah disetujui untuk permintaan mahasiswa lain.'
    WHERE id = v_other.id;

    INSERT INTO public.notifications (user_id, type, title, body, link_url)
    VALUES (
      v_other.requester_id,
      'REQUEST_REJECTED',
      'Permintaan belum dapat dipenuhi',
      'Barang "' || v_item.title || '" telah disetujui untuk permintaan mahasiswa lain.',
      '/requests/' || v_other.id::text
    );
  END LOOP;

  RETURN v_tx_id;
END;
$$;

-- 3) Reject request
CREATE OR REPLACE FUNCTION public.reject_item_request(
  p_request_id uuid,
  p_owner_note text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_req public.item_requests%ROWTYPE;
  v_item_title text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan.';
  END IF;

  SELECT * INTO v_req
  FROM public.item_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Permintaan tidak ditemukan.';
  END IF;

  IF v_req.owner_id <> v_uid THEN
    RAISE EXCEPTION 'Hanya pemilik barang yang dapat menolak permintaan.';
  END IF;

  IF v_req.status <> 'PENDING' THEN
    RAISE EXCEPTION 'Hanya permintaan berstatus menunggu yang dapat ditolak.';
  END IF;

  UPDATE public.item_requests
  SET status = 'REJECTED',
      owner_note = nullif(trim(coalesce(p_owner_note, '')), '')
  WHERE id = v_req.id;

  SELECT title INTO v_item_title FROM public.items WHERE id = v_req.item_id;

  INSERT INTO public.notifications (user_id, type, title, body, link_url)
  VALUES (
    v_req.requester_id,
    'REQUEST_REJECTED',
    'Permintaan ditolak',
    'Permintaan Anda untuk "' || coalesce(v_item_title, 'barang') || '" tidak disetujui pemilik.',
    '/requests/' || v_req.id::text
  );
END;
$$;

-- 4) Cancel request (by requester before handover completes)
CREATE OR REPLACE FUNCTION public.cancel_item_request(p_request_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_req public.item_requests%ROWTYPE;
  v_tx public.transactions%ROWTYPE;
  v_item_title text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan.';
  END IF;

  SELECT * INTO v_req
  FROM public.item_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Permintaan tidak ditemukan.';
  END IF;

  IF v_req.requester_id <> v_uid THEN
    RAISE EXCEPTION 'Hanya pemohon yang dapat membatalkan permintaan ini.';
  END IF;

  IF v_req.status NOT IN ('PENDING', 'APPROVED') THEN
    RAISE EXCEPTION 'Permintaan ini sudah tidak dapat dibatalkan.';
  END IF;

  IF v_req.status = 'APPROVED' THEN
    SELECT * INTO v_tx FROM public.transactions WHERE request_id = v_req.id FOR UPDATE;
    IF FOUND AND (v_tx.handover_confirmed_by_owner AND v_tx.handover_confirmed_by_requester) THEN
      RAISE EXCEPTION 'Serah terima sudah dikonfirmasi kedua pihak sehingga tidak dapat dibatalkan.';
    END IF;

    UPDATE public.transactions
    SET status = 'CANCELLED'
    WHERE request_id = v_req.id;

    UPDATE public.items
    SET status = 'AVAILABLE'
    WHERE id = v_req.item_id AND is_removed = false;
  END IF;

  UPDATE public.item_requests
  SET status = 'CANCELLED'
  WHERE id = v_req.id;

  SELECT title INTO v_item_title FROM public.items WHERE id = v_req.item_id;

  INSERT INTO public.notifications (user_id, type, title, body, link_url)
  VALUES (
    v_req.owner_id,
    'REQUEST_CANCELLED',
    'Permintaan dibatalkan',
    'Pemohon membatalkan permintaan untuk "' || coalesce(v_item_title, 'barang') || '".',
    '/requests/' || v_req.id::text
  );
END;
$$;

-- 5) Confirm handover (Owner & Requester mutual confirmation)
CREATE OR REPLACE FUNCTION public.confirm_handover(
  p_request_id uuid,
  p_handover_location text DEFAULT NULL
)
RETURNS public.transaction_status
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_req public.item_requests%ROWTYPE;
  v_tx public.transactions%ROWTYPE;
  v_item_title text;
  v_owner_ok boolean;
  v_requester_ok boolean;
  v_next_status public.transaction_status;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan.';
  END IF;

  SELECT * INTO v_req FROM public.item_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND OR v_req.status <> 'APPROVED' THEN
    RAISE EXCEPTION 'Permintaan harus berstatus disetujui untuk konfirmasi serah terima.';
  END IF;

  IF v_uid <> v_req.owner_id AND v_uid <> v_req.requester_id THEN
    RAISE EXCEPTION 'Anda tidak terlibat dalam transaksi ini.';
  END IF;

  SELECT * INTO v_tx FROM public.transactions WHERE request_id = v_req.id FOR UPDATE;
  IF NOT FOUND OR v_tx.status <> 'IN_PROGRESS' THEN
    RAISE EXCEPTION 'Transaksi tidak berada pada tahap serah terima.';
  END IF;

  v_owner_ok := v_tx.handover_confirmed_by_owner OR (v_uid = v_req.owner_id);
  v_requester_ok := v_tx.handover_confirmed_by_requester OR (v_uid = v_req.requester_id);

  SELECT title INTO v_item_title FROM public.items WHERE id = v_req.item_id;

  IF v_owner_ok AND v_requester_ok AND v_req.sharing_method IN ('DONATION', 'EXCHANGE') THEN
    v_next_status := 'COMPLETED';

    UPDATE public.transactions
    SET handover_confirmed_by_owner = true,
        handover_confirmed_by_requester = true,
        handover_location = coalesce(nullif(trim(coalesce(p_handover_location, '')), ''), handover_location),
        status = 'COMPLETED',
        completed_at = now()
    WHERE id = v_tx.id;

    UPDATE public.item_requests
    SET status = 'COMPLETED'
    WHERE id = v_req.id;

    UPDATE public.items
    SET status = 'UNAVAILABLE'
    WHERE id = v_req.item_id;

    INSERT INTO public.notifications (user_id, type, title, body, link_url)
    VALUES
      (
        v_req.owner_id,
        'TRANSACTION_COMPLETED',
        'Transaksi selesai',
        'Serah terima "' || coalesce(v_item_title, 'barang') || '" telah dikonfirmasi kedua pihak dan selesai.',
        '/requests/' || v_req.id::text
      ),
      (
        v_req.requester_id,
        'TRANSACTION_COMPLETED',
        'Transaksi selesai',
        'Serah terima "' || coalesce(v_item_title, 'barang') || '" telah dikonfirmasi kedua pihak dan selesai.',
        '/requests/' || v_req.id::text
      );
  ELSE
    v_next_status := 'IN_PROGRESS';

    UPDATE public.transactions
    SET handover_confirmed_by_owner = v_owner_ok,
        handover_confirmed_by_requester = v_requester_ok,
        handover_location = coalesce(nullif(trim(coalesce(p_handover_location, '')), ''), handover_location)
    WHERE id = v_tx.id;

    -- Notify the other party to confirm handover if not yet confirmed
    IF v_uid = v_req.owner_id AND NOT v_requester_ok THEN
      INSERT INTO public.notifications (user_id, type, title, body, link_url)
      VALUES (
        v_req.requester_id,
        'SYSTEM',
        'Pemilik mengonfirmasi serah terima',
        'Pemilik telah mengonfirmasi serah terima untuk "' || coalesce(v_item_title, 'barang') || '". Silakan konfirmasi penerimaan.',
        '/requests/' || v_req.id::text
      );
    ELSIF v_uid = v_req.requester_id AND NOT v_owner_ok THEN
      INSERT INTO public.notifications (user_id, type, title, body, link_url)
      VALUES (
        v_req.owner_id,
        'SYSTEM',
        'Pemohon mengonfirmasi serah terima',
        'Pemohon telah mengonfirmasi penerimaan "' || coalesce(v_item_title, 'barang') || '". Silakan konfirmasi dari sisi pemilik.',
        '/requests/' || v_req.id::text
      );
    END IF;
  END IF;

  RETURN v_next_status;
END;
$$;

-- 6) Borrower confirms item return (BORROWING only)
CREATE OR REPLACE FUNCTION public.confirm_borrow_return_by_borrower(p_request_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_req public.item_requests%ROWTYPE;
  v_tx public.transactions%ROWTYPE;
  v_item_title text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan.';
  END IF;

  SELECT * INTO v_req FROM public.item_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND OR v_req.status <> 'APPROVED' OR v_req.sharing_method <> 'BORROWING' THEN
    RAISE EXCEPTION 'Pengembalian hanya berlaku untuk transaksi peminjaman yang aktif.';
  END IF;

  IF v_req.requester_id <> v_uid THEN
    RAISE EXCEPTION 'Hanya peminjam yang dapat menandai pengembalian barang.';
  END IF;

  SELECT * INTO v_tx FROM public.transactions WHERE request_id = v_req.id FOR UPDATE;
  IF NOT FOUND OR v_tx.status NOT IN ('IN_PROGRESS', 'RETURN_SUBMITTED') THEN
    RAISE EXCEPTION 'Status transaksi tidak memungkinkan konfirmasi pengembalian.';
  END IF;

  UPDATE public.transactions
  SET return_confirmed_by_borrower = true,
      handover_confirmed_by_requester = true,
      status = 'RETURN_SUBMITTED'
  WHERE id = v_tx.id;

  SELECT title INTO v_item_title FROM public.items WHERE id = v_req.item_id;

  INSERT INTO public.notifications (user_id, type, title, body, link_url)
  VALUES (
    v_req.owner_id,
    'ITEM_RETURNED',
    'Barang ditandai telah dikembalikan',
    'Peminjam menandai "' || coalesce(v_item_title, 'barang') || '" sudah dikembalikan. Mohon periksa dan konfirmasi penerimaan kembali.',
    '/requests/' || v_req.id::text
  );
END;
$$;

-- 7) Owner confirms returned item and completes borrowing transaction
CREATE OR REPLACE FUNCTION public.confirm_borrow_return_by_owner(p_request_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_req public.item_requests%ROWTYPE;
  v_tx public.transactions%ROWTYPE;
  v_item_title text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan.';
  END IF;

  SELECT * INTO v_req FROM public.item_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND OR v_req.status <> 'APPROVED' OR v_req.sharing_method <> 'BORROWING' THEN
    RAISE EXCEPTION 'Konfirmasi pengembalian hanya berlaku untuk peminjaman aktif.';
  END IF;

  IF v_req.owner_id <> v_uid THEN
    RAISE EXCEPTION 'Hanya pemilik barang yang dapat mengonfirmasi pengembalian.';
  END IF;

  SELECT * INTO v_tx FROM public.transactions WHERE request_id = v_req.id FOR UPDATE;
  IF NOT FOUND OR v_tx.status NOT IN ('IN_PROGRESS', 'RETURN_SUBMITTED') THEN
    RAISE EXCEPTION 'Transaksi sudah selesai atau dibatalkan.';
  END IF;

  UPDATE public.transactions
  SET return_confirmed_by_owner = true,
      return_confirmed_by_borrower = true,
      handover_confirmed_by_owner = true,
      handover_confirmed_by_requester = true,
      status = 'COMPLETED',
      returned_at = now(),
      completed_at = now()
  WHERE id = v_tx.id;

  UPDATE public.item_requests
  SET status = 'COMPLETED'
  WHERE id = v_req.id;

  -- Restore lent item to AVAILABLE so it can be shared again
  UPDATE public.items
  SET status = 'AVAILABLE'
  WHERE id = v_req.item_id AND is_removed = false;

  SELECT title INTO v_item_title FROM public.items WHERE id = v_req.item_id;

  INSERT INTO public.notifications (user_id, type, title, body, link_url)
  VALUES (
    v_req.requester_id,
    'TRANSACTION_COMPLETED',
    'Pengembalian dikonfirmasi & transaksi selesai',
    'Pemilik telah mengonfirmasi pengembalian "' || coalesce(v_item_title, 'barang') || '". Terima kasih telah menjaga barang temanmu.',
    '/requests/' || v_req.id::text
  );
END;
$$;

-- 8) Respond to a Need post ("Saya Bisa Membantu")
CREATE OR REPLACE FUNCTION public.create_need_response(
  p_need_id uuid,
  p_message text,
  p_offered_item_id uuid DEFAULT NULL,
  p_contact_note text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_need public.needs%ROWTYPE;
  v_responder_name text;
  v_response_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan.';
  END IF;

  IF NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Akun Anda sedang ditangguhkan.';
  END IF;

  SELECT * INTO v_need FROM public.needs WHERE id = p_need_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Postingan kebutuhan tidak ditemukan.';
  END IF;

  IF v_need.owner_id = v_uid THEN
    RAISE EXCEPTION 'Anda tidak dapat merespons kebutuhan milik sendiri.';
  END IF;

  IF v_need.status <> 'OPEN' THEN
    RAISE EXCEPTION 'Kebutuhan ini sudah terpenuhi atau ditutup.';
  END IF;

  IF p_offered_item_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.items
      WHERE id = p_offered_item_id AND owner_id = v_uid AND is_removed = false
    ) THEN
      RAISE EXCEPTION 'Barang yang ditautkan bukan milik Anda.';
    END IF;
  END IF;

  INSERT INTO public.need_responses (
    need_id,
    responder_id,
    offered_item_id,
    message,
    contact_note
  )
  VALUES (
    v_need.id,
    v_uid,
    p_offered_item_id,
    trim(p_message),
    nullif(trim(coalesce(p_contact_note, '')), '')
  )
  RETURNING id INTO v_response_id;

  SELECT full_name INTO v_responder_name FROM public.profiles WHERE id = v_uid;

  INSERT INTO public.notifications (user_id, type, title, body, link_url)
  VALUES (
    v_need.owner_id,
    'NEED_RESPONSE',
    'Ada teman yang bisa membantu kebutuhanmu',
    coalesce(v_responder_name, 'Seorang mahasiswa') || ' merespons kebutuhan "' || v_need.title || '".',
    '/needs?selected=' || v_need.id::text
  );

  RETURN v_response_id;
END;
$$;

-- 9) Consent-gated contact info for APPROVED / COMPLETED requests only
CREATE OR REPLACE FUNCTION public.get_request_counterparty_contact(p_request_id uuid)
RETURNS TABLE (
  counterparty_id uuid,
  full_name text,
  university_email text,
  contact_whatsapp text,
  show_contact_on_approved boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_req public.item_requests%ROWTYPE;
  v_other_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RETURN;
  END IF;

  SELECT * INTO v_req FROM public.item_requests WHERE id = p_request_id;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF v_req.status NOT IN ('APPROVED', 'COMPLETED') THEN
    RETURN;
  END IF;

  IF v_uid = v_req.owner_id THEN
    v_other_id := v_req.requester_id;
  ELSIF v_uid = v_req.requester_id THEN
    v_other_id := v_req.owner_id;
  ELSE
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    p.full_name,
    CASE WHEN p.show_contact_on_approved THEN p.university_email ELSE NULL END,
    CASE WHEN p.show_contact_on_approved THEN p.contact_whatsapp ELSE NULL END,
    p.show_contact_on_approved
  FROM public.profiles p
  WHERE p.id = v_other_id;
END;
$$;

-- 10) Due-soon borrowing reminder check (idempotent per day)
CREATE OR REPLACE FUNCTION public.check_due_borrowings()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_tx record;
  v_count integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RETURN 0;
  END IF;

  FOR v_tx IN
    SELECT t.id, t.request_id, t.expected_return_date, i.title
    FROM public.transactions t
    JOIN public.items i ON i.id = t.item_id
    WHERE t.requester_id = v_uid
      AND t.sharing_method = 'BORROWING'
      AND t.status = 'IN_PROGRESS'
      AND t.expected_return_date IS NOT NULL
      AND t.expected_return_date <= (current_date + 2)
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.user_id = v_uid
        AND n.type = 'BORROW_DUE_SOON'
        AND n.link_url = '/requests/' || v_tx.request_id::text
        AND n.created_at >= date_trunc('day', now())
    ) THEN
      INSERT INTO public.notifications (user_id, type, title, body, link_url)
      VALUES (
        v_uid,
        'BORROW_DUE_SOON',
        'Masa peminjaman mendekati batas waktu',
        'Peminjaman "' || v_tx.title || '" dijadwalkan kembali pada ' || to_char(v_tx.expected_return_date, 'DD Mon YYYY') || '.',
        '/requests/' || v_tx.request_id::text
      );
      v_count := v_count + 1;
    END IF;
  END LOOP;

  RETURN v_count;
END;
$$;

-- 11) Admin-only user moderation RPC (prevents self-demotion or self-suspension)
CREATE OR REPLACE FUNCTION public.admin_update_user_status(
  p_target_user_id uuid,
  p_is_suspended boolean,
  p_suspended_reason text DEFAULT NULL,
  p_role public.user_role DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Akses ditolak. Hanya administrator yang diizinkan.';
  END IF;

  IF p_target_user_id = v_uid THEN
    RAISE EXCEPTION 'Administrator tidak dapat menangguhkan atau mengubah peran akun sendiri.';
  END IF;

  UPDATE public.profiles
  SET is_suspended = p_is_suspended,
      suspended_reason = CASE
        WHEN p_is_suspended THEN nullif(trim(coalesce(p_suspended_reason, '')), '')
        ELSE NULL
      END,
      role = coalesce(p_role, role)
  WHERE id = p_target_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pengguna tidak ditemukan.';
  END IF;
END;
$$;

-- Grant execution of workflow RPCs strictly to authenticated users
REVOKE ALL ON FUNCTION public.create_item_request(uuid, text, date, date, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_item_request(uuid, text, date, date, text, text) TO authenticated;

REVOKE ALL ON FUNCTION public.approve_item_request(uuid, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.approve_item_request(uuid, text, text) TO authenticated;

REVOKE ALL ON FUNCTION public.reject_item_request(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.reject_item_request(uuid, text) TO authenticated;

REVOKE ALL ON FUNCTION public.cancel_item_request(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cancel_item_request(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.confirm_handover(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.confirm_handover(uuid, text) TO authenticated;

REVOKE ALL ON FUNCTION public.confirm_borrow_return_by_borrower(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.confirm_borrow_return_by_borrower(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.confirm_borrow_return_by_owner(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.confirm_borrow_return_by_owner(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.create_need_response(uuid, text, uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_need_response(uuid, text, uuid, text) TO authenticated;

REVOKE ALL ON FUNCTION public.get_request_counterparty_contact(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_request_counterparty_contact(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.check_due_borrowings() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.check_due_borrowings() TO authenticated;

REVOKE ALL ON FUNCTION public.admin_update_user_status(uuid, boolean, text, public.user_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_user_status(uuid, boolean, text, public.user_role) TO authenticated;

-- Optional Realtime publication for live notification updates
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;
