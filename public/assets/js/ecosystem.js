/* Links, SVG images and the complete explanations also work without JS. */
(() => {
  "use strict";

  const gallery = document.querySelector(".eco-gallery");
  if (!gallery || !window.fetch || !window.SVGSVGElement?.prototype.pauseAnimations) return;

  const links = Array.from(gallery.querySelectorAll(".eco-nav a"));
  const figures = links.map(link => document.getElementById(link.hash.slice(1)));
  const template = document.getElementById("eco-controls");
  const language = document.querySelector(".lang-switch");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = window.matchMedia("(max-width: 820px)");
  let active;
  let player;
  let visible = !window.IntersectionObserver;
  let autoplay = !reduced.matches;

  function mount(figure, svg) {
    const picture = figure.querySelector("picture");
    const source = figure.querySelector(".eco-source");
    const controls = template.content.firstElementChild.cloneNode(true);
    const toggle = controls.querySelector(".eco-toggle");
    const expand = controls.querySelector(".eco-expand");
    const timeline = controls.querySelector(".eco-timeline");
    const notes = figure.querySelector(".eco-steps");
    const steps = Array.from(notes.children);
    const seconds = Number(svg.dataset.stepSeconds);
    const wideBox = svg.getAttribute("viewBox");
    const choices = figure.querySelector(".eco-cases");
    const description = picture.querySelector("img").alt;
    let current = -1;
    let frame;
    let progress = -1;

    timeline.style.setProperty("--steps", steps.length);
    const buttons = steps.map((step, index) => {
      const button = document.createElement("button");
      const label = step.querySelector("strong").textContent;
      button.type = "button";
      button.title = label;
      button.setAttribute("aria-label", `${index + 1}. ${label}`);
      button.append(String(index + 1));
      const title = document.createElement("span");
      title.textContent = label;
      button.append(title);
      button.addEventListener("click", () => seek(index));
      timeline.append(button);
      return button;
    });

    function updateSource() {
      const src = narrow.matches ? picture.querySelector("source").srcset : picture.querySelector("img").src;
      const url = new URL(src, document.baseURI);
      const outcome = choices?.querySelector("input:checked")?.value;
      if (outcome && outcome !== "hit") {
        url.hash = [url.hash.slice(1), outcome].filter(Boolean).join("-");
      }
      source.href = url.href;
    }

    function resize() {
      updateSource();
      svg.toggleAttribute("data-compact", narrow.matches);
      svg.setAttribute("viewBox", narrow.matches ? svg.dataset.compactBox : wideBox);
    }

    // Read the SVG clock, so the timeline cannot drift away from the drawing.
    function update() {
      const phase = (svg.getCurrentTime() / seconds) % steps.length;
      const index = Math.floor(phase);
      if (index !== current) {
        current = index;
        steps.forEach((step, i) => {
          step.classList.toggle("is-current", i === index);
          if (i === index) buttons[i].setAttribute("aria-current", "step");
          else buttons[i].removeAttribute("aria-current");
        });
      }
      const percent = autoplay ? Math.floor((phase - index) * 100) : 100;
      if (percent !== progress) {
        progress = percent;
        timeline.style.setProperty("--elapsed", percent + "%");
      }
    }

    // Sample the SVG clock before paint, but only touch the progress bar
    // when a whole percent has changed.
    function tick() {
      update();
      frame = requestAnimationFrame(tick);
    }

    function sync() {
      cancelAnimationFrame(frame);
      toggle.setAttribute("aria-label", autoplay ? toggle.dataset.pause : toggle.dataset.play);
      toggle.title = toggle.getAttribute("aria-label");
      toggle.classList.toggle("is-playing", autoplay);
      if (autoplay && visible && !document.hidden) {
        svg.unpauseAnimations();
        frame = requestAnimationFrame(tick);
      } else {
        svg.pauseAnimations();
      }
      update();
    }

    function showAll(open) {
      expand.setAttribute("aria-expanded", String(open));
      expand.textContent = open ? expand.dataset.fewer : expand.dataset.all;
      figure.classList.toggle("is-expanded", open);
    }

    // A manually selected step shows the whole route, including its last leg.
    function seek(index) {
      autoplay = false;
      showAll(false);
      svg.pauseAnimations();
      svg.setCurrentTime(index * seconds);
      svg.setAttribute("data-still", "");
      svg.querySelectorAll("[data-phase]").forEach(part => {
        const first = Number(part.dataset.phase);
        const last = Number(part.dataset.through ?? first);
        part.classList.toggle("ty-selected", first <= index + 1 && index + 1 <= last);
      });
      sync();
    }

    // Compare different outcomes without replaying the shared history.
    // Keep a paused (or reduced-motion) diagram still on a manual change.
    function displayCase() {
      const selected = choices.querySelector("input:checked");
      for (const group of svg.querySelectorAll("[data-case]")) {
        group.setAttribute("display", group.dataset.case === selected.value ? "inline" : "none");
      }
      for (const note of notes.querySelectorAll("[data-case]")) {
        note.hidden = note.dataset.case !== selected.value;
      }
      svg.setAttribute("aria-label", description + " " + selected.dataset.description);
    }

    function compare(event) {
      if (!event.target.matches("input")) return;
      displayCase();
      updateSource();
      const first = steps.findIndex(step => step.querySelector("[data-case]"));
      if (autoplay) {
        svg.setCurrentTime(first * seconds);
        update();
      } else {
        seek(first);
      }
    }

    toggle.addEventListener("click", () => {
      autoplay = !autoplay;
      if (autoplay) {
        showAll(false);
        svg.removeAttribute("data-still");
      }
      sync();
    });
    expand.addEventListener("click", () => {
      const open = !figure.classList.contains("is-expanded");
      if (open) seek(current);
      showAll(open);
    });
    timeline.addEventListener("keydown", event => {
      const index = adjacent(buttons, event);
      if (index !== undefined) {
        buttons[index].focus();
        seek(index);
      }
    });

    // Only one local drawing is inline at a time. Its definition IDs stay unique.
    svg.setAttribute("data-player", "");
    svg.setAttribute("lang", document.documentElement.lang);
    svg.removeAttribute("aria-labelledby");
    svg.querySelectorAll("title, desc").forEach(node => node.remove());
    svg.setAttribute("aria-label", description);
    if (choices) {
      displayCase();
      choices.hidden = false;
      choices.addEventListener("click", compare);
    }
    resize();
    picture.replaceWith(svg);
    notes.before(controls);
    figure.classList.add("is-ready");
    showAll(false);
    svg.setCurrentTime(0);
    if (autoplay) sync();
    else seek(0);

    return {
      sync, resize,
      stop: () => seek(current),
      remove() {
        cancelAnimationFrame(frame);
        if (choices) {
          choices.removeEventListener("click", compare);
          choices.hidden = true;
          notes.querySelectorAll("[data-case]").forEach(note => { note.hidden = false; });
        }
        svg.replaceWith(picture);
        controls.remove();
        figure.classList.remove("is-ready", "is-expanded");
      }
    };
  }

  function adjacent(items, event) {
    const index = items.indexOf(event.target);
    if (index < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    const move = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: items.length - 1 };
    if (!Object.hasOwn(move, event.key)) return;
    event.preventDefault();
    return (move[event.key] + items.length) % items.length;
  }

  async function select() {
    let index = links.findIndex(link => link.hash === location.hash);
    if (index < 0 && active && location.hash) return;
    if (index < 0) index = 0;
    const figure = figures[index];
    if (active === figure) return;
    player?.remove();
    player = null;
    active = figure;
    figures.forEach((item, i) => {
      item.hidden = i !== index;
      if (i === index) links[i].setAttribute("aria-current", "location");
      else links[i].removeAttribute("aria-current");
    });

    const src = figure.querySelector("img").src;
    try {
      const response = await fetch(src, { mode: "same-origin" });
      if (!response.ok) return;
      const doc = new DOMParser().parseFromString(await response.text(), "image/svg+xml");
      if (active !== figure || player || !doc.documentElement.matches("svg.ty-map")) return;
      player = mount(figure, document.importNode(doc.documentElement, true));
    } catch {
      // Offline or file: URLs can still display the original image and numbered list.
    }
  }

  links.forEach(link => link.addEventListener("click", event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    // pushState skips the hashchange handler in main.js.
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    if (language) language.hash = link.hash;
    select();
  }));
  gallery.querySelector(".eco-nav").addEventListener("keydown", event => {
    const index = adjacent(links, event);
    if (index !== undefined) {
      links[index].focus();
      links[index].click();
    }
  });
  window.addEventListener("hashchange", select);
  narrow.addEventListener("change", () => player?.resize());
  reduced.addEventListener("change", () => {
    if (reduced.matches) {
      autoplay = false;
      player?.stop();
    }
  });
  document.addEventListener("visibilitychange", () => player?.sync());
  if (window.IntersectionObserver) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      player?.sync();
    });
    observer.observe(gallery);
  }
  select();
})();
