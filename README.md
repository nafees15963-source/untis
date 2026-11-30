# Stundenplan Web-App

Web-App (PWA) für Schüler mit Startseite, Stundenplan, Mitteilungen und Profil sowie einem Admin-Panel unter `/admin`.
Daten liegen in Supabase.

## Mehrere Schulen

Im Admin-Panel oben links wählst du die Schule. Klassen, Schüler, Lehrer, Fächer, Räume, Zeitraster, Stundenpläne,
Nachrichten und Termine gehören jeweils zu einer Schule. Stunden, Nachrichten und Termine kannst du ganzen Klassen
zuweisen. Schüler, die später in die Klasse kommen, bekommen sie automatisch.

## Aufbau

- `src/app/`: Schüler-App (fürs Handy, Liquid-Glass-Tableiste, Dark Mode)
- `src/admin/`: Admin-Panel (`/admin`)
- `supabase/migrations/`: Datenbank-Schema (Tabellen, Sicherheit, Funktionen)

## Sicherheit

- Alle Tabellen sind per Row Level Security gesperrt. Der öffentliche (publishable) Schlüssel kann keine Tabellen direkt lesen.
- Schüler und Admin melden sich über Datenbank-Funktionen an. Passwörter werden mit bcrypt gehasht, Sitzungen laufen über Zufalls-Tokens.
- Im Code stehen **keine** geheimen Schlüssel und **kein** Datenbank-Passwort.

## Auf Vercel veröffentlichen

1. Auf vercel.com „Add New → Project“ wählen und dieses GitHub-Repository importieren.
2. Framework: **Vite**, Build-Befehl `npm run build`, Ausgabeordner `dist` (wird automatisch erkannt).
3. Optional unter Environment Variables `VITE_SUPABASE_URL` und `VITE_SUPABASE_KEY` setzen (Standardwerte sind bereits eingebaut).
4. Auf „Deploy“ klicken.

- Schüler-App: `https://<deine-domain>/`
- Admin-Panel: `https://<deine-domain>/admin`

## Auf dem iPhone installieren

Seite in Safari öffnen, dann **Teilen → Zum Home-Bildschirm**. Name und Icon kommen aus den Admin-Einstellungen.

## Lokal entwickeln

```bash
npm install
npm run dev
```

## Datenbank neu aufsetzen

Die SQL-Dateien in `supabase/migrations/` der Reihe nach im Supabase SQL Editor ausführen. Danach einen Admin anlegen:

```sql
insert into admins (username, pw_hash)
values ('admin', extensions.crypt('DEIN-PASSWORT', extensions.gen_salt('bf')));
```
