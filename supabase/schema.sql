-- Enable RLS
ALTER TABLE auth.users ENABLE ROW LEVEL SECURITY;

-- Create Enums
CREATE TYPE user_role AS ENUM ('admin', 'familia');
CREATE TYPE seat_status AS ENUM ('available', 'reserved');

-- Create Tables
CREATE TABLE public.users (
  id UUID REFERENCES auth.users(id) NOT NULL PRIMARY KEY,
  email TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'familia',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.families (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  apellido_paterno TEXT NOT NULL,
  apellido_materno TEXT NOT NULL,
  integrantes INTEGER NOT NULL DEFAULT 1,
  email TEXT,
  unique_code VARCHAR(15) UNIQUE NOT NULL,
  qr_code_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  event_date DATE NOT NULL,
  start_validity TIMESTAMP WITH TIME ZONE NOT NULL,
  end_validity TIMESTAMP WITH TIME ZONE NOT NULL,
  location TEXT NOT NULL,
  total_seats INTEGER NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.event_family_quota (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE NOT NULL,
  family_id UUID REFERENCES public.families(id) ON DELETE CASCADE NOT NULL,
  allowed_seats INTEGER NOT NULL DEFAULT 1,
  UNIQUE(event_id, family_id)
);

CREATE TABLE public.seats (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE NOT NULL,
  row TEXT NOT NULL,
  number INTEGER NOT NULL,
  x_position INTEGER NOT NULL,
  y_position INTEGER NOT NULL,
  status seat_status DEFAULT 'available',
  reserved_by UUID REFERENCES public.families(id) ON DELETE SET NULL
);

CREATE TABLE public.reservations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE NOT NULL,
  family_id UUID REFERENCES public.families(id) ON DELETE CASCADE NOT NULL,
  total_reserved INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on Tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.families ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_family_quota ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view self" ON public.users FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Admins manage families" ON public.families FOR ALL USING (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
);
CREATE POLICY "Families can read self" ON public.families FOR SELECT USING (
  unique_code = current_setting('request.headers')::json->>'x-family-code' 
  -- Note: Actual implementation uses SECURITY DEFINER function 'login_family'
);

CREATE POLICY "Public read active events" ON public.events FOR SELECT USING (is_active = true);
CREATE POLICY "Admins manage events" ON public.events FOR ALL USING (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Public read seats" ON public.seats FOR SELECT USING (true);
CREATE POLICY "Admins manage seats" ON public.seats FOR ALL USING (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Admins manage reservations" ON public.reservations FOR ALL USING (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
);
-- Families manage reservations via 'reserve_seats' function (SECURITY DEFINER)

-- Functions & Triggers

-- 1. Auto-create user profile from Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, role)
  VALUES (
    NEW.id,
    NEW.email,
    CASE 
      WHEN NEW.email = 'admin@eventos.com' THEN 'admin'::user_role
      ELSE 'familia'::user_role
    END
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Family Login Helper
CREATE OR REPLACE FUNCTION public.login_family(p_code VARCHAR)
RETURNS JSONB AS $$
DECLARE
  v_family RECORD;
BEGIN
  SELECT * INTO v_family FROM public.families WHERE unique_code = p_code;
  IF v_family IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Invalid code');
  END IF;
  RETURN jsonb_build_object('success', true, 'family', row_to_json(v_family));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Get Family Reservations
CREATE OR REPLACE FUNCTION public.get_family_reservations(p_family_id UUID)
RETURNS TABLE (
  reservation_id UUID,
  event_name TEXT,
  event_date DATE,
  total_seats INTEGER,
  seat_details JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    r.id,
    e.name,
    e.event_date,
    r.total_reserved,
    (
      SELECT jsonb_agg(jsonb_build_object('row', s.row, 'number', s.number))
      FROM public.seats s
      WHERE s.event_id = r.event_id AND s.reserved_by = r.family_id
    ) as seat_details
  FROM public.reservations r
  JOIN public.events e ON r.event_id = e.id
  WHERE r.family_id = p_family_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Atomic Seat Reservation
CREATE OR REPLACE FUNCTION public.reserve_seats(
  p_event_id UUID,
  p_family_code VARCHAR,
  p_seat_ids UUID[]
)
RETURNS JSONB AS $$
DECLARE
  v_family_id UUID;
  v_count INTEGER;
  v_allowed INTEGER;
  v_current_reserved INTEGER;
BEGIN
  -- Get Family
  SELECT id INTO v_family_id FROM public.families WHERE unique_code = p_family_code;
  IF v_family_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Family code invalid');
  END IF;

  -- Check Quota
  SELECT allowed_seats INTO v_allowed 
  FROM public.event_family_quota 
  WHERE event_id = p_event_id AND family_id = v_family_id;
  
  IF v_allowed IS NULL THEN v_allowed := 5; END IF; -- Default to 5 if not set

  -- Check Existing
  SELECT COALESCE(SUM(total_seats), 0) INTO v_current_reserved
  FROM public.reservations
  WHERE event_id = p_event_id AND family_id = v_family_id;

  IF (v_current_reserved + array_length(p_seat_ids, 1)) > v_allowed THEN
    RETURN jsonb_build_object('success', false, 'error', 'Quota exceeded');
  END IF;

  -- Lock & Validated Seats
  SELECT COUNT(*) INTO v_count
  FROM public.seats
  WHERE id = ANY(p_seat_ids) 
    AND status = 'available'
    AND event_id = p_event_id
  FOR UPDATE;

  IF v_count <> array_length(p_seat_ids, 1) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Some seats are not available');
  END IF;

  -- Update
  UPDATE public.seats
  SET status = 'reserved', reserved_by = v_family_id
  WHERE id = ANY(p_seat_ids);

  -- Record
  INSERT INTO public.reservations (event_id, family_id, total_reserved)
  VALUES (p_event_id, v_family_id, array_length(p_seat_ids, 1));

  RETURN jsonb_build_object('success', true);
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
