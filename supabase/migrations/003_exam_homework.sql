-- Prüfungen (orange) und Hausaufgaben pro Stunde/Tag, Link pro Stunde
alter table lesson_changes drop constraint if exists lesson_changes_type_check;
alter table lesson_changes add constraint lesson_changes_type_check
  check (type in ('cancel', 'substitution', 'room', 'info', 'exam', 'none'));
alter table lesson_changes add column if not exists exam_title text;
alter table lesson_changes add column if not exists homework text;
alter table lessons add column if not exists link_url text;
