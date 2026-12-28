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
