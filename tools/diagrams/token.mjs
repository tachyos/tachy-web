import { icon, panel, route, sequence, tag, text } from "./draw.mjs";

const reply = [["销量", "Sales"], ["回升", "rose"], ["。", "."]];
const prefix = [["K₁"], ["V₁"], ["K₂"], ["V₂"]];

export const tokenFlow = {
  title: ["Token 工厂的业务流程", "Token factory workflow"],
  description: [
    "用户请求总结报告。Loom 按推理计划分配资源。Warp 中的引擎执行预填充，在执行片内循环解码，逐步返回回答。Console 异步读取结果摘要。",
    "For a report summary, Loom allocates resources against an inference plan. The engine under Warp runs prefill and a local decode loop, streams the response and reports usage asynchronously."
  ],
  wide: () => [
    tag(94, 65, 164, "总结这份报告", "Sum up this report"),
    icon("prompt", 94, 150, 96, 1),
    text(94, 225, "用户请求", "Request", 20, "white", 620),
    text(94, 249, "报告与问题", "Report + question", 15),
    route(1, "M153 151H233"),
    text(193, 135, "提交", "Submit", 14, "mint"),

    icon("infer", 233, 48, 62, 2),
    text(276, 46, "TachyInfer", null, 17, "white", 620, "start"),
    text(276, 68, "推理计划", "InferPlan", 15, "muted", 500, "start"),
    route(2, "M290 79V105", "control", .04, .39),
    icon("loom", 290, 153, 88, 2),
    text(290, 225, "Loom", null, 20, "white", 620),
    text(290, 249, "准入与调度", "Admit and place", 15),
    route(2, "M345 151H448", "control", .41, .96),
    text(396, 135, "授权", "Grant", 14, "mint"),

    panel(412, 22, 432, 260),
    text(433, 53, "Warp · 推理引擎", "Warp · Engine", 18, "white", 620, "start"),
    icon("engine", 505, 150, 92, 3),
    text(505, 225, "Prefill", null, 20, "white", 620),
    text(505, 249, "处理输入前缀", "Process the prefix", 15),
    route(3, "M562 151H671", "control", .31, .95),
    text(615, 135, "开始生成", "Generate", 14, "mint"),
    icon("engine", 730, 150, 92, 4),
    text(730, 225, "Decode", null, 20, "white", 620),
    text(730, 249, "逐步生成 Token", "One step at a time", 15),
    route(4, "M776 115C858 43 600 43 684 115"),
    text(730, 45, "继续生成", "Repeat", 15, "mint"),
    route(4, "M785 151H900", "data", .13, .98),
    text(872, 135, "输出", "Stream", 14, "blue"),

    sequence(4, 960, 65, reply, 54, "blue"),
    icon("answer", 960, 150, 96, 5),
    text(960, 225, "返回回答", "Response", 20, "white", 620),
    text(960, 249, "流式接收", "Read as it arrives", 15),

    route(5, "M728 283V310Q728 334 704 334H400", "report"),
    text(553, 318, "异步汇总完成情况与用量", "Async completion and usage", 15, "blue"),
    icon("console", 258, 333, 65, 5, "blue"),
    text(302, 339, "Console", null, 18, "white", 620, "start"),
    text(763, 338, "结算本次资源租约", "Settle the resource lease", 16, "muted", 500, "start")
  ],
  compact: () => [
    icon("prompt", 68, 51, 65, 1),
    text(68, 106, "总结报告", "Summarize", 15, "white", 620),
    route(1, "M109 52H239"),
    text(173, 39, "用户请求", "Request", 14, "mint"),
    icon("loom", 283, 51, 68, 2),
    text(283, 105, "Loom 调度", "Loom schedules", 15, "white", 620),
    panel(12, 145, 336, 159),
    route(2, "M283 115V182"),
    text(266, 136, "TachyInfer 计划 + 资源授权", "InferPlan + resource grant", 13, "mint", 550, "end"),
    text(28, 169, "Warp · 推理引擎", "Warp · Engine", 15, "white", 620, "start"),
    icon("engine", 283, 221, 64, 3),
    text(283, 275, "Prefill", null, 16, "white", 620),
    text(283, 294, "处理输入", "Read input", 13),
    route(3, "M244 221H121", "control", .31, .95),
    text(181, 207, "开始生成", "Generate", 13, "mint"),
    icon("engine", 77, 221, 60, 4),
    text(77, 275, "Decode", null, 16, "white", 620),
    text(77, 294, "循环生成", "Generate", 13),
    route(4, "M48 242C-8 158 158 158 105 242"),
    route(4, "M77 305V351", "data", .13, .98),
    sequence(4, 77, 375, reply, 46, "blue", 13),
    text(77, 419, "流式回答", "Streamed reply", 15, "white", 620),
    route(5, "M283 305V337", "report"),
    text(268, 326, "异步汇总", "Async report", 13, "blue", 500, "end"),
    icon("console", 283, 371, 60, 5, "blue"),
    text(283, 419, "Console", null, 16, "white", 620)
  ]
};

// The two routes are alternatives for the *same* prefix. They converge only
// at the consumer. The lower path never feeds an incomplete buffer to decode.
export const tokenData = {
  title: ["Token 工厂的数据流", "Token factory data flow"],
  description: [
    "针对相同报告前缀，数据层先核对身份和布局。完整命中须通过完整性、可见性和租约检查。缺块时可让引擎从原始输入重算，再处理新问题。",
    "For a shared report prefix, validate scope and layout. Only a complete, verified, visible hit with a valid lease can be reused. On a miss the engine can replay the original prefix."
  ],
  wide: () => [
    icon("file", 89, 165, 95, 1),
    text(89, 240, "请求前缀状态", "Request state", 19, "white", 620),
    text(89, 266, "DataDemand", null, 15),
    route(1, "M145 165H216"),
    text(181, 150, "引用", "Ref", 15, "mint"),

    icon("verify", 276, 165, 94, 2),
    text(276, 240, "数据层查找", "Layer lookup", 19, "white", 620),
    text(276, 266, "租户、模型、布局", "Tenant, model, layout", 15),
    route(3, "M333 165H361Q377 165 377 149V100Q377 80 397 80H477", "control", .02, .24),
    text(399, 64, "A · 缓存完整", "A · All blocks", 14, "mint"),

    panel(453, 16, 391, 163, "blue", false, 3),
    icon("kv", 529, 80, 83, [3, .15, .6], "blue"),
    text(529, 146, "KV 缓存", "KV cache", 18, "white", 620),
    route(3, "M582 80H707", "data", .25, .58),
    text(644, 61, "加载到缓冲区", "Load buffer", 14, "blue"),
    sequence(3, 644, 111, prefix, 26, "blue", 13, .55),
    icon("shield", 760, 80, 83, [3, .53, 1], "blue"),
    text(760, 146, "验证就绪", "Verify ready", 18, "white", 620),
    route(3, "M811 80H884Q903 80 903 99V132Q903 151 922 151H926", "data", .66, .98),
    text(931, 63, "复用", "Reuse", 15, "blue"),

    route(4, "M333 165H361Q377 165 377 181V277Q377 297 397 297H477", "wait", .03, .31),
    text(399, 323, "B · 缓存缺块", "B · Missing KV", 14, "amber"),
    panel(453, 201, 391, 163, "amber", true, 4),
    icon("file", 529, 271, 79, [4, .21, .65], "amber"),
    text(529, 339, "原始前缀", "Original prefix", 17, "white", 620),
    route(4, "M582 271H707", "data", .33, .65),
    text(644, 254, "完整输入", "Full prefix", 14, "blue"),
    icon("replay", 760, 271, 82, [4, .56, 1], "amber"),
    text(760, 339, "引擎重算", "Engine replay", 17, "white", 620),
    route(4, "M811 271H865Q883 271 883 253V199Q883 182 900 182H926", "data", .67, .98),

    icon("engine", 982, 165, 92, 5),
    text(982, 240, "推理引擎", "Engine", 19, "white", 620),
    text(982, 265, "处理新问题", "New question", 15),
    tag(211, 46, 270, "同一份报告，新的问题", "Same report, new question", "blue", 15),
    text(191, 342, "两条路径择一执行", "Use one of the two paths", 15)
  ],
  compact: () => [
    icon("file", 65, 47, 60, 1),
    text(65, 97, "DataDemand", null, 15, "white", 620),
    route(1, "M103 46H234"),
    text(169, 33, "请求前缀", "Prefix request", 13, "mint"),
    icon("verify", 276, 47, 60, 2),
    text(276, 97, "数据层查找", "Layer lookup", 15, "white", 620),
    route(3, "M276 105V115Q276 125 266 125H99Q89 125 89 135V171", "control", .02, .3),
    route(4, "M276 105V171", "wait", .03, .26),
    text(77, 153, "A · 完整", "A · Hit", 14, "mint", 550, "end"),
    text(264, 153, "B · 缺块", "B · Miss", 14, "amber", 550, "end"),
    panel(12, 165, 154, 178, "blue", false, 3),
    panel(194, 165, 154, 178, "amber", true, 4),
    icon("kv", 89, 202, 51, 3, "blue"),
    text(89, 245, "KV 缓存", "KV cache", 15, "white", 620),
    route(3, "M89 254V283", "data", .31, .55),
    text(89, 307, "验证就绪", "Check readiness", 15, "white", 620),
    text(89, 329, "完整才可复用", "Verified hit only", 13, "blue"),
    icon("file", 276, 202, 51, 4, "amber"),
    text(276, 245, "原始前缀", "Original prefix", 15, "white", 620),
    route(4, "M276 254V283", "data", .3, .57),
    text(276, 307, "引擎重算", "Engine replay", 15, "white", 620),
    text(276, 329, "重新生成 KV", "Rebuild KV", 13, "amber"),
    route(3, "M89 344V385Q89 395 99 395H143", "data", .57, .95),
    route(4, "M276 344V385Q276 395 266 395H217", "data", .61, .96),
    icon("engine", 180, 395, 58, 5),
    text(180, 443, "引擎处理新问题", "Process the new question", 15, "white", 620)
  ]
};
