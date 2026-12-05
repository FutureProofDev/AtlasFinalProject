// Sends JSON requests to the server and passes parsed responses to the caller.

function postJSON(url, data, callback) {
    var request = new XMLHttpRequest();
    request.open('POST', url, true);
    request.setRequestHeader('Content-Type', 'application/json');

    // Turning JSON text into an object, and passing the status and reply to the callback function
    request.onreadystatechange = function () {
        if (this.readyState == 4) {
            var reply = {};
            try {
                reply = JSON.parse(this.responseText);
            } catch (error) {
                reply = {};
            }
            callback(this.status, reply);
        }
    };

    request.send(JSON.stringify(data));
}