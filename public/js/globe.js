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
(function () {
  'use strict';

  var MIN_ZOOM = 1;
  var MAX_ZOOM = 6;
  var CLICK_MOVE_LIMIT = 5;          // px of movement that still counts as a click
  var RAD_TO_DEG = 180 / Math.PI;
  var VIEW_FILL = 0.96;              // must match the 0.96 in canvas-globe.js

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  // Wraps any angle into the range -180 to 180
  function wrapDegrees(deg) {
    return ((((deg + 180) % 360) + 360) % 360) - 180;
  }

  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  // Returned when something is missing, so the page never crashes
  function noopController() {
    return {
      focusCountry: function () { return false; },
      clearSelection: function () {},
      getSelected: function () { return null; },
      destroy: function () {}
    };
  }

  function init(el, userOptions) {
    if (!el) {
      console.error('AtlasGlobe.init: no container element given.');
      return noopController();
    }
    if (el.__atlasGlobe) return el.__atlasGlobe;   // already started on this element
    if (!window.d3 || !window.createCanvasGlobe) {
      console.error('AtlasGlobe: load /js/vendor/d3.min.js and /js/canvas-globe.js before /js/globe.js.');
      return noopController();
    }

    var options = {
      dataUrl: '/data/boundaries.json',
      initialCenter: [10, 15],       // [longitude, latitude] the globe starts facing
      onSelect: null,                // function (code, name)
      onReady: null,                 // function (controller)
      onError: null                  // function (error)
    };
    for (var key in userOptions) {
      if (Object.prototype.hasOwnProperty.call(userOptions, key)) options[key] = userOptions[key];
    }

    // ---------- Setup ----------
    if (window.getComputedStyle(el).position === 'static') el.style.position = 'relative';

    var renderer = window.createCanvasGlobe(el);
    var canvas = renderer.canvas;
    canvas.setAttribute('tabindex', '0');
    canvas.setAttribute('aria-label',
      'Interactive globe. Arrow keys rotate, plus and minus zoom, Enter opens the country at the centre.');
    canvas.style.cssText =
      'position:absolute;left:0;top:0;width:100%;height:100%;touch-action:none;' +
      'opacity:0;transition:opacity 400ms ease;';

    var tooltip = document.createElement('div');
    tooltip.className = 'globe-tooltip';
    tooltip.setAttribute('aria-hidden', 'true');
    tooltip.style.cssText = 'position:absolute;left:0;top:0;display:none;pointer-events:none;z-index:3;';
    el.appendChild(tooltip);

    var live = document.createElement('div');
    live.className = 'visually-hidden';
    live.setAttribute('aria-live', 'polite');
    live.setAttribute('aria-atomic', 'true');
    live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;';
    el.appendChild(live);

    var center = options.initialCenter;
    renderer.setRotation([-center[0], -center[1], 0]);
    renderer.setZoom(1);

    // ---------- State ----------
    var destroyed = false;
    var ready = false;
    var pending = null;                 // a focusCountry call made before the data loaded
    var selectedCode = null;
    var pointers = new Map();           // active pointers: id -> {x, y}
    var gesture = null;                 // the current one-finger / mouse drag
    var pinchDistance = 0;
    var motionId = 0;                   // requestAnimationFrame id for inertia / tweens
    var hoverPoint = null;
    var hoverQueued = false;
    var centerTimer = 0;
    var listeners = [];

    function listen(target, type, fn, opts) {
      target.addEventListener(type, fn, opts);
      listeners.push([target, type, fn, opts]);
    }

    // ---------- Small helpers ----------
    function announce(message) {
      live.textContent = message;
    }

    function stopMotion() {
      if (motionId) {
        window.cancelAnimationFrame(motionId);
        motionId = 0;
      }
    }

    function setZoomLevel(value) {
      renderer.setZoom(clamp(value, MIN_ZOOM, MAX_ZOOM));
    }

    // How many degrees of rotation equal one pixel of dragging at the current zoom
    function degreesPerPixel() {
      var radius = (Math.min(canvas.clientWidth, canvas.clientHeight) / 2) * VIEW_FILL * renderer.getZoom();
      return radius > 0 ? RAD_TO_DEG / radius : 0.25;
    }

    function rotateByPixels(dx, dy) {
      var k = degreesPerPixel();
      var rot = renderer.getRotation();
      renderer.setRotation([wrapDegrees(rot[0] + dx * k), rot[1] - dy * k, 0]);
    }

    function rotateByDegrees(dLon, dLat) {
      var rot = renderer.getRotation();
      renderer.setRotation([wrapDegrees(rot[0] + dLon), rot[1] + dLat, 0]);
    }

    function localPoint(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top, width: rect.width, height: rect.height };
    }

    // ---------- Hover and tooltip ----------
    function hideTooltip() {
      tooltip.style.display = 'none';
      canvas.classList.remove('is-hover');
    }

    function clearHover() {
      hoverPoint = null;
      renderer.setHovered(null);
      hideTooltip();
    }

    function updateHover() {
      hoverQueued = false;
      if (destroyed || !ready || !hoverPoint) return;
      var p = localPoint(hoverPoint.x, hoverPoint.y);
      var hit = renderer.hitTest(p.x, p.y);
      renderer.setHovered(hit ? hit.code : null);
      if (!hit) {
        hideTooltip();
        return;
      }
      canvas.classList.add('is-hover');
      tooltip.textContent = hit.name;
      tooltip.style.display = 'block';
      var left = p.x + 14;
      if (left + tooltip.offsetWidth > p.width) left = p.x - tooltip.offsetWidth - 14;
      tooltip.style.transform = 'translate(' + Math.max(0, left) + 'px,' + (p.y + 14) + 'px)';
    }

    function queueHover(clientX, clientY) {
      hoverPoint = { x: clientX, y: clientY };
      if (hoverQueued) return;
      hoverQueued = true;
      window.requestAnimationFrame(updateHover);
    }

    // ---------- Selecting ----------
    function selectCode(code, name, fromUser) {
      selectedCode = code;
      renderer.setSelected(code);
      announce((name || code) + ' selected');
      if (fromUser && typeof options.onSelect === 'function') {
        try {
          options.onSelect(code, name);
        } catch (error) {
          console.error('AtlasGlobe onSelect callback failed:', error);
        }
      }
    }

    function selectAt(clientX, clientY) {
      if (!ready) return;
      var p = localPoint(clientX, clientY);
      var hit = renderer.hitTest(p.x, p.y);
      if (hit) {
        selectCode(hit.code, hit.name, true);
      } else {
        selectedCode = null;
        renderer.setSelected(null);
      }
    }

    function selectCentre() {
      if (!ready) return;
      var hit = renderer.hitTest(canvas.clientWidth / 2, canvas.clientHeight / 2);
      if (hit) {
        selectCode(hit.code, hit.name, true);
      } else {
        announce('Open ocean at the centre. Rotate the globe to find a country.');
      }
    }

    // ---------- Motion: inertia and animated rotation ----------
    function startInertia(samples, endTime) {
      if (reducedMotion()) return;
      var recent = samples.filter(function (s) { return endTime - s.t < 100; });
      if (recent.length < 2) return;
      var first = recent[0];
      var last = recent[recent.length - 1];
      var dt = last.t - first.t;
      if (dt < 10) return;
      var vx = (last.x - first.x) / dt;      // pixels per millisecond
      var vy = (last.y - first.y) / dt;
      var speed = Math.hypot(vx, vy);
      if (speed < 0.05) return;
      if (speed > 3) { vx = (vx / speed) * 3; vy = (vy / speed) * 3; }

      var prev = performance.now();
      function step(now) {
        if (destroyed) return;
        var frame = clamp(now - prev, 1, 50);
        prev = now;
        var decay = Math.exp(-frame / 500);
        vx *= decay;
        vy *= decay;
        rotateByPixels(vx * frame, vy * frame);
        if (Math.hypot(vx, vy) < 0.01) {
          motionId = 0;
          return;
        }
        motionId = window.requestAnimationFrame(step);
      }
      motionId = window.requestAnimationFrame(step);
    }

    function tweenTo(target, duration) {
      stopMotion();
      var from = renderer.getRotation();
      var dLon = wrapDegrees(target[0] - from[0]);     // always the short way round
      var dLat = target[1] - from[1];
      var start = performance.now();
      function step(now) {
        if (destroyed) return;
        var t = clamp((now - start) / duration, 0, 1);
        var eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        renderer.setRotation([from[0] + dLon * eased, from[1] + dLat * eased, 0]);
        motionId = t < 1 ? window.requestAnimationFrame(step) : 0;
      }
      motionId = window.requestAnimationFrame(step);
    }

    function focus(code, opts) {
      var c = renderer.getCentroid(code);
      if (!c) return false;
      stopMotion();
      clearHover();
      if (!opts || opts.select !== false) selectCode(code, renderer.getName(code), false);
      var target = [-c[0], -c[1], 0];
      var from = renderer.getRotation();
      var dist = Math.hypot(wrapDegrees(target[0] - from[0]), target[1] - from[1]);
      if (reducedMotion() || dist < 0.5) {
        renderer.setRotation(target);
      } else {
        tweenTo(target, clamp(400 + dist * 6, 500, 1500));
      }
      return true;
    }

    // ---------- Pointer input (mouse, touch, pen) ----------
    function pinchDist() {
      var pts = Array.from(pointers.values());
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }

    function onPointerDown(e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      stopMotion();
      clearHover();
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 1) {
        gesture = {
          startX: e.clientX, startY: e.clientY,
          lastX: e.clientX, lastY: e.clientY,
          moved: false,
          samples: [{ t: e.timeStamp, x: e.clientX, y: e.clientY }]
        };
      } else if (pointers.size === 2) {
        if (gesture) gesture.moved = true;       // two fingers is never a click
        pinchDistance = pinchDist();
        canvas.classList.add('is-dragging');
      }
    }

    function onPointerMove(e) {
      var p = pointers.get(e.pointerId);
      if (!p) {
        // no button pressed: just hovering (mouse or pen)
        if (e.pointerType !== 'touch') queueHover(e.clientX, e.clientY);
        return;
      }
      p.x = e.clientX;
      p.y = e.clientY;

      if (pointers.size >= 2) {
        var d = pinchDist();
        if (pinchDistance > 0 && d > 0) setZoomLevel(renderer.getZoom() * (d / pinchDistance));
        pinchDistance = d;
        return;
      }
      if (!gesture) return;

      if (!gesture.moved) {
        var moved = Math.hypot(e.clientX - gesture.startX, e.clientY - gesture.startY);
        if (moved < CLICK_MOVE_LIMIT) return;
        gesture.moved = true;
        canvas.classList.add('is-dragging');
      }

      var dx = e.clientX - gesture.lastX;
      var dy = e.clientY - gesture.lastY;
      gesture.lastX = e.clientX;
      gesture.lastY = e.clientY;
      rotateByPixels(dx, dy);

      gesture.samples.push({ t: e.timeStamp, x: e.clientX, y: e.clientY });
      while (gesture.samples.length > 2 && e.timeStamp - gesture.samples[0].t > 150) gesture.samples.shift();
    }

    function onPointerUp(e) {
      if (!pointers.delete(e.pointerId)) return;
      try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }

      if (pointers.size >= 1) {
        // one finger lifted after a pinch: carry on dragging with the other one
        var rest = Array.from(pointers.values())[0];
        gesture = { startX: rest.x, startY: rest.y, lastX: rest.x, lastY: rest.y, moved: true, samples: [] };
        pinchDistance = 0;
        return;
      }

      var g = gesture;
      gesture = null;
      pinchDistance = 0;
      canvas.classList.remove('is-dragging');
      if (!g || e.type !== 'pointerup') return;

      if (!g.moved) {
        selectAt(e.clientX, e.clientY);
      } else {
        startInertia(g.samples, e.timeStamp);
      }
    }

    function onPointerLeave(e) {
      if (!pointers.has(e.pointerId)) clearHover();
    }

    // ---------- Wheel zoom ----------
    function onWheel(e) {
      var zoom = renderer.getZoom();
      // At the default zoom, scrolling down should scroll the PAGE (the stories are below).
      if (!e.ctrlKey && e.deltaY > 0 && zoom <= MIN_ZOOM + 0.001) return;
      e.preventDefault();
      stopMotion();
      var delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 16;
      else if (e.deltaMode === 2) delta *= 100;
      var factor = Math.exp(-delta * (e.ctrlKey ? 0.01 : 0.0015));
      setZoomLevel(zoom * factor);
      queueHover(e.clientX, e.clientY);
    }

    // ---------- Keyboard ----------
    function scheduleCentreAnnouncement() {
      window.clearTimeout(centerTimer);
      centerTimer = window.setTimeout(function () {
        if (destroyed || !ready) return;
        var hit = renderer.hitTest(canvas.clientWidth / 2, canvas.clientHeight / 2);
        announce(hit ? hit.name + ' is at the centre. Press Enter to open it.' : 'Open ocean at the centre.');
      }, 500);
    }

    function onKeyDown(e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var step = 10 / renderer.getZoom();
      var handled = true;
      switch (e.key) {
        case 'ArrowLeft':  rotateByDegrees(step, 0); break;
        case 'ArrowRight': rotateByDegrees(-step, 0); break;
        case 'ArrowUp':    rotateByDegrees(0, -step); break;
        case 'ArrowDown':  rotateByDegrees(0, step); break;
        case '+':
        case '=':          setZoomLevel(renderer.getZoom() * 1.25); break;
        case '-':
        case '_':          setZoomLevel(renderer.getZoom() / 1.25); break;
        case 'Enter':
        case ' ':          selectCentre(); handled = true; break;
        case 'Escape':     selectedCode = null; renderer.setSelected(null); break;
        default:           handled = false;
      }
      if (!handled) return;
      e.preventDefault();
      stopMotion();
      if (e.key.indexOf('Arrow') === 0) scheduleCentreAnnouncement();
    }

    // ---------- Wire up ----------
    listen(canvas, 'pointerdown', onPointerDown);
    listen(canvas, 'pointermove', onPointerMove);
    listen(canvas, 'pointerup', onPointerUp);
    listen(canvas, 'pointercancel', onPointerUp);
    listen(canvas, 'pointerleave', onPointerLeave);
    listen(canvas, 'wheel', onWheel, { passive: false });
    listen(canvas, 'keydown', onKeyDown);

    // ---------- The handle returned to the page ----------
    function destroy() {
      if (destroyed) return;
      destroyed = true;
      stopMotion();
      window.clearTimeout(centerTimer);
      listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
      listeners = [];
      renderer.destroy();
      if (tooltip.parentNode) tooltip.parentNode.removeChild(tooltip);
      if (live.parentNode) live.parentNode.removeChild(live);
      delete el.__atlasGlobe;
    }

    var controller = {
      // Rotate to a country and highlight it. Returns true if the request was accepted.
      // opts.select === false rotates without highlighting.
      focusCountry: function (code, opts) {
        if (destroyed) return false;
        code = String(code || '').toUpperCase();
        if (!ready) {
          pending = { code: code, opts: opts };
          return true;
        }
        return focus(code, opts);
      },
      clearSelection: function () {
        if (destroyed) return;
        selectedCode = null;
        renderer.setSelected(null);
      },
      getSelected: function () { return selectedCode; },
      destroy: destroy
    };
    el.__atlasGlobe = controller;

    // ---------- Load the country shapes ----------
    function showError(error) {
      console.error('AtlasGlobe: could not load the globe.', error);
      announce('The interactive globe could not be loaded. Use the search box or the story links instead.');
      if (typeof options.onError === 'function') options.onError(error);
    }

    fetch(options.dataUrl, { credentials: 'same-origin' })
      .then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status + ' for ' + options.dataUrl);
        return response.json();
      })
      .then(function (data) {
        if (destroyed) return;
        renderer.setFeatures(data);
        ready = true;
        canvas.style.opacity = '1';

        var placeholder = el.querySelector('.globe-placeholder');
        if (placeholder) {
          placeholder.style.transition = 'opacity 400ms ease';
          placeholder.style.opacity = '0';
          window.setTimeout(function () {
            if (placeholder.parentNode) placeholder.parentNode.removeChild(placeholder);
          }, 450);
        }

        if (pending) {
          focus(pending.code, pending.opts);
          pending = null;
        }
        if (typeof options.onReady === 'function') options.onReady(controller);
      })
      .catch(showError);

    return controller;
  }

  window.AtlasGlobe = { init: init };
})();