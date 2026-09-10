-- ─────────────────────────────────────────────────────────────────────────────
-- Guest Source
-- Records how a guest reached the property: an agent, a social platform, a
-- booking site, a referral, or anything else. Stored as plain text, not an
-- enum, so new channels are a config change in lib/guest-sources.ts rather
-- than a migration.
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE public.guests
  ADD COLUMN IF NOT EXISTS source_channel TEXT;

ALTER TABLE public.guests
  ADD COLUMN IF NOT EXISTS source_detail TEXT;

-- Required for new writes; legacy rows predate the field, so NOT VALID leaves
-- them alone.
ALTER TABLE public.guests
  DROP CONSTRAINT IF EXISTS guests_source_channel_required;

ALTER TABLE public.guests
  ADD CONSTRAINT guests_source_channel_required
  CHECK (nullif(trim(source_channel), '') IS NOT NULL) NOT VALID;

CREATE INDEX IF NOT EXISTS idx_guests_source_channel
  ON public.guests (business_unit_id, source_channel)
  WHERE source_channel IS NOT NULL;

-- ── Public submission RPC ────────────────────────────────────────────────────
-- Recreated to carry the source through from the public walk-in form.

DROP FUNCTION IF EXISTS public.submit_public_guest(
  TEXT, TEXT, TEXT, TEXT, TEXT, DATE, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB,
  BOOLEAN, TEXT[], TEXT
);

CREATE OR REPLACE FUNCTION public.submit_public_guest(
  p_slug TEXT,
  p_first_name TEXT,
  p_last_name TEXT,
  p_phone_number TEXT,
  p_email TEXT DEFAULT NULL,
  p_birthday DATE DEFAULT NULL,
  p_gender TEXT DEFAULT NULL,
  p_nationality TEXT DEFAULT NULL,
  p_identification_type TEXT DEFAULT NULL,
  p_identification_number TEXT DEFAULT NULL,
  p_identification_image_path TEXT DEFAULT NULL,
  p_emergency_contact TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'::jsonb,
  p_is_spa_service BOOLEAN DEFAULT FALSE,
  p_spa_health_conditions TEXT[] DEFAULT '{}',
  p_spa_health_notes TEXT DEFAULT NULL,
  p_source_channel TEXT DEFAULT NULL,
  p_source_detail TEXT DEFAULT NULL
)
RETURNS public.guests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_business_unit public.business_units%ROWTYPE;
  v_guest public.guests%ROWTYPE;
  v_is_spa_service BOOLEAN;
  v_spa_health_conditions TEXT[] := coalesce(p_spa_health_conditions, '{}');
  v_spa_health_notes TEXT := nullif(trim(coalesce(p_spa_health_notes, '')), '');
  v_source_channel TEXT := nullif(trim(coalesce(p_source_channel, '')), '');
  v_source_detail TEXT := nullif(trim(coalesce(p_source_detail, '')), '');
BEGIN
  SELECT * INTO v_business_unit
  FROM public.business_units bu
  WHERE bu.public_guest_form_slug = lower(trim(p_slug))
    AND bu.is_archived = false
  LIMIT 1;

  IF v_business_unit.id IS NULL THEN
    RAISE EXCEPTION 'Guest form is not available for this business unit';
  END IF;

  IF v_source_channel IS NULL THEN
    RAISE EXCEPTION 'Guest source is required';
  END IF;

  v_is_spa_service := coalesce(v_business_unit.guest_form_spa_default, FALSE)
    OR coalesce(p_is_spa_service, FALSE);

  IF NOT v_is_spa_service THEN
    v_spa_health_conditions := '{}';
    v_spa_health_notes := NULL;
  ELSIF coalesce(array_length(v_spa_health_conditions, 1), 0) = 0
    AND v_spa_health_notes IS NULL THEN
    RAISE EXCEPTION 'Spa guests must declare their medical conditions and allergies';
  END IF;

  INSERT INTO public.guests (
    business_unit_id,
    user_id,
    first_name,
    last_name,
    phone_number,
    email,
    birthday,
    gender,
    nationality,
    identification_type,
    identification_number,
    identification_image_path,
    emergency_contact,
    notes,
    metadata,
    is_spa_service,
    spa_health_conditions,
    spa_health_notes,
    source_channel,
    source_detail
  ) VALUES (
    v_business_unit.id,
    v_business_unit.user_id,
    trim(p_first_name),
    trim(p_last_name),
    trim(p_phone_number),
    nullif(trim(p_email), ''),
    p_birthday,
    p_gender,
    trim(p_nationality),
    p_identification_type,
    nullif(trim(p_identification_number), ''),
    nullif(trim(p_identification_image_path), ''),
    trim(p_emergency_contact),
    nullif(trim(p_notes), ''),
    coalesce(p_metadata, '{}'::jsonb),
    v_is_spa_service,
    v_spa_health_conditions,
    v_spa_health_notes,
    v_source_channel,
    v_source_detail
  )
  RETURNING * INTO v_guest;

  RETURN v_guest;
END;
$$;
