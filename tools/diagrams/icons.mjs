// Original, centre-anchored SVG drawings. Each icon fits a 100 × 100 square.
// The caller supplies currentColor so the same drawing works on either path.
const tile = y => `<g transform="translate(0 ${y})">
  <path d="M-43 0 0-22 43 0v8L0 30-43 8Z" fill="#0b2433"/>
  <path d="M-43 0 0-22 43 0 0 22Z" fill="url(#ty-glass)"/>
  <path d="M-43 0 0 22 43 0M0 22v8M-34 9l10 5"/>
</g>`;

const pin = (x, y) => `<circle cx="${x}" cy="${y}" r="4.3" fill="#102938" stroke-width="2.5"/>`;
const check = `<path d="M-12-1l8 8L13-10" stroke-width="4"/>`;

export const icons = {
  console: `<path d="M-11 19l-2 11-9 4v4h44v-4l-9-4-2-11" fill="url(#ty-glass)"/>
    <rect x="-44" y="-34" width="88" height="55" rx="7" fill="url(#ty-glass)"/>
    <rect x="-38" y="-28" width="76" height="40" rx="3" fill="#071d29" stroke-opacity=".5"/>
    <path d="M-28-19h18m-18 6h10M-4 16h8"/>
    <path d="M-29 3h9l6-5 7 4L4-13l8 10 7-9h9" stroke-width="2.6"/>
    <circle cx="28" cy="-12" r="3.3" fill="#e1fff9"/>`,

  infer: `${tile(13)}${tile(0)}${tile(-13)}
    <path d="M-24-12l19-11 30 9-22 10-27-8 49-2M-5-23 3-4" stroke-width="2"/>
    ${pin(-24,-12)}${pin(-5,-23)}${pin(25,-14)}${pin(3,-4)}`,

  factory: `<path d="M-39 31V-8L-14-23V-8L11-23V-8L35-23V31Z" fill="url(#ty-glass)"/>
    <path d="M-35-11V-35H-24V-17M-39 22H35M-27 3h10v9h-10zM-6 3H4v9H-6zm21 0h10v9H15z"/>
    <path d="M-44 31h85M-34-29h9" stroke-width="3"/>`,

  cell: `<path d="M0-40l34 20v40L0 40l-34-20v-40Z" fill="url(#ty-glass)"/>
    <path d="M0-22V0L-19 12M0 0l19 12M0-22l19 34h-38Z" stroke-width="2"/>
    ${pin(0,-22)}${pin(-19,12)}${pin(19,12)}<circle r="6" fill="currentColor"/>`,

  run: `<circle r="38" fill="url(#ty-glass)" stroke-dasharray="3 5"/>
    <circle r="28" fill="#103342" stroke-width="2.6"/>
    <path d="M-7-12 12 0-7 12Z" fill="currentColor"/>
    <circle cx="31" cy="-22" r="4" fill="#d2fff7"/>`,

  warp: `${tile(14)}
    <path d="M-31-22 0-38 31-22V8L0 25-31 8Z" fill="url(#ty-glass)" stroke-width="1.6"/>
    <path d="M-31-22 0-6 31-22M0-6v31M-31 8 0-8 31 8M0-8v-30" stroke-dasharray="3 4" opacity=".72"/>
    <path d="M-18-14 0-24 18-14V5L0 15-18 5Z" fill="#123745" stroke-width="1.7"/>
    <path d="M-18-14 0-24 18-14 0-4Z" fill="currentColor" fill-opacity=".65"/>
    <path d="M0-4v19L-18 5v-19Z" fill="currentColor" fill-opacity=".22"/>
    <path d="M-42-5v-23l16-8m68 31v-23l-16-8M-6 32l6 3 6-3" stroke-width="2.1"/>
    <circle cy="-38" r="2.4" fill="#e0fff7"/>`,

  store: `<path d="M-35-24V23a35 13 0 0 0 70 0V-24" fill="url(#ty-glass)"/>
    <ellipse cy="-24" rx="35" ry="13" fill="#153749"/>
    <ellipse cy="-24" rx="24" ry="7" stroke-opacity=".55"/>
    <path d="M-35-9a35 13 0 0 0 70 0M-35 7a35 13 0 0 0 70 0"/>
    <path d="M-25-6l4 1.6m-4 14 4 1.6m-4 14 4 1.6" stroke-width="3.3"/>`,

  prompt: `<path d="M-39-24q0-8 8-8h62q8 0 8 8V12q0 8-8 8H-6l-21 15V20h-4q-8 0-8-8Z" fill="url(#ty-glass)"/>
    <path d="M-23-16h44m-44 10h25M-23 5h13" stroke-width="3"/>
    <path d="M18-7q1 10 10 11-9 1-10 11Q16 5 7 4 16 3 18-7" fill="currentColor"/>`,

  loom: `${tile(12)}
    <path d="M0-34V-13M-28-12V1L0 15 28 1V-12M0 15v12" stroke-dasharray="3 4"/>
    <path d="M0-11-28-25-42-18-14-4 14-18 28-11 0 3-28-11M42-18 28-25 0-11M-14-18 0-25 14-18" stroke-width="3"/>
    <path d="M-41-4 0 17 41-4" stroke-width="2"/>
    ${pin(0,-34)}${pin(0,17)}`,

  engine: `<path d="M-21-41v82M-7-41v82M7-41v82M21-41v82M-41-21h82M-41-7h82M-41 7h82M-41 21h82" stroke-width="3"/>
    <rect x="-32" y="-32" width="64" height="64" rx="7" fill="#0b2431" stroke-width="2.4"/>
    <rect x="-23" y="-23" width="46" height="46" rx="4" fill="url(#ty-glass)"/>
    <path d="M-10-11v22M0-6V6M10-11v22" stroke-width="4"/>`,

  answer: `<path d="M-37-31h74v67H-37Z" fill="url(#ty-glass)"/>
    <path d="M-36-17h72M-28-24h2m6 0h2m6 0h2" stroke-width="2.5"/>
    <path d="M-24-4H17M-24 7H6m-30 11h13" stroke-width="3"/>
    <path d="M-3 18H4" stroke-width="4"/>`,

  kv: `<path d="M-36-26h72v57h-72z" fill="url(#ty-glass)"/>
    <path d="M-36-26l10-9h71l-9 9V31l9-10v-56M-36-8h72M-36 11h72M-21-21v8m0 11v8m0 11v8" stroke-width="1.6"/>
    <path d="M-8-17h31M-8 2h20M-8 21h26" stroke-width="3.4"/>`,

  shield: `<path d="M0-41Q17-29 34-28V-6Q34 24 0 41-34 24-34-6v-22Q-17-29 0-41Z" fill="url(#ty-glass)" stroke-width="2.1"/>
    <path d="M0-32Q13-23 26-22V-5Q26 17 0 31-26 17-26-5v-17Q-13-23 0-32Z" opacity=".55"/>${check}`,

  verify: `<circle cx="-6" cy="-7" r="28" fill="url(#ty-glass)" stroke-width="2.8"/>
    <path d="M14 13l23 23" stroke-width="7"/>
    <g transform="translate(-6 -7)">${check}</g>`,

  replay: `<path d="M-32-8a33 33 0 1 1 6 29" stroke-width="4"/>
    <path d="M-40-20l7 16 16-7" stroke-width="4"/>
    <path d="M-8-13 13 0-8 13Z" fill="currentColor" fill-opacity=".6"/>`,

  file: `<path d="M-30-38H10L30-18V38H-30Z" fill="url(#ty-glass)" stroke-width="2.2"/>
    <path d="M10-38v20h20M-18-14h12M-18-2h34M-18 9h34m-34 11h20" stroke-width="2.5"/>`,

  wait: `<circle r="35" fill="url(#ty-glass)" stroke-width="2.5"/>
    <path d="M0-27v4m0 46v4m-27-27h4m46 0h4" stroke-width="2.8"/>
    <path d="M0-16V0L13 9" stroke-width="4"/><circle r="3.4" fill="currentColor"/>`,

  tool: `<path d="M10-36Q-8-31-4-10L-34 20A10 10 0 0 0-20 34L10 4Q34 9 37-18L23-7 9-21 23-36Z" fill="url(#ty-glass)" stroke-width="2.7"/>
    <circle cx="-23" cy="23" r="4"/>`,

  receipt: `<path d="M-29-39H29V38L19 31 9 38 0 31-9 38-19 31-29 38Z" fill="url(#ty-glass)" stroke-width="2.3"/>
    <path d="M-15-24H15m-30 9H4" stroke-width="2.8"/>
    <g transform="translate(0 9)">${check}</g>`,

  journal: `<rect x="-29" y="-35" width="62" height="70" rx="5" fill="url(#ty-glass)" stroke-width="2.2"/>
    <path d="M-17-35v70m-20-53h15M-37 0h15M-37 18h15M-6-17h24M-6-6H9" stroke-width="3"/>
    <path d="M-5 12H21M13 5l8 7-8 7" stroke-width="2.7"/>`,

  workspace: `<path d="M-39 24V-27H-7l9 9h37v42z" fill="#153848"/>
    <path d="M-27-10v-26h42l9 10v16M-18-25H4" stroke-width="2"/>
    <path d="M-39 31l6-40H45L39 31Z" fill="url(#ty-glass)" stroke-width="2.4"/>
    <path d="M-21 4H9m-30 9h17" stroke-width="2.8"/>`,

  agent: `<path d="M0-43 37-21V21L0 43-37 21V-21Z" fill="url(#ty-glass)" stroke-width="2.6"/>
    <path d="M-20 0H-6Q0 0 0-6V-15H19M-6 0Q0 0 0 6V15H19M12 8 19 15 12 22" stroke-width="3.2"/>
    ${pin(-20,0)}${pin(19,-15)}`
};
