(() => {
  "use strict";

  const en = document.documentElement.lang === "en";
  const board = document.querySelector("[data-board]");
  const nodes = [...board.querySelectorAll(".node-row button")];
  const reset = board.querySelector("[data-reset]");
  const counts = board.querySelectorAll("[data-count]");
  const groups = board.querySelectorAll("[data-ready]");

  function updateBoard() {
    const online = nodes.map(node => node.getAttribute("aria-pressed") === "false");
    const first = online.slice(0, 4).every(Boolean);
    const second = online.slice(4).every(Boolean);
    const ready = [first, second, first && second];
    board.querySelector("[data-gpus]").textContent = online.filter(Boolean).length * 8;
    counts[0].textContent = Number(first) + Number(second);
    counts[1].textContent = Number(first && second);
    groups.forEach((group, i) => {
      group.dataset.ready = String(ready[i]);
      group.querySelector("b").textContent = ready[i] ? (en ? "Ready" : "可用") : (en ? "Paused" : "停接");
    });
  }

  nodes.forEach(node => {
    node.addEventListener("click", () => {
      node.setAttribute("aria-pressed", String(node.getAttribute("aria-pressed") !== "true"));
      updateBoard();
    });
    node.disabled = false;
  });
  reset.addEventListener("click", () => {
    nodes.forEach(node => node.setAttribute("aria-pressed", "false"));
    updateBoard();
  });
  reset.disabled = false;
  updateBoard();

  const timing = document.querySelector("[data-timing]");
  const slot = timing.querySelector("input");
  const lastShard = Math.max(...[...timing.querySelectorAll("[data-ms]")].map(el => Number(el.dataset.ms)));

  function updateTiming() {
    const queue = slot.valueAsNumber;
    const start = Math.max(queue, lastShard);
    const wait = start - queue;
    slot.setAttribute("aria-valuetext", queue + " ms");
    timing.querySelector("output").value = queue + " ms";
    timing.querySelector(".queue b").textContent = queue + " ms";
    timing.querySelector(".queue i").style.width = (100 * queue / slot.max) + "%";
    timing.querySelector('[role="status"]').textContent = en
      ? `Earliest start at ${start} ms. Extra wait for data is ${wait} ms.`
      : `最早 ${start} ms 开始计算，额外等数据 ${wait} ms。`;
  }

  slot.addEventListener("input", updateTiming);
  slot.disabled = false;
  updateTiming();
})();
