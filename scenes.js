// The animated scenes: one per project. They are illustrations of how each project
// works, not the projects running, and the numbers and names in them are made up.
//
// A scene returns { svg, steps, caption, onShow }. The player below runs the steps
// in a loop, pauses off screen, and lets the visitor pick a step.
// Any element made with item(el, from, to) is visible only during those steps.
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const sv = (tag, attrs, text) => {
    const e = document.createElementNS(NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, v));
    if (text != null) e.textContent = text;
    return e;
  };
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const canvas = (label, role) => sv("svg", { viewBox: "0 0 420 290", role: role || "img", "aria-label": label });
  const item = (e, from, to, delay) => {
    e.classList.add("it");
    e.dataset.from = from;
    e.dataset.to = to == null ? 99 : to;
    if (delay) e.style.setProperty("--w", delay + "s");
    return e;
  };
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const place = (e, [x, y]) => (e.style.transform = `translate(${x}px, ${y}px)`);
  // moves an element along a list of points and leaves it at the last one
  const drive = (e, points, ms) => {
    place(e, points[points.length - 1]);
    if (still) return;
    const len = points.map((p, i) => (i ? Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0));
    const total = len.reduce((a, b) => a + b);
    let sum = 0;
    e.animate(points.map((p, i) => ({ transform: `translate(${p[0]}px, ${p[1]}px)`, offset: Math.min(1, (sum += len[i]) / total) })), { duration: ms, easing: "ease-in-out" });
  };
  const stop = (e) => e.getAnimations().forEach((a) => a.cancel());

  const player = (scene, label) => {
    const { svg, steps, caption, onShow } = scene;
    const fig = el("figure", "scene");
    const bar = el("div", "abar");
    const out = el("span", "says");
    const btn = el("button", "pause", "Pause");
    btn.type = "button";
    bar.append(out, btn);
    const row = el("div", "steps");
    row.style.gridTemplateColumns = `repeat(${steps.length}, 1fr)`;
    const buttons = steps.map((s, n) => {
      const b = el("button", "step");
      b.type = "button";
      b.append(el("b", null, s.name), el("span", null, s.tool));
      b.addEventListener("click", () => { setPaused(true); show(n); });
      row.append(b);
      return b;
    });
    const cap = el("figcaption");
    cap.append(el("b", null, label), document.createTextNode(" · " + caption));
    fig.append(bar, svg, row, cap);

    let step = 0, timer = 0, paused = false, visible = false;
    function show(n) {
      step = n;
      steps.forEach((_, k) => svg.classList.toggle("s" + k, k <= n));
      svg.dataset.step = n;
      svg.querySelectorAll(".it").forEach((e) => e.classList.toggle("on", n >= +e.dataset.from && n <= +e.dataset.to));
      buttons.forEach((b, k) => {
        b.classList.toggle("on", k === n);
        b.setAttribute("aria-pressed", k === n);
      });
      out.textContent = "> " + steps[n].says;
      if (onShow) onShow(n);
    }
    function plan() {
      clearTimeout(timer);
      if (paused || !visible) return;
      timer = setTimeout(() => { show((step + 1) % steps.length); plan(); }, steps[step].ms);
    }
    function setPaused(v) {
      paused = v;
      btn.textContent = v ? "Play" : "Pause";
      plan();
    }
    btn.addEventListener("click", () => setPaused(!paused));
    scene.goTo = (n) => { show(still ? n + 1 : n); setPaused(still); };

    // people who ask for less motion get a still picture they can step through
    show(still ? (scene.rest ?? steps.length - 1) : 0);
    if (still) setPaused(true);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; plan(); }).observe(fig);
    return fig;
  };

  // ---------- game agent ----------
  function gameAgent() {
    const steps = [
      { name: "Capture", tool: "OpenCV", says: "frame captured", ms: 2000 },
      { name: "Detect", tool: "YOLOv8", says: "5 buildings found", ms: 2400 },
      { name: "Read", tool: "PaddleOCR", says: "resources: 12 400 and 8 150", ms: 2200 },
      { name: "Decide", tool: "Rules", says: "next target selected", ms: 2000 },
      { name: "Click", tool: "PyAutoGUI", says: "click sent", ms: 2400 },
    ];
    // i, j: position on the map. s: size. h: height.
    const BUILDINGS = [
      { i: 0.3, j: 0.3, s: 1.6, h: 16 },
      { i: 6.6, j: 1.2, s: 1.6, h: 20, target: true },
      { i: 1.2, j: 6.6, s: 1.6, h: 20 },
      { i: 4, j: 4, s: 2.4, h: 28 },
      { i: 7.4, j: 7.4, s: 1.6, h: 18, below: true },
    ];
    const at = (i, j, z) => [210 + (i - j) * 20, 62 + (i + j) * 10 - (z || 0)];
    const pts = (...p) => p.map((q) => q.join(",")).join(" ");

    const svg = sv("svg", {
      viewBox: "0 0 420 290", role: "img",
      "aria-label": "Illustration of the game agent: it captures the screen, detects the buildings, reads the resources, picks a target and clicks on it.",
    });

    // map
    svg.append(sv("polygon", { class: "ground", points: pts(at(0, 0), at(10, 0), at(10, 10), at(0, 10)) }));
    for (let k = 1; k < 10; k++) {
      const [a, b, c, d] = [at(k, 0), at(k, 10), at(0, k), at(10, k)];
      svg.append(sv("path", { class: "tile", d: `M${a}L${b}M${c}L${d}` }));
    }
    BUILDINGS.forEach(({ i, j, s, h }) => {
      svg.append(
        sv("polygon", { class: "wall-l", points: pts(at(i, j + s), at(i + s, j + s), at(i + s, j + s, h), at(i, j + s, h)) }),
        sv("polygon", { class: "wall-r", points: pts(at(i + s, j), at(i + s, j + s), at(i + s, j + s, h), at(i + s, j, h)) }),
        sv("polygon", { class: "roof", points: pts(at(i, j, h), at(i + s, j, h), at(i + s, j + s, h), at(i, j + s, h)) })
      );
    });

    // resource counters
    [["12 400", 10], ["8 150", 38]].forEach(([n, y], k) => {
      svg.append(
        sv("rect", { class: "hud", x: 326, y, width: 84, height: 22, rx: 11 }),
        sv("circle", { class: "coin c" + k, cx: 338, cy: y + 11, r: 5 }),
        sv("text", { class: "num", x: 400, y: y + 15, "text-anchor": "end" }, n),
        sv("rect", { class: "ocr", x: 346, y: y - 2, width: 60, height: 26, rx: 2 })
      );
    });

    // detection boxes
    let goal;
    BUILDINGS.forEach((b, k) => {
      const x = at(b.i, b.j + b.s)[0] - 4, x2 = at(b.i + b.s, b.j)[0] + 4;
      const y = at(b.i, b.j, b.h)[1] - 4, y2 = at(b.i + b.s, b.j + b.s)[1] + 4;
      const g = sv("g", { class: "det" + (b.target ? " target" : "") });
      g.style.setProperty("--k", k);
      const ty = b.below ? y2 : y - 13;
      g.append(
        sv("rect", { class: "box", x, y, width: x2 - x, height: y2 - y }),
        sv("rect", { class: "tag", x: x - 0.75, y: ty, width: 54, height: 13 }),
        sv("text", { class: "tagt", x: x + 4, y: ty + 10 }, "building")
      );
      svg.append(g);
      if (b.target) goal = [(x + x2) / 2, (y + y2) / 2];
    });

    svg.append(sv("rect", { class: "scan", x: 0, y: 0, width: 420, height: 2 }));
    const ring = sv("circle", { class: "ring", cx: goal[0], cy: goal[1], r: 5 });
    const cur = sv("g", { class: "cursor" });
    cur.style.setProperty("--x", goal[0] + "px");
    cur.style.setProperty("--y", goal[1] + "px");
    cur.append(sv("path", { d: "M0 0L0 17L4.5 13L7.5 20L10.5 18.7L7.6 12L13.5 12Z" }));
    svg.append(ring, cur);
    return { svg, steps, caption: "How my game agent sees the screen. Illustration." };
  }

  // ---------- Bid&Go: a reverse auction where the client has the last word ----------
  function auction() {
    const steps = [
      { name: "Post", tool: "start price", says: "transport job posted at 200 €", ms: 2000 },
      { name: "Bid 1", tool: "goes down", says: "carrier A bids 150 €", ms: 1900 },
      { name: "Bid 2", tool: "goes down", says: "carrier B bids 120 €", ms: 1900 },
      { name: "Compare", tool: "price, rating", says: "the client weighs price and rating", ms: 2800 },
      { name: "Choose", tool: "the client", says: "the client chooses carrier A", ms: 4000 },
    ];
    const svg = canvas("Illustration of a reverse auction: a transport job starts at 200 euros. Carrier A, rated 5 stars, bids 150. Carrier B, rated 2 stars, bids 120. The client compares price and rating and chooses carrier A.");
    const P = [[56, 62, 200], [126, 108, 150], [196, 138, 120]];
    svg.append(sv("path", { class: "axis", d: "M28 24V196H256" }), sv("text", { class: "small", x: 36, y: 32 }, "price"));
    P.forEach(([, y]) => svg.append(sv("path", { class: "tile", d: `M28 ${y}H256` })));
    P.forEach(([x, y, v], k) => {
      if (k) svg.append(item(sv("path", { class: "drop", d: `M${P[k - 1][0]} ${P[k - 1][1]}H${x}V${y}` }), k));
      const g = item(sv("g"), k);
      g.append(sv("circle", { class: k === 1 ? "dot win" : "dot", cx: x, cy: y, r: 5 }), sv("text", { class: "num", x: x + 8, y: y - 9 }, v + " €"));
      svg.append(g);
    });
    [["A", 5, 150], ["B", 2, 120]].forEach(([c, stars, price], k) => {
      const y = 28 + k * 88;
      const g = item(sv("g", { class: "bidder" + (k === 0 ? " picked" : " other") }), k + 1);
      g.append(
        sv("rect", { class: "card", x: 276, y, width: 130, height: 76, rx: 4 }),
        sv("text", { class: "name", x: 288, y: y + 21 }, "Carrier " + c),
        sv("text", { class: "stars", x: 288, y: y + 42 }, "★".repeat(stars)),
        sv("text", { class: "stars none", x: 394, y: y + 42, "text-anchor": "end" }, "★".repeat(5 - stars)),
        sv("text", { class: "num", x: 288, y: y + 63 }, price + " €")
      );
      svg.append(g);
    });
    svg.append(item(sv("text", { class: "won", x: 394, y: 91, "text-anchor": "end" }, "chosen"), 4));
    svg.append(sv("path", { class: "road", d: "M44 254H376" }), sv("path", { class: "lane", d: "M44 254H376" }));
    svg.append(sv("circle", { class: "pin", cx: 44, cy: 254, r: 7 }), sv("circle", { class: "pin end", cx: 376, cy: 254, r: 7 }));
    const truck = sv("g", { class: "truck" });
    truck.append(
      sv("rect", { class: "cargo", x: -20, y: -20, width: 25, height: 17, rx: 1.5 }),
      sv("path", { class: "cab", d: "M6 -15H14L19 -9V-3H6Z" }),
      sv("circle", { class: "wheel", cx: -12, cy: -2, r: 3.6 }), sv("circle", { class: "wheel", cx: 12, cy: -2, r: 3.6 })
    );
    svg.append(truck);
    return {
      svg, steps, caption: "The price goes down with each bid, but the client chooses who gets the job. Illustration.",
      onShow(n) {
        stop(truck);
        n === 4 ? drive(truck, [[70, 254], [346, 254]], 3000) : place(truck, [70, 254]);
      },
    };
  }

  // ---------- RideMate: shared rides ----------
  function rides() {
    const steps = [
      { name: "Request", tool: "Compose", says: "passenger asks for a seat", ms: 2000 },
      { name: "Pickup", tool: "map point", says: "with a pickup point", ms: 1900 },
      { name: "Save", tool: "Room", says: "saved on the phone", ms: 2000 },
      { name: "Send", tool: "Firestore", says: "then sent to the cloud", ms: 2200 },
      { name: "Route", tool: "Maps SDK", says: "route shown on the map", ms: 4200 },
    ];
    const svg = canvas("Illustration of a shared ride: a passenger asks for a seat and sets a pickup point, the request is saved on the phone and sent to the cloud, and the route is shown on the map.");
    svg.append(sv("rect", { class: "land", x: 10, y: 10, width: 260, height: 270, rx: 4 }));
    svg.append(sv("rect", { class: "park", x: 153, y: 103, width: 69, height: 64, rx: 3 }), sv("rect", { class: "park", x: 53, y: 23, width: 74, height: 54, rx: 3 }));
    svg.append(sv("path", { class: "street", d: "M10 90H270M10 180H270M10 250H270M40 10V280M140 10V280M235 10V280" }));
    const route = [[40, 250], [40, 180], [140, 180], [140, 90], [235, 90], [235, 36]];
    svg.append(item(sv("path", { class: "route", d: "M" + route.map((p) => p.join(" ")).join("L") }), 4));
    const end = item(sv("g"), 4);
    end.append(sv("circle", { class: "pin end", cx: 235, cy: 36, r: 7 }));
    svg.append(end);
    const pick = item(sv("g"), 1);
    pick.append(sv("path", { class: "marker", d: "M140 180C132 168 129 164 129 158A11 11 0 0 1 151 158C151 164 148 168 140 180Z" }), sv("circle", { cx: 140, cy: 158, r: 4, fill: "#fff" }));
    svg.append(pick);
    const who = item(sv("g"), 0, 3);
    who.append(sv("circle", { class: "person", cx: 172, cy: 206, r: 5 }), sv("path", { class: "person", d: "M163 224A9 11 0 0 1 181 224Z" }));
    svg.append(who);
    const ask = item(sv("g"), 0, 0);
    ask.append(sv("rect", { class: "bubble", x: 184, y: 192, width: 76, height: 22, rx: 4 }), sv("text", { class: "small dark", x: 192, y: 207 }, "a seat?"));
    svg.append(ask);
    const car = sv("g", { class: "car" });
    car.append(sv("circle", { r: 11 }), sv("path", { d: "M-6 3V-1L-4 -5H4L6 -1V3Z" }));
    svg.append(car);
    // phone storage and cloud
    [["Phone", "Room", 26], ["Cloud", "Firestore", 176]].forEach(([a, b, y]) =>
      svg.append(sv("rect", { class: "card", x: 284, y, width: 126, height: 88, rx: 4 }), sv("text", { class: "name", x: 295, y: y + 20 }, a), sv("text", { class: "small", x: 295, y: y + 35 }, b))
    );
    svg.append(sv("path", { class: "link", d: "M347 114V176" }), item(sv("path", { class: "link live", d: "M347 114V176" }), 3));
    svg.append(item(sv("text", { class: "small ok", x: 357, y: 149 }, "sent"), 3));
    const record = () => {
      const g = sv("g", { class: "record" });
      g.append(sv("rect", { x: 0, y: 0, width: 104, height: 24, rx: 3 }), sv("text", { x: 9, y: 16 }, "seat request"));
      return g;
    };
    const local = item(record(), 2), cloud = item(record(), 3);
    svg.append(local, cloud);
    place(local, [295, 76]);
    return {
      svg, steps, caption: "A request is saved on the phone, then sent to the cloud. Illustration.",
      onShow(n) {
        stop(car); stop(cloud);
        n === 4 ? drive(car, route, 3400) : place(car, route[0]);
        n === 3 ? drive(cloud, [[295, 76], [295, 226]], 1100) : place(cloud, [295, 226]);
      },
    };
  }

  // ---------- pathfinding: a hero crosses a building ----------
  // Same rules as the real project: rooms are the points of a graph, a door costs
  // 1 plus the power of the enemies in the two rooms it joins, and Dijkstra finds
  // the cheapest way to the target and then to the nearest exit.
  function building() {
    const CW = 132, CH = 88, X = 12, Y = 13;
    const ROOMS = ["Stairs", "Lobby", "Storage", "Kitchen", "Corridor", "Office", "Dorms", "Lab", "Heliport"];
    const DOORS = [[0, 1], [1, 2], [2, 5], [0, 3], [3, 4], [4, 5], [3, 6], [6, 7], [4, 7], [7, 8], [5, 8]];
    const POWER = { 1: 4, 4: 5 };
    const EXITS = [0, 8];
    const START = 0;
    const mid = (r) => [X + (r % 3) * CW + CW / 2, Y + Math.floor(r / 3) * CH + CH / 2];

    // Dijkstra. `beaten` holds the rooms whose enemies are already gone.
    const search = (from, goals, beaten) => {
      const power = (r) => (beaten.includes(r) ? 0 : POWER[r] || 0);
      const dist = ROOMS.map(() => Infinity), prev = [], order = [];
      dist[from] = 0;
      while (true) {
        let u = -1;
        dist.forEach((d, r) => { if (!order.includes(r) && d < Infinity && (u < 0 || d < dist[u])) u = r; });
        if (u < 0) return null;
        order.push(u);
        if (goals.includes(u)) {
          const path = [u];
          while (path[0] !== from) path.unshift(prev[path[0]]);
          return { order, path, cost: dist[u] };
        }
        DOORS.forEach(([a, b]) => {
          const v = a === u ? b : b === u ? a : -1;
          const cost = dist[u] + 1 + power(u) + power(v);
          if (v >= 0 && cost < dist[v]) { dist[v] = cost; prev[v] = u; }
        });
      }
    };

    const steps = [
      { name: "Map", tool: "rooms, doors", says: "enemies make a door cost more", ms: 2800 },
      { name: "Search", tool: "Dijkstra", says: "", ms: 2600 },
      { name: "Target", tool: "cheapest way", says: "", ms: 0 },
      { name: "Exit", tool: "way out", says: "", ms: 0 },
    ];
    const svg = canvas("Illustration of the pathfinding engine: a hero crosses a building by the cheapest route, avoiding enemies, reaches the target and leaves by the nearest exit. Choose a room to move the target.", "group");
    const scene = { svg, steps, caption: "The hero avoids the enemies. Click a room to move the target. Illustration." };

    const rooms = ROOMS.map((name, r) => {
      const x = X + (r % 3) * CW, y = Y + Math.floor(r / 3) * CH;
      const g = sv("g", { class: "room" });
      g.append(sv("rect", { class: "floor", x, y, width: CW, height: CH }), sv("text", { class: "small", x: x + 9, y: y + 17 }, name));
      if (EXITS.includes(r)) g.append(sv("text", { class: "exit", x: x + CW - 9, y: y + 17, "text-anchor": "end" }, "EXIT"));
      else {
        const pick = () => { aim(r); scene.goTo(1); };
        g.setAttribute("role", "button");
        g.setAttribute("tabindex", "0");
        g.setAttribute("aria-label", "Move the target to: " + name);
        g.addEventListener("click", pick);
        g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
      }
      svg.append(g);
      return g;
    });
    svg.append(sv("rect", { class: "outer", x: X, y: Y, width: CW * 3, height: CH * 3 }));
    const gaps = DOORS.map(([a, b]) => [(mid(a)[0] + mid(b)[0]) / 2, (mid(a)[1] + mid(b)[1]) / 2, mid(a)[1] === mid(b)[1]]);
    gaps.forEach(([x, y, side]) => svg.append(sv("rect", side ? { class: "door", x: x - 2.5, y: y - 15, width: 5, height: 30 } : { class: "door", x: x - 15, y: y - 2.5, width: 30, height: 5 })));
    const trail = sv("path", { class: "trail" }), trail2 = sv("path", { class: "trail out" });
    svg.append(trail, trail2);
    DOORS.forEach(([a, b], k) => {
      const cost = 1 + (POWER[a] || 0) + (POWER[b] || 0);
      const [x, y] = gaps[k];
      const g = sv("g", { class: "cost" + (cost > 1 ? " high" : "") });
      g.append(sv("circle", { cx: x, cy: y, r: 9 }), sv("text", { x, y: y + 4, "text-anchor": "middle" }, cost));
      svg.append(g);
    });

    const body = (cls) => {
      const g = sv("g", { class: cls });
      g.append(sv("circle", { cy: -10, r: 6 }), sv("path", { d: "M-9 12C-9 -1 -5 -3 0 -3S9 -1 9 12Z" }));
      return g;
    };
    const foes = {};
    Object.keys(POWER).forEach((r) => {
      const g = body("foe"), [x, y] = mid(+r);
      g.append(sv("text", { x: 0, y: 26, "text-anchor": "middle" }, "power " + POWER[r]));
      place(g, [x + 32, y + 6]);
      svg.append(g);
      foes[r] = g;
    });
    const target = sv("g", { class: "target-person" });
    target.append(body("vip"), sv("path", { class: "flag", d: "M12 12V-18L26 -12L12 -6" }));
    const hero = sv("g", { class: "hero-person" });
    hero.append(sv("path", { class: "cape", d: "M-4 -3C-14 2 -15 9 -16 14L-5 12Z" }), body("man"), sv("path", { class: "mask", d: "M-1 -12H7V-9H-1Z" }));
    svg.append(target, hero);

    let there, out;
    function aim(r) {
      there = search(START, [r], []);
      out = search(r, EXITS, there.path);
      rooms.forEach((g, k) => g.classList.toggle("goal", k === r));
      const line = (p) => "M" + p.map((q) => mid(q).join(" ")).join("L");
      trail.setAttribute("d", line(there.path));
      trail2.setAttribute("d", line(out.path));
      place(target, [mid(r)[0] - 34, mid(r)[1] + 8]);
      steps[1].says = `${there.order.length} rooms explored`;
      steps[2].says = `${ROOMS[r]} reached, cost ${there.cost}`;
      steps[3].says = `out through: ${ROOMS[out.path[out.path.length - 1]]}`;
      steps[2].ms = walk(there.path) + 1100;
      steps[3].ms = walk(out.path) + 2200;
    }
    const walk = (p) => (p.length - 1) * 620;
    aim(5);
    scene.onShow = (n) => {
      rooms.forEach((g, r) => {
        const o = there.order.indexOf(r);
        g.style.setProperty("--w", n === 1 ? o * 0.22 + "s" : "0s");
        g.classList.toggle("seen", n === 1 && o >= 0);
      });
      trail.classList.toggle("on", n === 2);
      trail2.classList.toggle("on", n === 3);
      Object.keys(foes).forEach((r) => {
        const at = there.path.indexOf(+r);
        foes[r].style.setProperty("--w", n === 2 && at > 0 ? at * 0.62 + "s" : "0s");
        foes[r].classList.toggle("gone", (n >= 2 && at > 0) || (n === 3 && out.path.includes(+r)));
      });
      target.classList.toggle("gone", n === 3);
      hero.classList.toggle("done", n === 3);
      stop(hero);
      if (n < 2) place(hero, mid(START));
      else {
        const p = n === 2 ? there.path : out.path;
        drive(hero, p.map(mid), walk(p));
      }
    };
    return scene;
  }

  // ---------- document analyzer: a question answered from a PDF ----------
  function documents() {
    const steps = [
      { name: "Upload", tool: "pypdf", says: "PDF split page by page", ms: 2400 },
      { name: "Search", tool: "ChromaDB", says: "3 nearest chunks found", ms: 3000 },
      { name: "Answer", tool: "LLM", says: "answer written with a citation", ms: 3800 },
      { name: "Check", tool: "PDFium", says: "cited page opened", ms: 3800 },
      { name: "Refuse", tool: "LLM", says: "not in the documents, so no guess", ms: 4400 },
    ];
    const svg = canvas("Illustration of the document analyzer: a PDF is split page by page, a question finds the three nearest chunks, the answer cites page 2, the citation opens that page with the sentence highlighted, and a question the PDF does not answer is refused.");

    // the PDF: four small pages
    svg.append(sv("text", { class: "name", x: 16, y: 26 }, "contract.pdf"));
    const PAGES = [[16, 38], [104, 38], [16, 164], [104, 164]];
    PAGES.forEach(([x, y], n) => {
      const g = item(sv("g"), 0, null, 0.15 + n * 0.25);
      g.append(sv("rect", { class: "sheet", x, y, width: 78, height: 98 }), sv("text", { class: "small", x: x + 39, y: y + 111, "text-anchor": "middle" }, "page " + (n + 1)));
      [58, 50, 60, 36, 58, 54, 60, 44].forEach((w, k) => g.append(sv("rect", { class: "ink", x: x + 9, y: y + 11 + k * 10.5, width: w, height: 4, rx: 2 })));
      svg.append(g);
    });
    // the three chunks that are nearest to the question
    [[108, 44, 1], [108, 86, 1.25], [20, 191, 1.5]].forEach(([x, y, wait]) => svg.append(item(sv("rect", { class: "hitbox", x, y, width: 70, height: 36, rx: 2 }), 1, 2, wait)));
    svg.append(item(sv("path", { class: "pull", d: "M178 62C200 62 196 142 216 142" }), 1, 2, 1.7));

    // page 2, opened from the citation
    const open = item(sv("g"), 3, 3, 0.7);
    open.append(sv("rect", { class: "sheet", x: 10, y: 10, width: 180, height: 270 }), sv("text", { class: "name", x: 24, y: 34 }, "contract.pdf"), sv("text", { class: "small", x: 176, y: 34, "text-anchor": "end" }, "page 2"));
    [[50, 150], [63, 138], [76, 150], [89, 92], [186, 150], [199, 142], [212, 150], [225, 70], [245, 150], [258, 116]].forEach(([y, w]) => open.append(sv("rect", { class: "ink", x: 24, y, width: w, height: 5, rx: 2 })));
    open.append(sv("rect", { class: "hitbox", x: 18, y: 106, width: 164, height: 66, rx: 2 }));
    ["Either party may end", "this contract by giving", "30 days of notice."].forEach((t, k) => open.append(sv("text", { class: "said reply", x: 26, y: 126 + k * 18 }, t)));
    svg.append(open);

    // the chat
    svg.append(sv("rect", { class: "card", x: 204, y: 10, width: 206, height: 270, rx: 4 }), sv("text", { class: "small", x: 218, y: 32 }, "chat"));
    const ask = (text, from, to) => {
      const g = item(sv("g"), from, to, 0.2);
      g.append(sv("rect", { class: "ask", x: 226, y: 46, width: 172, height: 34, rx: 6 }), sv("text", { class: "said", x: 238, y: 67 }, text));
      svg.append(g);
    };
    const reply = (lines, from, to, wait) => lines.forEach((t, row) => {
      const text = sv("text", { class: "said reply", x: 230, y: 131 + row * 18 });
      t.split(" ").forEach((w, k) => text.append(item(sv("tspan", w === "[1]" ? { class: "cite" } : {}, (k ? " " : "") + w), from, to, wait + (row * 4 + k) * 0.22)));
      svg.append(text);
    });

    ask("What is the notice period?", 1, 3);
    svg.append(item(sv("rect", { class: "bubble", x: 216, y: 108, width: 182, height: 58, rx: 6 }), 1, 3, 1.7), item(sv("text", { class: "name", x: 230, y: 140 }, "..."), 1, 1, 1.9));
    reply(["The notice period is", "30 days. [1]"], 2, 3, 0.2);
    svg.append(item(sv("text", { class: "small ok", x: 218, y: 186 }, "[1] contract.pdf, page 2"), 2, 3, 1.8));
    // the visitor clicks on the citation
    svg.append(item(sv("circle", { class: "tap", cx: 294, cy: 145, r: 12 }), 3, 3, 0.2));

    ask("Is parking included?", 4, 4);
    svg.append(item(sv("rect", { class: "bubble", x: 216, y: 108, width: 182, height: 76, rx: 6 }), 4, 4, 0.7));
    reply(["The documents do not", "contain an answer to", "this question."], 4, 4, 0.9);
    svg.append(item(sv("text", { class: "small", x: 218, y: 204 }, "no sources"), 4, 4, 3.2));
    return { svg, steps, rest: 3, caption: "The answer cites its page, or the app says it is not there. Illustration." };
  }

  const SCENES = { "game-agent": gameAgent, "bid-and-go": auction, ridemate: rides, pathfinding: building, "document-analyzer": documents };
  window.projectScene = (id, label) => (SCENES[id] ? player(SCENES[id](), label) : null);
})();
