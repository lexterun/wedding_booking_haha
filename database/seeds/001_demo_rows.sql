insert into public.service_categories (name, slug, description)
values
  ('Venue', 'venue', 'Wedding venues and event spaces'),
  ('Photography', 'photography', 'Wedding photography and videography'),
  ('Catering', 'catering', 'Wedding menus, catering, and beverage service'),
  ('Decoration', 'decoration', 'Floral design and venue decoration'),
  ('Planning', 'planning', 'Wedding planning and coordination'),
  ('Music and Entertainment', 'music-entertainment', 'DJs, bands, and live entertainment'),
  ('Beauty', 'beauty', 'Hair, makeup, and beauty preparation'),
  ('Transportation', 'transportation', 'Wedding cars and guest transportation'),
  ('Attire', 'attire', 'Wedding dresses and formal attire'),
  ('Cake and Desserts', 'cake-desserts', 'Wedding cakes and dessert tables')
on conflict (slug) do nothing;
