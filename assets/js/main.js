(function () {
  "use strict";

  // Remember whether the last input was a touch: the CSS drops hover highlights after one, because on a touch
  // screen :hover stays on the last element tapped. A mouse or pen switches them back on.
  document.addEventListener("pointerdown", function (e) {
    document.documentElement.setAttribute("data-input", e.pointerType === "touch" ? "touch" : "mouse");
  }, true);

  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".nav-toggle");

  if (toggle && header) {
    toggle.addEventListener("click", function () {
      var isOpen = header.classList.toggle("open");
      toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
      if (!isOpen) closeAllSubmenus();
    });
  }

  function closeAllSubmenus(except) {
    document.querySelectorAll("li.has-children.open").forEach(function (li) {
      if (li !== except) {
        li.classList.remove("open");
        var btn = li.querySelector("button.nav-parent");
        if (btn) btn.setAttribute("aria-expanded", "false");
      }
    });
  }

  // With a mouse on a wide screen, hovering a menu title opens its submenu (touch and keyboard
  // still use click / Enter). A short delay on leaving lets the pointer cross the gap.
  var wideScreen = window.matchMedia("(min-width: 61.3125em)");

  function setOpen(li, open) {
    li.classList.toggle("open", open);
    var btn = li.querySelector("button.nav-parent");
    if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  document.querySelectorAll("li.has-children").forEach(function (li) {
    var timer = null;
    li.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse" || !wideScreen.matches) return;
      clearTimeout(timer);
      closeAllSubmenus(li);
      setOpen(li, true);
    });
    li.addEventListener("pointerleave", function (e) {
      if (e.pointerType !== "mouse" || !wideScreen.matches) return;
      timer = setTimeout(function () { setOpen(li, false); }, 150);
    });
  });

  document.querySelectorAll("button.nav-parent").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      var li = btn.closest("li.has-children");
      // a mouse click on a title the pointer is already hovering must not close it again
      if (wideScreen.matches && e.pointerType === "mouse" && li.classList.contains("open")) return;
      var willOpen = !li.classList.contains("open");
      closeAllSubmenus(willOpen ? li : null);
      li.classList.toggle("open", willOpen);
      btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
      // opened from the keyboard (Enter / Space): move into the list
      if (willOpen && e.detail === 0) focusItem(li, 0);
    });
  });

  // Keyboard use of the menus: Down/Up open a title's list and move through it, Home/End jump to
  // the ends, Escape closes the list and returns to its title, and tabbing away closes it.
  function menuLinks(li) {
    return Array.prototype.slice.call(li.querySelectorAll(".submenu a"));
  }

  function focusItem(li, index) {
    var links = menuLinks(li);
    if (links.length) links[(index + links.length) % links.length].focus();
  }

  document.querySelectorAll("li.has-children").forEach(function (li) {
    var btn = li.querySelector("button.nav-parent");
    btn.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      closeAllSubmenus(li);
      setOpen(li, true);
      focusItem(li, e.key === "ArrowDown" ? 0 : -1);
    });
    li.querySelector(".submenu").addEventListener("keydown", function (e) {
      var links = menuLinks(li);
      var at = links.indexOf(document.activeElement);
      if (e.key === "ArrowDown") focusItem(li, at + 1);
      else if (e.key === "ArrowUp") focusItem(li, at - 1);
      else if (e.key === "Home") focusItem(li, 0);
      else if (e.key === "End") focusItem(li, -1);
      else if (e.key === "Escape") { setOpen(li, false); btn.focus(); }
      else return;
      e.preventDefault();
      e.stopPropagation();
    });
    li.addEventListener("focusout", function (e) {
      if (e.relatedTarget && !li.contains(e.relatedTarget)) setOpen(li, false);
    });
  });

  function closeMobileMenu() {
    if (!header || !header.classList.contains("open")) return;
    header.classList.remove("open");
    if (toggle) toggle.setAttribute("aria-expanded", "false");
  }

  document.addEventListener("click", function (e) {
    if (!e.target.closest("nav.primary-nav")) closeAllSubmenus();
  });
  // pointerdown (not click) so a tap on empty page area closes the mobile menu on iOS too
  document.addEventListener("pointerdown", function (e) {
    if (!e.target.closest("nav.primary-nav") && !e.target.closest(".nav-toggle")) {
      closeMobileMenu();
      closeAllSubmenus();
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      closeAllSubmenus();
      closeMobileMenu();
    }
  });

  // Mark the current page's nav link.
  var here = window.location.pathname.replace(/\/index\.html$/, "/");
  document.querySelectorAll("nav.primary-nav a[href]").forEach(function (link) {
    var href = link.getAttribute("href");
    if (!href || href === "/") return;
    var normalized = href.replace(/\/index\.html$/, "/");
    if (here === normalized) {
      link.setAttribute("aria-current", "page");
      var parentLi = link.closest("li.has-children");
      if (parentLi) {
        var parentBtn = parentLi.querySelector("button.nav-parent");
        if (parentBtn) parentBtn.setAttribute("aria-current", "page");
      }
    }
  });

  var year = document.querySelector("footer [data-copyright-year]");
  if (year) year.textContent = new Date().getFullYear();

  // Lightbox for click-to-enlarge photos.
  var lightboxLinks = document.querySelectorAll("a.lightbox-link");
  if (lightboxLinks.length) {
    var overlay = document.createElement("div");
    overlay.className = "lightbox-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Image preview");
    overlay.hidden = true;
    var overlayImg = document.createElement("img");
    overlay.appendChild(overlayImg);
    var closeBtn = document.createElement("button");
    closeBtn.className = "lightbox-close";
    closeBtn.setAttribute("aria-label", "Close");
    closeBtn.hidden = true;
    closeBtn.textContent = "×";
    document.body.appendChild(overlay);
    document.body.appendChild(closeBtn);
    var lastFocused = null;

    function openLightbox(href, alt, trigger) {
      lastFocused = trigger || document.activeElement;
      overlayImg.src = href;
      overlayImg.alt = alt || "";
      overlay.hidden = false;
      closeBtn.hidden = false;
      closeBtn.focus();
    }
    function closeLightbox() {
      if (overlay.hidden) return;
      overlay.hidden = true;
      closeBtn.hidden = true;
      overlayImg.src = "";
      if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
      lastFocused = null;
    }

    lightboxLinks.forEach(function (link) {
      link.addEventListener("click", function (e) {
        e.preventDefault();
        var img = link.querySelector("img");
        openLightbox(link.getAttribute("href"), img ? img.alt : "", link);
      });
    });
    overlay.addEventListener("click", closeLightbox);
    closeBtn.addEventListener("click", closeLightbox);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeLightbox();
    });
  }

  // Copy-to-clipboard buttons for addresses.
  document.querySelectorAll(".copy-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var text;
      if (btn.hasAttribute("data-copy")) {
        text = btn.getAttribute("data-copy");
      } else {
        var address = btn.previousElementSibling;
        if (!address) return;
        text = Array.from(address.childNodes).map(function (node) {
          if (node.nodeType === Node.TEXT_NODE) return node.textContent;
          if (node.nodeName === "BR") return "\n";
          return "";
        }).join("").split("\n").map(function (line) {
          return line.replace(/\s+/g, " ").trim();
        }).filter(function (line) {
          return line.length > 0;
        }).join("\n");
      }
      navigator.clipboard.writeText(text).then(function () {
        var original = btn.innerHTML;
        var box = btn.getBoundingClientRect();
        var icon = btn.querySelector("svg");
        var size = icon ? icon.getAttribute("width") : "14";
        // keep the button the same size while the check shows, so neighbours don't shift
        btn.style.width = box.width + "px";
        btn.style.height = box.height + "px";
        btn.innerHTML = '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
        btn.disabled = true;
        setTimeout(function () {
          btn.innerHTML = original;
          btn.disabled = false;
          btn.style.width = "";
          btn.style.height = "";
        }, 1500);
      }).catch(function () {
        var prevTitle = btn.title;
        btn.title = "Copy failed";
        setTimeout(function () { btn.title = prevTitle; }, 1500);
      });
    });
  });

  // Abstract toggle buttons.
  document.querySelectorAll(".abstract-toggle-btn").forEach(function (btn) {
    var panel = document.getElementById(btn.getAttribute("aria-controls"));
    if (!panel) return;
    btn.addEventListener("click", function () {
      var expanded = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", expanded ? "false" : "true");
      panel.hidden = expanded;
      btn.title = expanded ? "Show abstract" : "Hide abstract";
    });
  });

  // arriving from an "Abstract" link on the PhD alumni page: open that thesis's abstract
  var linked = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  var linkedBtn = linked && linked.matches(".theses-list .pub-entry") && linked.querySelector(".abstract-toggle-btn");
  if (linkedBtn) linkedBtn.click();

  // "Roles & awards" pop-up on a person card: a native <dialog> (Escape and keyboard focus come for free);
  // a click on the dimmed area outside the box closes it too
  document.addEventListener("click", function (e) {
    var open = e.target.closest && e.target.closest("[data-person-dialog]");
    if (open) {
      var dlg = document.getElementById(open.getAttribute("data-person-dialog"));
      if (dlg && dlg.showModal) dlg.showModal();
    } else if (e.target.classList && e.target.classList.contains("person-dialog")) {
      e.target.close();
    }
  });
})();
