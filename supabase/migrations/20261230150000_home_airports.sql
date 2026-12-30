-- Travelers can have several airports nearby. In the order they were chosen: flight searches start with the first.
alter table public.profiles
  add column home_airports text[] not null default '{}',
  add constraint profiles_home_airports_valid check (
    cardinality(home_airports) <= 5
    and array_position(home_airports, null) is null
    and array_to_string(home_airports, ',') ~ '^([A-Z]{3}(,[A-Z]{3})*)?$'
  );

update public.profiles set home_airports = array[home_airport] where home_airport is not null;
alter table public.profiles drop column home_airport;

grant update (home_airports) on public.profiles to authenticated;
