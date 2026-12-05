/* public/js/globe.js
   Controller: loads the data, handles drag / inertia / zoom / touch / keyboard /
   hover / click, and gives the page a small handle to control the globe.
   Needs, loaded first (in this order):
     /js/vendor/d3.min.js, /js/canvas-globe.js

   Usage (Sowah's home.js):
     var globe = AtlasGlobe.init(document.getElementById('globe'), {
       onSelect: function (code, name) { window.location.href = '/country.php?code=' + encodeURIComponent(code); }
     });
     globe.focusCountry('GHA');   // rotate to a country and highlight it
*/
(function () {                    // private module scope
  'use strict';                     // strict mode

  var MIN_ZOOM = 1;                 // default zoom floor
  var MAX_ZOOM = 6;                 // zoom ceiling
  var CLICK_MOVE_LIMIT = 5;          // px of movement that still counts as a click
  var RAD_TO_DEG = 180 / Math.PI;   // radians to degrees
  var VIEW_FILL = 0.96;              // must match the 0.96 in canvas-globe.js

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));   // bound value to [min, max]
  }

  // Wraps any angle into the range -180 to 180
  function wrapDegrees(deg) {
    return ((((deg + 180) % 360) + 360) % 360) - 180;   // double-modulo handles negative angles
  }

  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);   // user motion preference
  }

  // Returned when something is missing, so the page never crashes
  function noopController() {
    return {
      focusCountry: function () { return false; },   // no-op focus
      clearSelection: function () {},                  // no-op clear
      getSelected: function () { return null; },       // no selection
      destroy: function () {}                          // no-op cleanup
    };
  }

  function init(el, userOptions) {
    if (!el) {
      console.error('AtlasGlobe.init: no container element given.');   // warn if container missing
      return noopController();      // fallback when container missing
    }
    if (el.__atlasGlobe) return el.__atlasGlobe;   // already started on this element
    if (!window.d3 || !window.createCanvasGlobe) {
      console.error('AtlasGlobe: load /js/vendor/d3.min.js and /js/canvas-globe.js before /js/globe.js.');   // warn if load order wrong
      return noopController();      // fallback when deps missing
    }

    var options = {
      dataUrl: '/data/boundaries.json',   // GeoJSON country shapes
      initialCenter: [10, 15],       // [longitude, latitude] the globe starts facing
      onSelect: null,                // function (code, name)
      onReady: null,                 // function (controller)
      onError: null                  // function (error)
    };
    for (var key in userOptions) {
      if (Object.prototype.hasOwnProperty.call(userOptions, key)) options[key] = userOptions[key];   // apply user overrides
    }

    // ---------- Setup ----------
    if (window.getComputedStyle(el).position === 'static') el.style.position = 'relative';   // anchor absolute overlays

    var renderer = window.createCanvasGlobe(el);   // canvas renderer instance
    var canvas = renderer.canvas;   // <canvas> element
    canvas.setAttribute('tabindex', '0');   // allow keyboard focus
    canvas.setAttribute('aria-label',   // screen-reader control summary
      'Interactive globe. Arrow keys rotate, plus and minus zoom, Enter opens the country at the centre.');
    canvas.style.cssText =
      'position:absolute;left:0;top:0;width:100%;height:100%;touch-action:none;' +   // fill container, handle touch manually
      'opacity:0;transition:opacity 400ms ease;';   // fade in once loaded

    var tooltip = document.createElement('div');   // hover label element
    tooltip.className = 'globe-tooltip';   // style hook class
    tooltip.setAttribute('aria-hidden', 'true');   // screen readers use `live` instead
    tooltip.style.cssText = 'position:absolute;left:0;top:0;display:none;pointer-events:none;z-index:3;';   // float non-blocking label
    el.appendChild(tooltip);        // attach tooltip to container

    var live = document.createElement('div');      // polite live region
    live.className = 'visually-hidden';   // screen-reader-only class
    live.setAttribute('aria-live', 'polite');   // announce updates politely
    live.setAttribute('aria-atomic', 'true');   // read full region on change
    live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;';   // visually hidden box
    el.appendChild(live);           // attach live region

    var center = options.initialCenter;   // starting [lon, lat]
    renderer.setRotation([-center[0], -center[1], 0]);   // negate lon/lat to face center forward
    renderer.setZoom(1);            // start unzoomed

    // ---------- State ----------
    var destroyed = false;          // teardown guard
    var ready = false;              // true after boundaries load
    var pending = null;                 // a focusCountry call made before the data loaded
    var selectedCode = null;        // active CCA3 selection
    var pointers = new Map();           // active pointers: id -> {x, y}
    var gesture = null;                 // the current one-finger / mouse drag
    var pinchDistance = 0;          // previous two-finger distance
    var motionId = 0;                   // requestAnimationFrame id for inertia / tweens
    var hoverPoint = null;          // latest hover client {x, y}
    var hoverQueued = false;        // coalesces hover frames
    var centerTimer = 0;          // debounce timer for keyboard announcements
    var listeners = [];           // recorded listeners for cleanup

    function listen(target, type, fn, opts) {
      target.addEventListener(type, fn, opts);   // attach event listener
      listeners.push([target, type, fn, opts]);   // track for destroy()
    }

    // ---------- Small helpers ----------
    function announce(message) {
      live.textContent = message;   // push text to live region
    }

    function stopMotion() {
      if (motionId) {
        window.cancelAnimationFrame(motionId);   // cancel active inertia/tween
        motionId = 0;               // clear frame id
      }
    }

    function setZoomLevel(value) {
      renderer.setZoom(clamp(value, MIN_ZOOM, MAX_ZOOM));   // clamped zoom
    }

    // How many degrees of rotation equal one pixel of dragging at the current zoom
    function degreesPerPixel() {
      var radius = (Math.min(canvas.clientWidth, canvas.clientHeight) / 2) * VIEW_FILL * renderer.getZoom();   // projected radius in px
      return radius > 0 ? RAD_TO_DEG / radius : 0.25;   // fallback if size is 0
    }

    function rotateByPixels(dx, dy) {
      var k = degreesPerPixel();    // deg per px at current zoom
      var rot = renderer.getRotation();   // current [lon, lat, roll]
      renderer.setRotation([wrapDegrees(rot[0] + dx * k), rot[1] - dy * k, 0]);   // invert dy for screen Y
    }

    function rotateByDegrees(dLon, dLat) {
      var rot = renderer.getRotation();   // current [lon, lat, roll]
      renderer.setRotation([wrapDegrees(rot[0] + dLon), rot[1] + dLat, 0]);   // wrap longitude to [-180, 180]
    }

    function localPoint(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();   // canvas viewport box
      return { x: clientX - rect.left, y: clientY - rect.top, width: rect.width, height: rect.height };   // canvas-relative coords
    }

    // ---------- Hover and tooltip ----------
    function hideTooltip() {
      tooltip.style.display = 'none';   // hide tooltip element
      canvas.classList.remove('is-hover');   // remove hover cursor class
    }

    function clearHover() {
      hoverPoint = null;            // drop queued hover point
      renderer.setHovered(null);    // clear hovered feature
      hideTooltip();                // hide tooltip & hover state
    }

    function updateHover() {
      hoverQueued = false;          // allow next frame to queue
      if (destroyed || !ready || !hoverPoint) return;   // guard inactive/unready state
      var p = localPoint(hoverPoint.x, hoverPoint.y);   // canvas-local pointer coords
      var hit = renderer.hitTest(p.x, p.y);   // country under cursor or null
      renderer.setHovered(hit ? hit.code : null);   // highlight hovered country
      if (!hit) {
        hideTooltip();              // hide over ocean/outside
        return;                     // nothing more to position
      }
      canvas.classList.add('is-hover');   // mark country hover
      tooltip.textContent = hit.name;   // show country name
      tooltip.style.display = 'block';   // reveal to measure width
      var left = p.x + 14;          // default offset right of cursor
      if (left + tooltip.offsetWidth > p.width) left = p.x - tooltip.offsetWidth - 14;   // flip left near right edge
      tooltip.style.transform = 'translate(' + Math.max(0, left) + 'px,' + (p.y + 14) + 'px)';   // clamp left edge to 0
    }

    function queueHover(clientX, clientY) {
      hoverPoint = { x: clientX, y: clientY };   // save latest pointer coords
      if (hoverQueued) return;      // already scheduled this frame
      hoverQueued = true;           // mark frame pending
      window.requestAnimationFrame(updateHover);   // run hit-test next frame
    }

    // ---------- Selecting ----------
    function selectCode(code, name, fromUser) {
      selectedCode = code;          // store active selection
      renderer.setSelected(code);   // highlight selected country
      announce((name || code) + ' selected');   // screen-reader announcement
      if (fromUser && typeof options.onSelect === 'function') {
        try {
          options.onSelect(code, name);   // notify caller on user selection
        } catch (error) {
          console.error('AtlasGlobe onSelect callback failed:', error);   // don't break controller on callback error
        }
      }
    }

    function selectAt(clientX, clientY) {
      if (!ready) return;           // ignore before data loads
      var p = localPoint(clientX, clientY);   // canvas-local click point
      var hit = renderer.hitTest(p.x, p.y);   // hit-test clicked point
      if (hit) {
        selectCode(hit.code, hit.name, true);   // select hit country
      } else {
        selectedCode = null;        // clear selection on ocean/empty click
        renderer.setSelected(null);   // unhighlight in renderer
      }
    }

    function selectCentre() {
      if (!ready) return;           // ignore before data loads
      var hit = renderer.hitTest(canvas.clientWidth / 2, canvas.clientHeight / 2);   // hit-test canvas center
      if (hit) {
        selectCode(hit.code, hit.name, true);   // select centered country
      } else {
        announce('Open ocean at the centre. Rotate the globe to find a country.');   // announce empty center
      }
    }

    // ---------- Motion: inertia and animated rotation ----------
    function startInertia(samples, endTime) {
      if (reducedMotion()) return;  // respect reduced-motion preference
      var recent = samples.filter(function (s) { return endTime - s.t < 100; });   // samples from last 100ms
      if (recent.length < 2) return;   // need 2+ points for velocity
      var first = recent[0];        // oldest sample in window
      var last = recent[recent.length - 1];   // newest sample at release
      var dt = last.t - first.t;    // elapsed time in ms
      if (dt < 10) return;          // ignore near-instant sample pairs
      var vx = (last.x - first.x) / dt;      // pixels per millisecond
      var vy = (last.y - first.y) / dt;      // vertical velocity (px/ms)
      var speed = Math.hypot(vx, vy);   // pointer speed in px/ms
      if (speed < 0.05) return;     // ignore very slow drags
      if (speed > 3) { vx = (vx / speed) * 3; vy = (vy / speed) * 3; }   // cap max velocity at 3 px/ms

      var prev = performance.now();   // initial frame timestamp
      function step(now) {
        if (destroyed) return;      // stop if destroyed
        var frame = clamp(now - prev, 1, 50);   // clamped frame delta (ms)
        prev = now;                 // advance timestamp
        var decay = Math.exp(-frame / 500);   // exponential friction decay
        vx *= decay;                // damp horizontal velocity
        vy *= decay;                // damp vertical velocity
        rotateByPixels(vx * frame, vy * frame);   // advance globe rotation
        if (Math.hypot(vx, vy) < 0.01) {
          motionId = 0;             // stop when momentum is negligible
          return;                   // end RAF loop
        }
        motionId = window.requestAnimationFrame(step);   // schedule next frame
      }
      motionId = window.requestAnimationFrame(step);   // kick off inertia loop
    }

    function tweenTo(target, duration) {
      stopMotion();                 // cancel any running motion
      var from = renderer.getRotation();   // starting [lon, lat, roll]
      var dLon = wrapDegrees(target[0] - from[0]);     // always the short way round
      var dLat = target[1] - from[1];   // latitude delta
      var start = performance.now();   // tween start timestamp
      function step(now) {
        if (destroyed) return;      // stop if destroyed
        var t = clamp((now - start) / duration, 0, 1);   // normalized progress [0, 1]
        var eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;   // cubic ease-in-out
        renderer.setRotation([from[0] + dLon * eased, from[1] + dLat * eased, 0]);   // apply eased rotation
        motionId = t < 1 ? window.requestAnimationFrame(step) : 0;   // keep looping until done
      }
      motionId = window.requestAnimationFrame(step);   // kick off tween loop
    }

    function focus(code, opts) {
      var c = renderer.getCentroid(code);   // [lon, lat] centroid
      if (!c) return false;         // unknown country code
      stopMotion();                 // stop active inertia/tween
      clearHover();                 // hide tooltip/hover
      if (!opts || opts.select !== false) selectCode(code, renderer.getName(code), false);   // highlight unless select: false
      var target = [-c[0], -c[1], 0];   // rotation bringing centroid to front
      var from = renderer.getRotation();   // current rotation
      var dist = Math.hypot(wrapDegrees(target[0] - from[0]), target[1] - from[1]);   // angular distance
      if (reducedMotion() || dist < 0.5) {
        renderer.setRotation(target);   // snap immediately
      } else {
        tweenTo(target, clamp(400 + dist * 6, 500, 1500));   // smooth tween scaled by distance
      }
      return true;                  // focus succeeded
    }

    // ---------- Pointer input (mouse, touch, pen) ----------
    function pinchDist() {
      var pts = Array.from(pointers.values());   // active pointer coords
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);   // distance between first two pointers
    }

    function onPointerDown(e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;   // left click only for mouse
      stopMotion();                 // stop inertia/tween on grab
      clearHover();                 // clear hover while interacting
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }   // capture pointer outside canvas
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });   // track active pointer

      if (pointers.size === 1) {
        gesture = {                 // init single-pointer drag state
          startX: e.clientX, startY: e.clientY,   // press origin
          lastX: e.clientX, lastY: e.clientY,   // previous sample coords
          moved: false,             // becomes true past drag threshold
          samples: [{ t: e.timeStamp, x: e.clientX, y: e.clientY }]   // seed velocity samples
        };
      } else if (pointers.size === 2) {
        if (gesture) gesture.moved = true;       // two fingers is never a click
        pinchDistance = pinchDist();   // initial finger distance
        canvas.classList.add('is-dragging');   // mark active drag
      }
    }

    function onPointerMove(e) {
      var p = pointers.get(e.pointerId);   // look up pressed pointer
      if (!p) {
        // no button pressed: just hovering (mouse or pen)
        if (e.pointerType !== 'touch') queueHover(e.clientX, e.clientY);   // schedule hover hit-test
        return;                     // done with hover path
      }
      p.x = e.clientX;              // update pointer X
      p.y = e.clientY;              // update pointer Y

      if (pointers.size >= 2) {
        var d = pinchDist();        // current finger distance
        if (pinchDistance > 0 && d > 0) setZoomLevel(renderer.getZoom() * (d / pinchDistance));   // proportional pinch zoom
        pinchDistance = d;          // save for next move
        return;                     // done with pinch path
      }
      if (!gesture) return;         // guard missing gesture

      if (!gesture.moved) {
        var moved = Math.hypot(e.clientX - gesture.startX, e.clientY - gesture.startY);   // distance from press origin
        if (moved < CLICK_MOVE_LIMIT) return;   // still within click threshold
        gesture.moved = true;       // promote to drag
        canvas.classList.add('is-dragging');   // mark active drag
      }

      var dx = e.clientX - gesture.lastX;   // horizontal delta
      var dy = e.clientY - gesture.lastY;   // vertical delta
      gesture.lastX = e.clientX;    // update lastX
      gesture.lastY = e.clientY;    // update lastY
      rotateByPixels(dx, dy);       // rotate globe by delta

      gesture.samples.push({ t: e.timeStamp, x: e.clientX, y: e.clientY });   // record velocity sample
      while (gesture.samples.length > 2 && e.timeStamp - gesture.samples[0].t > 150) gesture.samples.shift();   // trim old samples
    }

    function onPointerUp(e) {
      if (!pointers.delete(e.pointerId)) return;   // remove pointer; bail if untracked
      try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }   // release capture safely

      if (pointers.size >= 1) {
        // one finger lifted after a pinch: carry on dragging with the other one
        var rest = Array.from(pointers.values())[0];   // remaining active pointer
        gesture = { startX: rest.x, startY: rest.y, lastX: rest.x, lastY: rest.y, moved: true, samples: [] };   // continue drag with remaining finger
        pinchDistance = 0;          // reset pinch distance
        return;                     // keep dragging
      }

      var g = gesture;              // capture completed gesture
      gesture = null;               // clear gesture state
      pinchDistance = 0;          // reset pinch distance
      canvas.classList.remove('is-dragging');   // remove dragging class
      if (!g || e.type !== 'pointerup') return;   // skip click/inertia on cancel

      if (!g.moved) {
        selectAt(e.clientX, e.clientY);   // treat small movement as click
      } else {
        startInertia(g.samples, e.timeStamp);   // flick into inertia
      }
    }

    function onPointerLeave(e) {
      if (!pointers.has(e.pointerId)) clearHover();   // only clear if not dragging this pointer
    }

    // ---------- Wheel zoom ----------
    function onWheel(e) {
      var zoom = renderer.getZoom();   // current zoom level
      // At the default zoom, scrolling down should scroll the PAGE (the stories are below).
      if (!e.ctrlKey && e.deltaY > 0 && zoom <= MIN_ZOOM + 0.001) return;   // let page scroll down at min zoom
      e.preventDefault();           // prevent page scroll while zooming
      stopMotion();                 // cancel active inertia/tween
      var delta = e.deltaY;         // raw vertical scroll delta
      if (e.deltaMode === 1) delta *= 16;          // line mode -> px
      else if (e.deltaMode === 2) delta *= 100;    // page mode -> px
      var factor = Math.exp(-delta * (e.ctrlKey ? 0.01 : 0.0015));   // smooth zoom scale factor
      setZoomLevel(zoom * factor);  // apply new zoom
      queueHover(e.clientX, e.clientY);   // refresh hover under cursor
    }

    // ---------- Keyboard ----------
    function scheduleCentreAnnouncement() {
      window.clearTimeout(centerTimer);   // reset pending timer
      centerTimer = window.setTimeout(function () {
        if (destroyed || !ready) return;   // skip if destroyed/unready
        var hit = renderer.hitTest(canvas.clientWidth / 2, canvas.clientHeight / 2);   // check center country
        announce(hit ? hit.name + ' is at the centre. Press Enter to open it.' : 'Open ocean at the centre.');   // speak center status
      }, 500);                      // debounce 500ms after arrow press
    }

    function onKeyDown(e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;   // ignore modified keys
      var step = 10 / renderer.getZoom();            // smaller step when zoomed in
      var handled = true;           // assume handled unless default
      switch (e.key) {
        case 'ArrowLeft':  rotateByDegrees(step, 0); break;   // rotate left
        case 'ArrowRight': rotateByDegrees(-step, 0); break;  // rotate right
        case 'ArrowUp':    rotateByDegrees(0, -step); break;  // tilt up
        case 'ArrowDown':  rotateByDegrees(0, step); break;   // tilt down
        case '+':
        case '=':          setZoomLevel(renderer.getZoom() * 1.25); break;   // zoom in 1.25x
        case '-':
        case '_':          setZoomLevel(renderer.getZoom() / 1.25); break;   // zoom out 1.25x
        case 'Enter':
        case ' ':          selectCentre(); handled = true; break;   // select centered country
        case 'Escape':     selectedCode = null; renderer.setSelected(null); break;   // clear selection
        default:           handled = false;   // let browser handle other keys
      }
      if (!handled) return;         // ignore unhandled keys
      e.preventDefault();           // prevent page scroll/default action
      stopMotion();                 // stop active inertia/tween
      if (e.key.indexOf('Arrow') === 0) scheduleCentreAnnouncement();   // announce after arrow rotation
    }

    // ---------- Wire up ----------
    listen(canvas, 'pointerdown', onPointerDown);   // bind pointer press
    listen(canvas, 'pointermove', onPointerMove);   // bind pointer move
    listen(canvas, 'pointerup', onPointerUp);       // bind pointer release
    listen(canvas, 'pointercancel', onPointerUp);   // bind pointer cancel
    listen(canvas, 'pointerleave', onPointerLeave); // bind pointer leave
    listen(canvas, 'wheel', onWheel, { passive: false });   // allow preventDefault()
    listen(canvas, 'keydown', onKeyDown);           // bind keyboard input

    // ---------- The handle returned to the page ----------
    function destroy() {
      if (destroyed) return;        // idempotent teardown
      destroyed = true;             // mark destroyed
      stopMotion();                 // cancel running motion
      window.clearTimeout(centerTimer);   // clear pending announcement timer
      listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });   // detach listeners
      listeners = [];               // clear listener list
      renderer.destroy();           // clean up renderer & ResizeObserver
      if (tooltip.parentNode) tooltip.parentNode.removeChild(tooltip);   // remove tooltip node
      if (live.parentNode) live.parentNode.removeChild(live);   // remove live region node
      delete el.__atlasGlobe;       // remove element reference
    }

    var controller = {
      // Rotate to a country and highlight it. Returns true if the request was accepted.
      // opts.select === false rotates without highlighting.
      focusCountry: function (code, opts) {
        if (destroyed) return false;   // reject if destroyed
        code = String(code || '').toUpperCase();   // normalize CCA3 code
        if (!ready) {
          pending = { code: code, opts: opts };   // queue until data loads
          return true;              // request accepted
        }
        return focus(code, opts);   // focus right away
      },
      clearSelection: function () {
        if (destroyed) return;      // ignore if destroyed
        selectedCode = null;        // clear selected code
        renderer.setSelected(null);   // unhighlight in renderer
      },
      getSelected: function () { return selectedCode; },   // return current selection
      destroy: destroy              // expose cleanup method
    };
    el.__atlasGlobe = controller;   // expose handle on container

    // ---------- Load the country shapes ----------
    function showError(error) {
      console.error('AtlasGlobe: could not load the globe.', error);   // log load error
      announce('The interactive globe could not be loaded. Use the search box or the story links instead.');   // announce fallback
      if (typeof options.onError === 'function') options.onError(error);   // call error hook
    }

    fetch(options.dataUrl, { credentials: 'same-origin' })   // fetch GeoJSON boundaries
      .then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status + ' for ' + options.dataUrl);   // fail on HTTP error
        return response.json();     // parse JSON payload
      })
      .then(function (data) {
        if (destroyed) return;      // abort if destroyed mid-fetch
        renderer.setFeatures(data);   // load GeoJSON into renderer
        ready = true;                 // mark ready for interaction
        canvas.style.opacity = '1';   // fade canvas in

        var placeholder = el.querySelector('.globe-placeholder');   // find loading placeholder
        if (placeholder) {
          placeholder.style.transition = 'opacity 400ms ease';   // fade-out transition
          placeholder.style.opacity = '0';   // trigger fade-out
          window.setTimeout(function () {
            if (placeholder.parentNode) placeholder.parentNode.removeChild(placeholder);   // remove after fade
          }, 450);                  // wait past 400ms fade
        }

        if (pending) {
          focus(pending.code, pending.opts);   // run queued focusCountry call
          pending = null;           // clear queued request
        }
        if (typeof options.onReady === 'function') options.onReady(controller);   // notify ready hook
      })
      .catch(showError);            // handle fetch/parse/HTTP errors

    return controller;              // return public handle
  }

  window.AtlasGlobe = { init: init };   // public entry point
})();