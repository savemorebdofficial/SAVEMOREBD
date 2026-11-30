CREATE TABLE public.bd_places (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  city text NOT NULL,
  kind text NOT NULL DEFAULT 'city',
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  UNIQUE (city, name)
);
GRANT SELECT ON public.bd_places TO anon, authenticated;
GRANT ALL ON public.bd_places TO service_role;
ALTER TABLE public.bd_places ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read places" ON public.bd_places FOR SELECT TO anon, authenticated USING (true);
INSERT INTO public.bd_places (name, city, kind, latitude, longitude, sort_order) VALUES
('Dhaka','Dhaka','city',23.8103,90.4125,1),('Chattogram','Chattogram','city',22.3569,91.7832,2),
('Sylhet','Sylhet','city',24.8949,91.8687,3),('Cox''s Bazar','Cox''s Bazar','city',21.4272,92.0058,4),
('Rajshahi','Rajshahi','city',24.3745,88.6042,5),('Khulna','Khulna','city',22.8456,89.5403,6),
('Barishal','Barishal','city',22.7010,90.3535,7),('Rangpur','Rangpur','city',25.7439,89.2752,8),
('Mymensingh','Mymensingh','city',24.7471,90.4203,9),('Comilla','Comilla','city',23.4607,91.1809,10),
('Gazipur','Gazipur','city',23.9999,90.4203,11),('Narayanganj','Narayanganj','city',23.6238,90.5000,12),
('Sreemangal','Sreemangal','city',24.3065,91.7296,13),('Bandarban','Bandarban','city',22.1953,92.2184,14),
('Kuakata','Kuakata','city',21.8167,90.1167,15),('Sajek','Sajek','city',23.3820,92.2938,16),
('Gulshan','Dhaka','area',23.7925,90.4078,20),('Banani','Dhaka','area',23.7937,90.4066,21),
('Dhanmondi','Dhaka','area',23.7465,90.3760,22),('Uttara','Dhaka','area',23.8759,90.3795,23),
('Mirpur','Dhaka','area',23.8223,90.3654,24),('Mohakhali','Dhaka','area',23.7778,90.4057,25),
('Bashundhara','Dhaka','area',23.8193,90.4526,26),('Motijheel','Dhaka','area',23.7330,90.4172,27);

CREATE TABLE public.business_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT 'Main',
  address text,
  city text,
  area text,
  latitude double precision,
  longitude double precision,
  is_main boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
  CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180)
);
CREATE INDEX business_locations_business_idx ON public.business_locations (business_id);
GRANT SELECT ON public.business_locations TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_locations TO authenticated;
GRANT ALL ON public.business_locations TO service_role;
ALTER TABLE public.business_locations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read active or managed locations" ON public.business_locations FOR SELECT TO anon, authenticated
  USING (is_active OR (select public.has_business_role(business_id, ARRAY['owner','manager']::public.business_staff_role[])));
CREATE POLICY "Managers add locations" ON public.business_locations FOR INSERT TO authenticated
  WITH CHECK ((select public.has_business_role(business_id, ARRAY['owner','manager']::public.business_staff_role[])));
CREATE POLICY "Managers edit locations" ON public.business_locations FOR UPDATE TO authenticated
  USING ((select public.has_business_role(business_id, ARRAY['owner','manager']::public.business_staff_role[])))
  WITH CHECK ((select public.has_business_role(business_id, ARRAY['owner','manager']::public.business_staff_role[])));
CREATE POLICY "Managers remove locations" ON public.business_locations FOR DELETE TO authenticated
  USING ((select public.has_business_role(business_id, ARRAY['owner','manager']::public.business_staff_role[])));

CREATE TABLE public.offer_locations (
  offer_id uuid NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
  location_id uuid NOT NULL REFERENCES public.business_locations(id) ON DELETE CASCADE,
  PRIMARY KEY (offer_id, location_id)
);
CREATE INDEX offer_locations_location_idx ON public.offer_locations (location_id);
GRANT SELECT ON public.offer_locations TO anon;
GRANT SELECT, INSERT, DELETE ON public.offer_locations TO authenticated;
GRANT ALL ON public.offer_locations TO service_role;
ALTER TABLE public.offer_locations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads offer locations" ON public.offer_locations FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Editors link offer locations" ON public.offer_locations FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.offers o JOIN public.business_locations l ON l.id = location_id AND l.business_id = o.business_id
    WHERE o.id = offer_id AND public.has_business_role(o.business_id, ARRAY['owner','manager','editor']::public.business_staff_role[])));
CREATE POLICY "Editors unlink offer locations" ON public.offer_locations FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.offers o WHERE o.id = offer_id
    AND public.has_business_role(o.business_id, ARRAY['owner','manager','editor']::public.business_staff_role[])));

CREATE OR REPLACE FUNCTION public.require_offer_location() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.published AND NOT NEW.is_example AND NEW.business_id IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.business_locations WHERE business_id = NEW.business_id AND is_active) THEN
    RAISE EXCEPTION 'Add at least one active location for this business before publishing an offer';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER offers_require_location BEFORE INSERT OR UPDATE OF published, business_id ON public.offers
  FOR EACH ROW EXECUTE FUNCTION public.require_offer_location();

INSERT INTO public.business_locations (business_id, label, city, latitude, longitude, is_main, is_active)
SELECT b.id, 'Main', COALESCE(p.city, d.name, split_part(o.loc, ',', 1)), p.latitude, p.longitude, true, true
FROM public.businesses b
LEFT JOIN public.destinations d ON d.id = b.destination_id
LEFT JOIN LATERAL (SELECT location AS loc FROM public.offers WHERE business_id = b.id ORDER BY created_at LIMIT 1) o ON true
LEFT JOIN LATERAL (SELECT bp.city, bp.latitude, bp.longitude FROM public.bd_places bp
  WHERE bp.kind = 'city' AND (lower(d.name) = lower(bp.name) OR lower(coalesce(o.loc, '')) LIKE lower(bp.name) || '%')
  ORDER BY bp.sort_order LIMIT 1) p ON true;

INSERT INTO public.offer_locations (offer_id, location_id)
SELECT o.id, l.id FROM public.offers o JOIN public.business_locations l ON l.business_id = o.business_id AND l.is_main
ON CONFLICT DO NOTHING;