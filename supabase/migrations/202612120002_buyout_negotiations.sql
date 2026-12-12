-- Opt-in buyout ("Tawar Beli") for BORROWING and EXCHANGE items (disallowed on DONATION).

DO $$ BEGIN
  CREATE TYPE public.request_type AS ENUM ('STANDARD', 'BUYOUT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'OFFER_COUNTERED';
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE public.items
  ADD COLUMN IF NOT EXISTS allow_buyout boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS buyout_reference_price integer;

ALTER TABLE public.items DROP CONSTRAINT IF EXISTS chk_items_buyout_price_range;
ALTER TABLE public.items
  ADD CONSTRAINT chk_items_buyout_price_range
  CHECK (buyout_reference_price IS NULL OR buyout_reference_price BETWEEN 1000 AND 50000000);

ALTER TABLE public.items DROP CONSTRAINT IF EXISTS chk_items_buyout_not_donation;
ALTER TABLE public.items
  ADD CONSTRAINT chk_items_buyout_not_donation
  CHECK (sharing_method <> 'DONATION' OR allow_buyout = false);

CREATE INDEX IF NOT EXISTS idx_items_allow_buyout
  ON public.items(allow_buyout, status, created_at DESC)
  WHERE is_removed = false AND allow_buyout = true;

ALTER TABLE public.item_requests
  ADD COLUMN IF NOT EXISTS request_type public.request_type NOT NULL DEFAULT 'STANDARD',
  ADD COLUMN IF NOT EXISTS offered_price integer,
  ADD COLUMN IF NOT EXISTS current_offer_price integer,
  ADD COLUMN IF NOT EXISTS last_offer_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS negotiation_round integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS agreed_price integer;

ALTER TABLE public.item_requests DROP CONSTRAINT IF EXISTS chk_item_requests_borrowing_dates;
ALTER TABLE public.item_requests
  ADD CONSTRAINT chk_item_requests_borrowing_dates CHECK (
    request_type = 'BUYOUT'
    OR sharing_method <> 'BORROWING'
    OR (borrow_start_date IS NOT NULL AND borrow_end_date IS NOT NULL AND borrow_end_date >= borrow_start_date)
  );

ALTER TABLE public.item_requests DROP CONSTRAINT IF EXISTS chk_item_requests_exchange_details;
ALTER TABLE public.item_requests
  ADD CONSTRAINT chk_item_requests_exchange_details CHECK (
    request_type = 'BUYOUT'
    OR sharing_method <> 'EXCHANGE'
    OR (
      char_length(trim(coalesce(exchange_item_title, ''))) >= 2
      AND char_length(trim(coalesce(exchange_item_description, ''))) >= 5
    )
  );

ALTER TABLE public.item_requests DROP CONSTRAINT IF EXISTS chk_item_requests_buyout_details;
ALTER TABLE public.item_requests
  ADD CONSTRAINT chk_item_requests_buyout_details CHECK (
    request_type <> 'BUYOUT'
    OR (
      sharing_method IN ('BORROWING', 'EXCHANGE')
      AND offered_price BETWEEN 1000 AND 50000000
      AND current_offer_price BETWEEN 1000 AND 50000000
      AND negotiation_round BETWEEN 1 AND 5
    )
  );

ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS is_buyout boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS agreed_price integer CHECK (agreed_price IS NULL OR agreed_price BETWEEN 1000 AND 50000000);

CREATE TABLE IF NOT EXISTS public.offer_negotiations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES public.item_requests(id) ON DELETE CASCADE,
  actor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  round_number integer NOT NULL CHECK (round_number BETWEEN 1 AND 6),
  action text NOT NULL CHECK (action IN ('INITIAL_OFFER', 'COUNTER_OFFER', 'ACCEPTED', 'REJECTED')),
  proposed_price integer NOT NULL CHECK (proposed_price BETWEEN 1000 AND 50000000),
  note text CHECK (note IS NULL OR char_length(note) <= 500),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_offer_negotiations_request
  ON public.offer_negotiations(request_id, created_at ASC);

ALTER TABLE public.offer_negotiations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "offer_negotiations_select_involved" ON public.offer_negotiations;
CREATE POLICY "offer_negotiations_select_involved"
  ON public.offer_negotiations FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.item_requests r
      WHERE r.id = request_id
        AND (r.requester_id = auth.uid() OR r.owner_id = auth.uid() OR public.is_admin())
    )
  );

CREATE OR REPLACE FUNCTION public.format_idr(p_amount integer)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT 'Rp' || replace(trim(to_char(p_amount, '999,999,999')), ',', '.');
$$;

CREATE OR REPLACE FUNCTION public.create_buyout_request(
  p_item_id uuid,
  p_offered_price integer,
  p_message text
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
    RAISE EXCEPTION 'Akun Anda sedang ditangguhkan dan tidak dapat mengajukan penawaran.';
  END IF;

  IF p_offered_price IS NULL OR p_offered_price < 1000 OR p_offered_price > 50000000 THEN
    RAISE EXCEPTION 'Nominal penawaran harus antara Rp1.000 hingga Rp50.000.000.';
  END IF;

  SELECT * INTO v_item
  FROM public.items
  WHERE id = p_item_id
  FOR UPDATE;

  IF NOT FOUND OR v_item.is_removed THEN
    RAISE EXCEPTION 'Barang tidak ditemukan.';
  END IF;

  IF v_item.owner_id = v_uid THEN
    RAISE EXCEPTION 'Anda tidak dapat menawar barang milik sendiri.';
  END IF;

  IF v_item.status <> 'AVAILABLE' THEN
    RAISE EXCEPTION 'Barang ini sedang tidak tersedia.';
  END IF;

  IF v_item.sharing_method = 'DONATION' OR NOT v_item.allow_buyout THEN
    RAISE EXCEPTION 'Pemilik tidak membuka opsi tawar beli untuk barang ini.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.item_requests
    WHERE item_id = p_item_id
      AND requester_id = v_uid
      AND status IN ('PENDING', 'APPROVED')
  ) THEN
    RAISE EXCEPTION 'Anda sudah memiliki permintaan atau penawaran aktif untuk barang ini.';
  END IF;

  INSERT INTO public.item_requests (
    item_id,
    requester_id,
    owner_id,
    sharing_method,
    request_type,
    status,
    message,
    offered_price,
    current_offer_price,
    last_offer_by,
    negotiation_round
  )
  VALUES (
    v_item.id,
    v_uid,
    v_item.owner_id,
    v_item.sharing_method,
    'BUYOUT',
    'PENDING',
    trim(p_message),
    p_offered_price,
    p_offered_price,
    v_uid,
    1
  )
  RETURNING id INTO v_request_id;

  INSERT INTO public.offer_negotiations (
    request_id,
    actor_id,
    round_number,
    action,
    proposed_price,
    note
  )
  VALUES (
    v_request_id,
    v_uid,
    1,
    'INITIAL_OFFER',
    p_offered_price,
    nullif(trim(p_message), '')
  );

  SELECT full_name INTO v_requester_name FROM public.profiles WHERE id = v_uid;

  INSERT INTO public.notifications (user_id, type, title, body, link_url)
  VALUES (
    v_item.owner_id,
    'REQUEST_RECEIVED',
    'Penawaran tawar beli baru',
    coalesce(v_requester_name, 'Mahasiswa') || ' mengajukan tawar beli ' || public.format_idr(p_offered_price) || ' untuk "' || v_item.title || '".',
    '/requests/' || v_request_id::text
  );

  RETURN v_request_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.counter_buyout_offer(
  p_request_id uuid,
  p_new_price integer,
  p_note text DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_req public.item_requests%ROWTYPE;
  v_item public.items%ROWTYPE;
  v_actor_name text;
  v_target_user uuid;
  v_next_round integer;
  v_direction text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan.';
  END IF;

  IF NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Akun Anda sedang ditangguhkan.';
  END IF;

  IF p_new_price IS NULL OR p_new_price < 1000 OR p_new_price > 50000000 THEN
    RAISE EXCEPTION 'Nominal penawaran harus antara Rp1.000 hingga Rp50.000.000.';
  END IF;

  SELECT * INTO v_req
  FROM public.item_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Penawaran tidak ditemukan.';
  END IF;

  IF v_req.request_type <> 'BUYOUT' OR v_req.status <> 'PENDING' THEN
    RAISE EXCEPTION 'Negosiasi harga hanya berlaku untuk penawaran tawar beli yang masih menunggu.';
  END IF;

  IF v_uid <> v_req.owner_id AND v_uid <> v_req.requester_id THEN
    RAISE EXCEPTION 'Anda tidak terlibat dalam penawaran ini.';
  END IF;

  IF v_req.last_offer_by = v_uid THEN
    RAISE EXCEPTION 'Tunggu respons dari pihak lainnya sebelum mengajukan harga baru.';
  END IF;

  IF v_req.negotiation_round >= 5 THEN
    RAISE EXCEPTION 'Batas 5 putaran negosiasi telah tercapai. Silakan terima harga terakhir atau batalkan/tolak.';
  END IF;

  IF p_new_price = v_req.current_offer_price THEN
    RAISE EXCEPTION 'Ajukan nominal yang berbeda dari harga saat ini, atau langsung terima harga tersebut.';
  END IF;

  SELECT * INTO v_item FROM public.items WHERE id = v_req.item_id FOR UPDATE;
  IF NOT FOUND OR v_item.is_removed OR v_item.status <> 'AVAILABLE' THEN
    RAISE EXCEPTION 'Barang sudah tidak tersedia untuk negosiasi.';
  END IF;

  v_next_round := v_req.negotiation_round + 1;
  v_target_user := CASE WHEN v_uid = v_req.owner_id THEN v_req.requester_id ELSE v_req.owner_id END;
  v_direction := CASE WHEN p_new_price > v_req.current_offer_price THEN 'menaikkan' ELSE 'menurunkan' END;

  UPDATE public.item_requests
  SET current_offer_price = p_new_price,
      last_offer_by = v_uid,
      negotiation_round = v_next_round,
      owner_note = CASE WHEN v_uid = v_req.owner_id THEN nullif(trim(coalesce(p_note, '')), '') ELSE owner_note END
  WHERE id = v_req.id;

  INSERT INTO public.offer_negotiations (
    request_id,
    actor_id,
    round_number,
    action,
    proposed_price,
    note
  )
  VALUES (
    v_req.id,
    v_uid,
    v_next_round,
    'COUNTER_OFFER',
    p_new_price,
    nullif(trim(coalesce(p_note, '')), '')
  );

  SELECT full_name INTO v_actor_name FROM public.profiles WHERE id = v_uid;

  INSERT INTO public.notifications (user_id, type, title, body, link_url)
  VALUES (
    v_target_user,
    'OFFER_COUNTERED',
    'Harga balasan pada negosiasi barang',
    coalesce(v_actor_name, 'Mahasiswa') || ' ' || v_direction || ' penawaran menjadi ' || public.format_idr(p_new_price) || ' untuk "' || v_item.title || '".',
    '/requests/' || v_req.id::text
  );

  RETURN v_next_round;
END;
$$;

CREATE OR REPLACE FUNCTION public.accept_buyout_offer(
  p_request_id uuid,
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
  v_target_user uuid;
  v_actor_name text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan.';
  END IF;

  IF NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Akun Anda sedang ditangguhkan.';
  END IF;

  SELECT * INTO v_req
  FROM public.item_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Penawaran tidak ditemukan.';
  END IF;

  IF v_req.request_type <> 'BUYOUT' OR v_req.status <> 'PENDING' THEN
    RAISE EXCEPTION 'Penawaran ini sudah tidak berada dalam tahap negosiasi.';
  END IF;

  IF v_uid <> v_req.owner_id AND v_uid <> v_req.requester_id THEN
    RAISE EXCEPTION 'Anda tidak terlibat dalam penawaran ini.';
  END IF;

  IF v_req.last_offer_by = v_uid THEN
    RAISE EXCEPTION 'Anda hanya dapat menerima harga yang diajukan oleh pihak lainnya.';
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

  UPDATE public.item_requests
  SET status = 'APPROVED',
      agreed_price = v_req.current_offer_price,
      handover_note = coalesce(nullif(trim(coalesce(p_handover_note, '')), ''), handover_note)
  WHERE id = v_req.id;

  UPDATE public.items
  SET status = 'PENDING'
  WHERE id = v_item.id;

  INSERT INTO public.transactions (
    request_id,
    item_id,
    owner_id,
    requester_id,
    sharing_method,
    is_buyout,
    agreed_price,
    status,
    handover_location
  )
  VALUES (
    v_req.id,
    v_item.id,
    v_req.owner_id,
    v_req.requester_id,
    v_req.sharing_method,
    true,
    v_req.current_offer_price,
    'IN_PROGRESS',
    nullif(trim(coalesce(p_handover_note, v_item.location_note, '')), '')
  )
  RETURNING id INTO v_tx_id;

  INSERT INTO public.offer_negotiations (
    request_id,
    actor_id,
    round_number,
    action,
    proposed_price,
    note
  )
  VALUES (
    v_req.id,
    v_uid,
    least(v_req.negotiation_round + 1, 6),
    'ACCEPTED',
    v_req.current_offer_price,
    nullif(trim(coalesce(p_handover_note, '')), '')
  );

  SELECT full_name INTO v_actor_name FROM public.profiles WHERE id = v_uid;
  v_target_user := CASE WHEN v_uid = v_req.owner_id THEN v_req.requester_id ELSE v_req.owner_id END;

  INSERT INTO public.notifications (user_id, type, title, body, link_url)
  VALUES (
    v_target_user,
    'REQUEST_APPROVED',
    'Harga tawar beli disepakati',
    coalesce(v_actor_name, 'Mahasiswa') || ' menyepakati harga ' || public.format_idr(v_req.current_offer_price) || ' untuk "' || v_item.title || '". Silakan koordinasikan serah terima.',
    '/requests/' || v_req.id::text
  );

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
        owner_note = 'Barang telah disepakati untuk permintaan mahasiswa lain.'
    WHERE id = v_other.id;

    INSERT INTO public.notifications (user_id, type, title, body, link_url)
    VALUES (
      v_other.requester_id,
      'REQUEST_REJECTED',
      'Permintaan belum dapat dipenuhi',
      'Barang "' || v_item.title || '" telah disepakati dengan mahasiswa lain.',
      '/requests/' || v_other.id::text
    );
  END LOOP;

  RETURN v_tx_id;
END;
$$;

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

  IF v_req.request_type = 'BUYOUT' AND v_req.current_offer_price IS NOT NULL THEN
    INSERT INTO public.offer_negotiations (
      request_id,
      actor_id,
      round_number,
      action,
      proposed_price,
      note
    )
    VALUES (
      v_req.id,
      v_uid,
      least(v_req.negotiation_round + 1, 6),
      'REJECTED',
      v_req.current_offer_price,
      nullif(trim(coalesce(p_owner_note, '')), '')
    );
  END IF;

  SELECT title INTO v_item_title FROM public.items WHERE id = v_req.item_id;

  INSERT INTO public.notifications (user_id, type, title, body, link_url)
  VALUES (
    v_req.requester_id,
    'REQUEST_REJECTED',
    CASE WHEN v_req.request_type = 'BUYOUT' THEN 'Penawaran tawar beli ditolak' ELSE 'Permintaan ditolak' END,
    'Pengajuan Anda untuk "' || coalesce(v_item_title, 'barang') || '" tidak disetujui pemilik.',
    '/requests/' || v_req.id::text
  );
END;
$$;

-- Buyout handovers complete permanently even if the item method was BORROWING.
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
  v_completes_on_handover boolean;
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
  v_completes_on_handover :=
    v_req.request_type = 'BUYOUT' OR v_req.sharing_method IN ('DONATION', 'EXCHANGE');

  SELECT title INTO v_item_title FROM public.items WHERE id = v_req.item_id;

  IF v_owner_ok AND v_requester_ok AND v_completes_on_handover THEN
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

REVOKE ALL ON FUNCTION public.create_buyout_request(uuid, integer, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_buyout_request(uuid, integer, text) TO authenticated;

REVOKE ALL ON FUNCTION public.counter_buyout_offer(uuid, integer, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.counter_buyout_offer(uuid, integer, text) TO authenticated;

REVOKE ALL ON FUNCTION public.accept_buyout_offer(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.accept_buyout_offer(uuid, text) TO authenticated;
