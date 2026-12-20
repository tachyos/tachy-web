import { icons } from "./icons.mjs";

const tones = { mint: "#65dfce", blue: "#8dbff3", amber: "#efbe78", white: "#ecf8fa", muted: "#adcad3" };

export function group(x, y, body, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
}

export function text(x, y, zh, en, size = 16, color = "muted", weight = 500, align = "middle") {
  const label = (value, lang) => `<text${lang ? ` class="ty-${lang}"` : ""} x="${x}" y="${y}" text-anchor="${align}" font-size="${size}" fill="${tones[color]}" font-weight="${weight}">${value}</text>`;
  if (en === zh || !en) return label(zh);
  return label(zh, "zh") + label(en, "en");
}

export function tag(x, y, width, zh, en, tone = "mint", size = 14) {
  const h = size + 14;
  return group(x, y, `<rect x="${-width/2}" y="${-h/2}" width="${width}" height="${h}" rx="6" fill="${tones[tone]}" fill-opacity=".08" stroke="${tones[tone]}" stroke-opacity=".32"/>` + text(0, size * .35, zh, en, size, tone, 600));
}

// The SVG and the player use one time base per diagram. Negative offsets
// keep independent SMIL tracks aligned even when a reader jumps to a step.
export function animation(steps, seconds) {
  const period = seconds * steps;
  const offset = n => (n === 1 ? 0 : (n - 1 - steps) * seconds);
  const timing = n => `begin="${offset(n)}s" dur="${period}s" repeatCount="indefinite"`;
  const time = f => +(f / steps).toFixed(4);

  function lit(n, shape, start = 0, end = 1) {
    const fade = Math.min(.055, (end - start) / 3);
    const delay = start ? `0;${time(start)};` : "0;";
    return `<g opacity="0" class="ty-live" data-phase="${n}">
    <animate attributeName="opacity" values="${start ? "0;0" : "0"};1;1;0;0" keyTimes="${delay}${time(start + fade)};${time(end - fade)};${time(end)};1" ${timing(n)}/>
    ${shape}</g>`;
  }

  function icon(name, x, y, width, step, tone = "mint") {
    const ring = `<circle r="69" fill="url(#ty-halo)"/>
    <path d="M-50-23A55 55 0 0 1-23-50M50 23A55 55 0 0 1 23 50" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>`;
    const [n, start, end] = Array.isArray(step) ? step : [step];
    return group(x, y, `<g color="${tones[tone]}">${lit(n, ring, start, end)}
    <use href="#ty-${name}"/></g>`, width / 100);
  }

  function panel(x, y, width, height, tone = "mint", dashed = false, phase) {
    const frame = `x="${x}" y="${y}" width="${width}" height="${height}" rx="16" fill="${tones[tone]}" stroke="${tones[tone]}"`;
    const border = `<rect ${frame} fill-opacity=".038" stroke-opacity=".38"${dashed ? ' stroke-dasharray="5 5"' : ""}/>`;
    return border + (phase ? lit(phase, `<rect ${frame} fill-opacity=".055" stroke-opacity=".8" stroke-width="1.8"/>`) : "");
  }

  // Direction is explicit even for a paused illustration. Round pulses represent
  // commands, pairs of squares payloads, and broken lines returning records.
  function route(n, d, kind = "control", start = .03, end = .96) {
    const tone = ({ control: "mint", data: "blue", report: "blue", wait: "amber" })[kind];
    const color = tones[tone];
    const dashed = ["report", "wait"].includes(kind) ? ' stroke-dasharray="5 6"' : "";
    const track = `<path d="${d}" stroke="${color}" stroke-width="1.8" stroke-opacity=".69" fill="none" marker-end="url(#ty-to-${tone})"${dashed}/>`;
    if (!n) return track;
    const packet = kind === "data"
      ? '<rect x="-5" y="-5" width="10" height="10" rx="2" fill="currentColor" stroke="#e3f4ff"/>'
      : '<circle r="8" fill="currentColor" opacity=".18"/><circle r="4" fill="currentColor" stroke="#e9ffff"/>';
    function travel(from, to) {
      return `<g opacity="0" color="${color}" class="ty-live">
      <animateMotion path="${d}" keyPoints="0;0;1;1" keyTimes="0;${time(from)};${time(to)};1" calcMode="linear" ${timing(n)}/>
      <animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;${time(from)};${time(from + .03)};${time(to - .03)};${time(to)};1" ${timing(n)}/>
      ${packet}</g>`;
    }
    const runs = end - start > .7 ? 2 : 1;
    const length = (end - start) / runs;
    let motion = "";
    for (let i = 0; i < runs; i++) {
      const t = start + i * length;
      motion += travel(t, t + length * .92);
      if (kind === "data") motion += travel(t + .14 * length, t + length);
    }
    return track + lit(n, `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.6"${dashed}/>`, start, end) + motion;
  }

  // In a still image the final state stays legible. During playback only the
  // current status is visible, even when the clock jumps straight to a step.
  function status(x, y, width, labels, size = 14) {
    if (labels.length !== steps) throw new Error("Expected one status per step");
    return labels.map(([zh, en, tone], index) => {
      const final = index === steps - 1;
      return `<g class="ty-live${final ? " ty-last" : ""}" data-phase="${index + 1}" opacity="${final ? 1 : 0}">
      <animate attributeName="opacity" calcMode="discrete" values="1;0" keyTimes="0;${time(1)}" ${timing(index + 1)}/>
      ${tag(x, y, width, zh, en, tone, size)}</g>`;
    }).join("");
  }

  // Successive characters or blocks become visible without erasing the diagram
  // for readers who opt out of motion or print the page.
  function sequence(n, x, y, labels, spacing, tone = "mint", size = 15, finish = .84) {
    return labels.map(([zh, en], i) => {
      const dx = x + (i - (labels.length - 1) / 2) * spacing;
      const t = n - 1 + (i + 1) * finish / labels.length;
      const shape = `<rect x="${-(spacing-4)/2}" y="-13" width="${spacing-4}" height="26" rx="4" fill="${tones[tone]}" fill-opacity=".12" stroke="${tones[tone]}" stroke-opacity=".5"/>`;
      const label = text(0, size * .35, zh, en, size, "white", 600);
      return group(dx, y, shape + label + `<g class="ty-live" opacity="0">
      <animate attributeName="opacity" values="1;1;0;0" keyTimes="0;${time(t)};${time(t + .04)};1" ${timing(1)}/>
      <rect x="${-(spacing-3)/2}" y="-14" width="${spacing-3}" height="28" rx="4" fill="#102531" stroke="#2b4854"/></g>`);
    }).join("");
  }

  return { steps, seconds, timing, time, lit, icon, panel, route, status, sequence };
}

const standard = animation(5, 7);
export const { timing, lit, icon, panel, route, status, sequence } = standard;

function definitions(body) {
  const used = Object.entries(icons).filter(([name]) => body.includes(`href="#ty-${name}"`));
  return `<defs>
    <radialGradient id="ty-field" cx="48%" cy="36%" r="72%"><stop stop-color="#0f2a37"/><stop offset="1" stop-color="#071924"/></radialGradient>
    <linearGradient id="ty-glass" x2=".7" y2="1"><stop stop-color="#215261"/><stop offset="1" stop-color="#0b2130"/></linearGradient>
    <radialGradient id="ty-halo"><stop stop-color="#6feadd" stop-opacity=".25"/><stop offset="1" stop-color="#6feadd" stop-opacity="0"/></radialGradient>
    <pattern id="ty-dots" width="21" height="21" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".85" fill="#7ac6ca" opacity=".16"/></pattern>
    ${["mint", "blue", "amber"].map(name => `<marker id="ty-to-${name}" viewBox="0 -5 10 10" refX="9" refY="0" markerWidth="10" markerHeight="10" orient="auto" markerUnits="userSpaceOnUse"><path d="M0-4 10 0 0 4 2 0Z" fill="${tones[name]}"/></marker>`).join("\n    ")}
    ${used.map(([name, body]) => `<g id="ty-${name}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">${body}</g>`).join("\n    ")}
  </defs>`;
}

// A view fragment preserves language, orientation and (when supplied) the
// chosen outcome in the standalone file. No script is embedded in the SVG.
function views(portraitBox, alternatives) {
  const english = ["#en", "#en-portrait"];
  const targets = [], rules = [];
  for (const option of alternatives) {
    const ids = [option, "en-" + option, "portrait-" + option, "en-portrait-" + option];
    const match = `.ty-map :is(${ids.map(id => "#" + id).join(", ")}):target ~ g`;
    english.push("#" + ids[1], "#" + ids[3]);
    targets.push(`<g id="${ids[0]}"/><g id="${ids[1]}"/>`,
      `<view id="${ids[2]}" viewBox="${portraitBox}"/><view id="${ids[3]}" viewBox="${portraitBox}"/>`);
    rules.push(`${match} [data-case] { display:none }`, `${match} [data-case="${option}"] { display:inline }`);
  }
  return {
    english: english.join(", "),
    targets: targets.map(line => "\n  " + line).join(""),
    rules: rules.map(line => "\n    " + line).join("")
  };
}

export function drawing({title, description, wide, compact, clock = standard, height = 380, portraitHeight = 454, alternatives = []}) {
  const landscape = wide();
  const portrait = compact();
  const portraitBox = `0 0 360 ${portraitHeight}`;
  const view = views(portraitBox, alternatives);
  return `<svg xmlns="http://www.w3.org/2000/svg" class="ty-map" role="img" aria-labelledby="ty-title ty-desc" data-step-seconds="${clock.seconds}" viewBox="0 0 1060 ${height}" data-compact-box="${portraitBox}">
  <!-- Generated by tools/diagrams/render.mjs. Views: #en, #portrait and #en-portrait. -->
  <title id="ty-title">${title.join(" · ")}</title>
  <desc id="ty-desc">${description.join(" ")}</desc>
  <style>
    .ty-map text { font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", Arial, "Microsoft YaHei", sans-serif }
    .ty-map .ty-en, .ty-map .ty-portrait { display:none }
    .ty-map :is(${view.english}):target ~ g .ty-zh, .ty-map[lang="en"] .ty-zh, .ty-map[data-compact] .ty-wide,
    .ty-map view:target ~ .ty-wide { display:none }
    .ty-map :is(${view.english}):target ~ g .ty-en, .ty-map[lang="en"] .ty-en, .ty-map[data-compact] .ty-portrait,
    .ty-map view:target ~ .ty-portrait { display:inline }
    .ty-map[data-still] .ty-live { display:none }
    .ty-map[data-still] .ty-selected { display:inline; opacity:1 !important }${view.rules}
    @media (prefers-reduced-motion:reduce) {
      .ty-map:not([data-player]) .ty-live { display:none }
      .ty-map:not([data-player]) .ty-last { display:inline; opacity:1 !important }
    }
    @media print {
      .ty-map .ty-live { display:none !important }
      .ty-map .ty-last { display:inline !important; opacity:1 !important }
    }
  </style>
  ${definitions(landscape + portrait)}
  <g id="en"/>
  <view id="portrait" viewBox="${portraitBox}"/>
  <view id="en-portrait" viewBox="${portraitBox}"/>${view.targets}
  <rect width="100%" height="100%" fill="url(#ty-field)"/>
  <rect width="100%" height="100%" fill="url(#ty-dots)"/>
  <g class="ty-wide">
    ${landscape.join("\n    ")}
  </g>
  <g class="ty-portrait">
    ${portrait.join("\n    ")}
  </g>
</svg>
`;
}
