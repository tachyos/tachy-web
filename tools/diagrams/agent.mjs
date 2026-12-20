import { icon, lit, panel, route, status, tag, text, timing } from "./draw.mjs";

const ticket = [
  ["待建单", "Proposed", "mint"],
  ["申请授权", "Authorizing", "mint"],
  ["等待回执", "Pending", "amber"],
  ["核实结果", "Verifying", "blue"],
  ["工单 #42", "Ticket #42", "mint"]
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
