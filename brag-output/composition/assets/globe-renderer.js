// Deterministic timeline-driven CyberSentinel dotted-continent globe + audio-reactive telemetry
// Zero Date.now(), zero Math.random(), zero requestAnimationFrame().
(function () {
  "use strict";

  var ARCS = [
    { from: [28.61, 77.21], to: [51.51, -0.13], color: "#37E5DB" },
    { from: [19.08, 72.88], to: [37.77, -122.42], color: "#19C0BA" },
    { from: [12.97, 77.59], to: [1.35, 103.82], color: "#37E5DB" },
    { from: [40.71, -74.01], to: [50.11, 8.68], color: "#F97316" },
    { from: [35.68, 139.69], to: [28.61, 77.21], color: "#19C0BA" }
  ];

  function degToRad(d) {
    return (d * Math.PI) / 180;
  }

  function projectPoint(latDeg, lonDeg, yawRad, pitchRad, radius, cx, cy) {
    var lat = degToRad(latDeg);
    var lon = degToRad(lonDeg) + yawRad;
    var cosLat = Math.cos(lat);
    var x0 = cosLat * Math.sin(lon);
    var y0 = Math.sin(lat);
    var z0 = cosLat * Math.cos(lon);

    var cosP = Math.cos(pitchRad);
    var sinP = Math.sin(pitchRad);
    var y1 = y0 * cosP - z0 * sinP;
    var z1 = y0 * sinP + z0 * cosP;

    return {
      x: cx + x0 * radius,
      y: cy - y1 * radius,
      z: z1
    };
  }

  window.__csSampleAudio = function (absTimeSec) {
    var data = window.__CS_AUDIO;
    if (!data || !data.frames || data.frames.length === 0) {
      return { rms: 0.25, sub: 0.15, bass: 0.25, high: 0.15 };
    }
    var idx = Math.max(0, Math.min(data.frames.length - 1, Math.round(absTimeSec * (data.fps || 30))));
    var f = data.frames[idx] || [0.25, 0.15, 0.25, 0.15];
    return { rms: f[0] || 0, sub: f[1] || 0, bass: f[2] || 0, high: f[3] || 0 };
  };

  window.__csRenderGlobe = function (canvas, tSec, options) {
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    var opts = options || {};
    var w = canvas.width;
    var h = canvas.height;
    var cx = opts.cx != null ? opts.cx : w * 0.5;
    var cy = opts.cy != null ? opts.cy : h * 0.5;
    var radius = opts.radius != null ? opts.radius : Math.min(w, h) * 0.36;
    var absTime = opts.absTime != null ? opts.absTime : tSec;
    var audio = window.__csSampleAudio(absTime);

    ctx.clearRect(0, 0, w, h);

    // Subtle audio-reactive petroleum/turquoise aura behind globe
    var auraRadius = radius * (1.38 + audio.rms * 0.08);
    var aura = ctx.createRadialGradient(cx, cy, radius * 0.3, cx, cy, auraRadius);
    aura.addColorStop(0, "rgba(25, 192, 186, " + (0.16 + audio.bass * 0.12).toFixed(3) + ")");
    aura.addColorStop(0.55, "rgba(18, 57, 70, " + (0.14 + audio.rms * 0.08).toFixed(3) + ")");
    aura.addColorStop(1, "rgba(2, 6, 7, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, auraRadius, 0, Math.PI * 2);
    ctx.fill();

    // Inner obsidian sphere base
    var sphereGrad = ctx.createRadialGradient(cx - radius * 0.28, cy - radius * 0.28, radius * 0.08, cx, cy, radius);
    sphereGrad.addColorStop(0, "#0E2124");
    sphereGrad.addColorStop(0.65, "#061114");
    sphereGrad.addColorStop(1, "#030809");
    ctx.fillStyle = sphereGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    // Sphere rim stroke
    ctx.strokeStyle = "rgba(55, 229, 219, " + (0.28 + audio.rms * 0.18).toFixed(3) + ")";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Latitude wireframe rings
    ctx.strokeStyle = "rgba(25, 192, 186, 0.11)";
    ctx.lineWidth = 1;
    var yaw = -1.25 + tSec * 0.22;
    var pitch = 0.34;
    for (var latLine = -45; latLine <= 45; latLine += 30) {
      ctx.beginPath();
      var started = false;
      for (var lonStep = -180; lonStep <= 180; lonStep += 6) {
        var pt = projectPoint(latLine, lonStep, yaw, pitch, radius, cx, cy);
        if (pt.z > -0.05) {
          if (!started) {
            ctx.moveTo(pt.x, pt.y);
            started = true;
          } else {
            ctx.lineTo(pt.x, pt.y);
          }
        } else {
          started = false;
        }
      }
      ctx.stroke();
    }

    // Dotted continent points from real world-land-dots.json
    var dots = window.__CS_DOTS || [];
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      var p = projectPoint(d[0], d[1], yaw, pitch, radius * 0.992, cx, cy);
      if (p.z > 0.02) {
        var alpha = 0.22 + p.z * 0.72;
        ctx.fillStyle = i % 11 === 0
          ? "rgba(132, 255, 248, " + alpha.toFixed(3) + ")"
          : "rgba(25, 192, 186, " + (alpha * 0.85).toFixed(3) + ")";
        var dotR = (opts.dotSize || 1.75) * (0.7 + p.z * 0.45);
        ctx.beginPath();
        ctx.arc(p.x, p.y, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Geodesic telemetry arcs
    for (var aIdx = 0; aIdx < ARCS.length; aIdx++) {
      var arc = ARCS[aIdx];
      var steps = 28;
      var pulsePhase = ((tSec * 0.55 + aIdx * 0.21) % 1);
      ctx.beginPath();
      var arcVisible = false;
      for (var s = 0; s <= steps; s++) {
        var u = s / steps;
        var latI = arc.from[0] + (arc.to[0] - arc.from[0]) * u;
        var lonI = arc.from[1] + (arc.to[1] - arc.from[1]) * u;
        var elev = 1 + Math.sin(u * Math.PI) * 0.16;
        var ap = projectPoint(latI, lonI, yaw, pitch, radius * elev, cx, cy);
        if (ap.z > -0.1) {
          if (!arcVisible) {
            ctx.moveTo(ap.x, ap.y);
            arcVisible = true;
          } else {
            ctx.lineTo(ap.x, ap.y);
          }
        } else {
          arcVisible = false;
        }
      }
      ctx.strokeStyle = arc.color === "#F97316" ? "rgba(249, 115, 22, 0.55)" : "rgba(55, 229, 219, 0.48)";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Moving pulse head along arc
      var headLat = arc.from[0] + (arc.to[0] - arc.from[0]) * pulsePhase;
      var headLon = arc.from[1] + (arc.to[1] - arc.from[1]) * pulsePhase;
      var headElev = 1 + Math.sin(pulsePhase * Math.PI) * 0.16;
      var hp = projectPoint(headLat, headLon, yaw, pitch, radius * headElev, cx, cy);
      if (hp.z > 0.0) {
        ctx.fillStyle = arc.color === "#F97316" ? "#F97316" : "#84FFF8";
        ctx.beginPath();
        ctx.arc(hp.x, hp.y, 3.6 + audio.high * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
})();
