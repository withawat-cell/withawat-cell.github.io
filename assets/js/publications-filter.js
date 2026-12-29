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
  var resetBtn = document.getElementById("journal-reset");
  var activeTopics = [];
  var selectedYears = [];          // years picked in the Year menu (several allowed); none picked = all years
  var refreshYearMenu = null;      // set by the year menu below

  // lower-case, accent-free text of every entry (citation and abstract) plus its co-authors' institutions, for the search box
  function plain(text) {
    return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  }
  var haystack = new Map();
  entries.forEach(function (entry) {
    // the page shows the hyphen in S.-L. as a non-breaking one (U+2011), so treat it as a plain hyphen
    haystack.set(entry, plain(entry.textContent + " ; " + (entry.getAttribute("data-affiliations") || "")).replace(/\s+/g, " ").replace(/\u2011/g, "-"));
  });

  // The search box takes plain words (every word must appear somewhere in the entry) and
  // "quoted phrases" (the exact phrase, not run on into another letter, so "M. Li" finds
  // M. Li but not M. Liang). Names in the citations are exact, so a quoted name is precise.
  function searchTerms(value) {
    var terms = [], re = /"([^"]+)"|(\S+)/g, m, text = plain(value);
    while ((m = re.exec(text))) {
      if (m[1] !== undefined) {
        var phrase = m[1].replace(/\s+/g, " ").trim();
        if (phrase) terms.push({ phrase: phrase });
      } else {
        var word = m[2].replace(/"/g, "");   // a lone quote (typing in progress) is ignored
        if (word) terms.push({ word: word });
      }
    }
    return terms;
  }
  function termMatches(text, term) {
    if (term.word !== undefined) return text.indexOf(term.word) !== -1;
    var at = text.indexOf(term.phrase);
    while (at !== -1) {
      var before = at === 0 ? " " : text.charAt(at - 1);
      var after = text.charAt(at + term.phrase.length);
      if (!/[a-z]/.test(before) && !/[a-z]/.test(after)) return true;
      at = text.indexOf(term.phrase, at + 1);
    }
    return false;
  }

  function applyFilters() {
    var terms = searchBox ? searchTerms(searchBox.value) : [];
    yearFilter.classList.toggle("active", selectedYears.length > 0);
    if (refreshYearMenu) refreshYearMenu();
    var shown = 0;
    yearBlocks.forEach(function (block) {
      var yearMatches = selectedYears.length === 0 || selectedYears.indexOf(block.getAttribute("data-year")) !== -1;
      var visibleEntries = 0;
      block.querySelectorAll(".pub-entry").forEach(function (entry) {
        var entryTopics = (entry.getAttribute("data-topics") || "").split(",");
        var topicMatches = activeTopics.length === 0 || activeTopics.some(function (t) {
          return entryTopics.indexOf(t) !== -1;
        });
        var text = haystack.get(entry);
        var searchMatches = terms.every(function (t) { return termMatches(text, t); });
        var show = yearMatches && topicMatches && searchMatches;
        entry.hidden = !show;
        if (show) visibleEntries++;
      });
      block.hidden = visibleEntries === 0;
      shown += visibleEntries;
    });
    var filtered = terms.length || activeTopics.length || selectedYears.length;
    if (status) status.textContent = filtered ? shown + " of " + entries.length + " articles" : "";
    if (resetBtn) resetBtn.hidden = !filtered;
    if (noResults) noResults.hidden = shown !== 0;
    if (chipInvited) chipInvited.classList.toggle("on", invitedOn());
    syncUrl();
  }

  // Mirror the active filters into the query string (?topic=a,b&year=2023&q=words)
  // so a filtered view can be shared as a link.
  function syncUrl() {
    var params = new URLSearchParams();
    if (activeTopics.length) params.set("topic", activeTopics.join(","));
    if (selectedYears.length) params.set("year", selectedYears.join(","));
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
    var years = (params.get("year") || "").split(",");
    // keep the years the page has, in the order of the menu (newest first)
    selectedYears = Array.prototype.map.call(yearFilter.options, function (o) { return o.value; })
      .filter(function (v) { return v !== "all" && years.indexOf(v) !== -1; });
    if (searchBox && params.get("q")) searchBox.value = params.get("q");
  }

  // the plain <select> (hidden once the menu below is built) still works on its own
  yearFilter.addEventListener("change", function () {
    selectedYears = yearFilter.value === "all" ? [] : [yearFilter.value];
    applyFilters();
  });
  function resetAll() {
    if (searchBox) searchBox.value = "";
    activeTopics = [];
    topicButtons.forEach(function (btn) { btn.setAttribute("aria-pressed", "false"); });
    selectedYears = [];
    yearFilter.value = "all";
    applyFilters();                                   // also refreshes the year menu
  }
  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      resetAll();
      if (searchBox) searchBox.focus();
    });
  }

  // The first two number chips at the top of the page work as filters too: the first shows everything,
  // the second shows the invited papers and, while it is on, switches them off again when clicked.
  var chipAll = document.querySelector('.stat[data-chip="all"]');
  var chipInvited = document.querySelector('.stat[data-chip="invited"]');
  function invitedOn() {
    return !!searchBox && searchBox.value.trim().toLowerCase() === "invited" &&
      activeTopics.length === 0 && selectedYears.length === 0;
  }
  function plainClick(e) { return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey; }
  if (chipAll) {
    chipAll.addEventListener("click", function (e) {
      if (!plainClick(e)) return;
      e.preventDefault();
      resetAll();
    });
  }
  if (chipInvited && searchBox) {
    chipInvited.addEventListener("click", function (e) {
      if (!plainClick(e)) return;
      e.preventDefault();
      if (invitedOn()) { resetAll(); return; }
      resetAll();
      searchBox.value = "invited";
      applyFilters();
    });
  }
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
  if (activeTopics.length || selectedYears.length || (searchBox && searchBox.value)) applyFilters();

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
    list.setAttribute("aria-multiselectable", "true");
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

    function firstSelected() {
      for (var n = 1; n < items.length; n++) if (selectedYears.indexOf(options[n].value) !== -1) return n;
      return 0;
    }
    function label() {
      if (selectedYears.length === 0) return "All years";
      if (selectedYears.length <= 2) return selectedYears.join(", ");
      return selectedYears.length + " years";
    }
    function refresh() {
      btn.textContent = label();
      btn.setAttribute("aria-label", "Year: " + label());
      btn.classList.toggle("active", selectedYears.length > 0);
      items.forEach(function (li, n) {
        var on = n === 0 ? selectedYears.length === 0 : selectedYears.indexOf(options[n].value) !== -1;
        li.setAttribute("aria-selected", on ? "true" : "false");
      });
    }
    refreshYearMenu = refresh;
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
    // each click turns a year on or off and the menu stays open; "All years" clears the choice
    function choose(i) {
      if (i === 0) {
        selectedYears = [];
      } else {
        var year = options[i].value, at = selectedYears.indexOf(year);
        if (at === -1) selectedYears.push(year); else selectedYears.splice(at, 1);
        selectedYears = options.map(function (o) { return o.value; })
          .filter(function (v) { return selectedYears.indexOf(v) !== -1; });   // newest first
      }
      yearFilter.value = selectedYears.length === 1 ? selectedYears[0] : "all";
      applyFilters();
    }

    btn.addEventListener("click", function () { if (isOpen()) close(false); else open(firstSelected()); });
    btn.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); open(firstSelected()); }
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
