"use strict";

(() => {
  const demo = document.querySelector("[data-comparison]");
  if (!demo) return;
  const en = document.documentElement.lang === "en";
  const sliders = [...demo.querySelectorAll("input")];
  const outputs = demo.querySelectorAll("output");
  const paths = demo.querySelectorAll(".choice-path");
  const result = demo.querySelector('[role="status"]');
  const names = en
    ? ["Waiting on A", "Fetching on B", "Recomputing on B"]
    : ["甲等待后复用", "乙取回状态", "乙重新计算"];

  function compare() {
    const costs = [...sliders.map(input => input.valueAsNumber), 60];
    const best = Math.min(...costs);
    const fastest = names.filter((_, i) => costs[i] === best);
    costs.forEach((cost, i) => {
      const time = cost + " ms";
      if (outputs[i]) {
        outputs[i].value = time;
        sliders[i].setAttribute("aria-valuetext", time);
      }
      paths[i].dataset.fastest = String(cost === best);
      paths[i].querySelector("strong").textContent = time;
      paths[i].querySelector(".choice-track span").style.width = (100 * cost / 120) + "%";
    });
    if (fastest.length > 1) {
      result.textContent = en
        ? `${fastest.join(" / ")} tie at ${best} ms.`
        : `${fastest.join("、")}并列最快，均需 ${best} ms。`;
      return;
    }
    const delta = costs.slice().sort((a, b) => a - b)[1] - best;
    result.textContent = en
      ? `${fastest[0]} is fastest, ${delta} ms ahead of the next option.`
      : `${fastest[0]}比次快方案节省 ${delta} ms。`;
  }

  sliders.forEach(input => { input.disabled = false; });
  demo.addEventListener("input", compare);
  compare();
})();
