-- Onboarding answers: the pace travelers like, and the age of companions under 18.

-- ---------------------------------------------------------------------------
-- Pace: hours of activities a day. The hours live in the app (src/lib/pace.ts).
-- ---------------------------------------------------------------------------
create type public.travel_pace as enum ('relaxed', 'balanced', 'packed');
alter table public.profiles add column pace public.travel_pace;
grant update (pace) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Age: only for minors. Null means 18 or over. It is kept with the day it was
-- given, so the app can tell how old they are later on.
-- ---------------------------------------------------------------------------
alter table public.companions
  add column age smallint check (age between 0 and 17),
  add column age_on date,
  add constraint companions_age_has_date check ((age is null) = (age_on is null));

create function private.stamp_companion_age() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.age_on := case when new.age is null then null else current_date end;
  return new;
end;
$$;

create trigger companions_stamp_age before insert or update of age on public.companions
  for each row execute function private.stamp_companion_age();

-- age_on is not granted: only the trigger writes it.
grant insert (age), update (age) on public.companions to authenticated;
