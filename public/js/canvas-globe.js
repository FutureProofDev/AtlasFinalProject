/* public/js/canvas-globe.js
   Renderer: draws the globe on a <canvas>. It does NOT handle user input.
   Requires d3 (public/js/vendor/d3.min.js) to be loaded first. */
(function () {
  'use strict';

  var COLORS = {
    ocean: '#0a0a0a',
    outline: 'rgba(255, 255, 255, 0.4)',
    graticule: 'rgba(255, 255, 255, 0.06)',
    land: '#2a2a2a',
    border: 'rgba(255, 255, 255, 0.28)',
    hover: '#6b6b6b',
    selected: '#ffffff',
    selectedEdge: '#000000'
  };

  var MIN_ZOOM = 0.8;
  var MAX_ZOOM = 6;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function createCanvasGlobe(container) {
    if (!window.d3) {
      throw new Error('canvas-globe.js needs d3. Load /js/vendor/d3.min.js first.');
    }

    var canvas = document.createElement('canvas');
    canvas.className = 'globe-canvas';
    var ctx = canvas.getContext('2d');

    var projection = d3.geoOrthographic().clipAngle(90).precision(0.5);
    var path = d3.geoPath(projection, ctx);
    var graticule = d3.geoGraticule10();
    var sphere = { type: 'Sphere' };

    var features = [];
    var collection = { type: 'FeatureCollection', features: features };
    var byCode = {};
    var centroids = {};

    var hoveredCode = null;
    var selectedCode = null;
    var rotation = [0, -20, 0];
    var zoom = 1;
    var baseRadius = 100;
    var width = 0;
    var height = 0;
    var frameQueued = false;
    var destroyed = false;
    var observer = null;

    function applyProjection() {
      projection
        .translate([width / 2, height / 2])
        .scale(baseRadius * zoom)
        .rotate(rotation);
    }

    function requestRender() {
      if (frameQueued || destroyed) return;
      frameQueued = true;
      window.requestAnimationFrame(render);
    }

    function fillFeature(code, fill, stroke, lineWidth) {
      var feature = byCode[code];
      if (!feature) return;
      ctx.beginPath();
      path(feature);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }

    function render() {
      frameQueued = false;
      if (destroyed || !width || !height) return;

      ctx.clearRect(0, 0, width, height);

      // 1. Ocean
      ctx.beginPath();
      path(sphere);
      ctx.fillStyle = COLORS.ocean;
      ctx.fill();

      // 2. Faint grid lines
      ctx.beginPath();
      path(graticule);
      ctx.strokeStyle = COLORS.graticule;
      ctx.lineWidth = 1;
      ctx.stroke();

      // 3. All countries in one path (fast)
      ctx.beginPath();
      path(collection);
      ctx.fillStyle = COLORS.land;
      ctx.fill();
      ctx.strokeStyle = COLORS.border;
      ctx.lineWidth = 0.6;
      ctx.stroke();

      // 4. Hovered country, then selected country on top
      if (hoveredCode && hoveredCode !== selectedCode) {
        fillFeature(hoveredCode, COLORS.hover, COLORS.border, 0.8);
      }
      if (selectedCode) {
        fillFeature(selectedCode, COLORS.selected, COLORS.selectedEdge, 1);
      }

      // 5. Outline of the globe
      ctx.beginPath();
      path(sphere);
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    function resize() {
      if (destroyed) return;
      var rect = container.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      baseRadius = (Math.min(width, height) / 2) * 0.96;
      applyProjection();
      requestRender();
    }

    function setFeatures(geojson) {
      features = ((geojson && geojson.features) || []).filter(function (f) {
        return f && f.geometry && f.properties && f.properties.cca3;
      });
      collection = { type: 'FeatureCollection', features: features };
      byCode = {};
      centroids = {};
      features.forEach(function (f) {
        byCode[f.properties.cca3] = f;
      });
      requestRender();
    }

    function setRotation(next) {
      rotation = [next[0], clamp(next[1], -90, 90), next[2] || 0];
      applyProjection();
      requestRender();
    }

    function getRotation() {
      return rotation.slice();
    }

    function setZoom(next) {
      zoom = clamp(next, MIN_ZOOM, MAX_ZOOM);
      applyProjection();
      requestRender();
    }

    function getZoom() {
      return zoom;
    }

    function setHovered(code) {
      if (code === hoveredCode) return;
      hoveredCode = code || null;
      requestRender();
    }

    function setSelected(code) {
      if (code === selectedCode) return;
      selectedCode = code || null;
      requestRender();
    }

    // x and y are in CSS pixels, relative to the top-left of the canvas
    function hitTest(x, y) {
      var dx = x - width / 2;
      var dy = y - height / 2;
      var radius = projection.scale();
      if (dx * dx + dy * dy > radius * radius) return null;

      var lonLat = projection.invert([x, y]);
      if (!lonLat || isNaN(lonLat[0]) || isNaN(lonLat[1])) return null;

      for (var i = 0; i < features.length; i++) {
        if (d3.geoContains(features[i], lonLat)) {
          var props = features[i].properties;
          return { code: props.cca3, name: props.name || props.cca3 };
        }
      }
      return null;
    }

    // Returns [longitude, latitude]. For countries made of many pieces
    // (USA, France...) it uses the biggest piece so the globe lands on the mainland.
    function getCentroid(code) {
      if (centroids[code]) return centroids[code];
      var feature = byCode[code];
      if (!feature) return null;

      var target = feature;
      if (feature.geometry.type === 'MultiPolygon') {
        var bestArea = -1;
        feature.geometry.coordinates.forEach(function (coords) {
          var part = { type: 'Polygon', coordinates: coords };
          var area = d3.geoArea(part);
          if (area > bestArea) {
            bestArea = area;
            target = part;
          }
        });
      }
      centroids[code] = d3.geoCentroid(target);
      return centroids[code];
    }

    function has(code) {
      return !!byCode[code];
    }

    function getName(code) {
      return byCode[code] ? byCode[code].properties.name || code : null;
    }

    function listCountries() {
      return features.map(function (f) {
        return { code: f.properties.cca3, name: f.properties.name || f.properties.cca3 };
      });
    }

    function destroy() {
      destroyed = true;
      if (observer) observer.disconnect();
      window.removeEventListener('resize', resize);
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    }

    // Start up
    container.appendChild(canvas);
    resize();
    if (window.ResizeObserver) {
      observer = new ResizeObserver(resize);
      observer.observe(container);
    } else {
      window.addEventListener('resize', resize);
    }

    return {
      canvas: canvas,
      setFeatures: setFeatures,
      setRotation: setRotation,
      getRotation: getRotation,
      setZoom: setZoom,
      getZoom: getZoom,
      setHovered: setHovered,
      setSelected: setSelected,
      hitTest: hitTest,
      getCentroid: getCentroid,
      has: has,
      getName: getName,
      listCountries: listCountries,
      resize: resize,
      destroy: destroy
    };
  }

  window.createCanvasGlobe = createCanvasGlobe;
})();