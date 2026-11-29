# GigEka

Bringing every gig together. Retro, GSAP-animated concept site for GigEka, an artist discovery and booking platform for Sri Lanka.

Plain static HTML/CSS/JS: open index.html or deploy the folder as-is (no build step).

## Artists, crew, venues and the event builder

GigEka now lists three sides of a gig:

- **Artists**: bands, DJs, singers, instrumentalists, dancers, cultural performers, presenters / MCs
- **Crew**: sound & lights, photo & video
- **Venues**: hotels, clubs & bars, halls, outdoor spaces

Accounts are `organizer`, `artist`, `crew` or `venue`. Artist, crew and venue accounts get a public profile
(`onboarding.html`) and the listing dashboard (`dashboard-artist.html`). Organizers plan events on
`event-plan.html`: each event has slots (venue, band, DJ, sound & lights, MC, photo & video…) and every booking
request can fill a slot, so the event shows what's confirmed.

### Supabase changes needed before going live

Demo mode needs nothing. When Supabase is connected, add these to the database:

```sql
alter table artists add column if not exists side text default 'artist';
alter table artists add column if not exists details jsonb default '{}'::jsonb;
alter table bookings add column if not exists artist_cat text;
alter table bookings add column if not exists event_id uuid;
alter table bookings add column if not exists slot_id text;
alter table profiles drop constraint if exists profiles_role_check;  -- allow 'crew' and 'venue' roles

create table if not exists gig_events (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null, day date not null, city text, type text, guests int default 0, venue text,
  slots jsonb not null default '[]'::jsonb,
  created_at timestamptz default now()
);
alter table gig_events enable row level security;
create policy "own events" on gig_events for all using (organizer_id = auth.uid()) with check (organizer_id = auth.uid());
```
