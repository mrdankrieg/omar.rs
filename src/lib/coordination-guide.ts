// Scroll each segment of the same execution used by the hero. On direct
// selection, stop at the handoff described by the caption.
const scenes = [
  {
    start: 0,
    time: 3560,
    end: 7400,
    edges: ["scatter-a", "scatter-b", "gather-a", "gather-b"],
    view: "294 102 677 486",
    focus: 0.49,
  },
  {
    start: 7400,
    time: 11200,
    end: 12400,
    edges: ["tick", "feedback"],
    view: "12 104 444 486",
    focus: 0.16,
  },
  {
    start: 12400,
    time: 16200,
    end: 21800,
    edges: [],
    view: "411 104 440 486",
    focus: 0.53,
  },
];

const section = document.querySelector<HTMLElement>("#coordination")!;
const hero = document.querySelector<HTMLElement>(".hero")!;
const source = hero.querySelector<HTMLElement>("machine-topology")!;
const pause = hero.querySelector<HTMLButtonElement>("#pause-graph")!;
const stage = section.querySelector<HTMLElement>(".guide-stage")!;
const slot = section.querySelector<HTMLElement>(".guide-slot")!;
const graph = slot.querySelector<HTMLElement>("machine-topology")!;
const svg = graph.querySelector("svg")!;
const fullView = svg.getAttribute("viewBox")!;
const steps = [...section.querySelectorAll<HTMLButtonElement>("[data-step]")];
const descriptions = section.querySelectorAll<HTMLElement>(".step-copy");
const compact = matchMedia("(max-width: 767px) and (min-height: 520px)");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const zh = document.documentElement.lang === "zh";
let current = -1;
let moving = false;
let entryTime = 0;
const dialog = document.querySelector<HTMLDialogElement>("#full-graph")!;
const enlarged = dialog.querySelector<HTMLElement>("machine-topology")!;
document
  .querySelectorAll<HTMLButtonElement>("[data-expand]")
  .forEach((button) => {
    button.addEventListener("click", () => {
      const fromGuide = section.contains(button);
      enlarged.dataset.seek = fromGuide
        ? graph.dataset.seek!
        : String((source as HTMLElement & { clock?: number }).clock || 1);
      enlarged.dispatchEvent(new Event("topology-playback"));
      dialog.showModal();
      const viewport = dialog.querySelector<HTMLElement>(".graph-scroll")!;
      const focus = fromGuide ? scenes[Math.max(0, current)].focus : 0;
      viewport.scrollLeft =
        viewport.scrollWidth * focus - viewport.clientWidth / 2;
    });
  });
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) dialog.close();
});

pause.addEventListener("click", () => {
  const paused = source.dataset.playbackPaused !== "true";
  source.dataset.playbackPaused = String(paused);
  source.dispatchEvent(new Event("topology-playback"));
  pause.firstElementChild!.textContent = paused ? "▶" : "Ⅱ";
  pause.setAttribute(
    "aria-label",
    paused
      ? zh
        ? "播放动画"
        : "Play animation"
      : zh
        ? "暂停动画"
        : "Pause animation",
  );
});

function seek(time: number) {
  const next = String(Math.round(time));
  if (graph.dataset.seek === next) return;
  graph.dataset.seek = next;
  graph.dispatchEvent(new Event("topology-playback"));
}
function show(index: number, fraction?: number) {
  const scene = scenes[index];
  const time =
    fraction === undefined
      ? scene.time
      : scene.start + (scene.end - scene.start) * fraction;
  steps[index].style.setProperty("--progress", String(fraction ?? 1));
  if (index === current) return seek(time);
  current = index;
  steps.forEach((button, i) => {
    if (index === i) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
    descriptions[i].hidden = i !== index;
    if (index !== i)
      button.style.setProperty("--progress", i < index ? "1" : "0");
  });
  graph.dataset.scene = String(index);
  seek(time);
  svg.setAttribute("viewBox", compact.matches ? scene.view : fullView);
  graph.querySelectorAll<SVGElement>("[data-edge]").forEach((edge) => {
    edge.classList.toggle("focus", scene.edges.includes(edge.dataset.edge!));
  });
}
const clamp = (value: number) => Math.max(0, Math.min(1, value));
// The extra height is the native scroll range. Short windows and reduced
// motion use the same controls without pinning the section.
function range() {
  const top = parseFloat(getComputedStyle(stage).top) || 0;
  return {
    distance: section.offsetHeight - stage.offsetHeight,
    offset: section.getBoundingClientRect().top - top,
  };
}
function update() {
  const { distance, offset } = range();
  const scrollable = distance > 0 && !reduced.matches;
  const progress = scrollable ? clamp(-offset / distance) : 0;
  const index = scrollable
    ? Math.min(steps.length - 1, Math.floor(progress * steps.length))
    : Math.max(0, current);
  const origin = source.getBoundingClientRect();
  // Leave the supporting logos and copy visible until the diagram approaches
  // the header. Interpolate between measured positions in viewport space.
  const start = Math.min(
    innerHeight * 0.26,
    origin.height * 0.65 + 105,
    origin.top + scrollY - 64,
  );
  const passed = start - origin.top;
  // Anchor navigation can finish a fraction of a pixel above the slot.
  const transition = scrollable && passed > 0 && offset > 1;
  if (transition) {
    const target = slot.getBoundingClientRect();
    const p = clamp(passed / (passed + offset));
    const smooth = p * p * (3 - 2 * p);
    const lerp = (a: number, b: number) => a + (b - a) * smooth;
    if (!moving) {
      graph.removeAttribute("data-scene");
      graph
        .querySelectorAll(".focus")
        .forEach((el) => el.classList.remove("focus"));
      svg.setAttribute("viewBox", fullView);
      entryTime = (source as HTMLElement & { clock?: number }).clock || 1;
      moving = true;
      current = -1;
      hero.classList.add("expanding");
    }
    const width = lerp(origin.width, target.width);
    const height = lerp(origin.height, target.height);
    seek(lerp(entryTime, scenes[0].start));
    if (compact.matches) {
      const focus = scenes[0].view.split(" ").map(Number);
      const view = fullView.split(" ").map((n, i) => lerp(Number(n), focus[i]));
      svg.setAttribute("viewBox", view.join(" "));
    }
    const y =
      lerp(start + origin.height / 2, target.top - offset + target.height / 2) -
      height / 2;
    Object.assign(graph.style, {
      position: "fixed",
      zIndex: "5",
      left: lerp(origin.left, target.left) + "px",
      top: y + "px",
      width: width + "px",
      height: height + "px",
    });
    hero.style.setProperty("--fade", String(1 - clamp(p * 2.4)));
    stage.style.setProperty("--lift", -offset + "px");
    stage.style.setProperty("--reveal", String(clamp((p - 0.48) / 0.52)));
  } else {
    if (moving) {
      hero.classList.remove("expanding");
      graph.removeAttribute("style");
      hero.style.removeProperty("--fade");
      stage.style.removeProperty("--reveal");
      stage.style.removeProperty("--lift");
      moving = false;
    }
    show(index, scrollable ? progress * scenes.length - index : undefined);
  }
}
steps.forEach((step, index) =>
  step.addEventListener("click", () => {
    const { distance, offset } = range();
    if (distance > 0 && !reduced.matches) {
      const { start, time, end } = scenes[index];
      const fraction = (time - start) / (end - start);
      window.scrollTo({
        top: scrollY + offset + (distance * (index + fraction)) / steps.length,
        behavior: "instant",
      });
      update();
    } else {
      show(index);
    }
  }),
);
let queued = false;
function schedule() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    update();
  });
}
function resize() {
  if (current >= 0)
    svg.setAttribute(
      "viewBox",
      compact.matches ? scenes[current].view : fullView,
    );
  schedule();
}
window.addEventListener("scroll", schedule, { passive: true });
window.addEventListener("resize", resize);
reduced.addEventListener("change", resize);
new ResizeObserver(schedule).observe(hero);
update();
export {};
