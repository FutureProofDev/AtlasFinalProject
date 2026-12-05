// Submits login and registration forms through the shared JSON request helper

var form = document.getElementById('auth-form');
var message = document.getElementById('form-message');
var button = document.getElementById('auth-button');

form.onsubmit = function () {
    message.textContent = '';
    button.disabled = true;

    // Put every named field of the form into one object
    var data = {};
    for(var i = 0; i < form.elements.length; i++){
        var field = form.elements[i];
        if (field.name) data[field.name] = field.value;
    }

    // Sending the form to the server, redirects the user on success or shows an error message on failure
    postJSON(form.getAttribute('data-endpoint'), data, function (status, reply){
        if (status == 200 || status == 201) {
            window.location.href = returnTarget();
        }
        else{
            message.textContent = reply.error || 'Something went wrong. Please try again.';
            button.disabled = false;
        }
    });

    return false; // stops the browser sending the form the normal way (normal way presents a blank webpage with json code)
};

// After success, go back to the page they wanted, otherwise home
function returnTarget() {
    var match = window.location.search.match(/returnTo=([^&]+)/);
    if (match) {
        var target = decodeURIComponent(match[1]);
        // Only same-site pages, with an optional ?code=XXX. Stops open redirects.
        if (/^[A-Za-z0-9_.]+(\?code=[A-Z]{3})?$/.test(target)) return '/' + target;
    }
    return '/';
}