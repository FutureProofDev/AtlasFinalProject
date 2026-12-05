// Keeps the signed-in user's saved-item state in sync with the API.
import { getSession, request, mutate } from './request.js'; 

//The database remains the persistent source of saved items

let items = [];
let user = null;

//Loaduser's saved items from the server when signed in
export async function loadSaved() {
  const session = await getSession();
  user = session.user;

  //visitors who are not signed in will not have any saved items, so return an empty array. 
  //Otherwise, request the user's saved items from the server.
  items = user ? (await request('api/saved.php')).items : [];
  return [...items];
}

//Checks whether the local collection contains a matching item key. Returns true if the item is saved, false if not.
export function isSaved(key) { return items.some(item => item.key === key); }

//Sends the visitor to the login page if they are not signed in. After signing in, they will be redirected back to the country page they were viewing.
function loginRequired() {
  const target = `country.php?code=${new URLSearchParams(location.search).get('code') || 'GHA'}`;
  location.href = 'login.php?returnTo=' + encodeURIComponent(target);
}

//saves or unsaves an item by sending a request to the server. 
// If the visitor is not signed in, they will be redirected to the login page.
export async function toggleSaved(item) {
  if (!user) { loginRequired(); return; }
  const result = await mutate('api/saved.php', isSaved(item.key) ? 'DELETE' : 'POST', { key: item.key });
  items = result.items;
}

//removes an item from the saved collection by sending a request to the server.
export async function removeSaved(key) {
  const result = await mutate('api/saved.php', 'DELETE', { key });
  items = result.items;
}