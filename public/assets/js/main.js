/* TachyOS — accessible navigation and small progressive enhancements. */
(function () {
  "use strict";

  var toggle = document.querySelector(".nav-toggle");
  var links = document.querySelector(".nav-links");

  // The long Chinese specification also has numbered sections with no English equivalent.
  var language = document.querySelector(".lang-switch, .spec-nav a[hreflang]");
  function syncLanguageLink() {
    var id = location.hash.slice(1);
    language.hash = id !== "nav-links" && !/^spec-\d+$/.test(id) && document.getElementById(id)
      ? location.hash : "";
  }
  if (language) {
    syncLanguageLink();
    window.addEventListener("hashchange", syncLanguageLink);
  }

  function setMenu(open) {
    if (!toggle || !links) return;
    var english = document.documentElement.lang.toLowerCase().indexOf("en") === 0;
    links.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open
      ? (english ? "Close menu" : "关闭菜单")
      : (english ? "Open menu" : "打开菜单"));
  }

  if (toggle && links) {
    toggle.addEventListener("click", function () {
      setMenu(!links.classList.contains("open"));
    });
    links.addEventListener("click", function (event) {
      if (event.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        setMenu(false);
        toggle.focus();
      }
    });
    document.addEventListener("click", function (event) {
      if (!event.target.closest(".site-nav")) setMenu(false);
    });
  }

  document.querySelectorAll("[data-year]").forEach(function (node) {
    node.textContent = String(new Date().getFullYear());
  });
})();
