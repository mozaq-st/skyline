// Pill and notch skin. The bar keeps its own layout and behavior. This file only picks
// the sizes, and draws a shape that springs to whatever size the bar has.
//
// The window never moves or changes width, because Windows moves a window a
// moment before its contents and everything in it would jump. Instead, main
// cuts it to the part that `send` names, and clicks beside that go to the app
// behind it.
(() => {
  const WINDOW = 480; // Matches `compact` in bar-bounds.js.
  const STYLE = "pill"; // patch.mjs writes the chosen style here.
  const NOTCH = STYLE === "notch";
  const TOP = NOTCH ? 0 : 8; // The gap above the pill.
  const SHOULDER = NOTCH ? 9 : 0; // The curves that join a notch to the edge.
  const SIDE = 12; // Room for the bounce.
  const LINE = { w: 60, h: 4, y: NOTCH ? 0 : 2 }; // The pill while it's out of the way.
  const WAIT = 180; // How long the pointer rests on the line to bring it back.
  const STIFFNESS = 340;
  const DAMPING = 23;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const row = $("command");

  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.id = "notch";
  svg.setAttribute("aria-hidden", "true");
  const shape = document.createElementNS(ns, "path");
  svg.append(shape);
  document.body.prepend(svg);
  document.querySelector("#command img").title = "";
  panel.style.marginTop = TOP + "px";
  svg.classList.toggle("attached", NOTCH);

  const sides = ["w", "h", "y"];
  const now = { w: 180, h: 32, y: TOP };
  const speed = { w: 0, h: 0, y: 0 };
  let goal = { ...now };
  let frame = 0;
  let last = 0;
  let sent = "";
  let behind = 0; // 0 the desktop, 1 an app, 2 an app in full screen.
  let near = false;
  let arriving;
  let tucked = false;

  function send() {
    const moving = !!frame;
    const w =
      (moving ? Math.max(now.w, goal.w) + 2 * SIDE : goal.w) + 2 * SHOULDER;
    const h = moving
      ? Math.max(now.h, goal.h) +
        Math.max(16, Math.ceil(Math.abs(goal.h - now.h) * 0.09) + 4)
      : goal.h;
    const bottom = Math.ceil((moving ? TOP : goal.y) + h);
    // The line and a pill under the pointer reach up to the screen edge.
    const top = NOTCH || moving || tucked || near ? 0 : TOP - 1;
    const part =
      tucked && behind === 2 && !moving
        ? [0, 0, 1, 1]
        : [
            Math.floor((WINDOW - w) / 2) - 1,
            top,
            Math.ceil(w) + 2,
            bottom + 1 - top,
          ];
    const height = Math.max(40, bottom + 1);
    const key = [height, ...part].join();
    if (key === sent) return;
    sent = key;
    sky.send("resize", WINDOW, height, part);
  }

  const pill = (l, t, w, h, r) =>
    `M${l + r} ${t}H${l + w - r}A${r} ${r} 0 0 1 ${l + w} ${t + r}V${t + h - r}A${r} ${r} 0 0 1 ${l + w - r} ${t + h}H${l + r}A${r} ${r} 0 0 1 ${l} ${t + h - r}V${t + r}A${r} ${r} 0 0 1 ${l + r} ${t}Z`;
  // Flat against the screen edge, with small curves out to both sides.
  const notch = (l, w, h, r, s) =>
    `M${l - s} 0H${l + w + s}Q${l + w} 0 ${l + w} ${s}V${h - r}Q${l + w} ${h} ${l + w - r} ${h}H${l + r}Q${l} ${h} ${l} ${h - r}V${s}Q${l} 0 ${l - s} 0Z`;
  const outline = (l, t, w, h) => {
    if (!NOTCH) return pill(l, t, w, h, Math.min(h / 2, 22));
    const r = Math.min(h / 2, 20);
    return notch(l, w, h, r, Math.max(0, Math.min(SHOULDER, h - r - 2)));
  };
  function draw() {
    const w = Math.max(20, now.w);
    const h = Math.max(3, now.h);
    const wide = panel.offsetWidth;
    shape.setAttribute("d", outline((innerWidth - w) / 2, now.y, w, h));
    panel.style.clipPath = `path("${outline((wide - w) / 2, now.y - TOP, w, h)}")`;
    // The icons travel with the ends of the pill.
    const across = tucked ? wide : w;
    row.style.width = across + "px";
    row.style.marginLeft = (wide - across) / 2 + "px";
    const page = !$("sheet").hidden || !$("settings").hidden;
    row.style.transform =
      page || tucked ? "" : `translateY(${(h - row.offsetHeight) / 2}px)`;
  }
  function settle() {
    cancelAnimationFrame(frame);
    frame = 0;
    Object.assign(now, goal);
    for (const side of sides) speed[side] = 0;
    draw();
    send();
  }
  function step(time) {
    const part = Math.min(0.032, Math.max(0.001, (time - last) / 1000)) / 4;
    last = time;
    let moving = false;
    for (const side of sides) {
      // Only the size bounces. Going up or down would hit the screen edge.
      const damping = side === "y" || tucked ? 37 : DAMPING;
      for (let i = 0; i < 4; i++) {
        speed[side] +=
          (STIFFNESS * (goal[side] - now[side]) - damping * speed[side]) * part;
        now[side] += speed[side] * part;
      }
      if (Math.abs(goal[side] - now[side]) > 0.2 || Math.abs(speed[side]) > 2)
        moving = true;
    }
    if (!moving) return settle();
    frame = requestAnimationFrame(step);
    draw();
  }
  function aim() {
    const w = panel.offsetWidth;
    const h = panel.offsetHeight;
    if (!w || !h) return;
    const next = tucked ? LINE : { w, h, y: TOP };
    if (sides.every((side) => next[side] === goal[side])) return send();
    goal = { ...next };
    if (still.matches) return settle();
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(step);
    }
    send();
    draw();
  }
  new ResizeObserver(aim).observe(panel);
  let scale = devicePixelRatio;
  addEventListener("resize", () => {
    draw();
    // The cut is in real pixels, so another scale needs a new one.
    if (scale === devicePixelRatio) return;
    scale = devicePixelRatio;
    sent = "";
    send();
  });

  // bar.js calls these three by name, so replacing them is enough.
  resize = (width, height) => {
    size = { width, height };
    aim();
  };
  setRoom = () => {
    const room = Math.max(160, (screen.availHeight || 800) - 24 - 2 * TOP);
    panel.style.setProperty("--room", room + "px");
  };
  const usual = wantedWidth;
  let view = "idle,false,false";
  wantedWidth = () => {
    const page = !$("sheet").hidden || !$("settings").hidden;
    const resting = mode === "idle" && !page && !hint && !lesson && !practice;
    const tiny =
      resting &&
      !over &&
      !near &&
      !input.value.trim() &&
      !document.hasFocus();
    tucked = tiny && behind > 0;
    panel.classList.toggle("tiny", tiny);
    panel.classList.toggle("tucked", tucked);
    svg.classList.toggle("tucked-shape", tucked);
    svg.classList.toggle("gone", tucked && behind === 2);
    appear([mode, page, !!said].join());
    if (tiny) return 180;
    if (resting) return 300;
    if (mode === "listening" && !said && !page) return 220;
    return usual();
  };
  // New contents fade in while the shape is on its way.
  function appear(next) {
    if (next === view) return;
    view = next;
    if (still.matches) return;
    for (const part of panel.children)
      part.animate(
        [
          { opacity: 0, filter: "blur(5px)" },
          { opacity: 1, filter: "blur(0)" },
        ],
        { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" },
      );
  }
  function update() {
    refresh();
    aim();
  }
  sky.on("ui", (name, data) => {
    if (name !== "behind") return;
    behind = data;
    update();
  });
  // Passing over the line on the way to a tab doesn't count.
  document.addEventListener("mousemove", () => {
    if (near || arriving) return;
    arriving = setTimeout(
      () => {
        arriving = undefined;
        near = true;
        update();
      },
      tucked ? WAIT : 0,
    );
  });
  document.documentElement.addEventListener("mouseleave", () => {
    clearTimeout(arriving);
    arriving = undefined;
    near = over = false;
    update();
  });
  addEventListener("focus", update);
  addEventListener("blur", update);
  setRoom();
  draw();
  update();
})();
