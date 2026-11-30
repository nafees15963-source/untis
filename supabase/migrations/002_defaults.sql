-- Standard-Einstellungen, Zeitraster, Fächer, Lehrer und Räume (alles im Admin-Panel änderbar)

insert into settings (id, data) values (1, jsonb_build_object(
  'school_name', 'Lauenburgische Gelehrtenschule',
  'app_name', 'Stundenplan',
  'logo', null,
  'version', '4.9.2',
  'server_version', '2027.5.4',
  'whats_new', jsonb_build_object('show', true, 'title', 'Was gibt es Neues',
      'text', 'Die App hat einen neuen Look und ein neues Icon:', 'show_logo', true),
  'links', jsonb_build_object('help', '', 'jobs', '', 'agb', '', 'privacy', '', 'licenses', '', 'rate', '', 'website', ''),
  'start_links', jsonb_build_array(
      jsonb_build_object('title', 'Schuljahreskalender', 'icon', 'book', 'url', 'internal:calendar'),
      jsonb_build_object('title', 'itslearning', 'icon', 'layers', 'url', 'https://itslearning.com'))
)) on conflict (id) do nothing;

insert into periods (sort, label, start_time, end_time) values
  (1, '1', '07:55', '08:40'), (2, '2', '08:45', '09:30'),
  (3, '3', '09:50', '10:35'), (4, '4', '10:35', '11:20'),
  (5, '5', '11:40', '12:25'), (6, '6', '12:30', '13:15'),
  (7, 'Mittag', '13:15', '14:00'),
  (8, '7', '14:05', '14:50'), (9, '8', '14:50', '15:35'),
  (10, '10.', '15:35', '16:00'), (11, '11.', '16:00', '17:00'), (12, '12.', '17:00', '18:00'),
  (13, '13.', '18:00', '19:00'), (14, '14.', '19:00', '20:00'), (15, '15.', '20:00', '21:00'),
  (16, '16.', '21:00', '22:00');

insert into subjects (short, name, color) values
  ('Mat', 'Mathematik', '#00e1f0'), ('Ges', 'Geschichte', '#c99a55'), ('Deu', 'Deutsch', '#ff1c1c'),
  ('Eng', 'Englisch', '#1a73f0'), ('Spo', 'Sport', '#ff6fb5'), ('Bio', 'Biologie', '#7de04a'),
  ('Phy', 'Physik', '#7ef2ff'), ('Geo', 'Geographie', '#fff1a8'), ('Spa', 'Spanisch', '#6fe08c'),
  ('BO', 'Berufsorientierung', '#19cc52'), ('Phil', 'Philosophie', '#8a0a8a'), ('Mus', 'Musik', '#f5aaf0'),
  ('WiPo', 'Wirtschaft/Politik', '#74f3d2'), ('AG_Grie', 'AG Griechisch', '#d9d9d9');

insert into teachers (short, name) values
  ('Hag', null), ('Scn', 'Schneider'), ('Sob', null), ('Bro', null), ('Scm', null), ('LeA', null),
  ('Rmd', null), ('Man', null), ('Som', null), ('Sit', null), ('Thm', null), ('Bra', null), ('Gör', null);

insert into rooms (short, name) values
  ('K 0.6', 'K 0.6'), ('K 0.1', 'K 0.1'), ('K 0.5', 'K 0.5'), ('K 1.2', 'K 1.2'), ('Sp1', 'Sporthalle 1'),
  ('Bio1', 'Biologieraum 1'), ('Phy3', 'Physikraum 3'), ('K 0.29', 'K 0.29'), ('K 2.7', 'K 2.7'),
  ('K 1.16', 'K 1.16'), ('Mus1', 'Musikraum 1 (035)'), ('Ku2', 'Kunstraum 2'), ('K 1.11', 'K 1.11');
