// ينشر إشعارات لوحة الإدارة في docs/notifications.json الذي يفحصه تطبيق أندرويد دورياً.
// قائمة الانتظار تُكتب في جدول chat_messages بجلسة خاصة لا تظهر في المتجر ولا في الدردشة.
import fs from 'node:fs';

const REST = `${process.env.SUPABASE_URL}/rest/v1`;
const KEY = process.env.SUPABASE_ANON_KEY;
const SESSION = '__alhamd_app_notifications__';
const HEADERS = {
  apikey: KEY,
  Authorization: `Bearer ${KEY}`,
  'Content-Type': 'application/json',
};

if (!KEY || !process.env.SUPABASE_URL) {
  console.error('Missing Supabase configuration');
  process.exit(1);
}

const res = await fetch(
  `${REST}/chat_messages?session_id=eq.${SESSION}&order=id.asc&limit=20`,
  { headers: HEADERS }
);
if (!res.ok) {
  console.error('Failed to read notification queue:', res.status, await res.text());
  process.exit(1);
}
const rows = await res.json();
if (!Array.isArray(rows) || rows.length === 0) {
  console.log('No queued notifications.');
  process.exit(0);
}

const file = 'docs/notifications.json';
let notifications = [];
try {
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  notifications = Array.isArray(parsed) ? parsed : Array.isArray(parsed.notifications) ? parsed.notifications : [];
} catch {
  notifications = [];
}
const seen = new Set(notifications.map((n) => String(n.id)));
let added = 0;

for (const row of rows) {
  let item;
  try {
    item = JSON.parse(row.message);
  } catch {
    continue;
  }
  const id = String(item.id || '');
  const title = String(item.title || '').trim().slice(0, 80);
  const body = String(item.body || '').trim().slice(0, 600);
  const url = String(item.url || '/alhamd-store/').trim().slice(0, 300);
  if (!id || !title || seen.has(id)) continue;
  notifications.push({ id, title, body, url });
  seen.add(id);
  added += 1;
}

fs.writeFileSync(
  file,
  JSON.stringify({ notifications: notifications.slice(-30) }, null, 2) + '\n',
  'utf8'
);

const ids = rows.map((r) => r.id).join(',');
const del = await fetch(`${REST}/chat_messages?id=in.(${ids})`, {
  method: 'DELETE',
  headers: HEADERS,
});
if (!del.ok) {
  console.error('Failed to clear notification queue:', del.status, await del.text());
  process.exit(1);
}
console.log(`Published ${added} notification(s) and cleared ${rows.length} queue row(s).`);
