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

  function show(el, i) {
    var p = DATA[i];
    if (!p) return;
    var list = p.insts.map(function (x) {
      return "<li>" + esc(x[0]) + (x[1] > 1 ? " <em>(" + x[1] + ")</em>" : "") + "</li>";
    }).join("");
    tip.innerHTML = "<b>" + esc(p.city) + ", " + esc(p.country) + "</b>" +
      "<span class='t-n'>" + p.papers + " joint paper" + (p.papers > 1 ? "s" : "") + "</span>" +
      "<ul>" + list + "</ul>" + (p.note ? "<ul><li><em>" + esc(p.note) + "</em></li></ul>" : "");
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

  wrap.querySelectorAll(".dot, .hub[data-i]").forEach(function (node) {
    var i = +node.getAttribute("data-i");
    node.addEventListener("mouseenter", function () { show(node, i); });
    node.addEventListener("focus", function () { show(node, i); });
    node.addEventListener("mouseleave", hide);
    node.addEventListener("blur", hide);
  });
})();
