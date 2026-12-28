// The commands. Each one is a plain object: it never touches the system, it
// only builds a piece of the page. Everything is added with textContent, so
// whatever a visitor types can never become HTML.
(() => {
  const C = window.CONTENT;

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const btn = (label, command, cls = "cmd") => {
    const b = el("button", cls, label);
    b.type = "button";
    b.dataset.cmd = command;
    return b;
  };
  const link = (label, href) => {
    const a = el("a", "link", label);
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener";
    return a;
  };
  const chips = (items) => {
    const d = el("div", "chips");
    items.forEach((t) => d.append(el("span", "chip", t)));
    return d;
  };
  const box = (...kids) => {
    const d = el("div", "result");
    kids.forEach((k) => k && d.append(k));
    return d;
  };
  const hint = (text, ...cmds) => {
    const p = el("p", "hint", text + (cmds.length ? " " : ""));
    cmds.forEach((c, i) => {
      p.append(btn(c, c, "cmd inline"));
      if (i < cmds.length - 1) p.append(document.createTextNode(" "));
    });
    return p;
  };
  const timeline = (items) => {
    const ol = el("ol", "timeline");
    items.forEach((i) => {
      const li = el("li");
      li.append(el("p", "when", i.when), el("p", "what", i.title));
      if (i.place) li.append(el("p", "where", i.place));
      if (i.text) li.append(el("p", "line", i.text));
      ol.append(li);
    });
    return ol;
  };

  // ---- activity graph: reads contributions.json, which a daily GitHub Action keeps up to date ----
  const DATA_URL =
    location.hostname === "localhost" || location.hostname === "127.0.0.1"
      ? "contributions.json"
      : "https://raw.githubusercontent.com/JoaoGuerra16/JoaoGuerra16/main/contributions.json";
  const SVG_NS = "http://www.w3.org/2000/svg";
  const svgEl = (tag, attrs) => {
    const e = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, v));
    return e;
  };
  let activityData = null;
  const loadActivity = () =>
    activityData
      ? Promise.resolve(activityData)
      : fetch(DATA_URL)
          .then((r) => {
            if (!r.ok) throw new Error(r.status);
            return r.json();
          })
          .then((d) => (activityData = d));

  const prettyDate = (iso) =>
    new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  const countText = (n) => (n === 0 ? "No contributions" : n === 1 ? "1 contribution" : n + " contributions");

  function drawActivity(data) {
    const CELL = 12, GAP = 3, LEFT = 32, TOP = 22, STEP = CELL + GAP;
    const days = data.days;
    const start = new Date(days[0][0] + "T12:00:00");
    start.setDate(start.getDate() - start.getDay()); // the Sunday that starts the first column
    const col = (iso) => Math.floor((new Date(iso + "T12:00:00") - start) / 864e5 / 7);
    const weeks = col(days[days.length - 1][0]) + 1;
    const W = LEFT + weeks * STEP;
    const H = TOP + 7 * STEP;

    const wrap = el("div", "activity");
    const scroll = el("div", "graph-scroll");
    const tip = el("div", "tip");
    tip.hidden = true;
    const s = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: "img", "aria-label": `${data.total} contributions on GitHub in the last year. Hover over a day to see its count.` });

    const label = (x, y, text) => {
      const t = svgEl("text", { x, y, class: "gtext" });
      t.textContent = text;
      s.append(t);
    };
    [["Mon", 1], ["Wed", 3], ["Fri", 5]].forEach(([t, r]) => label(0, TOP + r * STEP + CELL - 2, t));

    let month = -1;
    days.forEach(([iso, count, level]) => {
      const d = new Date(iso + "T12:00:00");
      const x = LEFT + col(iso) * STEP;
      const y = TOP + d.getDay() * STEP;
      if (d.getDay() === 0 && d.getDate() <= 7 && d.getMonth() !== month) {
        label(x, TOP - 8, d.toLocaleDateString("en-GB", { month: "short" }));
        month = d.getMonth();
      }
      const r = svgEl("rect", { x, y, width: CELL, height: CELL, rx: 3, class: "g g" + level, "data-n": count, "data-d": iso });
      s.append(r);
    });

    const show = (r) => {
      const box = r.getBoundingClientRect();
      const base = wrap.getBoundingClientRect();
      tip.textContent = `${countText(+r.dataset.n)} on ${prettyDate(r.dataset.d)}`;
      tip.hidden = false;
      tip.style.left = box.left - base.left + box.width / 2 + "px";
      tip.style.top = box.top - base.top - 8 + "px";
    };
    s.addEventListener("pointerover", (e) => e.target.classList.contains("g") && show(e.target));
    s.addEventListener("pointerdown", (e) => e.target.classList.contains("g") && show(e.target));
    s.addEventListener("pointerleave", () => (tip.hidden = true));
    scroll.addEventListener("scroll", () => (tip.hidden = true));
    scroll.append(s);

    const legend = el("div", "legend");
    legend.append(el("span", null, "Less"));
    for (let i = 0; i < 5; i++) legend.append(el("span", "swatch g" + i));
    legend.append(el("span", null, "More"));

    const active = days.filter((d) => d[1] > 0).length;
    const best = days.reduce((a, b) => (b[1] > a[1] ? b : a));
    const stats = [el("p", "line", `${data.total} contributions in the last year, on ${active} different days.`)];
    if (best[1] > 0) stats.push(el("p", "line", `Busiest day: ${countText(best[1])} on ${prettyDate(best[0])}.`));

    wrap.append(...stats, scroll, tip, legend, el("p", "hint", "Hover over a day (or tap it) to see how much I committed."));
    requestAnimationFrame(() => (scroll.scrollLeft = scroll.scrollWidth)); // show the newest weeks first on small screens
    return wrap;
  }

  const ids = C.projects.map((p) => p.id);

  function findProject(query) {
    const q = (query || "").toLowerCase();
    if (!q) return null;
    return (
      C.projects.find((p) => p.id === q) ||
      C.projects.find((p) => p.name.toLowerCase() === q) ||
      C.projects.find((p) => p.id.startsWith(q) || p.name.toLowerCase().startsWith(q)) ||
      null
    );
  }

  function projectCard(p) {
    const card = el("div", "project");
    const head = el("div", "project-head");
    head.append(el("h3", "title", p.name));
    if (p.status) head.append(el("span", "badge", p.status));
    card.append(head, el("p", "line", p.summary));
    if (p.problem) card.append(el("p", "line", "Problem: " + p.problem));
    (p.details || []).forEach((d) => card.append(el("p", "line", d)));
    if (p.features) {
      const ul = el("ul", "features");
      p.features.forEach((f) => ul.append(el("li", null, f)));
      card.append(el("p", "label", "Features"), ul);
    }
    card.append(el("p", "label", "Stack"), chips(p.stack));
    const links = el("p", "links");
    links.append(link("GitHub", p.github));
    if (p.demo) links.append(link("Live demo", p.demo));
    card.append(links);
    return card;
  }

  const open = (href) => {
    const a = document.createElement("a");
    a.href = href;
    a.download = "";
    document.body.append(a);
    a.click();
    a.remove();
  };

  // name -> { about, run(args) -> { node, next } }
  const commands = {
    help: {
      about: "Show every command",
      run() {
        const list = el("div", "table");
        const rows = [
          ["about", "Who I am"],
          ["projects", "Featured projects"],
          ["project <id>", "Details of one project", "project bid-and-go"],
          ["experience", "Work experience, as a timeline"],
          ["education", "Education, as a timeline"],
          ["skills", "Technologies and languages"],
          ["activity", "My GitHub activity, day by day"],
          ["resume", "Download my CV (PDF)"],
          ["contact", "LinkedIn and GitHub"],
          ["clear", "Clear the console"],
        ];
        rows.forEach(([name, text, run]) => {
          const row = el("div", "row");
          row.append(btn(name, run || name), el("span", "desc", text));
          list.append(row);
        });
        return {
          node: box(list, hint("Tip: Up and Down bring back earlier commands, and Tab completes a name. There are a few hidden commands too.")),
          next: ["about", "projects", "skills"],
        };
      },
    },

    about: {
      about: "Who I am",
      run() {
        return { node: box(...C.about.map((t) => el("p", "line", t))), next: ["projects", "experience", "resume"] };
      },
    },

    projects: {
      about: "Featured projects",
      run() {
        const list = el("div", "projects");
        C.projects.forEach((p) => {
          const b = btn("", "project " + p.id, "item");
          const top = el("span", "item-top");
          top.append(el("span", "item-name", p.name));
          if (p.status) top.append(el("span", "badge", p.status));
          b.append(top, el("span", "item-text", p.summary));
          list.append(b);
        });
        return { node: box(list, hint("Click a project, or type project <id>.")), next: ["experience", "skills", "resume"] };
      },
    },

    project: {
      about: "Details of one project",
      run(args) {
        const p = findProject(args[0]);
        if (!p) {
          const msg = args[0] ? `No project called "${args[0]}".` : "Which project? Pick one:";
          return { node: box(el("p", "line", msg)), next: ids.map((i) => "project " + i), error: !!args[0] };
        }
        const others = ids.filter((i) => i !== p.id).map((i) => "project " + i);
        return { node: box(projectCard(p)), next: ["projects", ...others.slice(0, 3)] };
      },
    },

    experience: {
      about: "Work experience",
      run() {
        return { node: box(timeline(C.experience), hint("See also", "education")), next: ["education", "skills", "projects"] };
      },
    },

    education: {
      about: "Education",
      run() {
        return { node: box(timeline(C.education), hint("See also", "experience")), next: ["experience", "skills", "contact"] };
      },
    },

    skills: {
      about: "Technologies and languages",
      run() {
        const list = el("div", "skills");
        C.skills.forEach(([label, items]) => {
          const row = el("div", "skill-row");
          row.append(el("span", "label", label), chips(items));
          list.append(row);
        });
        return { node: box(list), next: ["projects", "resume", "contact"] };
      },
    },

    activity: {
      about: "GitHub activity",
      run() {
        const slot = box(el("p", "hint", "Loading activity..."));
        loadActivity()
          .then((d) => slot.replaceChildren(drawActivity(d)))
          .catch(() => {
            const p = el("p", "line", "I could not load the activity right now. You can see it on ");
            p.append(link("my GitHub profile", C.github), document.createTextNode("."));
            slot.replaceChildren(p);
          });
        return { node: slot, next: ["projects", "contact", "resume"] };
      },
    },

    resume: {
      about: "Download my CV",
      run() {
        open(C.cv);
        const p = el("p", "line", "Downloading " + C.cv + ". If nothing happens, ");
        p.append(link("open it here", C.cv), document.createTextNode("."));
        return { node: box(p), next: ["contact", "projects"] };
      },
    },

    contact: {
      about: "LinkedIn and GitHub",
      run() {
        const list = el("div", "table");
        [["LinkedIn", C.linkedin], ["GitHub", C.github]].forEach(([name, href]) => {
          const row = el("div", "row");
          row.append(el("span", "label", name), link(href.replace("https://", ""), href));
          list.append(row);
        });
        return { node: box(list), next: ["resume", "projects"] };
      },
    },

    // Hidden commands. They only use facts that are already on this page.
    whoami: {
      hidden: true,
      about: "",
      run() {
        return {
          node: box(el("p", "line", "visitor, on João's portfolio. As for João: a software developer with a degree in Computer Engineering, working full-stack and putting AI into real applications.")),
          next: ["about", "projects"],
        };
      },
    },

    neofetch: {
      hidden: true,
      about: "",
      run() {
        const wrap = el("div", "neo");
        wrap.append(el("div", "neo-logo", "JG"));
        const info = el("div", "neo-info");
        const get = (label) => C.skills.find((s) => s[0] === label)[1].join(", ");
        [
          ["Name", C.name],
          ["Role", "Software developer"],
          ["Degree", "Computer Engineering"],
          ["Languages", get("Languages")],
          ["Back end", get("Back end")],
          ["AI", get("AI")],
          ["Speaks", get("Spoken languages")],
        ].forEach(([k, v]) => {
          const row = el("p", "neo-row");
          row.append(el("span", "neo-key", k), el("span", null, v));
          info.append(row);
        });
        wrap.append(info);
        return { node: box(wrap), next: ["skills", "projects"] };
      },
    },

    coffee: {
      hidden: true,
      about: "",
      run() {
        return {
          node: box(el("p", "line", "☕ Brewing... done. Strong, no sugar."), el("p", "hint", "(This console runs no real commands, so no coffee was actually made.)")),
          next: ["projects", "contact"],
        };
      },
    },

    "sudo hire joao": {
      hidden: true,
      about: "",
      run() {
        const p = el("p", "line", "[sudo] password for visitor: ********");
        const q = el("p", "line", "Command accepted, but this one needs João's own approval. The fastest way to reach him is LinkedIn.");
        return { node: box(p, q), next: ["contact", "resume"] };
      },
    },
  };

  const aliases = { "?": "help", ls: "projects", cv: "resume", about_me: "about" };

  window.CONSOLE = { commands, aliases, ids, findProject, el };
})();
