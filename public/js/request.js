// Small fetch helpers for the signed-in API, used by storage.js (an ES module).
let csrfToken = '';

async function readReply(response) {
    let body = {};
    try { body = await response.json(); } catch (error) { body = {}; }

    if (!response.ok) {
        const error = new Error(body.error || 'Request failed (' + response.status + ').');
        error.status = response.status;          // country.js checks for 401
        throw error;
    }
    return body;
}

// Who is logged in? Also remembers the CSRF token for later changes.
export async function getSession() {
    const session = await readReply(
        await fetch('/api/session.php', { credentials: 'same-origin' })
    );
    csrfToken = session.csrf || '';
    return session;
}

// Read something from the API.
export async function request(path) {
    return readReply(await fetch(path, { credentials: 'same-origin' }));
}

// Change something (POST or DELETE) with the security token attached.
export async function mutate(path, method, data) {
    if (!csrfToken) await getSession();
    return readReply(await fetch(path, {
        method,
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
        body: JSON.stringify(data),
    }));
}