// The horizontal lines group responsibilities, without implying a call path.
// Keep the model plan and the node runtime side by side at both sizes.
const icons = {
  apps: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 17.5h7M17.5 14v7",
  console: "M2 4h20v13H2zM8 21h8M12 17v4M6 12l4-4 4 4 4-5",
  loom: "M9 2h6v6H9zM12 8v5M5 16v-3h14v3M2 16h6v6H2zM16 16h6v6h-6z",
  aware: "M3 15l5-5 5 5 8-10M15 5h6v6M3 20h18",
  infer: "M3 12l9-5 9 5-9 5zM3 7l9-5 9 5M3 17l9 5 9-5",
  warp: "M13 2L4 14h7l-1 8 10-13h-8z",
  engine: "M5 5h14v14H5zM9 9h6v6H9zM9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3",
  data: "M3 6a9 3.5 0 1 0 18 0a9 3.5 0 1 0-18 0v12a9 3.5 0 0 0 18 0V6M3 12a9 3.5 0 0 0 18 0",
  linux: "M2 4h20v16H2zM6 9l3 3-3 3M12 15h5",
  metal: "M2 3h20v7H2zM2 14h20v7H2zM6 6.5h.5M6 17.5h.5M15 6.5h3M15 17.5h3"
};

export function nativeStack(en, compact) {
  const width = compact ? 360 : 920;
  const gutter = compact ? 8 : 20;
  const gap = compact ? 6 : 9;
  const inner = width - 2 * gutter;
  const half = (inner - gap) / 2;
  const strings = (zh, english) => (en ? english : zh).split("|");
  const labels = {
    apps: strings("应用与模型服务|Token 工厂 · Agent 工厂 · 训练与离线计算",
      "Applications and model services|Token factories · Agent factories · Training and offline computing"),
    console: strings("Tachy Console|集群运营 · 租户治理 · 部署验证 · 有效产出",
      "Tachy Console|Cluster operations · Tenant governance · Deployment checks · Goodput"),
    loom: strings("Loom Orchestrator|资源池 · 阶段编排 · 准入 · 公平性 · 资源预算",
      "Loom Orchestrator|Resource pools · Stage scheduling · Admission · Fairness · Budgets"),
    aware: strings("TachyAware|数据与计算状态感知的端点选择",
      "TachyAware|Endpoint selection based on data and compute state"),
    infer: strings("TachyInfer|模型计算语义|增量执行与状态计划|后端兼容与计划验证",
      "TachyInfer|Model semantics|Incremental execution and state planning|Backend and plan checks"),
    warp: strings("Warp Runtime|原生节点管理|资源隔离与执行交接|Provider 生命周期",
      "Warp Runtime|Native node management|Resource isolation and execution handoff|Provider lifecycle"),
    engine: strings("vLLM · SGLang · TensorRT-LLM · 其他引擎|原生进程 / 兼容容器 / 受限执行环境",
      "vLLM · SGLang · TensorRT-LLM · Other engines|Native processes / Compatible containers / Restricted environments"),
    data: strings("Tachy Data Layer|开放数据接口 · 数据状态 · 数据供给与完成",
      "Tachy Data Layer|Open data interfaces · Data state · Delivery and completion"),
    linux: strings("TachyOS Linux 节点基础系统|Ubuntu LTS（计划）· Linux Kernel · 驱动 · 设备资源管理|NUMA · cgroup · RDMA · NVMe · 高速互连支持",
      "TachyOS Linux node OS|Ubuntu LTS (planned) · Linux kernel · Drivers · Device management|NUMA · cgroup · RDMA · NVMe · High-speed interconnects"),
    metal: strings("裸金属服务器|CPU · GPU · HBM · DRAM · NIC · NVMe",
      "Bare-metal servers|CPU · GPU · HBM · DRAM · NIC · NVMe")
  };
  const wrap = {
    apps: ["Token factories · Agent factories", "Training and offline computing"],
    console: ["Cluster operations · Tenant governance", "Deployment checks · Goodput"],
    loom: ["Resource pools · Stage scheduling", "Admission · Fairness · Budgets"],
    aware: ["Endpoint selection based on", "data and compute state"],
    infer: ["Model semantics", "Incremental execution", "and state planning", "Backend and", "plan checks"],
    warp: ["Native node", "management", "Resource isolation and", "execution handoff", "Provider lifecycle"],
    engine: ["Native processes · Compatible containers", "Restricted environments"],
    data: ["Open data interfaces · Data state", "Delivery and completion"],
    linux: ["Ubuntu LTS (planned) · Linux kernel", "Drivers · Device management", "NUMA · cgroup · RDMA · NVMe", "High-speed interconnects"]
  };
  const shapes = [];
  const box = (x, y, w, h, color) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${color}" fill-opacity=".072" stroke="${color}" stroke-opacity=".42"/>`;
  const text = (x, y, size, value, color, weight = 450) =>
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}">${value}</text>`;
  function label(id, x, y, w, h, color) {
    const [heading, ...desc] = labels[id];
    let lines = desc;
    if (compact && en && wrap[id]) lines = wrap[id];
    if (compact && !en && id === "linux") lines = ["Ubuntu LTS（计划）· Linux Kernel", "驱动 · 设备资源管理", desc[1]];
    const titleSize = compact ? (id === "engine" ? 14 : 17) : 22;
    const step = compact ? 20 : 25;
    const top = y + (h - step * lines.length) / 2 + (compact ? 4 : 5);
    const center = x + w / 2;
    shapes.push(`<g data-role="${id}">`);
    if (!compact) {
      shapes.push(`<path transform="translate(${x + 24} ${w === half ? top - 21 : y + h / 2 - 14}) scale(1.16)" d="${icons[id]}" fill="none" stroke="${color}" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round"/>`);
    }
    shapes.push(text(center, top, titleSize, heading, color, 650));
    lines.forEach((line, i) => shapes.push(text(center, top + 3 + step * (i + 1), compact ? 14 : 18, line, "#deebf3")));
    shapes.push("</g>");
  }
  const teal = "#82eee0", blue = "#a4ceff", sky = "#b5e5f5";
  let y = gutter;
  const main = compact ? (en ? 86 : 68) : 78;
  function row(ids, h, color) {
    const w = ids.length === 2 ? half : inner;
    shapes.push(`<g data-layer="${ids[0]}">`);
    ids.forEach((id, i) => {
      const x = gutter + i * (w + gap);
      shapes.push(box(x, y, w, h, color));
      label(id, x, y, w, h, color);
    });
    shapes.push("</g>");
    y += h + gap;
  }
  row(["apps"], main, sky);
  row(["console"], main, teal);
  shapes.push('<g data-layer="routing">', box(gutter, y, inner, 2 * main, teal));
  label("loom", gutter, y, inner, main, teal);
  y += main;
  shapes.push(`<path d="M${gutter + 18} ${y}h${inner - 36}" stroke="${teal}" stroke-opacity=".4" stroke-dasharray="4 4"/>`);
  label("aware", gutter, y, inner, main, teal);
  shapes.push("</g>");
  y += main + gap;
  row(["infer", "warp"], compact ? (en ? 151 : 114) : 132, teal);
  row(["engine"], main, sky);
  row(["data"], main, blue);
  row(["linux"], compact ? (en ? 128 : 108) : 105, blue);
  row(["metal"], compact ? 68 : main, sky);
  const height = y - gap + gutter;
  const title = en ? "TachyOS reference architecture" : "TachyOS 智算集群参考架构";
  const desc = Object.values(labels).map(group => group.join(" · ")).join(en ? ". " : "。");
  return `<svg xmlns="http://www.w3.org/2000/svg" lang="${en ? "en" : "zh-CN"}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc">
<title id="title">${title}</title>
<desc id="desc">${desc}</desc>
<rect width="100%" height="100%" fill="#081b29"/>
<g text-anchor="middle" font-family="system-ui, 'PingFang SC', 'Microsoft YaHei', sans-serif">
${shapes.join("\n")}
</g>
</svg>
`;
}
