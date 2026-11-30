import { useAdmin } from './AdminApp.jsx';
import { ymd } from '../lib/util.js';

export default function Dashboard() {
  const { db, go } = useAdmin();
  const today = ymd(new Date());
  const stats = [
    ['schools', 'Schulen', db.schools.length],
    ['classes', 'Klassen', db.classes.length],
    ['students', 'Schüler', db.students.length],
    ['timetable', 'Stunden im Plan', db.lessons.length],
    ['subs', 'Änderungen heute', db.lesson_changes.filter((c) => c.date === today).length],
    ['announcements', 'Tagesnachrichten', db.announcements.length],
    ['messages', 'Mitteilungen', db.messages.length],
    ['absences', 'Offene Abwesenheiten', db.absences.filter((a) => a.status === 'open').length],
    ['exams', 'Termine', db.exams.filter((e) => e.date >= today).length],
    ['teachers', 'Lehrer', db.teachers.length],
  ];
  return (
    <div>
      <h1>Übersicht</h1>
      <p className="lead">Ausgewählte Schule: <b>{db.school?.name}</b> (oben links wechseln)</p>
      <div className="stat-grid">
        {stats.map(([id, l, n]) => (
          <div key={id} className="stat" onClick={() => go(id)}>
            <div className="n">{n}</div>
            <div className="l">{l}</div>
          </div>
        ))}
      </div>
      <div className="panel">
        <h2>So geht's</h2>
        <ol style={{ lineHeight: 1.8, margin: 0, paddingLeft: 20 }}>
          <li><b>Schulen:</b> Weitere Schulen anlegen und oben links auswählen. Alles Folgende gilt für die ausgewählte Schule.</li>
          <li><b>Klassen:</b> Klassen der Schule anlegen.</li>
          <li><b>Einstellungen & Logo:</b> App-Name und Logo festlegen (gilt für alle Schulen).</li>
          <li><b>Lehrer, Fächer, Räume:</b> Kürzel anlegen (Fächer mit Farbe).</li>
          <li><b>Schüler & Zugänge:</b> Schüler anlegen. Benutzername + Passwort werden erzeugt, zum Weitergeben kopieren oder drucken.</li>
          <li><b>Stundenpläne:</b> Stunden pro Schüler eintragen (oder von einem anderen Schüler übernehmen).</li>
          <li><b>Vertretung & Entfall:</b> Täglich Ausfälle und Vertretungen markieren.</li>
          <li><b>Tagesnachrichten / Mitteilungen:</b> Infos an alle oder ausgewählte Schüler senden.</li>
        </ol>
        <p className="muted" style={{ marginBottom: 0 }}>
          Schüler öffnen die App unter <b>{window.location.origin}</b> und können sie über „Teilen → Zum Home-Bildschirm“ als App installieren.
        </p>
      </div>
    </div>
  );
}
