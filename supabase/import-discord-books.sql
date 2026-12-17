-- Historical club averages from the Discord channel (all scores are out of 10).
-- Run after schema.sql. The insert is safe to run more than once.
with discord_books (title, author, genre, club_rating, club_notes) as (
  values
    ('And Then There Were None', 'Agatha Christie', 'klasika', 6.5, null),
    ('Letnice', 'Autor neuveden', 'iné', 8.75, null),
    ('Premena', 'Franz Kafka', 'klasika', 4.25, null),
    ('A Short Stay in Hell', 'Steven L. Peck', 'iné', 9.5, null),
    ('Malý strom', 'Forrest Carter', 'klasika', 6.875, null),
    ('Zaklínač: Posledné želanie', 'Andrzej Sapkowski', 'fantasy', 8.6, null),
    ('Zaklínač: Meč osudu', 'Andrzej Sapkowski', 'fantasy', 9.25, null),
    ('Pád mesta Sarnath', 'H. P. Lovecraft', 'iné', 6.21, null),
    ('Pickmanov model', 'H. P. Lovecraft', 'iné', 6.7, null),
    ('Volanie Cthulhu', 'H. P. Lovecraft', 'iné', 5.7, null),
    (
      'Nezabíjajte vtáčika',
      'Harper Lee',
      'klasika',
      8.5,
      'Predbežný priemer z prvého stretnutia; kniha bola ponechaná na ďalšiu diskusiu.'
    )
)
insert into public.books (title, author, genre, club_rating, club_notes)
select d.title, d.author, d.genre, d.club_rating, d.club_notes
from discord_books d
where not exists (
  select 1
  from public.books b
  where lower(b.title) = lower(d.title)
    and lower(b.author) = lower(d.author)
);
