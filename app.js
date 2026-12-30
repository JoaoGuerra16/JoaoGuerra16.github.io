// Draws the pages from content.js. Everything is built with textContent, so no
// text from content.js is ever read as HTML.
(function () {
  const C = window.CONTENT;
  const SVG = "http://www.w3.org/2000/svg";
  const page = document.body.dataset.page;

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const a = (text, href, cls, external) => {
    const e = el("a", cls, text);
    e.href = href;
    if (external) {
      e.target = "_blank";
      e.rel = "noopener";
    }
    return e;
  };
  const sv = (tag, attrs) => {
    const e = document.createElementNS(SVG, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, v));
    return e;
  };
  const tags = (list) => {
    const d = el("div", "tags");
    list.forEach((t) => d.append(el("span", null, t)));
    return d;
  };
  const reveal = (node, delay) => {
    node.classList.add("rv");
    if (delay) node.style.setProperty("--d", delay + "s");
    return node;
  };
  const home = (hash) => (page === "home" ? hash : "index.html" + hash);

  // ---------- diagram ----------
  let diagramCount = 0;
  function diagram(spec) {
    const W = 216, H = 88, BW = 176, BH = 52;
    const cols = Math.max(...spec.nodes.map((n) => n.col)) + 1;
    const rows = Math.max(...spec.nodes.map((n) => n.row)) + 1;
    const id = "arrow" + ++diagramCount;
    const svg = sv("svg", { viewBox: `0 0 ${cols * W} ${rows * H}`, class: "flow", role: "img", "aria-label": spec.alt });
    svg.style.maxWidth = cols * W + "px";
    svg.style.margin = "0 auto";
    const defs = sv("defs");
    const m = sv("marker", { id, viewBox: "0 0 8 8", refX: 7, refY: 4, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" });
    m.append(sv("path", { d: "M0 0L8 4L0 8z", fill: "#1f5f8b" }));
    defs.append(m);
    svg.append(defs);

    const node = {};
    spec.nodes.forEach((n) => (node[n.id] = { ...n, x: n.col * W + (W - BW) / 2, y: n.row * H + (H - BH) / 2 }));

    spec.edges.forEach(([from, to, both]) => {
      const p = node[from], q = node[to];
      let d;
      if (p.row === q.row) {
        const right = q.col > p.col;
        d = `M${p.x + (right ? BW : 0)} ${p.y + BH / 2}H${q.x + (right ? 0 : BW)}`;
      } else if (p.col === q.col) {
        const down = q.row > p.row;
        d = `M${p.x + BW / 2} ${p.y + (down ? BH : 0)}V${q.y + (down ? 0 : BH)}`;
      } else {
        const right = q.col > p.col;
        const x1 = p.x + (right ? BW : 0), x2 = q.x + (right ? 0 : BW);
        d = `M${x1} ${p.y + BH / 2}H${(x1 + x2) / 2}V${q.y + BH / 2}H${x2}`;
      }
      const path = sv("path", { d, class: "a", "marker-end": `url(#${id})` });
      if (both) path.setAttribute("marker-start", `url(#${id})`);
      svg.append(path);
    });

    spec.nodes.forEach((n) => {
      const p = node[n.id];
      const g = sv("g", { class: "n" });
      g.append(sv("rect", { class: "b", x: p.x, y: p.y, width: BW, height: BH, rx: 3 }));
      const t = sv("text", { class: "t", x: p.x + 12, y: p.y + 22 });
      t.textContent = n.label;
      const s = sv("text", { class: "s", x: p.x + 12, y: p.y + 39 });
      s.textContent = n.sub;
      g.append(t, s);
      svg.append(g);
    });
    // each box and arrow appears in turn
    [...svg.children].filter((c) => c.tagName !== "defs").forEach((c, i) => c.style.setProperty("--i", i));
    return svg;
  }
  const figure = (spec, label) => {
    const f = el("figure");
    f.append(diagram(spec));
    const cap = el("figcaption");
    cap.append(el("b", null, label), document.createTextNode(" · " + spec.caption));
    f.append(cap);
    return f;
  };

  // ---------- header and footer ----------
  function buildHeader() {
    const header = document.getElementById("top");
    const wrap = el("div", "wrap");
    wrap.append(a(C.name, home("#"), "brand"));
    const nav = el("nav");
    nav.setAttribute("aria-label", "Main");
    const items = [["Projects", "#projects"], ["Experience", "#experience"], ["Education", "#education"], ["Skills", "#skills"]];
    if (C.certifications.length) items.push(["Certifications", "#certifications"]);
    items.push(["Contact", "#contact"]);
    items.forEach(([t, h]) => nav.append(a(t, home(h))));
    const cv = a("CV", C.cv, "btn");
    cv.setAttribute("download", "");
    nav.append(cv);
    wrap.append(nav);
    header.append(wrap);
  }
  function buildFooter() {
    const f = document.getElementById("foot");
    const w = el("div", "wrap", C.name + " · Software engineering and AI");
    f.append(w);
  }

  // ---------- sections ----------
  const section = (id, num, title, sub) => {
    const s = el("section");
    s.id = id;
    reveal(s);
    s.append(el("div", "label", num), el("h2", null, title));
    if (sub) s.append(el("p", "sub", sub));
    return s;
  };
  const timeline = (list) => {
    const d = el("div", "entries");
    list.forEach((e) => {
      const x = el("div", "entry");
      x.append(el("div", "when", e.when));
      const body = el("div");
      body.append(el("h3", null, e.title), el("div", "place", e.place));
      if (e.text) body.append(el("p", null, e.text));
      x.append(body);
      d.append(x);
    });
    return d;
  };

  function buildHome() {
    const main = document.getElementById("main");

    // hero
    const hero = el("div", "hero");
    const left = el("div");
    const lab = reveal(el("div", "label"), 0.05);
    lab.append(el("span", "live"), document.createTextNode("Software engineering · Artificial intelligence"));
    const abs = reveal(el("div", "abstract"), 0.35);
    abs.append(el("div", "label", "About"), el("p", null, C.about));
    const act = reveal(el("div", "actions"), 0.45);
    act.append(a("View projects", "#projects", "btn fill"));
    const dl = a("Download CV", C.cv, "btn");
    dl.setAttribute("download", "");
    act.append(dl);
    left.append(lab, reveal(el("h1", null, C.name), 0.15), reveal(el("p", "role", C.role), 0.25), abs, act);
    const featured = C.projects.find((p) => p.id === "game-agent"); // the scene illustrates this project
    const fig = reveal(window.projectScene(featured.id, "Fig. 1"), 0.3);
    const more = a("See how it works →", "project.html?p=" + featured.id, "figlink");
    fig.append(more);
    hero.append(left, fig);
    main.append(hero);

    // contents
    const toc = reveal(el("div", "toc"));
    const entries = [
      ["Projects", C.projects.length + " projects", "#projects"],
      ["Experience", C.experience.length + " roles", "#experience"],
      ["Education", C.education.length + " programmes", "#education"],
      ["Skills", C.skills.length - 1 + " areas", "#skills"],
    ];
    if (C.certifications.length) entries.push(["Certifications", "Original certificates", "#certifications"]);
    entries.push(["Contact", "LinkedIn · GitHub · CV", "#contact"]);
    toc.style.gridTemplateColumns = `repeat(${entries.length}, 1fr)`;
    entries.forEach(([t, s, h], i) => {
      const x = a("", h);
      x.append(el("span", "n", String(i + 1).padStart(2, "0")), el("strong", null, t), el("span", null, s));
      toc.append(x);
    });
    main.append(toc);

    // projects
    const sp = section("projects", "01", "Projects", "Each project has its own page with an architecture diagram and the technical decisions.");
    const rows = el("div", "rows");
    C.projects.forEach((p, i) => {
      const r = a("", "project.html?p=" + p.id, "row");
      r.append(el("span", "n", "P" + (i + 1)));
      const body = el("div");
      const h = el("h3", null, p.name);
      if (p.status) h.append(el("em", "chip", p.status));
      body.append(h, el("p", null, p.summary), tags(p.stack));
      r.append(body, el("span", "go", "Open →"));
      rows.append(r);
    });
    sp.append(rows);
    main.append(sp);

    // experience, education
    const se = section("experience", "02", "Experience");
    se.append(timeline(C.experience));
    main.append(se);
    const sd = section("education", "03", "Education");
    sd.append(timeline(C.education));
    main.append(sd);

    // skills
    const sk = section("skills", "04", "Skills", "Choose a highlighted skill to see where I used it.");
    const grid = el("div", "skills");
    C.skills.forEach(([g, list]) => {
      const x = el("div", "skill");
      const box = tags([]);
      const used = el("div", "used");
      used.setAttribute("aria-live", "polite");
      list.forEach((name) => {
        const places = C.usedIn[name];
        if (!places) return box.append(el("span", null, name));
        const b = el("button", "usable", name);
        b.type = "button";
        b.setAttribute("aria-expanded", "false");
        b.addEventListener("click", () => {
          const open = b.getAttribute("aria-expanded") === "true";
          grid.querySelectorAll(".usable").forEach((o) => o.setAttribute("aria-expanded", "false"));
          grid.querySelectorAll(".used").forEach((o) => o.replaceChildren());
          if (open) return;
          b.setAttribute("aria-expanded", "true");
          used.append(el("span", null, "Used in"));
          places.forEach((id) => {
            const p = C.projects.find((q) => q.id === id);
            used.append(p ? a(p.name + " →", "project.html?p=" + id) : a("MITMYNID internship ↑", "#experience"));
          });
        });
        box.append(b);
      });
      const right = el("div");
      right.append(box, used);
      x.append(el("div", "when", g), right);
      grid.append(x);
    });
    sk.append(grid);
    main.append(sk);

    // certifications (only when there are some)
    if (C.certifications.length) {
      const sc = section("certifications", "05", "Certifications", "Each entry opens the original certificate.");
      const g = el("div", "certs");
      C.certifications.forEach((c) => {
        const x = el("div", "cert");
        x.append(el("strong", null, c.name), el("div", "place", [c.issuer, c.year].filter(Boolean).join(" · ")));
        x.append(a("View original →", c.file || c.url, "go", true));
        g.append(x);
      });
      sc.append(g);
      main.append(sc);
    }

    // contact
    const sct = section("contact", C.certifications.length ? "06" : "05", "Contact", "The quickest way to reach me.");
    const acts = el("div", "actions");
    acts.append(a("LinkedIn", C.linkedin, "btn fill", true), a("GitHub", C.github, "btn", true));
    const d2 = a("Download CV", C.cv, "btn");
    d2.setAttribute("download", "");
    acts.append(d2);
    sct.append(acts);
    main.append(sct);
  }

  function buildProject() {
    const main = document.getElementById("main");
    const id = new URLSearchParams(location.search).get("p");
    const i = C.projects.findIndex((p) => p.id === id);
    if (i < 0) {
      const s = el("section", "plain");
      s.append(el("h1", null, "Project not found"), a("Back to all projects", "index.html#projects", "btn fill"));
      main.append(s);
      document.title = "Project not found · " + C.name;
      return;
    }
    const p = C.projects[i];
    document.title = p.name + " · " + C.name;

    main.append(a("← All projects", "index.html#projects", "back"));
    const head = el("div", "phead");
    const lab = el("div", "label", "Project " + (i + 1) + " of " + C.projects.length);
    const h1 = el("h1", null, p.name);
    head.append(lab, h1);
    if (p.status) head.append(el("span", "chip big", p.status));
    main.append(head);

    const grid = el("div", "pgrid");
    const left = el("div");
    left.append(el("p", "lead", p.summary));
    p.details.forEach((t) => left.append(el("p", "muted", t)));
    left.append(el("div", "label sp", "Stack"), tags(p.stack));
    const links = el("div", "actions sp");
    links.append(a("View the code", p.github, "btn fill", true));
    if (p.demo) links.append(a("Live demo", p.demo, "btn", true));
    left.append(links);

    const right = el("div");
    const scene = window.projectScene(p.id, "Fig. 1");
    right.append(scene || figure(p.diagram, "Fig. 1"));
    grid.append(left, right);
    main.append(grid);

    if (scene) {
      const arch = reveal(el("section", "arch"));
      arch.append(el("div", "label", "Architecture"), el("h2", null, "How the parts connect"), figure(p.diagram, "Fig. 2"));
      main.append(arch);
    }

    const dec = el("section", "decisions");
    reveal(dec);
    dec.append(el("div", "label", "Technical decisions"), el("h2", null, "How it was built"));
    const ol = el("ol");
    p.decisions.forEach((d) => {
      const li = el("li");
      const body = el("div");
      body.append(el("strong", null, d.title), el("p", null, d.text));
      li.append(body);
      ol.append(li);
    });
    dec.append(ol);
    main.append(dec);

    const pn = el("div", "pn");
    const prev = C.projects[i - 1], next = C.projects[i + 1];
    if (prev) pn.append(a("← " + prev.name, "project.html?p=" + prev.id, "pnl"));
    else pn.append(el("span"));
    if (next) pn.append(a(next.name + " →", "project.html?p=" + next.id, "pnl r"));
    main.append(pn);
  }

  buildHeader();
  page === "home" ? buildHome() : buildProject();
  buildFooter();

  // ---------- motion ----------
  const io = new IntersectionObserver(
    (es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }),
    { threshold: 0.12 }
  );
  document.querySelectorAll(".rv").forEach((n) => { if (!n.closest(".hero")) io.observe(n); });

  if (page === "home") {
    const links = {};
    document.querySelectorAll("nav a[href^='#']").forEach((n) => (links[n.getAttribute("href").slice(1)] = n));
    // Mark the section being read. The last one is too short to reach the middle of
    // the screen, so the end of the page counts as Contact. A clicked link stays
    // marked until the visitor scrolls.
    let picked = null;
    const mark = () => {
      const doc = document.documentElement;
      const ids = Object.keys(links).filter((k) => document.getElementById(k));
      const atEnd = innerHeight + scrollY >= doc.scrollHeight - 4;
      const now = picked || (atEnd ? ids[ids.length - 1] : ids.filter((k) => document.getElementById(k).getBoundingClientRect().top <= innerHeight * 0.45).pop());
      ids.forEach((k) => links[k].classList.toggle("on", k === now));
    };
    Object.keys(links).forEach((k) => links[k].addEventListener("click", () => { picked = k; mark(); }));
    ["wheel", "touchmove", "keydown", "pointerdown"].forEach((t) => addEventListener(t, () => { picked = null; }, { passive: true }));
    addEventListener("scroll", mark, { passive: true });
    addEventListener("resize", mark);
    mark();
  }
})();
