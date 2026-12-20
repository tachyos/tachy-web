import { animation, group, tag, text } from "./draw.mjs";

// One task, two activations. A versioned object can outlive its producer.
// Each arrow into B requires its own current permission to read the object.
const clock = animation(8, 16);
const { timing, time, lit, icon, panel, route } = clock;
const BLUE = "#8dbff3";
const MINT = "#65dfce";
const AMBER = "#efbe78";

// A time here is measured in steps, starting at zero. Preserve a delivered
// object across subsequent steps, including seeks, print and reduced motion.
// A manual seek shows the state at the end of the selected step.
function interval(start, end, body) {
  const last = end === clock.steps;
  const values = [1], times = [0];
  if (start > 0) { values.unshift(0); times.push(time(start)); }
  if (!last) { values.push(0); times.push(time(end)); }
  return `<g class="ty-live${last ? " ty-last" : ""}" data-phase="${Math.floor(start) + 1}" data-through="${Math.floor(end)}" opacity="${last ? 1 : 0}">
    <animate attributeName="opacity" calcMode="discrete" values="${values.join(";")}" keyTimes="${times.join(";")}" ${timing(1)}/>
    ${body}</g>`;
}

function change(at, before, after) {
  return interval(0, at, before) + interval(at, clock.steps, after);
}

// Both the page and the standalone SVG start from the same history.
// Reuse is the default. Only the last two steps depend on the outcome.
function cases(hit, miss, revoked) {
  return Object.entries({ hit, miss, revoked }).map(([key, body]) =>
    `<g data-case="${key}"${key === "hit" ? "" : ' display="none"'}>${body}</g>`
  ).join("");
}

function block(x, y, label, color = BLUE) {
  const w = label === "#42" ? 42 : 33;
  return group(x, y, `<rect x="${-w/2}" y="-12" width="${w}" height="24" rx="5" fill="#102c40" stroke="${color}"/>`
    + text(0, 5, label, null, 14, "white", 650));
}

function prefix(x, y) {
  return block(x - 19, y, "K1") + block(x + 19, y, "K2");
}

// Send the named payloads along their own lanes. Nothing travels to B on
// the KV lane when the blocks are missing or B no longer has access.
function transfer(phase, d, labels, from, to) {
  const duration = (to - from) / labels.length;
  const packets = labels.map((label, i) => {
    const begin = from + i * duration;
    const end = begin + duration * .96;
    return `<g class="ty-live" opacity="0">
      <animateMotion path="${d}" keyPoints="0;0;1;1" keyTimes="0;${time(begin)};${time(end)};1" calcMode="linear" ${timing(phase)}/>
      <animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;${time(begin)};${time(begin + .035)};${time(end - .035)};${time(end)};1" ${timing(phase)}/>
      ${block(0, 0, label)}</g>`;
  }).join("");
  const track = `<path d="${d}" stroke="${BLUE}" fill="none" stroke-width="2" marker-end="url(#ty-to-blue)"/>`;
  return change(phase - 1 + from, `<path d="${d}" stroke="#385666" stroke-width="1.6" fill="none"/>`, track)
    + lit(phase, `<path d="${d}" stroke="#d2ecff" stroke-width="3" fill="none"/>`, from, to)
    + packets;
}

function lock(x, y, ok, color, size = 1) {
  const mark = ok ? '<path d="M-8 0l5 5L8-6" stroke-width="2.8"/>'
    : '<rect x="-8" y="-2" width="16" height="12" rx="2"/><path d="M-5-2v-4a5 5 0 0 1 10 0v4M0 3v2"/>';
  return group(x, y, `<g fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">${mark}</g>`, size);
}

function rights(x, y, kv = false, small = false) {
  const w = small ? 98 : 185;
  const enabled = (kind, zh, en) => {
    const color = kind === "mint" ? MINT : kind === "amber" ? AMBER : "#93aeb8";
    return group(x, y,
      `<rect x="${-w/2}" y="-16" width="${w}" height="32" rx="8" fill="${color}" fill-opacity=".065" stroke="${color}" stroke-opacity=".48"/>`
      + lock(-w / 2 + (small ? 14 : 21), 0, kind === "mint", color, small ? .72 : .88)
      + text(small ? 9 : 12, 5, zh, en, small ? 13 : 15, kind, 580));
  };
  const pending = enabled("muted", "待核验", "Pending");
  const lease = small ? enabled("mint", "限时只读", "Read lease") : enabled("mint", "B 的限时只读租约", "B’s read lease");
  if (!kv) return change(4.53, pending, lease);
  return change(6.14, pending, cases(lease, enabled("mint", "原文可读", small ? "Input OK" : "Input authorized"), enabled("amber", "已撤权", "Revoked")));
}

const messages = [
  ["A 保存工作区，快照 S1 包含日志 v3 和分析结果", "A saves log v3 and its analysis in snapshot S1."],
  ["A 保留旧输入的两块 KV，供同一会话申请复用", "A retains two KV blocks for the original input in this session."],
  ["Loom 记录恢复位置和引用，工具另存建单回执", "Loom records where to resume. The tool saves its own receipt."],
  ["Loom 允许 B 继续 A-17，B 仍需申请读取权限", "Loom authorizes B to resume A-17. Data access is checked separately."],
  ["数据层按对象核对 B 的身份、会话和有效期", "The data layer checks B’s access to each object in this session."],
  ["B 读回 A 的分析和工具回执，确认工单已创建", "B reads A’s analysis and the receipt. Ticket #42 already exists."]
];

function banner(x, y, w, small = false) {
  const number = (step, tone = "mint") => tag(39, 0, 61, `0${step} / 08`, null, tone, 13);
  function line(step, zh, en, warning = false) {
    return number(step, warning ? "amber" : "mint")
      + text(86, 5, zh, en, small ? 13 : 17, "white", 570, "start");
  }
  function reply(reuse) {
    if (small) {
      return change(7.55, reuse
        ? line(8, "沿用 K1、K2，处理新回执", "Reuse K1 + K2. Read new receipt.")
        : line(8, "用新 KV 处理回执", "Process receipt with rebuilt KV"),
      line(8, "B 回复用户“已创建工单 #42”", "B replies “Ticket #42 created.”"));
    }
    return number(8)
      + (reuse
        ? text(158, 5, "复用旧前缀", "Reuse prefix", 16, "blue", 600) + prefix(262, 0)
        : tag(193, 0, 185, "重算的前缀 KV", "Rebuilt prefix KV", "blue", 16))
      + text(332, 6, "+", null, 20, "white", 650)
      + tag(435, 0, 155, "新回执 #42", "New receipt #42", "blue", 16)
      + route(8, "M529 0H603", "control", .03, .28)
      + text(675, 5, "生成回答", "Generate reply", 16, "white", 600)
      + route(8, "M746 0H808", "control", .32, .55)
      + change(7.55, text(912, 5, "…", null, 19),
        tag(912, 0, 185, "已创建工单 #42", "Ticket #42 created", "mint", 16));
  }
  const mobile = [
    ["保存日志 v3 和 A 的分析", "Save log v3 and A’s analysis"],
    ["保留旧输入的两块 KV", "Keep two KV blocks for the prefix"],
    ["记录恢复位置和工单回执", "Log the resume point and receipt"],
    ["执行许可与读取权限分开核验", "B must request its own read access"],
    ["逐项核验，签发限时只读租约", "Check access for each object"],
    ["B 已读回 S1 和工单回执", "B reads S1 and the tool receipt"]
  ];
  const steps = (small ? mobile : messages).map(([zh, en], i) => interval(i, i + 1, line(i + 1, zh, en)));
  return group(x, y, `<rect x="0" y="-22" width="${w}" height="44" rx="10" fill="#0c2835" stroke="#254858"/>`
    + steps.join("")
    + interval(6, 7, cases(
      line(7, small ? "条件相符，B 复用 K1、K2" : "前缀、模型和布局相符，B 在只读租约内加载 K1、K2", small ? "B reuses K1 and K2" : "Prefix, model and layout match. B loads K1 and K2 under its own read lease."),
      line(7, small ? "缓存已淘汰，按授权重算" : "缓存已淘汰，B 按获准的计划读原始输入并重算 KV", small ? "B rebuilds KV from allowed input" : "KV evicted. B rebuilds it from authorized input under an approved plan.", true),
      line(7, small ? "读取权已撤销，拒绝交付 KV" : "KV 读取权已撤销，数据层拒绝交付，B 不能自动改为重算", small ? "KV access revoked. No transfer." : "KV access revoked. No delivery and no automatic retry or recomputation.", true)))
    + interval(7, 8, cases(reply(true), reply(false),
      line(8, small ? "暂停恢复，等待新的有效授权" : "当前恢复计划停止。继续执行需要重新授权，已有工单不再提交", small ? "Stop. A new grant is required." : "Recovery stops. Continuing requires a new grant. The ticket is not filed again.", true))));
}

// The rows stay in the same order from A to the data layer to B. The source
// of #42 is ToolRun, independently of A. K1 and K2 each denote a *KV block*.
const rows = [
  { name: "S1", source: 1, icon: "workspace", y: 165, x: 66, send: [.09, .6], read: [.06, .39], pending: ["待取快照", "Await S1"] },
  { name: "KV", source: 2, icon: "kv", y: 233, x: 180, send: [.08, .72], read: [.23, .83], pending: ["待验 KV", "KV pending"] },
  { name: "#42", source: 3, icon: "receipt", y: 308, x: 294, send: [.36, .78], read: [.49, .83], pending: ["待取回执", "Await receipt"] }
];

function lane(row, small = false) {
  const { x, y, name, source, send, read } = row;
  const kv = name === "KV";
  const labels = kv ? ["K1", "K2"] : [name];
  const inputPath = small ? `M${x} 144V199` : `M213 ${y}H299`;
  const outputPath = small ? `M${x} 316V365` : `M761 ${y}H847`;
  const sx = small ? x : 434, sy = small ? 237 : y;
  const bx = small ? x : 945, by = small ? 387 : y;
  const size = small ? 14 : 16;
  const slot = (x, y, label, en, tone = "blue") => text(x, y + 5, label, en, size, tone, 600);
  const empty = slot(sx, sy, "—", null, "muted");
  const pending = text(bx, by + 5, ...row.pending, small ? 13 : 15, "muted");
  const stored = kv ? prefix(sx, sy) : slot(sx, sy,
    name === "S1" ? "快照 S1" : "回执 #42",
    name === "S1" ? "Snapshot S1" : "Receipt #42");
  const received = kv ? prefix(bx, by) : slot(bx, by,
    name === "S1" ? "已读 S1" : "已读 #42",
    name === "S1" ? "Read S1" : "Read #42", "white");
  const receiveStep = kv ? 7 : 6;
  const input = transfer(source, inputPath, labels, ...send);
  // Keep the first block in view while the second is moving. Only a
  // complete, checked prefix may appear as reusable at the end of the step.
  const firstBlock = (x, y, before, placeholder) => change(before,
    placeholder, block(x - 19, y, "K1") + slot(x + 19, y, "…", null, "muted"));
  const output = transfer(receiveStep, outputPath, labels, ...read)
    + change(receiveStep - 1 + read[1], kv ? firstBlock(bx, by, 6 + (read[0] + read[1]) / 2, pending) : pending, received);
  const stamp = source - 1 + send[1];
  const gate = rights(small ? x : 635, small ? 292 : y, kv, small);
  const inbound = small ? "" : icon(row.icon, 338, y, 44, [source, send[1] - .08, 1], "blue");
  const delivered = small ? "" : lit(receiveStep,
    `<rect x="859" y="${y - 23}" width="172" height="46" rx="9" stroke="${BLUE}" fill="${BLUE}" fill-opacity=".09"/>`, read[1] - .06);
  if (!kv) return input + inbound + change(stamp, empty, stored) + gate + output + delivered;

  // Losing authorization is never a cache miss. Only the miss path has
  // permission to recompute here, and it does not send K1 or K2 into B.
  const stopped = (revoked) => {
    const x0 = small ? x : 804, y0 = small ? 340 : y;
    const symbol = revoked
      ? '<path d="M-5-5L5 5M5-5-5 5" stroke-width="2.5"/>'
      : '<path d="M6 4A8 8 0 1 1 7-3M7-9v7H0" stroke-width="2"/>';
    return change(6.14, pending,
      group(x0, y0, `<g fill="none" stroke="${AMBER}" stroke-linecap="round"><circle r="14" stroke-opacity=".7"/>${symbol}</g>`)
      + (revoked ? slot(bx, by, "拒绝读取", "Denied", "amber") : slot(bx, by, "重算 KV", "Rebuild KV", "amber")));
  };
  return input + inbound + gate + change(stamp, firstBlock(sx, sy, 1 + (send[0] + send[1]) / 2, empty), cases(
    stored,
    change(6.14, stored, slot(sx, sy, "已淘汰", "Evicted", "amber")),
    change(6.14, stored, slot(sx, sy, "不可访问", "Restricted", "amber"))))
    + cases(output + delivered, stopped(false), stopped(true));
}

function wide() {
  return [
    icon("warp", 55, 48, 65, 1),
    text(147, 39, "执行 A", "Activation A", 19, "white", 630),
    text(147, 64, "Warp · 等待前", "Warp · Save", 15),
    route(3, "M219 51H309", "report", .04, .33),
    text(263, 35, "记录进度", "Log refs", 14, "blue", 550),
    panel(311, 12, 438, 71, "mint", false, 3),
    icon("journal", 356, 47, 59, 3),
    text(563, 40, "Loom · 任务 A-17", "Loom · Run A-17", 19, "white", 620),
    text(563, 64, "恢复位置和版本引用", "Resume point and versioned references", 15, "mint"),
    route(4, "M750 51H848", "control", .07, .7),
    text(800, 35, "授权执行", "Run grant", 14, "mint", 550),
    icon("warp", 887, 48, 65, [4, .4, 1]),
    text(981, 39, "执行 B", "Activation B", 19, "white", 630),
    text(981, 64, "Warp · 恢复时", "Warp · Resume", 15),

    text(115, 113, "A 的两项产物", "A’s outputs", 16, "blue", 610),
    panel(18, 130, 193, 138, "blue"),
    icon("file", 52, 165, 46, 1, "blue"),
    text(140, 160, "工作区", "Workspace", 17, "white", 600),
    text(140, 182, "日志 v3 和分析", "Log v3 + analysis", 14, "muted"),
    icon("kv", 52, 233, 46, 2, "blue"),
    text(140, 222, "前缀 KV", "Prefix KV", 16, "white", 600),
    prefix(140, 244),
    panel(18, 278, 193, 62, "mint", false, 3),
    icon("tool", 52, 308, 45, 3),
    text(140, 304, "ToolRun", null, 16, "white", 600),
    text(140, 325, "创建工单", "File ticket", 14, "mint"),
    text(255, 151, "保存", "Save", 14, "blue"),
    text(255, 219, "保留", "Retain", 14, "blue"),
    text(255, 294, "回执", "Receipt", 14, "blue"),

    panel(300, 94, 460, 246, "blue"),
    text(406, 122, "Tachy 数据层", "Tachy Data Layer", 18, "white", 650),
    icon("shield", 542, 116, 34, 5),
    text(654, 121, "租户 · 项目 · 会话", "Tenant · Project · Session", 14, "mint", 600),
    '<path d="M518 105V330M313 135H746M313 199H746M313 270H746" stroke="#31505e" fill="none"/>',
    route(5, "M847 120H761", "control", .04, .47),
    text(804, 107, "申请读取", "Read request", 13, "mint"),
    text(945, 113, "B 的读取结果", "B’s read results", 16, "blue", 610),
    panel(849, 130, 193, 210, "blue"),
    '<path d="M31 199H198M862 199H1029M862 270H1029" stroke="#31505e" fill="none"/>',
    ...rows.map(row => lane(row)),
    banner(18, 382, 1024)
  ];
}

function compact() {
  return [
    panel(9, 8, 342, 40, "mint", false, 4),
    text(81, 33, "Loom · A-17", null, 15, "mint", 650),
    text(237, 33, "记录进度，授权 B 执行", "Save refs, authorize B", 14, "white", 550),
    panel(10, 58, 228, 85, "blue"),
    text(124, 79, "执行 A · 等待前", "Activation A · Before wait", 15, "white", 620),
    icon("workspace", 66, 101, 36, 1, "blue"),
    text(66, 134, "日志 v3 和分析", "Log + analysis", 14, "blue", 570),
    prefix(180, 103),
    text(180, 134, "前缀 KV", "Prefix KV", 14, "blue", 570),
    panel(247, 58, 103, 85, "mint"),
    text(298, 79, "ToolRun", null, 15, "white", 620),
    icon("tool", 297, 102, 34, 3),
    text(297, 134, "创建工单", "File ticket", 14, "mint", 570),

    panel(10, 193, 340, 122, "blue"),
    text(180, 215, "Tachy 数据层", "Tachy Data Layer", 15, "white", 630),
    '<path d="M24 254H336" stroke="#31505e"/>',
    text(180, 271, "核验租户、项目、会话", "Check tenant, project and session", 14, "mint", 560),
    panel(10, 366, 340, 72, "blue"),
    text(180, 423, "执行 B · Warp 核验后使用", "Activation B · Warp verifies delivery", 15, "white", 620),
    ...rows.map(row => lane(row, true)),
    banner(9, 470, 342, true)
  ];
}

export const agentData = {
  title: ["执行 B 如何读取 A 的分析结果并复用 KV？", "How does B read A’s work and reuse its KV cache?"],
  description: [
    "任务 A-17 中，A 保存工作区快照 S1 和前缀 KV 块 K1、K2。工具另存回执 #42。Loom 授权 B 继续。B 凭自己的限时只读租约读取快照和回执。数据层单独核验 KV 读取权。B 可以复用匹配且完整的前缀。缓存被淘汰后，若原始输入仍可读且计划允许，B 可以重算。读取权被撤销时，当前恢复计划停止。",
    "For task A-17, A saves snapshot S1 and prefix KV blocks K1 and K2. A tool records receipt #42 separately. Loom authorizes B to resume. B reads S1 and the receipt under its own leases. The data layer checks KV access separately. B can reuse an intact, matching prefix. After eviction, B may recompute with authorized input if the plan allows. Revocation stops the current recovery plan."
  ],
  clock, height: 420, portraitHeight: 502, alternatives: ["miss", "revoked"], wide, compact
};
