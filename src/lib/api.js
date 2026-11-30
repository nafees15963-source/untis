const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://hebjwlxpgkxrqzmmuewy.supabase.co';
// Öffentlicher (publishable) Schlüssel – darf im Browser stehen. Alle Daten sind per RLS gesperrt
// und nur über die Token-geprüften RPC-Funktionen erreichbar.
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_YSz6uPFUpoUOXGocdNNGsw_7JFSAHzM';

const MESSAGES = {
  INVALID_LOGIN: 'Benutzername oder Passwort ist falsch.',
  NOT_AUTHENTICATED: 'Sitzung abgelaufen. Bitte erneut anmelden.',
  WRONG_PASSWORD: 'Das aktuelle Passwort ist falsch.',
  PASSWORD_TOO_SHORT: 'Das neue Passwort ist zu kurz.',
};

export class ApiError extends Error {
  constructor(code, raw) {
    super(MESSAGES[code] || raw || 'Unbekannter Fehler');
    this.code = code;
  }
}

export async function rpc(fn, args = {}) {
  let res;
  try {
    res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    });
  } catch {
    throw new ApiError('NETWORK', 'Keine Verbindung zum Server.');
  }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    const msg = (data && data.message) || '';
    const code = Object.keys(MESSAGES).find((k) => msg.includes(k)) || msg;
    if (msg.includes('students_username_idx')) throw new ApiError('DUP', 'Dieser Benutzername ist bereits vergeben.');
    throw new ApiError(code, msg);
  }
  return data;
}
