ALTER TABLE public.posts ADD COLUMN is_example boolean NOT NULL DEFAULT false;
ALTER TABLE public.offers ADD COLUMN is_example boolean NOT NULL DEFAULT false;
ALTER TABLE public.expert_tips ADD COLUMN is_example boolean NOT NULL DEFAULT false;
UPDATE public.posts SET is_example = true WHERE business_id IN (SELECT id FROM public.businesses WHERE owner_id IS NULL);
UPDATE public.offers SET is_example = true WHERE business_id IS NULL OR business_id IN (SELECT id FROM public.businesses WHERE owner_id IS NULL);
UPDATE public.expert_tips SET is_example = true WHERE expert_id IN (SELECT id FROM public.experts WHERE user_id IS NULL);

ALTER POLICY "Public read published" ON public.posts USING (published AND NOT is_example AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = posts.business_id AND b.verified AND b.status = 'approved'::public.organization_status));
ALTER POLICY "Public read published" ON public.offers USING (published AND NOT is_example AND (business_id IS NULL OR EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = offers.business_id AND b.verified AND b.status = 'approved'::public.organization_status)));
ALTER POLICY "Public read published" ON public.expert_tips USING (published AND NOT is_example);

ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS valid_until date, ADD COLUMN IF NOT EXISTS link_url text, ADD COLUMN IF NOT EXISTS media_type text NOT NULL DEFAULT 'image', ADD COLUMN IF NOT EXISTS bank_card_id uuid REFERENCES public.bank_cards(id) ON DELETE SET NULL;
ALTER TABLE public.offers ADD COLUMN IF NOT EXISTS media_type text NOT NULL DEFAULT 'image', ADD COLUMN IF NOT EXISTS original_price_bdt numeric, ADD COLUMN IF NOT EXISTS offer_price_bdt numeric, ADD COLUMN IF NOT EXISTS discount_percent numeric, ADD COLUMN IF NOT EXISTS max_discount_bdt numeric, ADD COLUMN IF NOT EXISTS min_spend_bdt numeric, ADD COLUMN IF NOT EXISTS valid_from date, ADD COLUMN IF NOT EXISTS address text, ADD COLUMN IF NOT EXISTS booking_url text, ADD COLUMN IF NOT EXISTS nights integer, ADD COLUMN IF NOT EXISTS guests integer;

-- Legacy organisation media helpers
CREATE OR REPLACE FUNCTION public.can_upload_legacy_organization_media(_bucket text, _name text)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE organization_id uuid;
BEGIN
  IF auth.uid() IS NULL OR _bucket NOT IN ('sic-organization-logos','sic-offer-images','sic-post-images','sic-bank-card-images') THEN RETURN false; END IF;
  BEGIN organization_id := split_part(_name,'/',1)::uuid; EXCEPTION WHEN invalid_text_representation THEN RETURN false; END;
  IF _bucket = 'sic-bank-card-images' THEN
    RETURN public.has_business_role(organization_id, ARRAY['owner','manager']::public.business_staff_role[]);
  END IF;
  IF public.has_business_role(organization_id, ARRAY['owner','manager','editor']::public.business_staff_role[]) THEN RETURN true; END IF;
  RETURN _bucket = 'sic-organization-logos' AND EXISTS (
    SELECT 1 FROM public.businesses b JOIN public.publisher_access p ON p.user_id=b.owner_id AND p.is_active
    WHERE b.id=organization_id AND b.owner_id=auth.uid() AND b.status='pending'::public.organization_status
      AND p.publisher_type=CASE WHEN b.org_type='bank'::public.organization_type THEN 'bank'::public.publisher_type ELSE 'business'::public.publisher_type END
  );
END;
$$;
REVOKE ALL ON FUNCTION public.can_upload_legacy_organization_media(text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_upload_legacy_organization_media(text,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.can_read_legacy_organization_media(_bucket text, _name text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  CASE _bucket
  WHEN 'sic-organization-logos' THEN
    RETURN EXISTS (
      SELECT 1
      FROM public.businesses b
      WHERE b.id::text = split_part(_name, '/', 1)
        AND b.verified
        AND b.status = 'approved'::public.organization_status
    );
  WHEN 'sic-offer-images' THEN
    RETURN EXISTS (
      SELECT 1
      FROM public.offers o
      LEFT JOIN public.businesses b ON b.id = o.business_id
      WHERE o.published
        AND NOT o.is_example
        AND (o.valid_until IS NULL OR o.valid_until >= CURRENT_DATE)
        AND (o.business_id IS NULL OR (b.verified AND b.status = 'approved'::public.organization_status))
        AND o.image_url = 'storage://' || _bucket || '/' || _name
    );
  WHEN 'sic-post-images' THEN
    RETURN EXISTS (
      SELECT 1
      FROM public.posts p
      JOIN public.businesses b ON b.id = p.business_id
      WHERE p.published
        AND NOT p.is_example
        AND (p.valid_until IS NULL OR p.valid_until >= CURRENT_DATE)
        AND b.verified
        AND b.status = 'approved'::public.organization_status
        AND p.image_url = 'storage://' || _bucket || '/' || _name
    );
  WHEN 'sic-bank-card-images' THEN
    RETURN EXISTS (
      SELECT 1
      FROM public.bank_cards c
      LEFT JOIN public.businesses b ON b.id = c.business_id
      WHERE c.is_active
        AND c.image_url = 'storage://' || _bucket || '/' || _name
        AND (
          (c.business_id IS NOT NULL
            AND b.org_type = 'bank'::public.organization_type
            AND b.verified
            AND b.status = 'approved'::public.organization_status)
          OR (c.business_id IS NULL AND EXISTS (
            SELECT 1
            FROM public.offers o
            LEFT JOIN public.businesses ob ON ob.id = o.business_id
            WHERE o.bank_card_id = c.id
              AND o.published
              AND NOT o.is_example
              AND (o.valid_until IS NULL OR o.valid_until >= CURRENT_DATE)
              AND (o.business_id IS NULL OR (ob.verified AND ob.status = 'approved'::public.organization_status))
          ))
        )
    );
  ELSE
    RETURN false;
  END CASE;
END;
$function$;
REVOKE ALL ON FUNCTION public.can_read_legacy_organization_media(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_read_legacy_organization_media(text, text) TO anon, authenticated;

CREATE POLICY "Public read approved organization logos" ON storage.objects FOR SELECT TO anon,authenticated USING (bucket_id='sic-organization-logos' AND public.can_read_legacy_organization_media(bucket_id,name));
CREATE POLICY "Public read published offer images" ON storage.objects FOR SELECT TO anon,authenticated USING (bucket_id='sic-offer-images' AND public.can_read_legacy_organization_media(bucket_id,name));
CREATE POLICY "Public read published post images" ON storage.objects FOR SELECT TO anon,authenticated USING (bucket_id='sic-post-images' AND public.can_read_legacy_organization_media(bucket_id,name));
CREATE POLICY "Public read approved bank card images" ON storage.objects FOR SELECT TO anon,authenticated USING (bucket_id = 'sic-bank-card-images' AND public.can_read_legacy_organization_media(bucket_id, name));
CREATE POLICY "Organization members upload files" ON storage.objects FOR INSERT TO authenticated WITH CHECK (
  public.can_upload_legacy_organization_media(bucket_id,name)
  AND COALESCE(metadata->>'mimetype','') IN ('image/jpeg','image/png','image/webp','image/avif')
  AND COALESCE((metadata->>'size')::bigint,0)<=5242880
);
CREATE POLICY "Organization owners update files" ON storage.objects FOR UPDATE TO authenticated USING(bucket_id IN ('sic-organization-logos','sic-offer-images','sic-post-images','sic-bank-card-images') AND public.has_business_role(split_part(name,'/',1)::uuid,ARRAY['owner'::public.business_staff_role,'manager'::public.business_staff_role])) WITH CHECK(bucket_id IN ('sic-organization-logos','sic-offer-images','sic-post-images','sic-bank-card-images') AND public.has_business_role(split_part(name,'/',1)::uuid,ARRAY['owner'::public.business_staff_role,'manager'::public.business_staff_role]) AND COALESCE(metadata->>'mimetype','') IN ('image/jpeg','image/png','image/webp','image/avif') AND COALESCE((metadata->>'size')::bigint,0)<=5242880);
CREATE POLICY "Organization owners delete files" ON storage.objects FOR DELETE TO authenticated USING(bucket_id IN ('sic-organization-logos','sic-offer-images','sic-post-images','sic-bank-card-images') AND public.has_business_role(split_part(name,'/',1)::uuid,ARRAY['owner'::public.business_staff_role,'manager'::public.business_staff_role]));

-- Private media bucket
CREATE OR REPLACE FUNCTION public.can_read_public_media(_name text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT
    EXISTS (
      SELECT 1
      FROM public.businesses b
      WHERE b.logo_url = 'media:' || _name
        AND b.verified
        AND b.status = 'approved'::public.organization_status
    )
    OR EXISTS (
      SELECT 1
      FROM public.posts p
      JOIN public.businesses b ON b.id = p.business_id
      WHERE p.image_url = 'media:' || _name
        AND p.published
        AND NOT p.is_example
        AND (p.valid_until IS NULL OR p.valid_until >= CURRENT_DATE)
        AND b.verified
        AND b.status = 'approved'::public.organization_status
    )
    OR EXISTS (
      SELECT 1
      FROM public.offers o
      LEFT JOIN public.businesses b ON b.id = o.business_id
      WHERE o.image_url = 'media:' || _name
        AND o.published
        AND NOT o.is_example
        AND (o.valid_until IS NULL OR o.valid_until >= CURRENT_DATE)
        AND (o.business_id IS NULL OR (b.verified AND b.status = 'approved'::public.organization_status))
    )
    OR EXISTS (
      SELECT 1
      FROM public.bank_cards c
      LEFT JOIN public.businesses b ON b.id = c.business_id
      WHERE c.image_url = 'media:' || _name
        AND c.is_active
        AND (
          (c.business_id IS NOT NULL
            AND b.org_type = 'bank'::public.organization_type
            AND b.verified
            AND b.status = 'approved'::public.organization_status)
          OR (c.business_id IS NULL AND EXISTS (
            SELECT 1
            FROM public.offers o
            LEFT JOIN public.businesses ob ON ob.id = o.business_id
            WHERE o.bank_card_id = c.id
              AND o.published
              AND NOT o.is_example
              AND (o.valid_until IS NULL OR o.valid_until >= CURRENT_DATE)
              AND (o.business_id IS NULL OR (ob.verified AND ob.status = 'approved'::public.organization_status))
          ))
        )
    );
$function$;
REVOKE ALL ON FUNCTION public.can_read_public_media(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_read_public_media(text) TO anon, authenticated;

CREATE POLICY "Anyone view media" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'media' AND public.can_read_public_media(name));
CREATE POLICY "Users view own media" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'media' AND (storage.foldername(name))[1] = (SELECT auth.uid()::text));
CREATE POLICY "Users upload own media" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'media' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users delete own media" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'media' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE OR REPLACE FUNCTION public.get_my_organizations()
RETURNS TABLE(id uuid, name text, slug text, status public.organization_status, org_type public.organization_type, rejection_reason text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT b.id, b.name, b.slug, b.status, b.org_type, b.rejection_reason
  FROM public.businesses b
  WHERE auth.uid() IS NOT NULL AND b.owner_id = auth.uid()
  ORDER BY b.applied_at DESC
$$;
REVOKE ALL ON FUNCTION public.get_my_organizations() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_organizations() TO authenticated;