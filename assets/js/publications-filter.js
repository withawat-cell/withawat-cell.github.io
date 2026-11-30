(function () {
  "use strict";
  var yearFilter = document.getElementById("journal-year-filter");
  if (!yearFilter) return;
  var searchBox = document.getElementById("journal-search");
  var status = document.getElementById("journal-search-status");
  var noResults = document.getElementById("journal-no-results");
  var yearBlocks = document.querySelectorAll(".year-block");
  var entries = document.querySelectorAll(".pub-entry");
  var topicButtons = document.querySelectorAll(".topic-filter-btn");
  var activeTopics = [];

  // lower-case, accent-free text of every entry (citation and abstract), for the search box
  function plain(text) {
    return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  }
  var haystack = new Map();
  entries.forEach(function (entry) { haystack.set(entry, plain(entry.textContent)); });

  function applyFilters() {
    var year = yearFilter.value;
    var words = searchBox ? plain(searchBox.value).split(/\s+/).filter(Boolean) : [];
    yearFilter.classList.toggle("active", year !== "all");
    var shown = 0;
    yearBlocks.forEach(function (block) {
      var yearMatches = year === "all" || block.getAttribute("data-year") === year;
      var visibleEntries = 0;
      block.querySelectorAll(".pub-entry").forEach(function (entry) {
        var entryTopics = (entry.getAttribute("data-topics") || "").split(",");
        var topicMatches = activeTopics.length === 0 || activeTopics.some(function (t) {
          return entryTopics.indexOf(t) !== -1;
        });
        var text = haystack.get(entry);
        var searchMatches = words.every(function (w) { return text.indexOf(w) !== -1; });
        var show = yearMatches && topicMatches && searchMatches;
        entry.hidden = !show;
        if (show) visibleEntries++;
      });
      block.hidden = visibleEntries === 0;
      shown += visibleEntries;
    });
    var filtered = words.length || activeTopics.length || year !== "all";
    if (status) status.textContent = filtered ? shown + " of " + entries.length + " articles" : "";
    if (noResults) noResults.hidden = shown !== 0;
    syncUrl();
  }

  // Mirror the active filters into the query string (?topic=a,b&year=2023&q=words)
  // so a filtered view can be shared as a link.
  function syncUrl() {
    var params = new URLSearchParams();
    if (activeTopics.length) params.set("topic", activeTopics.join(","));
    if (yearFilter.value !== "all") params.set("year", yearFilter.value);
    if (searchBox && searchBox.value.trim()) params.set("q", searchBox.value.trim());
    var query = params.toString().replace(/%2C/g, ",");
    var url = window.location.pathname + (query ? "?" + query : "") + window.location.hash;
    try { history.replaceState(null, "", url); } catch (e) {}
  }

  function restoreFromUrl() {
    var params = new URLSearchParams(window.location.search);
    var topics = (params.get("topic") || "").split(",");
    topicButtons.forEach(function (btn) {
      var topic = btn.getAttribute("data-topic");
      if (topics.indexOf(topic) !== -1) {
        btn.setAttribute("aria-pressed", "true");
        activeTopics.push(topic);
      }
    });
    var year = params.get("year");
    if (year && Array.prototype.some.call(yearFilter.options, function (o) { return o.value === year; })) {
      yearFilter.value = year;
    }
    if (searchBox && params.get("q")) searchBox.value = params.get("q");
  }

  yearFilter.addEventListener("change", applyFilters);
  if (searchBox) searchBox.addEventListener("input", applyFilters);
  topicButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var topic = btn.getAttribute("data-topic");
      var pressed = btn.getAttribute("aria-pressed") === "true";
      btn.setAttribute("aria-pressed", pressed ? "false" : "true");
      if (pressed) {
        activeTopics = activeTopics.filter(function (t) { return t !== topic; });
      } else {
        activeTopics.push(topic);
      }
      applyFilters();
    });
  });

  restoreFromUrl();
  if (activeTopics.length || yearFilter.value !== "all" || (searchBox && searchBox.value)) applyFilters();

  // The browser draws the open year list itself, so the site cannot style it. Replace it with a
  // menu built like the navigation submenus. The native <select> stays in the page as the single
  // source of truth (the filtering above still reads it) and is only hidden; without this script
  // the plain select keeps working.
  (function yearMenu() {
    var options = Array.prototype.slice.call(yearFilter.options);
    var wrap = document.createElement("div");
    wrap.className = "year-menu";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "year-filter year-menu-btn";
    btn.setAttribute("aria-haspopup", "listbox");
    btn.setAttribute("aria-expanded", "false");
    var list = document.createElement("ul");
    list.className = "year-menu-list";
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", "Year");
    list.hidden = true;
    var items = options.map(function (opt) {
      var li = document.createElement("li");
      li.setAttribute("role", "option");
      li.setAttribute("tabindex", "-1");
      li.setAttribute("data-value", opt.value);
      li.textContent = opt.text;
      list.appendChild(li);
      return li;
    });
    wrap.appendChild(btn);
    wrap.appendChild(list);
    yearFilter.parentNode.insertBefore(wrap, yearFilter);
    yearFilter.hidden = true;

    function selectedIndex() { return Math.max(0, yearFilter.selectedIndex); }
    function refresh() {
      var i = selectedIndex();
      btn.textContent = options[i].text;
      btn.setAttribute("aria-label", "Year: " + options[i].text);
      btn.classList.toggle("active", yearFilter.classList.contains("active"));
      items.forEach(function (li, n) { li.setAttribute("aria-selected", n === i ? "true" : "false"); });
    }
    function isOpen() { return !list.hidden; }
    function open(focusIndex) {
      list.hidden = false;
      list.style.left = "";
      list.style.right = "";
      if (list.getBoundingClientRect().right > document.documentElement.clientWidth - 8) {
        list.style.left = "auto";
        list.style.right = "0";
      }
      btn.setAttribute("aria-expanded", "true");
      items[focusIndex].focus();
    }
    function close(returnFocus) {
      list.hidden = true;
      btn.setAttribute("aria-expanded", "false");
      if (returnFocus) btn.focus();
    }
    function choose(i) {
      var changed = yearFilter.selectedIndex !== i;
      yearFilter.selectedIndex = i;
      if (changed) yearFilter.dispatchEvent(new Event("change"));
      refresh();
      close(true);
    }

    btn.addEventListener("click", function () { if (isOpen()) close(false); else open(selectedIndex()); });
    btn.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); open(selectedIndex()); }
    });
    var typed = "", typedAt = 0;
    list.addEventListener("keydown", function (e) {
      var i = items.indexOf(document.activeElement);
      if (i < 0) return;
      if (e.key === "ArrowDown") { e.preventDefault(); items[Math.min(items.length - 1, i + 1)].focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); items[Math.max(0, i - 1)].focus(); }
      else if (e.key === "Home") { e.preventDefault(); items[0].focus(); }
      else if (e.key === "End") { e.preventDefault(); items[items.length - 1].focus(); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(i); }
      else if (e.key === "Escape") { e.preventDefault(); close(true); }
      else if (e.key === "Tab") { close(false); }
      else if (e.key.length === 1) {
        // typing "20" or "all" jumps to the first matching entry
        var now = Date.now();
        typed = (now - typedAt > 700 ? "" : typed) + e.key.toLowerCase();
        typedAt = now;
        for (var n = 0; n < items.length; n++) {
          if (items[n].textContent.toLowerCase().indexOf(typed) === 0) { items[n].focus(); break; }
        }
      }
    });
    list.addEventListener("click", function (e) {
      var i = items.indexOf(e.target);
      if (i >= 0) choose(i);
    });
    document.addEventListener("click", function (e) { if (isOpen() && !wrap.contains(e.target)) close(false); });
    wrap.addEventListener("focusout", function (e) {
      if (isOpen() && e.relatedTarget && !wrap.contains(e.relatedTarget)) close(false);
    });
    refresh();
  })();
})();
