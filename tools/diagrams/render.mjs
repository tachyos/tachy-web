// SVGs are checked in. Run with Node only when changing the drawings.
import { readFileSync, writeFileSync } from "node:fs";
import { drawing } from "./draw.mjs";
import { architecture } from "./architecture.mjs";
import { tokenFlow, tokenData } from "./token.mjs";
import { agentFlow } from "./agent.mjs";
import { agentData } from "./agent-data.mjs";

const diagrams = { architecture, "token-flow": tokenFlow, "token-data": tokenData, "agent-flow": agentFlow, "agent-data": agentData };
for (const [id, graphic] of Object.entries(diagrams)) {
  const output = new URL(`../../public/assets/diagrams/${id}.svg`, import.meta.url);
  const svg = drawing(graphic);
  if (process.argv.includes("--check")) {
    if (readFileSync(output, "utf8") !== svg) throw new Error(`Run node tools/diagrams/render.mjs to refresh ${id}.svg`);
  } else {
    writeFileSync(output, svg);
  }
}
