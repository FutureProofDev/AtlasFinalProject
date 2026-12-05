<?php
// Renders the login form and redirects already-authenticated users to the homepage.
require_once __DIR__ . '/../includes/bootstrap.php';

// Checking whether a user is already logged in
// Sends them to the homepage if they are
if (current_user()) {
    header('Location: /');
    exit;
}

// Setting the page title, class and extra CSS, then loading the shared folder
$pageTitle = 'Log in';
$bodyClass = 'page-inner';
$extraCss = ['/css/auth.css'];
require __DIR__ . '/../includes/header.php';
?>

<!-- Content for the login page (heading, login form, error message area, link to the register page) -->
<section class="container auth">
    <p class="eyebrow">Welcome back</p>
    <h1>Log in</h1>
    <p class="auth__note">Log in to see the places you have saved.</p>

    <form id="auth-form" class="auth__form" data-endpoint="/api/login.php">
        <label for="email">Email</label>
        <input class="field" id="email" name="email" type="email" autocomplete="email" required>

        <label for="password">Password</label>
        <input class="field" id="password" name="password" type="password" autocomplete="current-password" required>

        <p id="form-message" class="auth__message" role="alert"></p>
        <button id="auth-button" class="btn btn--primary" type="submit">Log in</button>
    </form>

    <p class="auth__switch">New here? <a href="/register.php">Create an account</a></p>
</section>

<?php
// Extra scripts needed for this page
$extraJs = ['/js/http.js', '/js/auth.js'];
require __DIR__ . '/../includes/footer.php';
