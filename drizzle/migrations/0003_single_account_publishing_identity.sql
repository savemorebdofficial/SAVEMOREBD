WITH ranked AS (SELECT id,user_id,first_value(id) OVER (PARTITION BY user_id ORDER BY id) AS canonical FROM public.experts WHERE user_id IS NOT NULL)
UPDATE public.expert_tips t SET expert_id=r.canonical FROM ranked r WHERE t.expert_id=r.id AND r.id<>r.canonical;
WITH ranked AS (SELECT id,row_number() OVER (PARTITION BY user_id ORDER BY id) AS position FROM public.experts WHERE user_id IS NOT NULL)
UPDATE public.experts e SET user_id=NULL,verified=false FROM ranked r WHERE e.id=r.id AND r.position>1;
CREATE UNIQUE INDEX experts_one_account ON public.experts(user_id) WHERE user_id IS NOT NULL;
CREATE UNIQUE INDEX businesses_one_account ON public.businesses(owner_id) WHERE owner_id IS NOT NULL;
CREATE UNIQUE INDEX publisher_access_one_email ON public.publisher_access(lower(trim(email)));
COMMENT ON INDEX public.experts_one_account IS 'One publishing identity per account; detached unverified duplicate rows are retired historical identities.';
CREATE OR REPLACE FUNCTION public.enforce_account_identity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE account_id uuid; profile_name text; profile_photo text;
BEGIN
  account_id:=COALESCE((to_jsonb(NEW)->>'owner_id')::uuid,(to_jsonb(NEW)->>'user_id')::uuid);
  IF account_id IS NULL THEN RETURN NEW; END IF;
  SELECT COALESCE(NULLIF(trim(p.display_name),''),split_part(u.email,'@',1)),p.avatar_url INTO profile_name,profile_photo FROM public.profiles p JOIN auth.users u ON u.id=p.id WHERE p.id=account_id;
  IF profile_name IS NULL THEN RAISE EXCEPTION 'Choose an existing account'; END IF;
  NEW.name:=profile_name;
  IF TG_TABLE_NAME='businesses' THEN NEW.logo_url:=profile_photo; ELSE NEW.avatar_url:=profile_photo; END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.enforce_account_identity() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER zz_account_identity BEFORE INSERT OR UPDATE ON public.businesses FOR EACH ROW EXECUTE FUNCTION public.enforce_account_identity();
CREATE TRIGGER zz_account_identity BEFORE INSERT OR UPDATE ON public.experts FOR EACH ROW EXECUTE FUNCTION public.enforce_account_identity();
CREATE OR REPLACE FUNCTION public.sync_account_identity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  UPDATE public.businesses SET name=COALESCE(NULLIF(trim(NEW.display_name),''),name),logo_url=NEW.avatar_url WHERE owner_id=NEW.id;
  UPDATE public.experts SET name=COALESCE(NULLIF(trim(NEW.display_name),''),name),avatar_url=NEW.avatar_url WHERE user_id=NEW.id;
  UPDATE public.bank_cards c SET bank=b.name FROM public.businesses b WHERE c.business_id=b.id AND b.owner_id=NEW.id;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.sync_account_identity() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER sync_account_identity AFTER UPDATE OF display_name,avatar_url ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.sync_account_identity();
UPDATE public.businesses b SET name=COALESCE(NULLIF(trim(p.display_name),''),b.name),logo_url=p.avatar_url FROM public.profiles p WHERE b.owner_id=p.id;
UPDATE public.experts e SET name=COALESCE(NULLIF(trim(p.display_name),''),e.name),avatar_url=p.avatar_url FROM public.profiles p WHERE e.user_id=p.id;
UPDATE public.bank_cards c SET bank=b.name FROM public.businesses b WHERE c.business_id=b.id AND b.owner_id IS NOT NULL;
CREATE OR REPLACE FUNCTION public.prepare_publisher_account() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE organization_id uuid; profile_name text; profile_photo text;
BEGIN
  IF NOT NEW.is_active OR NEW.user_id IS NULL THEN RETURN NEW; END IF;
  SELECT id INTO organization_id FROM public.businesses WHERE owner_id=NEW.user_id;
  IF organization_id IS NULL THEN
    SELECT display_name,avatar_url INTO profile_name,profile_photo FROM public.profiles WHERE id=NEW.user_id;
    INSERT INTO public.businesses(owner_id,name,logo_url,slug,org_type,kind,status,verified)
    VALUES(NEW.user_id,COALESCE(NULLIF(trim(profile_name),''),'Publisher'),profile_photo,'account-'||NEW.user_id,CASE WHEN NEW.publisher_type='bank' THEN 'bank'::public.organization_type ELSE 'other'::public.organization_type END,CASE WHEN NEW.publisher_type='bank' THEN 'bank' ELSE 'other' END,'approved',true) RETURNING id INTO organization_id;
  END IF;
  INSERT INTO public.business_members(business_id,user_id,role) VALUES(organization_id,NEW.user_id,'owner') ON CONFLICT(business_id,user_id) DO UPDATE SET role='owner';
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.prepare_publisher_account() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER prepare_publisher_account AFTER INSERT OR UPDATE ON public.publisher_access FOR EACH ROW EXECUTE FUNCTION public.prepare_publisher_account();
UPDATE public.publisher_access SET is_active=is_active WHERE is_active AND user_id IS NOT NULL;
CREATE OR REPLACE FUNCTION public.prepare_expert_account() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE profile_name text; profile_photo text;
BEGIN
  IF TG_OP='DELETE' THEN
    IF OLD.role='expert' THEN UPDATE public.experts SET verified=false WHERE user_id=OLD.user_id; END IF;
    RETURN OLD;
  END IF;
  IF NEW.role='expert' THEN
    IF NOT EXISTS(SELECT 1 FROM auth.users WHERE id=NEW.user_id AND email_confirmed_at IS NOT NULL) THEN RAISE EXCEPTION 'Verify this account before granting expert access'; END IF;
    SELECT display_name,avatar_url INTO profile_name,profile_photo FROM public.profiles WHERE id=NEW.user_id;
    INSERT INTO public.experts(user_id,name,avatar_url,role,verified) VALUES(NEW.user_id,COALESCE(NULLIF(trim(profile_name),''),'Expert'),profile_photo,'Expert',true)
    ON CONFLICT(user_id) WHERE user_id IS NOT NULL DO UPDATE SET verified=true;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.prepare_expert_account() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER prepare_expert_account AFTER INSERT OR DELETE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.prepare_expert_account();
INSERT INTO public.user_roles(user_id,role) SELECT user_id,'expert'::public.app_role FROM public.experts WHERE user_id IS NOT NULL AND verified ON CONFLICT(user_id,role) DO NOTHING;
CREATE OR REPLACE FUNCTION public.can_read_public_media(_name text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
SELECT EXISTS(SELECT 1 FROM public.businesses b WHERE b.logo_url='media:'||_name AND b.verified AND b.status='approved')
OR EXISTS(SELECT 1 FROM public.experts e WHERE e.avatar_url='media:'||_name AND e.verified)
OR EXISTS(SELECT 1 FROM public.posts p JOIN public.businesses b ON b.id=p.business_id WHERE p.image_url='media:'||_name AND p.published AND NOT p.is_example AND (p.valid_until IS NULL OR p.valid_until>=CURRENT_DATE) AND b.verified AND b.status='approved')
OR EXISTS(SELECT 1 FROM public.offers o LEFT JOIN public.businesses b ON b.id=o.business_id WHERE o.image_url='media:'||_name AND o.published AND NOT o.is_example AND (o.valid_until IS NULL OR o.valid_until>=CURRENT_DATE) AND (o.business_id IS NULL OR (b.verified AND b.status='approved')))
OR EXISTS(SELECT 1 FROM public.bank_cards c LEFT JOIN public.businesses b ON b.id=c.business_id WHERE c.image_url='media:'||_name AND c.is_active AND ((c.business_id IS NOT NULL AND b.org_type='bank' AND b.verified AND b.status='approved') OR (c.business_id IS NULL AND EXISTS(SELECT 1 FROM public.offers o LEFT JOIN public.businesses ob ON ob.id=o.business_id WHERE o.bank_card_id=c.id AND o.published AND NOT o.is_example AND (o.valid_until IS NULL OR o.valid_until>=CURRENT_DATE) AND (o.business_id IS NULL OR (ob.verified AND ob.status='approved'))))));
$$;