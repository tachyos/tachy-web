import { icon, panel, route, text } from "./draw.mjs";

function hierarchy(mobile) {
  const y = mobile ? 208 : 116;
  const xs = mobile ? [70, 180, 290] : [375, 502, 629];
  return [
    panel(mobile ? 12 : 307, mobile ? 142 : 28, mobile ? 336 : 390, mobile ? 135 : 197),
    text(xs[1], mobile ? 168 : 63, "Loom · 运行编排", "Loom · Orchestration", mobile ? 17 : 21, "white", 650),
    route(1, `M${xs[0] + 36} ${y}H${xs[1] - 36}`, "control", .04, .46),
    route(1, `M${xs[1] + 36} ${y}H${xs[2] - 36}`, "control", .49, .94),
    ...[
      ["factory", "Factory", "统一规则", "Policy"],
      ["cell", "Cell", "局部调度", "Scheduling"],
      ["run", "Run", "一项任务", "One task"]
    ].flatMap(([art, name, zh, en], i) => [
      icon(art, xs[i], y, mobile ? 48 : 65, [1, i * .32, 1]),
      text(xs[i], y + (mobile ? 37 : 55), name, name, mobile ? 15 : 19, "white", 620),
      text(xs[i], y + (mobile ? 57 : 80), zh, en, mobile ? 13 : 15)
    ])
  ];
}

export const architecture = {
  title: ["基本概念与系统架构", "Concepts and architecture"],
  description: [
    "Loom 在工厂策略下按 Cell 调度 Run，引用 TachyInfer 计划。Warp 按资源租约激活 Provider，从数据层取得状态。Console 读取摘要并提交受控提议。",
    "Loom schedules Runs within a Cell under Factory policy, referencing TachyInfer plans. Warp activates a Provider under a lease and binds verified data. Console observes events and submits proposals."
  ],
  wide: () => [
    ...hierarchy(false),
    icon("console", 105, 83, 106, 5, "blue"),
    text(105, 154, "Console", null, 21, "white", 650),
    text(105, 179, "监督与审批", "Review and audit", 16),
    route(5, "M168 77H306", "control", .66, .97),
    text(237, 62, "变更提议", "Proposal", 15, "mint"),
    route(5, "M306 134H168", "report", .34, .64),
    text(237, 119, "状态摘要", "Event summary", 15, "blue"),

    icon("infer", 105, 255, 106, 2),
    text(105, 326, "TachyInfer", null, 21, "white", 650),
    text(105, 351, "编制推理计划", "Inference planning", 16),
    route(2, "M168 255H248Q268 255 268 235V210Q268 193 285 193H306"),
    text(224, 280, "计划与后端变体", "Plan + backend", 15, "mint"),

    panel(839, 28, 199, 324),
    text(938, 63, "Warp Runtime", null, 21, "white", 650),
    text(938, 87, "节点执行", "Node execution", 15),
    panel(853, 104, 171, 230, "mint", true),
    icon("warp", 938, 164, 106, 3),
    text(938, 235, "Activation", null, 19, "white", 620),
    text(938, 258, "一次执行", "One execution", 15),
    text(938, 293, "Provider", null, 16, "mint", 600),
    text(938, 314, "调用引擎或工具", "Engine or tool", 15),
    route(3, "M698 105H838"),
    text(768, 89, "Quantum", null, 17, "mint", 600),
    text(768, 130, "资源租约", "Resource lease", 15),
    route(5, "M838 185H698", "report", .03, .32),
    text(768, 170, "执行回执", "Execution report", 15, "blue"),

    panel(307, 259, 390, 93, "blue"),
    icon("store", 365, 306, 74, 4, "blue"),
    text(426, 300, "Tachy 数据层", "Tachy Data Layer", 20, "white", 650, "start"),
    text(426, 326, "对象版本、布局与数据租约", "Versions, layouts and leases", 16, "muted", 500, "start"),
    route(4, "M838 281H698", "control", .03, .39),
    text(768, 266, "数据需求", "Data demand", 15, "mint"),
    route(4, "M698 334H838", "data", .43, .96),
    text(768, 319, "状态与就绪证明", "Verified state", 15, "blue")
  ],
  compact: () => [
    icon("console", 88, 40, 63, 5, "blue"),
    icon("infer", 269, 40, 63, 2),
    text(88, 88, "Console", null, 17, "white", 650),
    text(269, 88, "TachyInfer", null, 17, "white", 650),
    route(5, "M53 141V99", "report", .36, .65),
    route(5, "M123 99V141", "control", .67, .97),
    text(88, 124, "审批", "Review", 13, "blue"),
    route(2, "M238 99V141"),
    text(251, 124, "推理计划", "Plan", 14, "mint", 500, "start"),
    ...hierarchy(true),
    route(3, "M55 278V340"),
    text(65, 311, "Quantum", null, 13, "mint", 550, "start"),
    route(5, "M112 343Q116 333 129 333Q141 333 141 321V278", "report", .03, .33),
    icon("warp", 92, 367, 60, 3),
    text(92, 414, "Warp Runtime", null, 16, "white", 620),
    text(92, 435, "Activation · 执行", "Activation", 13),
    icon("store", 277, 367, 60, 4, "blue"),
    text(277, 414, "Tachy 数据层", "Data Layer", 16, "white", 620),
    text(277, 435, "版本与数据租约", "Versions and leases", 13),
    route(4, "M133 352H236", "control", .03, .4),
    text(184, 339, "数据需求", "Request", 13, "mint"),
    route(4, "M236 382H133", "data", .43, .96),
    text(184, 401, "就绪", "Ready", 13, "blue")
  ]
};
