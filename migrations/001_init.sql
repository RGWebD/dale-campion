create table if not exists posts (
  id text primary key,
  title text not null,
  body text not null default '',
  section text not null,
  family_group text,
  location text,
  occurred_on date,
  route_name text,
  mileage text,
  tags text[] not null default '{}',
  starter boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists media (
  id text primary key,
  post_id text references posts(id) on delete cascade,
  gear_id text,
  kind text not null,
  mime text not null,
  filename text,
  width integer,
  height integer,
  duration real,
  sort_order integer not null default 0,
  static_src text,
  static_poster text,
  bytes bytea,
  poster_bytes bytea,
  poster_mime text,
  created_at timestamptz not null default now()
);

create table if not exists gear (
  id text primary key,
  name text not null,
  brand text,
  model text,
  category text not null,
  notes text not null default '',
  starter boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists places (
  id text primary key,
  name text not null,
  kind text not null,
  region text,
  notes text not null default '',
  visited_on date,
  created_at timestamptz not null default now()
);

create table if not exists settings (
  key text primary key,
  value jsonb not null
);

create index if not exists posts_section_idx on posts (section);
create index if not exists posts_created_idx on posts (created_at desc);
create index if not exists media_post_idx on media (post_id, sort_order);
create index if not exists media_gear_idx on media (gear_id);
create index if not exists places_kind_idx on places (kind);

insert into posts (id, title, body, section, family_group, location, occurred_on, route_name, mileage, tags, starter)
values
  (
    'post-ride-country-road',
    'Country road ride',
    'A first-person ride down a sunlit, tree-lined two-lane road. Clear windshield, chrome gauges, right hand on the throttle, then a smooth downshift onto the shoulder.' || chr(10) || chr(10) || 'Add the route name, mileage, and the rest of the day’s photographs when you are ready.',
    'motorcycle',
    null,
    null,
    null,
    null,
    null,
    array['ride', 'short film'],
    true
  ),
  (
    'post-park-steam-vent',
    'Steam on the ridge',
    'A boiling geothermal vent sending thick white steam against a pine-topped earthen ridge. The ground is pale and mineral-stained, with a fallen branch in the foreground.' || chr(10) || chr(10) || 'Add the park name, the trail, and the photographs from this visit when you are ready.',
    'parks',
    null,
    null,
    null,
    null,
    null,
    array['geothermal', 'short film'],
    true
  ),
  (
    'post-nancy-starter',
    'Add your first trip with Nancy',
    'This page is ready for the road trips and travels you share with Nancy. Write the story, add photographs, and drop in a short clip from the day.',
    'nancy',
    null,
    null,
    null,
    null,
    null,
    array['starter'],
    true
  ),
  (
    'post-overseas-starter',
    'Add your first overseas trip',
    'Use this entry for a city, a country, or a longer journey abroad. Add the place, the photographs, and any short films from the trip.',
    'overseas',
    null,
    null,
    null,
    null,
    null,
    array['starter'],
    true
  ),
  (
    'post-family-kids-starter',
    'Add a story with your three kids',
    'A quiet place for photographs, short clips, and notes from time with your three kids. Edit this entry or replace it with the first story you want to keep.',
    'family',
    'kids',
    null,
    null,
    null,
    null,
    array['starter'],
    true
  ),
  (
    'post-family-nancy-starter',
    'Add a story with Nancy, Reese, and brother',
    'A place for the blended family archive: Dale, Nancy, Reese, and brother. Add photographs, a short clip, and the story in your own words.',
    'family',
    'nancy-reese',
    null,
    null,
    null,
    null,
    array['starter'],
    true
  )
on conflict (id) do nothing;

insert into media (id, post_id, kind, mime, filename, width, height, duration, sort_order, static_src, static_poster)
values
  (
    'media-clip-1',
    'post-ride-country-road',
    'video',
    'video/mp4',
    'clip-1.mp4',
    1280,
    720,
    13.95,
    0,
    '/__cursor/assets/clip-1.mp4',
    '/__cursor/assets/clip-1-poster.jpg'
  ),
  (
    'media-clip-2',
    'post-park-steam-vent',
    'video',
    'video/mp4',
    'clip-2.mp4',
    1080,
    1920,
    9.58,
    0,
    '/__cursor/assets/clip-2.mp4',
    '/__cursor/assets/clip-2-poster.jpg'
  )
on conflict (id) do nothing;

insert into gear (id, name, brand, model, category, notes, starter, sort_order)
values
  (
    'gear-camera-starter',
    'Add the camera you carry',
    null,
    null,
    'camera',
    'Note the body, the lens, and why it comes with you on the road.',
    true,
    0
  ),
  (
    'gear-moto-starter',
    'Add the motorcycle you ride',
    null,
    null,
    'motorcycle',
    'Record the machine, the luggage, and the kit that stays on the bike.',
    true,
    1
  ),
  (
    'gear-travel-starter',
    'Add a piece of travel kit',
    null,
    null,
    'travel',
    'Bags, layers, and the small things that make a long day easier.',
    true,
    2
  ),
  (
    'gear-hiking-starter',
    'Add hiking gear',
    null,
    null,
    'hiking',
    'Boots, pack, and whatever you take onto a park trail.',
    true,
    3
  )
on conflict (id) do nothing;
