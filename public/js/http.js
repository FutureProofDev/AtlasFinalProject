// This file sends JSON to the server using XMLHTTPRequest

function postJSON(url, data, callback) {
    var request = new XMLHttpRequest();
    request.open('POST', url, true);
    request.setRequestHeader('Content-Type', 'application/json');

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