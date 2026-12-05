// Keeps the signed-in user's saved-item state in sync with the API.
import { getSession, request, mutate } from './request.js'; let items = [];
let user = null;
export async function loadSaved() {
  const session = await getSession();
  user = session.user;
  items = user ? (await request('api/saved.php')).items : [];
  return [...items];
}
export function isSaved(key) { return items.some(item => item.key === key); }
function loginRequired() {
  const target = `country.php?code=${new URLSearchParams(location.search).get('code') || 'GHA'}`;
  location.href = 'login.php?returnTo=' + encodeURIComponent(target);
}
export async function toggleSaved(item) {
  if (!user) { loginRequired(); return; }
  const result = await mutate('api/saved.php', isSaved(item.key) ? 'DELETE' : 'POST', { key: item.key });
  items = result.items;
}
export async function removeSaved(key) {
  const result = await mutate('api/saved.php', 'DELETE', { key });
  items = result.items;
}