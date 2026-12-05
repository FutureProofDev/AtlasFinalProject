<?php
// Renders the account-creation form and redirects authenticated users to the homepage.
require_once __DIR__ . '/../includes/bootstrap.php';

// User is already logged in so there is nothing to do here
if (current_user()) {
    header('Location: /');
    exit;
}

// Setting the page title, body class and extra CSS, then loading the shared header
$pageTitle = 'Create an account';
$bodyClass = 'page-inner';
$extraCss = ['/css/auth.css'];
require __DIR__ . '/../includes/header.php';
?>

<!-- Content for the register page -->
<section class="container auth">
    <p class="eyebrow">Your personal atlas</p>
    <h1>Create an account</h1>
    <p class="auth__note">Save countries and sites, and find them again on any device.</p>

    <form id="auth-form" class="auth__form" data-endpoint="/api/register.php">
        <label for="name">Name</label>
        <input class="field" id="name" name="name" type="text" autocomplete="name" required>

        <label for="email">Email</label>
        <input class="field" id="email" name="email" type="email" autocomplete="email" required>

        <label for="password">Password (8 to 72 characters)</label>
        <input class="field" id="password" name="password" type="password" autocomplete="new-password" required>

        <label for="confirmation">Confirm password</label>
        <input class="field" id="confirmation" name="confirmation" type="password" autocomplete="new-password" required>

        <p id="form-message" class="auth__message" role="alert"></p>
        <button id="auth-button" class="btn btn--primary" type="submit">Create account</button>
    </form>

    <p class="auth__switch">Already registered? <a href="/login.php">Log in</a></p>
</section>

<?php
// List of extra scripts this page needs
$extraJs = ['/js/http.js', '/js/auth.js'];
require __DIR__ . '/../includes/footer.php';
