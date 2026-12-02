// Collaborators page: a pop-up with the institutions of a city when its dot is hovered or focused.
// The data is the JSON block written into the page by scripts/build_collaborators.py.
(function () {
  "use strict";
  var dataEl = document.getElementById("collab-data");
  var wrap = document.querySelector(".collab-map .worldmap");
  var tip = document.getElementById("collab-tip");
  if (!dataEl || !wrap || !tip) return;
  var DATA = JSON.parse(dataEl.textContent);

  function esc(text) {
    return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // "A", "A and B", "A, B, and C"
  function join(names) {
    if (names.length < 2) return names.join("");
    if (names.length === 2) return names[0] + " and " + names[1];
    return names.slice(0, -1).join(", ") + ", and " + names[names.length - 1];
  }

  function show(el, i) {
    var p = DATA[i];
    if (!p) return;
    var who = join(p.insts.map(function (x) { return esc(x[0]); }));
    tip.innerHTML = "<b>" + esc(p.city) + ", " + esc(p.country) + "</b>" +
      "<p>" + p.papers + " paper" + (p.papers > 1 ? "s" : "") + " with " + who + ".</p>" +
      (p.note ? "<em>" + esc(p.note) + "</em>" : "");
    tip.hidden = false;
    var r = el.getBoundingClientRect(), m = wrap.getBoundingClientRect();
    var x = r.left - m.left + r.width / 2 + 14, y = r.top - m.top + r.height / 2 + 14;
    if (x + tip.offsetWidth > m.width) x = Math.max(8, r.left - m.left - tip.offsetWidth - 10);
    if (y + tip.offsetHeight > m.height) y = Math.max(8, r.top - m.top - tip.offsetHeight - 10);
    tip.style.left = x + "px";
    tip.style.top = y + "px";
    wrap.querySelectorAll('[data-i="' + i + '"]').forEach(function (n) { n.classList.add("on"); });
  }

  function hide() {
    tip.hidden = true;
    wrap.querySelectorAll(".on").forEach(function (n) { n.classList.remove("on"); });
  }

  // Place names stay one size on screen (12.5 px, like the small text elsewhere on the site) however wide the
  // panel is; without this they would grow and shrink with the map.
  function sizeLabels() {
    wrap.querySelectorAll("svg.map").forEach(function (svg) {
      var w = svg.getBoundingClientRect().width;
      if (!w) return;
      var unit = svg.viewBox.baseVal.width / w;          // map units per screen pixel
      svg.querySelectorAll("text.lbl").forEach(function (t) { t.setAttribute("font-size", (12.5 * unit).toFixed(2)); });
    });
  }
  sizeLabels();
  window.addEventListener("resize", sizeLabels);

  wrap.querySelectorAll(".dot, .hub[data-i]").forEach(function (node) {
    var i = +node.getAttribute("data-i");
    node.addEventListener("mouseenter", function () { show(node, i); });
    node.addEventListener("focus", function () { show(node, i); });
    node.addEventListener("mouseleave", hide);
    node.addEventListener("blur", hide);
  });
})();
