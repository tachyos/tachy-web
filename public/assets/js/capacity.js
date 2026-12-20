"use strict";

(() => {
  const demo = document.querySelector("[data-capacity]");
  if (!demo) return;
  const en = document.documentElement.lang === "en";
  const input = demo.querySelector("input");
  const split = demo.querySelector("output");
  const stages = demo.querySelectorAll(".stage");
  const result = demo.querySelector('[role="status"]');
  const names = en ? ["prefill", "transfer", "decode"] : ["预填充", "状态交接", "解码"];

  function update() {
    const prefill = input.valueAsNumber;
    const decode = 8 - prefill;
    const rates = [60 * prefill, 105, 20 * decode];
    const limit = Math.min(...rates);
    const label = names[rates.indexOf(limit)];
    split.value = en ? `${prefill} prefill · ${decode} decode` : `${prefill} 台预填充 · ${decode} 台解码`;
    input.setAttribute("aria-valuetext", split.value);
    stages.forEach((stage, i) => {
      stage.dataset.limiting = String(rates[i] === limit);
      stage.querySelector("strong").textContent = rates[i];
      stage.querySelector("meter").value = rates[i];
    });
    result.textContent = en
      ? `Pool limit of ${limit} requests/s, constrained by ${label}.`
      : `整池上界为 ${limit} 请求/秒，受限于${label}。`;
  }

  input.disabled = false;
  input.addEventListener("input", update);
  update();
})();
