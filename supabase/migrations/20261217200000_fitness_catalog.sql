-- Fitness partners: 11 categories and 64 activities, plus partner traits (experience, goals, intensity, environments, gender).
insert into public.activities (category, name, flagged) values
  ('strength', 'Weightlifting', true),
  ('strength', 'Bodybuilding', false),
  ('strength', 'Powerlifting', true),
  ('strength', 'Calisthenics', false),
  ('strength', 'Resistance training', false),
  ('strength', 'Kettlebell training', false),
  ('cardio', 'Running', false),
  ('cardio', 'Jogging', false),
  ('cardio', 'Walking', false),
  ('cardio', 'Cycling', false),
  ('cardio', 'Indoor cycling', false),
  ('cardio', 'Jump rope', false),
  ('cardio', 'Rowing', false),
  ('cardio', 'Stair climbing', false),
  ('functional', 'CrossFit-style workouts', true),
  ('functional', 'Circuit training', false),
  ('functional', 'High-intensity interval training (HIIT)', false),
  ('functional', 'Boot camp workouts', false),
  ('functional', 'Bodyweight training', false),
  ('functional', 'Athletic conditioning', false),
  ('yoga-pilates', 'Yoga', false),
  ('yoga-pilates', 'Pilates', false),
  ('yoga-pilates', 'Barre', false),
  ('yoga-pilates', 'Mat exercises', false),
  ('yoga-pilates', 'Balance exercises', false),
  ('mobility', 'Stretching', false),
  ('mobility', 'Mobility exercises', false),
  ('mobility', 'Foam rolling', false),
  ('mobility', 'Active recovery', false),
  ('outdoor', 'Hiking', false),
  ('outdoor', 'Trail running', true),
  ('outdoor', 'Outdoor workouts', false),
  ('outdoor', 'Rucking', false),
  ('outdoor', 'Mountain biking', true),
  ('outdoor', 'Outdoor calisthenics', false),
  ('aquatic', 'Swimming', true),
  ('aquatic', 'Water aerobics', false),
  ('aquatic', 'Aqua jogging', true),
  ('aquatic', 'Paddleboarding', true),
  ('aquatic', 'Kayaking', true),
  ('combat', 'Boxing', true),
  ('combat', 'Kickboxing', true),
  ('combat', 'Martial arts', true),
  ('combat', 'Muay Thai', true),
  ('combat', 'Shadowboxing', false),
  ('combat', 'Non-contact drills', false),
  ('sports', 'Basketball', false),
  ('sports', 'Soccer', false),
  ('sports', 'Tennis', false),
  ('sports', 'Pickleball', false),
  ('sports', 'Volleyball', false),
  ('sports', 'Racquetball', false),
  ('sports', 'Badminton', false),
  ('sports', 'Golf', false),
  ('sports', 'Rock climbing', true),
  ('dance', 'Zumba', false),
  ('dance', 'Dance workouts', false),
  ('dance', 'Aerobic dance', false),
  ('dance', 'Step aerobics', false),
  ('general', 'Gym workouts', false),
  ('general', 'Beginner workouts', false),
  ('general', 'Full-body workouts', false),
  ('general', 'Low-impact workouts', false),
  ('general', 'Home workouts', false)
on conflict (name) do update set category = excluded.category, flagged = excluded.flagged;

create temp table act_map (old text primary key, new text);
insert into act_map values
  ('Cardio machines', 'Stair climbing'),
  ('Cycling & spin', 'Indoor cycling'),
  ('Rowing', 'Rowing'),
  ('Running & jogging', 'Running'),
  ('Walking', 'Walking'),
  ('Group fitness classes', 'Boot camp workouts'),
  ('Pilates', 'Pilates'),
  ('Stretching & mobility', 'Stretching'),
  ('Yoga', 'Yoga'),
  ('Bodybuilding', 'Bodybuilding'),
  ('Calisthenics', 'Calisthenics'),
  ('Full-body workouts', 'Full-body workouts'),
  ('HIIT & circuits', 'High-intensity interval training (HIIT)'),
  ('Leg day', 'Weightlifting'),
  ('Olympic lifting', 'Weightlifting'),
  ('Powerlifting', 'Powerlifting'),
  ('Spotting', 'Weightlifting'),
  ('Strength training', 'Resistance training'),
  ('Upper-body workouts', 'Weightlifting'),
  ('Accountability check-ins', 'Gym workouts'),
  ('First-time gym buddy', 'Beginner workouts'),
  ('Workout planning', 'Gym workouts'),
  ('Basketball', 'Basketball'),
  ('Boxing & kickboxing', 'Boxing'),
  ('Climbing & bouldering', 'Rock climbing'),
  ('Hiking', 'Hiking'),
  ('Pickleball', 'Pickleball'),
  ('Soccer', 'Soccer'),
  ('Swimming laps', 'Swimming'),
  ('Tennis', 'Tennis'),
  ('Volleyball', 'Volleyball');
insert into public.companion_activities (user_id, activity) select ca.user_id, m.new from public.companion_activities ca join act_map m on m.old = ca.activity on conflict do nothing;
update public.profiles set interests = coalesce((select array_agg(distinct coalesce(m.new, i)) from unnest(interests) i left join act_map m on m.old = i), '{}') where interests is not null and cardinality(interests) > 0;
-- Every old activity is in act_map; drop the ones whose name changed.
delete from public.companion_activities where activity in (select old from act_map where old <> new);
delete from public.activities where name in (select old from act_map where old <> new);

-- Partner traits: describe the partner, not the activity. Used for filters.
alter table public.companions add column if not exists experience text check (experience in ('beginner','intermediate','advanced')),
  add column if not exists goals text[] not null default '{}', add column if not exists intensity text check (intensity in ('low','moderate','high')),
  add column if not exists environments text[] not null default '{}', add column if not exists gender text check (gender in ('male','female'));

CREATE OR REPLACE FUNCTION public.companion_card(c companions, p_lat double precision DEFAULT NULL::double precision, p_lng double precision DEFAULT NULL::double precision)
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
  select jsonb_build_object(
    'user_id', p.id, 'name', coalesce(nullif(p.display_name,''), p.first_name), 'username', p.username, 'avatar_url', p.avatar_url, 'bio', p.bio,
    'college', case when v.ok then p.college end, 'major', case when v.ok then p.major end,
    'languages', case when v.ok then to_jsonb(p.languages) else '[]'::jsonb end,
    'status', c.status, 'rates', jsonb_build_object('in_person', c.rate_in_person, 'video', c.rate_video, 'audio', c.rate_audio),
    'recurring', c.recurring, 'availability', c.availability, 'city', c.city, 'state', c.state, 'lat', c.lat, 'lng', c.lng, 'radius_miles', c.radius_miles,
    'experience', c.experience, 'goals', to_jsonb(c.goals), 'intensity', c.intensity, 'environments', to_jsonb(c.environments), 'gender', c.gender,
    'activities', coalesce((select jsonb_agg(a.activity order by a.activity) from public.companion_activities a where a.user_id = c.user_id), '[]'::jsonb),
    'distance_miles', case when p_lat is null or c.lat is null then null
      else round((extensions.st_distance(extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography,
        extensions.st_setsrid(extensions.st_makepoint(c.lng, c.lat), 4326)::extensions.geography) / 1609.344)::numeric, 1) end,
    'rating', (select round(avg(r.rating)::numeric, 1) from public.reviews r where r.student_id = c.user_id),
    'reviews', (select count(*) from public.reviews r where r.student_id = c.user_id),
    'jobs', (select count(*) from public.bookings b where b.student_id = c.user_id and b.status = 'completed'),
    'joined', c.created_at)
  from public.profiles p, lateral (select public.can_see_private(auth.uid(), p.id) ok) v
  where p.id = c.user_id;
$function$;

CREATE OR REPLACE FUNCTION public.save_companion(p jsonb, p_activities text[]) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare me uuid := auth.uid(); st text := coalesce(p->>'status', 'draft');
  g text[] := coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p->'goals','[]')) x), '{}');
  e text[] := coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p->'environments','[]')) x), '{}');
begin
  if me is null or not public.is_student(me) then raise exception 'Become a partner first'; end if;
  if st not in ('draft','active','paused') then raise exception 'Unknown status'; end if;
  if exists (select 1 from unnest(coalesce(p_activities, '{}')) a where a not in (select name from public.activities)) then raise exception 'Pick activities from the list'; end if;
  if st = 'active' and cardinality(coalesce(p_activities, '{}')) = 0 then raise exception 'Pick at least one activity'; end if;
  if not g <@ array['muscle','weight_loss','endurance','health','strength'] then raise exception 'Pick goals from the list'; end if;
  if not e <@ array['gym','outdoors','home','studio'] then raise exception 'Pick places from the list'; end if;
  insert into public.companions as c (user_id, status, rate_in_person, rate_video, rate_audio, recurring, availability, city, state, lat, lng, radius_miles,
    experience, goals, intensity, environments, gender, updated_at)
  values (me, st, (p->>'rate_in_person')::int, (p->>'rate_video')::int, (p->>'rate_audio')::int, coalesce((p->>'recurring')::boolean, true),
    coalesce(p->'availability', '{"days":[],"hours":{},"note":""}'), left(p->>'city', 60), left(p->>'state', 40), (p->>'lat')::float8, (p->>'lng')::float8,
    coalesce((p->>'radius_miles')::int, 10), nullif(p->>'experience',''), g, nullif(p->>'intensity',''), e, nullif(p->>'gender',''), now())
  on conflict (user_id) do update set status = excluded.status, rate_in_person = excluded.rate_in_person, rate_video = excluded.rate_video,
    rate_audio = excluded.rate_audio, recurring = excluded.recurring, availability = excluded.availability, city = excluded.city, state = excluded.state,
    lat = excluded.lat, lng = excluded.lng, radius_miles = excluded.radius_miles, experience = excluded.experience, goals = excluded.goals,
    intensity = excluded.intensity, environments = excluded.environments, gender = excluded.gender, updated_at = now();
  delete from public.companion_activities where user_id = me;
  insert into public.companion_activities (user_id, activity) select me, a from unnest(coalesce(p_activities, '{}')) a on conflict do nothing;
end $function$;
