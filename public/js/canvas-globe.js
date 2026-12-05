/* public/js/canvas-globe.js
   Renderer: draws the globe on a <canvas>. It does NOT handle user input.
   Requires d3 (public/js/vendor/d3.min.js) to be loaded first. */

// Wrap in an IIFE so internal helpers and state don't leak into the global scope
(function () {                    // private module scope
  'use strict';                     // strict mode

  // Visual palette for every layer of the globe
  var COLORS = {
    ocean: '#0a0a0a',               // ocean fill color
    outline: 'rgba(255, 255, 255, 0.4)',   // outer globe rim
    graticule: 'rgba(255, 255, 255, 0.06)',   // faint lat/lon grid lines
    land: '#2a2a2a',                // default country fill
    border: 'rgba(255, 255, 255, 0.28)',   // country border stroke
    hover: '#6b6b6b',               // hovered country fill
    selected: '#ffffff',            // selected country fill
    selectedEdge: '#000000'         // selected country border
  };

  // Allowed zoom scale bounds (relative to baseRadius)
  var MIN_ZOOM = 0.8;               // minimum zoom multiplier
  var MAX_ZOOM = 6;                 // maximum zoom multiplier

  // Restrict a numeric value so it stays between min and max
  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));   // bound value to [min, max]
  }

  // Factory function that mounts a canvas globe inside `container` and returns its API
  function createCanvasGlobe(container) {
    // Stage 1: Verify dependency availability
    if (!window.d3) {
      throw new Error('canvas-globe.js needs d3. Load /js/vendor/d3.min.js first.');   // fail fast if D3 missing
    }

    // Stage 2: Create the <canvas> element and acquire its 2D drawing context
    var canvas = document.createElement('canvas');   // create canvas element
    canvas.className = 'globe-canvas';   // attach renderer class
    var ctx = canvas.getContext('2d');   // 2D rendering context

    // Stage 3: Set up D3 orthographic projection, path generator, graticule, and globe boundary
    var projection = d3.geoOrthographic().clipAngle(90).precision(0.5); // 90° clip shows only the front hemisphere
    var path = d3.geoPath(projection, ctx); // Binds GeoJSON geometry directly to the 2D canvas context
    var graticule = d3.geoGraticule10(); // Latitude/longitude grid lines spaced every 10 degrees
    var sphere = { type: 'Sphere' }; // Represents the full outer circle of the globe

    // Stage 4: Initialize country data lookup maps and caches
    var features = []; // Filtered GeoJSON country features with valid `cca3` codes
    var collection = { type: 'FeatureCollection', features: features }; // Combined collection for fast batch rendering
    var byCode = {}; // Fast lookup map: cca3 code -> GeoJSON feature
    var centroids = {}; // Cached [lon, lat] centers per country code

    // Stage 5: Initialize interactive visual state, camera orientation, size, and lifecycle flags
    var hoveredCode = null; // Country currently under the pointer (if set externally)
    var selectedCode = null; // Currently selected/active country
    var rotation = [0, -20, 0]; // [yaw (lon), pitch (lat), roll] in degrees
    var zoom = 1; // Zoom multiplier applied on top of baseRadius
    var baseRadius = 100; // Unzoomed globe radius derived from container size
    var width = 0; // Container width in CSS pixels
    var height = 0; // Container height in CSS pixels
    var frameQueued = false; // Prevents scheduling multiple renders in the same animation frame
    var destroyed = false; // Guards against late callbacks after teardown
    var observer = null; // ResizeObserver instance (when supported by browser)

    // Sync D3 projection center, scale, and rotation with current state
    function applyProjection() {
      projection
        .translate([width / 2, height / 2])   // center globe in container
        .scale(baseRadius * zoom)   // scale radius by zoom
        .rotate(rotation);          // apply [lon, lat, roll] rotation
    }

    // Schedule a single redraw on the next browser animation frame
    function requestRender() {
      if (frameQueued || destroyed) return;   // skip if already queued or destroyed
      frameQueued = true;           // mark frame pending
      window.requestAnimationFrame(render);   // draw on next frame
    }

    // Draw and highlight a single country feature by its CCA3 code
    function fillFeature(code, fill, stroke, lineWidth) {
      var feature = byCode[code];   // look up feature by code
      if (!feature) return;         // bail if code not loaded
      ctx.beginPath();              // start new canvas path
      path(feature);                // trace feature geometry into ctx
      ctx.fillStyle = fill;         // set fill color
      ctx.fill();                   // fill country shape
      ctx.strokeStyle = stroke;     // set border color
      ctx.lineWidth = lineWidth;    // set border thickness
      ctx.stroke();                 // stroke country outline
    }

    // Stage 6: Main render pipeline — draws layers back-to-front
    function render() {
      frameQueued = false; // Allow future frames to be queued
      if (destroyed || !width || !height) return;   // guard unready/destroyed canvas

      // Clear previous frame (in CSS pixel coordinates due to DPR transform in resize())
      ctx.clearRect(0, 0, width, height);   // wipe previous frame

      // 1. Ocean: fill the circular hemisphere background
      ctx.beginPath();              // begin ocean path
      path(sphere);                 // trace outer globe circle
      ctx.fillStyle = COLORS.ocean;   // set ocean fill
      ctx.fill();                   // fill ocean background

      // 2. Faint grid lines: draw latitude/longitude graticule over the ocean
      ctx.beginPath();              // begin graticule path
      path(graticule);              // trace 10° grid lines
      ctx.strokeStyle = COLORS.graticule;   // set grid stroke color
      ctx.lineWidth = 1;            // 1px grid lines
      ctx.stroke();                 // draw grid lines

      // 3. All countries in one path (fast): fill land and stroke borders in a single pass
      ctx.beginPath();              // begin batch land path
      path(collection);             // trace all country polygons
      ctx.fillStyle = COLORS.land;  // set land fill color
      ctx.fill();                   // fill all countries at once
      ctx.strokeStyle = COLORS.border;   // set border color
      ctx.lineWidth = 0.6;          // thin country borders
      ctx.stroke();                 // stroke all borders at once

      // 4. Hovered country, then selected country on top: layer active highlights above base land
      if (hoveredCode && hoveredCode !== selectedCode) {
        fillFeature(hoveredCode, COLORS.hover, COLORS.border, 0.8);   // draw hover highlight
      }
      if (selectedCode) {
        fillFeature(selectedCode, COLORS.selected, COLORS.selectedEdge, 1);   // draw selection highlight on top
      }

      // 5. Outline of the globe: crisp outer rim around the visible hemisphere
      ctx.beginPath();              // begin rim path
      path(sphere);                 // trace outer sphere
      ctx.strokeStyle = COLORS.outline;   // set rim color
      ctx.lineWidth = 1;            // 1px rim stroke
      ctx.stroke();                 // draw outer rim
    }

    // Stage 7: Measure container, account for high-DPI screens, recompute scale, and redraw
    function resize() {
      if (destroyed) return;        // ignore resize after teardown
      var rect = container.getBoundingClientRect();   // measure container box
      width = Math.max(1, Math.round(rect.width));   // non-zero integer width
      height = Math.max(1, Math.round(rect.height));   // non-zero integer height

      // Cap devicePixelRatio at 2 to balance sharpness with GPU/memory cost
      var dpr = Math.min(window.devicePixelRatio || 1, 2);   // capped HiDPI scale factor
      canvas.width = Math.round(width * dpr);   // backing buffer width in device px
      canvas.height = Math.round(height * dpr);   // backing buffer height in device px
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // Map 1 canvas unit back to 1 CSS pixel

      baseRadius = (Math.min(width, height) / 2) * 0.96; // Leave a small margin inside container
      applyProjection();            // sync projection with new size/radius
      requestRender();              // redraw at new size
    }

    // Stage 8: Load GeoJSON features, index them by CCA3 code, and trigger a redraw
    function setFeatures(geojson) {
      // Keep only valid features that have geometry, properties, and a cca3 country code
      features = ((geojson && geojson.features) || []).filter(function (f) {
        return f && f.geometry && f.properties && f.properties.cca3;   // keep features with valid cca3
      });
      collection = { type: 'FeatureCollection', features: features };   // rebuild batch collection
      byCode = {};                  // reset code index
      centroids = {}; // Clear cached centroids since the feature set changed

      features.forEach(function (f) {
        byCode[f.properties.cca3] = f;   // index feature by CCA3 code
      });
      requestRender();              // redraw with loaded features
    }

    // Update globe rotation (clamping vertical tilt to [-90, 90] degrees) and redraw
    function setRotation(next) {
      rotation = [next[0], clamp(next[1], -90, 90), next[2] || 0];   // clamp pitch to [-90, 90]
      applyProjection();            // update projection rotation
      requestRender();              // schedule redraw
    }

    // Return a shallow copy of the current rotation tuple
    function getRotation() {
      return rotation.slice();      // copy so caller can't mutate internal array
    }

    // Update zoom level within [MIN_ZOOM, MAX_ZOOM] and redraw
    function setZoom(next) {
      zoom = clamp(next, MIN_ZOOM, MAX_ZOOM);   // clamp zoom multiplier
      applyProjection();            // update projection scale
      requestRender();              // schedule redraw
    }

    // Return current zoom multiplier
    function getZoom() {
      return zoom;                  // current zoom scale
    }

    // Set hovered country code and redraw only if it changed
    function setHovered(code) {
      if (code === hoveredCode) return;   // no-op if unchanged
      hoveredCode = code || null;   // store hovered code or null
      requestRender();              // schedule redraw
    }

    // Set selected country code and redraw only if it changed
    function setSelected(code) {
      if (code === selectedCode) return;   // no-op if unchanged
      selectedCode = code || null;  // store selected code or null
      requestRender();              // schedule redraw
    }

    // Stage 9: Hit-testing — convert CSS pixel (x, y) into a country match (or null)
    // x and y are in CSS pixels, relative to the top-left of the canvas
    function hitTest(x, y) {
      // Quick circle check: ignore points outside the projected globe disc
      var dx = x - width / 2;       // horizontal offset from center
      var dy = y - height / 2;      // vertical offset from center
      var radius = projection.scale();   // current projected globe radius
      if (dx * dx + dy * dy > radius * radius) return null;   // outside globe circle -> null

      // Invert screen coordinates back into geographic [longitude, latitude]
      var lonLat = projection.invert([x, y]);   // screen point -> [lon, lat]
      if (!lonLat || isNaN(lonLat[0]) || isNaN(lonLat[1])) return null;   // guard invalid projection inverse

      // Find the first country polygon containing that [lon, lat] point
      for (var i = 0; i < features.length; i++) {
        if (d3.geoContains(features[i], lonLat)) {   // test if point lies inside feature
          var props = features[i].properties;   // feature metadata
          return { code: props.cca3, name: props.name || props.cca3 };   // return matched country
        }
      }
      return null;                  // no country at this point
    }

    // Stage 10: Centroid lookup — compute and cache [longitude, latitude] for focusing
    // Returns [longitude, latitude]. For countries made of many pieces
    // (USA, France...) it uses the biggest piece so the globe lands on the mainland.
    function getCentroid(code) {
      if (centroids[code]) return centroids[code];   // return cached centroid if present
      var feature = byCode[code];   // look up feature by code
      if (!feature) return null;    // unknown country code

      var target = feature;         // default to whole feature
      if (feature.geometry.type === 'MultiPolygon') {
        var bestArea = -1;          // track largest polygon area
        feature.geometry.coordinates.forEach(function (coords) {
          var part = { type: 'Polygon', coordinates: coords };   // wrap piece as Polygon
          var area = d3.geoArea(part);   // spherical area of piece
          if (area > bestArea) {
            bestArea = area;        // record new largest area
            target = part;          // focus on largest piece (e.g., mainland)
          }
        });
      }
      centroids[code] = d3.geoCentroid(target);   // compute and cache [lon, lat] centroid
      return centroids[code];       // return centroid coordinates
    }

    // Check whether a country with `code` exists in the loaded features
    function has(code) {
      return !!byCode[code];         // boolean existence check
    }

    // Look up a country's display name by code (falling back to code, or null if missing)
    function getName(code) {
      return byCode[code] ? byCode[code].properties.name || code : null;   // display name or null
    }

    // Return a list of `{ code, name }` objects for all loaded countries
    function listCountries() {
      return features.map(function (f) {
        return { code: f.properties.cca3, name: f.properties.name || f.properties.cca3 };   // map feature to { code, name }
      });
    }

    // Stage 11: Teardown — stop observers/listeners, remove canvas, and mark instance destroyed
    function destroy() {
      destroyed = true;             // mark instance destroyed
      if (observer) observer.disconnect();   // stop ResizeObserver
      window.removeEventListener('resize', resize);   // remove fallback resize listener
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);   // detach canvas from DOM
    }

    // Stage 12: Startup — mount canvas, perform initial sizing/render, and watch for resizes
    container.appendChild(canvas);   // mount canvas inside container
    resize();                     // initial sizing and render
    if (window.ResizeObserver) {
      observer = new ResizeObserver(resize);   // watch container size changes
      observer.observe(container);  // observe target container
    } else {
      window.addEventListener('resize', resize);   // fallback for older browsers
    }

    // Stage 13: Expose public renderer controller API
    return {
      canvas: canvas,               // expose canvas element
      setFeatures: setFeatures,     // load GeoJSON features
      setRotation: setRotation,     // set [lon, lat, roll] rotation
      getRotation: getRotation,     // get current rotation
      setZoom: setZoom,             // set zoom factor
      getZoom: getZoom,             // get current zoom factor
      setHovered: setHovered,       // set hovered country code
      setSelected: setSelected,     // set selected country code
      hitTest: hitTest,             // pixel -> country lookup
      getCentroid: getCentroid,     // country code -> [lon, lat] centroid
      has: has,                     // check if country exists
      getName: getName,             // country code -> display name
      listCountries: listCountries, // list all loaded countries
      resize: resize,               // recalculate size & DPR
      destroy: destroy              // tear down renderer
    };
  }

  // Expose factory on `window` so input/controller modules can instantiate it
  window.createCanvasGlobe = createCanvasGlobe;   // global factory handle
})();