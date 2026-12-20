// SVGs are checked in. Run with Node only when changing the drawings.
import { readFileSync, writeFileSync } from "node:fs";
import { drawing } from "./draw.mjs";
import { architecture } from "./architecture.mjs";
import { tokenFlow, tokenData } from "./token.mjs";
import { agentFlow } from "./agent.mjs";
import { agentData } from "./agent-data.mjs";
import { nativeStack } from "./native-stack.mjs";

const diagrams = { architecture, "token-flow": tokenFlow, "token-data": tokenData, "agent-flow": agentFlow, "agent-data": agentData };
function save(id, svg) {
  const output = new URL(`../../public/assets/diagrams/${id}.svg`, import.meta.url);
  if (process.argv.includes("--check")) {
    if (readFileSync(output, "utf8") !== svg) throw new Error(`Run node tools/diagrams/render.mjs to refresh ${id}.svg`);
  } else {
    writeFileSync(output, svg);
  }
}

for (const [id, graphic] of Object.entries(diagrams)) save(id, drawing(graphic));
for (const en of [false, true]) {
  for (const compact of [false, true]) {
    save(`native-stack${en ? "-en" : ""}${compact ? "-compact" : ""}`, nativeStack(en, compact));
  }
}
