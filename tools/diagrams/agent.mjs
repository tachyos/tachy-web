import { icon, lit, panel, route, status, tag, text, timing } from "./draw.mjs";

const ticket = [
  ["待建单", "Proposed", "mint"],
  ["申请授权", "Authorizing", "mint"],
  ["等待回执", "Pending", "amber"],
  ["核实结果", "Verifying", "blue"],
  ["工单 #42", "Ticket #42", "mint"]
];
const state = [
  ["存快照", "Save", "blue"],
  ["记进度", "Log", "mint"],
  ["等回执", "Wait", "amber"],
  ["验权限", "Check", "mint"],
  ["可恢复", "Ready", "blue"]
];

function waiting(x, y, width) {
  return icon("wait", x, y, width, 3, "amber") + lit(3,
    `<circle cx="${x}" cy="${y}" r="${width * .43}" fill="none" stroke="#efbe78" stroke-width="3" pathLength="100" stroke-dasharray="100" transform="rotate(-90 ${x} ${y})">
      <animate attributeName="stroke-dashoffset" values="100;0;0" keyTimes="0;.2;1" ${timing(3)}/>
    </circle>`);
}

export const agentFlow = {
  title: ["Agent 工厂的业务流程", "Agent factory workflow"],
  description: [
    "AgentRun 根据日志请求建单。先记录意图，取得授权与工具租约，再由 ToolRun 提交工单。等待时让出 GPU，确认并保存回执后恢复。结果不明时先核实。",
    "An AgentRun requests a ticket from a log. Record intent, authorize, acquire a lease and issue one ToolRun. Release idle compute while waiting. Resume after a recorded receipt, or reconcile an uncertain outcome."
  ],
  wide: () => [
    tag(124, 42, 194, "AgentRun · A-17", null, "mint", 16),
    icon("prompt", 120, 127, 88, 1),
    text(120, 195, "根据日志建单", "File a ticket", 19, "white", 620),
    route(1, "M174 127H259"),
    text(217, 111, "分析", "Analyze", 14, "mint"),
    icon("agent", 310, 127, 82, [1, .32, 1]),
    text(310, 195, "提出工具调用", "Propose a call", 18, "white", 620),
    text(310, 52, "Agent", null, 17, "mint", 600),
    panel(404, 26, 438, 151, "amber", true),
    route(3, "M366 127H491", "wait", .03, .43),
    text(449, 111, "暂停", "Pause", 14, "amber"),
    waiting(548, 115, 91),
    text(715, 91, "等待工具回执", "Await receipt", 20, "amber", 620),
    text(715, 121, "保留任务和恢复位置", "Keep the resume point", 15),
    text(715, 146, "让出空闲 GPU", "Free the idle GPU", 15),
    route(5, "M843 122H910"),
    icon("answer", 965, 122, 92, 5),
    text(965, 195, "回复工单号", "Return ticket ID", 18, "white", 620),
    status(964, 42, 138, ticket, 15),

    panel(230, 218, 612, 146),
    tag(124, 290, 147, "ToolRun", null, "blue", 16),
    text(124, 329, "Warp · 工具执行", "Warp · Tool call", 15),
    route(2, "M310 204V230", "control", .03, .36),
    icon("journal", 310, 267, 63, 2),
    text(310, 324, "先记录意图", "Log intent", 17, "white", 620),
    route(2, "M358 267H495", "control", .42, .95),
    text(428, 251, "Loom 授予租约", "Loom lease", 14, "mint"),
    icon("tool", 548, 267, 75, 3),
    text(548, 324, "提交工单", "Create ticket", 17, "white", 620),
    route(4, "M599 267H716", "report", .03, .43),
    text(658, 251, "已确认", "Confirmed", 14, "blue"),
    icon("receipt", 763, 267, 65, [4, .31, 1], "blue"),
    text(763, 324, "保存回执", "Log receipt", 17, "white", 620),
    route(4, "M763 230V178", "report", .45, .95),
    text(750, 202, "通知原任务", "Notify parent", 14, "blue", 500, "end"),
    // The unresolved branch stops here. Only the confirmed receipt wakes the parent.
    route(null, "M623 269V328Q623 345 640 345H848Q865 345 865 328V291Q865 278 878 278H889", "wait"),
    '<circle cx="623" cy="267" r="3" fill="#efbe78"/>',
    tag(963, 278, 138, "结果不明", "Uncertain", "amber", 15),
    text(963, 318, "先核实", "Check first", 15, "amber"),
    text(963, 341, "避免重复建单", "Avoid duplicates", 15)
  ],
  compact: () => [
    tag(90, 27, 150, "AgentRun · A-17", null, "mint", 14),
    tag(270, 27, 126, "ToolRun", null, "blue", 14),
    icon("prompt", 90, 94, 66, 1),
    text(90, 148, "根据日志建单", "File a ticket", 15, "white", 620),
    route(1, "M135 94H229"),
    text(182, 79, "提议", "Propose", 13, "mint"),
    icon("journal", 270, 94, 61, 2),
    text(270, 148, "记录工具意图", "Log intent", 15, "white", 620),
    route(2, "M270 157V209"),
    text(256, 188, "Loom 授予租约", "Loom lease", 13, "mint", 500, "end"),
    route(3, "M90 157V209", "wait"),
    waiting(90, 247, 64),
    text(90, 297, "等待，释放 GPU", "Wait, free GPU", 15, "amber", 600),
    icon("tool", 270, 247, 64, 3),
    text(270, 297, "Warp · 提交工单", "Warp · File ticket", 15, "white", 620),
    route(4, "M270 308V355", "report"),
    text(256, 336, "不确定时先核实", "If unsure, check first", 13, "amber", 550, "end"),
    icon("receipt", 270, 388, 57, 4, "blue"),
    text(270, 438, "保存回执", "Log receipt", 15, "white", 620),
    route(5, "M231 388H129"),
    text(180, 374, "恢复", "Resume", 14, "mint"),
    icon("answer", 90, 388, 59, 5),
    status(90, 430, 141, ticket, 14)
  ]
};

export const agentData = {
  title: ["Agent 工厂的数据流", "Agent factory data flow"],
  description: [
    "同一 AgentRun 可以更换执行实例。工作区快照和工具产物保存在数据层，Loom 保存恢复位置与引用。新实例重新取得数据租约，验证就绪后按回执继续。",
    "One AgentRun can use successive activations. Store workspace snapshots and tool artifacts in the data layer. Loom retains the resume position and references. The new activation revalidates access and waits for ready data."
  ],
  wide: () => [
    icon("warp", 96, 176, 105, 1),
    text(96, 254, "执行 A", "Activation A", 19, "white", 620),
    text(96, 279, "等待前", "Before waiting", 15),
    tag(96, 49, 131, "Run · A-17", null, "mint", 15),
    icon("warp", 964, 176, 105, [5, .44, 1]),
    text(964, 254, "执行 B", "Activation B", 19, "white", 620),
    text(964, 279, "恢复后", "After resuming", 15),
    tag(964, 49, 131, "Run · A-17", null, "mint", 15),

    panel(261, 22, 538, 126),
    icon("journal", 324, 84, 86, 2),
    text(384, 62, "Loom · 运行日志", "Loom · Run journal", 19, "white", 620, "start"),
    text(384, 94, "恢复位置与状态引用", "Resume point and state reference", 16, "muted", 500, "start"),
    text(384, 122, "Continuation + StateRef", null, 15, "mint", 550, "start"),
    icon("receipt", 746, 79, 68, 3, "blue"),
    text(746, 133, "工具回执", "Receipt", 14, "blue"),
    route(2, "M141 132V109Q141 90 160 90H260", "control", .46, .96),
    text(207, 77, "记录进度", "Checkpoint", 14, "mint"),
    route(4, "M800 90H898Q915 90 915 108V132", "report", .03, .5),
    text(855, 76, "恢复信息", "References", 14, "blue"),

    panel(261, 231, 538, 127, "blue"),
    text(530, 264, "Tachy 数据层", "Tachy Data Layer", 19, "white", 620),
    icon("workspace", 324, 300, 85, 1, "blue"),
    text(385, 301, "工作区快照", "Workspace", 17, "white", 600, "start"),
    text(385, 326, "日志 · v3", "Log · v3", 15, "blue", 550, "start"),
    icon("file", 746, 296, 73, 3, "blue"),
    text(687, 301, "工具产物", "Tool artifact", 17, "white", 600, "end"),
    text(687, 326, "工单 · #42", "Ticket · #42", 15, "blue", 550, "end"),
    route(1, "M151 222H184Q198 222 198 236V286Q198 301 213 301H260", "data"),
    text(198, 326, "保存快照", "Snapshot", 14, "blue"),
    route(2, "M324 230V149", "report", .02, .42),
    text(339, 196, "版本引用", "Version ref", 14, "blue", 500, "start"),
    route(3, "M746 230V149", "report"),
    text(731, 196, "结果引用", "Result ref", 14, "blue", 500, "end"),
    status(530, 190, 157, [
      ["保存快照", "Save snapshot", "blue"],
      ["登记恢复位置", "Log resume point", "mint"],
      ["等待工具回执", "Await receipt", "amber"],
      ["重新核验权限", "Recheck access", "mint"],
      ["验证后恢复", "Verify and resume", "blue"]
    ]),
    route(4, "M912 203H857Q841 203 841 219V252H800", "control", .54, .98),
    text(868, 188, "请求数据", "Request", 14, "mint"),
    route(5, "M800 301H870Q891 301 891 280V242Q891 227 906 227H920", "data"),
    text(869, 326, "验证后读取", "Verified read", 14, "blue")
  ],
  compact: () => [
    icon("warp", 67, 47, 61, 1),
    text(67, 98, "执行 A", "Activation A", 15, "white", 620),
    icon("warp", 293, 47, 61, [5, .44, 1]),
    text(293, 98, "执行 B", "Activation B", 15, "white", 620),
    tag(180, 44, 116, "Run · A-17", null, "mint", 14),
    text(180, 75, "同一任务", "Same task", 14),
    panel(57, 160, 246, 93),
    icon("journal", 94, 202, 57, 2),
    text(133, 192, "Loom · 运行日志", "Loom · Journal", 15, "white", 620, "start"),
    text(133, 217, "恢复位置与引用", "Resume point + refs", 14, "mint", 550, "start"),
    text(133, 238, "Continuation", null, 13, "muted", 500, "start"),
    route(2, "M93 108V159", "control", .46, .92),
    text(105, 137, "记录", "Log", 13, "mint", 500, "start"),
    route(4, "M267 159V108", "report", .03, .42),
    text(253, 137, "读取", "Read", 13, "blue", 500, "end"),
    route(4, "M315 108V302Q315 315 302 315H297Q289 315 289 326", "control", .49, .97),
    panel(43, 327, 274, 113, "blue"),
    icon("workspace", 108, 365, 55, 1, "blue"),
    icon("file", 250, 365, 54, 3, "blue"),
    text(108, 407, "快照 v3", "Snapshot v3", 14, "white", 600),
    text(250, 407, "工单 #42", "Ticket #42", 14, "white", 600),
    text(180, 429, "Tachy 数据层", "Tachy Data Layer", 14, "blue", 600),
    route(1, "M31 47H26Q12 47 12 61V367Q12 379 24 379H42", "data"),
    route(2, "M108 326V254", "report", .03, .43),
    text(97, 294, "状态引用", "StateRef", 13, "blue", 500, "end"),
    route(3, "M250 326V254", "report"),
    text(262, 294, "结果引用", "Result", 12, "blue", 500, "start"),
    status(180, 290, 91, state, 13),
    route(5, "M318 379H336Q348 379 348 367V61Q348 47 334 47H329", "data")
  ]
};
