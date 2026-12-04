// Controls the responsive navigation, scroll styling, and CSRF-protected logout.
(function () {
    'use strict';

    const header = document.querySelector(' .site-header');
    const toggle = document.querySelector(' .nav-toggle');
    const nav = document.getElementById('site-nav');
    if (!header || !toggle || !nav) return; // if page doesn't have a header, nothing happens


    function setOpen(open) {
        nav.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', String(open));
        document.body.classList.toggle('nav-open', open);
    }

    function isOpen() {
        return nav.classList.contains('is-open');
    }

    toggle.addEventListener('click', () => setOpen(!isOpen()));

    //Escape closes the menu and returns focus to the button
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && isOpen()) {
            setOpen(false);
            toggle.focus();
        }
    });

    //Clicking anywhere outside the header closes it
    document.addEventListener('click', (event) => {
        if(isOpen() && !header.contains(event.target)) setOpen(false);
    })

    // CHoosing a link closes it 
    nav.addEventListener('click', (event) => {
        if (event.target.closest('a')) setOpen(false);
    });

    // If the window is widened past the mobile breakpoint, reset the state
    window.matchMedia('(min-width: 721px)').addEventListener('change', (event) => {
        if (event.matches) setOpen(false);
    });

    /* Header Gains a Background on Scroll */
    function updateScrolled() {
        header.classList.toggle('is-scrolled', window.scrollY > 12);
    }
    window.addEventListener('scroll', updateScrolled, {passive: true});
    updateScrolled(); // run once on load, in case the page opens already scrolled


    /* Log out Button */
    const logoutBtn = document.querySelector('[data-logout]');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            logoutBtn.disabled = true;
            try {
                // Desmond's endpoint. Credentials are sentso the session cookie goes with it.
                const response = await fetch('/api/logout.php', {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers: { 'X-CSRF-Token': csrfToken() },
                });
                if (!response.ok) throw new Error('Logout failed');
                window.location.href = '/';
            } catch (error) {
                logoutBtn.disabled = false;
                console.error(error);
            }
        });
    }

    // Reads the CSRF token from a <meta> tag 
    function csrfToken() {
        const meta = document.querySelector('meta[name="csrf-token"]');
        return meta ? meta.content : '';
    }
})();