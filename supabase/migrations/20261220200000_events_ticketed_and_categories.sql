alter table public.activities
  add column if not exists event_ticketed boolean not null default true;

insert into public.categories (name, slug, category_type, sort_order)
select v.name, v.slug, 'event', v.sort_order
from (values
  ('Beach parties', 'beach-parties', 10),
  ('Music festivals', 'music-festivals', 20),
  ('Cultural shows', 'cultural-shows', 30),
  ('Perahera', 'perahera', 40),
  ('New Year & Vesak', 'new-year-vesak', 50),
  ('Food & night markets', 'food-night-markets', 60),
  ('Sports & fitness', 'sports-fitness', 70),
  ('Wellness evenings', 'wellness-retreats', 80),
  ('Art & film', 'art-film', 90),
  ('Community gatherings', 'community-gatherings', 100)
) as v(name, slug, sort_order)
where not exists (
  select 1 from public.categories c where c.slug = v.slug
);
