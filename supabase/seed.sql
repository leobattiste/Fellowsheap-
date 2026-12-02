-- Sample Fellows for testing bookings and chat end to end.
-- They can't sign in (no password). Remove before launch:
--   delete from auth.users where id in (select id from public.fellows where sample);

with s(id, name, email, birthdate, city, state, verified, about, languages, interests, activities, meeting,
       rate_ip, rate_on, min_h, notice_h, travel, boundaries, days, h0, h1) as (values
  ('5a000000-0000-4000-8000-000000000001'::uuid, 'Jordan M', 'sample-jordan@fellowsheap.invalid', date '1997-04-12', 'Orlando', 'FL', true,
   'Session guitarist by night, trail walker by morning. I know every open-mic in Orlando and I''m happy to bring you along, or just talk records over coffee in Mills 50.',
   '{English,Spanish}', '{"Live music",Vinyl,Hiking,Coffee}', '{events,outdoors,conversation,food}', '{in_person,video,voice}',
   25, 15, 1, 12, 15, 'Public places only. No alcohol-centered meetups before 6pm.', '{0,3,4,5,6}', 9, 21),
  ('5a000000-0000-4000-8000-000000000002', 'Alex R', 'sample-alex@fellowsheap.invalid', date '1992-02-03', 'Tampa', 'FL', true,
   'Painter and part-time museum docent. I love slow afternoons in galleries and conversations that wander. Ask me about the Dalí Museum''s back rooms.',
   '{English,Portuguese}', '{Painting,Museums,Film,Philosophy}', '{arts,conversation,learning}', '{in_person,video}',
   30, 20, 2, 24, 20, 'Meetups at museums, cafés or parks.', '{1,2,5,6}', 11, 19),
  ('5a000000-0000-4000-8000-000000000003', 'Maya T', 'sample-maya@fellowsheap.invalid', date '2000-07-21', 'Orlando', 'FL', true,
   'Marathoner and very patient running partner. Whether it''s your first 5K or you just want company on the West Orange Trail, I''ll match your pace.',
   '{English}', '{Running,Yoga,"Meal prep",Podcasts}', '{fitness,outdoors,everyday}', '{in_person,video}',
   22, 12, 1, 8, 10, 'Daylight sessions for outdoor runs.', '{0,1,2,3,4,6}', 6, 18),
  ('5a000000-0000-4000-8000-000000000004', 'Kenji O', 'sample-kenji@fellowsheap.invalid', date '1995-11-09', null, null, true,
   'Native Japanese speaker based in Florida. Relaxed conversation practice, anime and manga recommendations, or a co-op game night.',
   '{Japanese,English}', '{Japanese,"Board games",JRPGs,Cooking}', '{language,gaming,conversation}', '{video,voice}',
   null, 18, 1, 4, 0, 'Online sessions only.', '{0,1,2,3,4,5,6}', 17, 23),
  ('5a000000-0000-4000-8000-000000000005', 'Rosa G', 'sample-rosa@fellowsheap.invalid', date '1974-05-30', 'Winter Park', 'FL', true,
   'Retired librarian, lifelong Winter Park local. Farmers market Saturdays, book talk, and the best brunch spots on Park Avenue.',
   '{English,Spanish}', '{Books,Markets,Gardening,History}', '{shopping,learning,food,exploration}', '{in_person,voice}',
   20, 12, 2, 24, 8, 'Daytime meetups.', '{2,4,6}', 9, 15),
  ('5a000000-0000-4000-8000-000000000006', 'Devon A', 'sample-devon@fellowsheap.invalid', date '1999-01-17', 'Orlando', 'FL', false,
   'Board game café regular and tabletop GM. I''ll teach you anything from Catan to Gloomhaven, or keep you company at a con.',
   '{English}', '{Tabletop,Comics,"Theme parks",Trivia}', '{gaming,events,everyday}', '{in_person,video,voice}',
   24, 14, 2, 12, 20, 'Public venues and cafés.', '{0,4,5,6}', 12, 23),
  ('5a000000-0000-4000-8000-000000000007', 'Amara N', 'sample-amara@fellowsheap.invalid', date '1988-09-02', 'Orlando', 'FL', true,
   'Food writer who eats her way through every new opening. Let''s split plates on International Drive or find the city''s best pupusas.',
   '{English,French,Igbo}', '{Food,Travel,Writing,Wine}', '{food,exploration,conversation,language}', '{in_person,video}',
   35, 20, 2, 48, 25, 'Restaurant meetups; members pay their own meal.', '{3,4,5,6}', 11, 21),
  ('5a000000-0000-4000-8000-000000000008', 'Sam W', 'sample-sam@fellowsheap.invalid', date '1981-03-14', null, null, true,
   'Former high school teacher. Good listener, better question-asker. Weekly check-in calls, study accountability, or a long chat about whatever''s on your mind.',
   '{English}', '{History,Chess,Science,Writing}', '{conversation,learning,everyday}', '{video,voice}',
   null, 16, 1, 6, 0, 'Companionship, not counseling or therapy.', '{1,2,3,4,5}', 8, 20)
),
u as (
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                          raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  select '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', email, '', now(),
         '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', name, 'birthdate', birthdate, 'city', city),
         now(), now()
  from s on conflict (id) do nothing returning id
)
select count(*) from u;

update public.profiles p set state = s.state, verification = case when s.verified then 'verified' else 'unverified' end::verification_status
from (values
  ('5a000000-0000-4000-8000-000000000001'::uuid,'FL',true),('5a000000-0000-4000-8000-000000000002','FL',true),
  ('5a000000-0000-4000-8000-000000000003','FL',true),('5a000000-0000-4000-8000-000000000004',null,true),
  ('5a000000-0000-4000-8000-000000000005','FL',true),('5a000000-0000-4000-8000-000000000006','FL',false),
  ('5a000000-0000-4000-8000-000000000007','FL',true),('5a000000-0000-4000-8000-000000000008',null,true)) as s(id, state, verified)
where p.id = s.id;

insert into public.fellows (id, about, languages, interests, activities, meeting_types, rate_in_person, rate_online,
  min_hours, notice_hours, travel_miles, boundaries, available_days, start_hour, end_hour, approved, sample)
values
  ('5a000000-0000-4000-8000-000000000001', 'Session guitarist by night, trail walker by morning. I know every open-mic in Orlando and I''m happy to bring you along, or just talk records over coffee in Mills 50.', '{English,Spanish}', '{"Live music",Vinyl,Hiking,Coffee}', '{events,outdoors,conversation,food}', '{in_person,video,voice}', 25, 15, 1, 12, 15, 'Public places only. No alcohol-centered meetups before 6pm.', '{0,3,4,5,6}', 9, 21, true, true),
  ('5a000000-0000-4000-8000-000000000002', 'Painter and part-time museum docent. I love slow afternoons in galleries and conversations that wander. Ask me about the Dalí Museum''s back rooms.', '{English,Portuguese}', '{Painting,Museums,Film,Philosophy}', '{arts,conversation,learning}', '{in_person,video}', 30, 20, 2, 24, 20, 'Meetups at museums, cafés or parks.', '{1,2,5,6}', 11, 19, true, true),
  ('5a000000-0000-4000-8000-000000000003', 'Marathoner and very patient running partner. Whether it''s your first 5K or you just want company on the West Orange Trail, I''ll match your pace.', '{English}', '{Running,Yoga,"Meal prep",Podcasts}', '{fitness,outdoors,everyday}', '{in_person,video}', 22, 12, 1, 8, 10, 'Daylight sessions for outdoor runs.', '{0,1,2,3,4,6}', 6, 18, true, true),
  ('5a000000-0000-4000-8000-000000000004', 'Native Japanese speaker based in Florida. Relaxed conversation practice, anime and manga recommendations, or a co-op game night.', '{Japanese,English}', '{Japanese,"Board games",JRPGs,Cooking}', '{language,gaming,conversation}', '{video,voice}', null, 18, 1, 4, 0, 'Online sessions only.', '{0,1,2,3,4,5,6}', 17, 23, true, true),
  ('5a000000-0000-4000-8000-000000000005', 'Retired librarian, lifelong Winter Park local. Farmers market Saturdays, book talk, and the best brunch spots on Park Avenue.', '{English,Spanish}', '{Books,Markets,Gardening,History}', '{shopping,learning,food,exploration}', '{in_person,voice}', 20, 12, 2, 24, 8, 'Daytime meetups.', '{2,4,6}', 9, 15, true, true),
  ('5a000000-0000-4000-8000-000000000006', 'Board game café regular and tabletop GM. I''ll teach you anything from Catan to Gloomhaven, or keep you company at a con.', '{English}', '{Tabletop,Comics,"Theme parks",Trivia}', '{gaming,events,everyday}', '{in_person,video,voice}', 24, 14, 2, 12, 20, 'Public venues and cafés.', '{0,4,5,6}', 12, 23, true, true),
  ('5a000000-0000-4000-8000-000000000007', 'Food writer who eats her way through every new opening. Let''s split plates on International Drive or find the city''s best pupusas.', '{English,French,Igbo}', '{Food,Travel,Writing,Wine}', '{food,exploration,conversation,language}', '{in_person,video}', 35, 20, 2, 48, 25, 'Restaurant meetups; members pay their own meal.', '{3,4,5,6}', 11, 21, true, true),
  ('5a000000-0000-4000-8000-000000000008', 'Former high school teacher. Good listener, better question-asker. Weekly check-in calls, study accountability, or a long chat about whatever''s on your mind.', '{English}', '{History,Chess,Science,Writing}', '{conversation,learning,everyday}', '{video,voice}', null, 16, 1, 6, 0, 'Companionship, not counseling or therapy.', '{1,2,3,4,5}', 8, 20, true, true)
on conflict (id) do nothing;
