// The console itself: reads a line, finds the command, draws the answer.
// It keeps a history, completes names with Tab and offers clickable next steps.
(() => {
  const { commands, aliases, ids, el } = window.CONSOLE;

  const $ = (id) => document.getElementById(id);
  const screen = $("screen");
  const out = $("out");
  const form = $("form");
  const input = $("input");
  const nextbar = $("next");
  const tabs = $("tabs");

  const fine = matchMedia("(pointer: fine)").matches;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TABS = ["about", "projects", "experience", "education", "skills", "activity", "resume", "contact"];
  const NAMES = [...Object.keys(commands).filter((n) => !commands[n].hidden), "clear"];
  const START = ["about", "projects", "experience", "skills", "resume", "contact"];

  let history = [];
  let at = 0;
  let draft = "";

  const button = (label, command, cls) => {
    const b = el("button", cls, label);
    b.type = "button";
    b.dataset.cmd = command;
    return b;
  };

  TABS.forEach((t) => tabs.append(button(t, t, "tab")));

  function setNext(list) {
    nextbar.textContent = "";
    list.forEach((c) => nextbar.append(button(c, c, "next-btn")));
  }

  function setActive(name) {
    tabs.querySelectorAll(".tab").forEach((t) => {
      const on = t.dataset.cmd === name;
      t.classList.toggle("active", on);
      if (on) t.setAttribute("aria-current", "true");
      else t.removeAttribute("aria-current");
    });
  }

  function distance(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++)
      for (let j = 1; j <= b.length; j++)
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }

  function closest(word) {
    let best = null;
    let score = 3;
    [...NAMES, ...Object.keys(aliases)].forEach((n) => {
      const s = n.startsWith(word) && word.length > 1 ? 0 : distance(word, n);
      if (s < score) {
        score = s;
        best = aliases[n] || n;
      }
    });
    return best;
  }

  function echoLine(text) {
    const line = el("div", "echo");
    line.append(el("span", "ps", "❯"), el("span", "typed", text));
    return line;
  }

  function show(block) {
    out.append(block);
    const top = block.offsetTop - 8;
    screen.scrollTo({ top, behavior: calm ? "auto" : "smooth" });
  }

  function run(raw) {
    const text = raw.trim().replace(/\s+/g, " ");
    if (!text) return;
    if (history[history.length - 1] !== text) history.push(text);
    at = history.length;
    draft = "";

    const lower = text.toLowerCase();
    if (lower === "clear" || lower === "cls") {
      out.textContent = "";
      screen.scrollTop = 0;
      setNext(START);
      setActive("");
      return;
    }

    let name = lower;
    let args = [];
    if (!commands[lower]) {
      const parts = lower.split(" ");
      name = aliases[parts[0]] || parts[0];
      args = parts.slice(1);
    }

    const block = el("div", "block");
    block.append(echoLine(text));

    const cmd = commands[name];
    if (!cmd) {
      const result = el("div", "result");
      result.append(el("p", "line error", `Command not found: ${text.split(" ")[0]}`));
      const guess = closest(text.split(" ")[0].toLowerCase());
      const hint = el("p", "hint", guess ? "Did you mean " : "Try ");
      hint.append(button(guess || "help", guess || "help", "cmd inline"), document.createTextNode(guess ? "?" : " to see what is available."));
      result.append(hint);
      block.append(result);
      show(block);
      setNext(START);
      return;
    }

    const res = cmd.run(args);
    block.append(res.node);
    show(block);
    setNext(res.next || START);
    setActive(cmd.hidden || res.error ? "" : name === "project" ? "projects" : name);
  }

  function complete() {
    const v = input.value.toLowerCase().trimStart();
    const parts = v.split(" ");
    let pool;
    let base = "";
    let prefix;
    if (parts.length === 2 && parts[0] === "project") {
      pool = ids;
      base = "project ";
      prefix = parts[1];
    } else if (parts.length === 1) {
      pool = NAMES;
      prefix = parts[0];
    } else return;
    const hits = pool.filter((n) => n.startsWith(prefix));
    if (!hits.length) return;
    if (hits.length === 1) {
      input.value = base + hits[0] + (hits[0] === "project" ? " " : "");
    } else {
      input.value =
        base +
        hits.reduce((a, b) => {
          let i = 0;
          while (i < a.length && a[i] === b[i]) i++;
          return a.slice(0, i);
        });
      setNext(hits.map((h) => base + h));
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = input.value;
    input.value = "";
    run(v);
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!history.length) return;
      if (at === history.length) draft = input.value;
      at = Math.max(0, at - 1);
      input.value = history[at];
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (at >= history.length) return;
      at++;
      input.value = at === history.length ? draft : history[at];
    } else if (e.key === "Tab") {
      e.preventDefault();
      complete();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "l") {
      e.preventDefault();
      run("clear");
    }
  });

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cmd]");
    if (b) {
      run(b.dataset.cmd);
      if (fine) input.focus({ preventScroll: true });
    }
  });

  screen.addEventListener("click", (e) => {
    if (!fine || e.target.closest("a, button")) return;
    if (String(getSelection())) return;
    input.focus({ preventScroll: true });
  });

  // The first message: how to explore.
  const welcome = el("div", "block welcome");
  welcome.append(
    el("h1", "welcome-name", "João Guerra"),
    el("p", "welcome-role", "Software developer · full-stack · AI"),
    el("p", "line", "Welcome. This is an interactive console for exploring my work."),
    el("p", "line", "Click a command below, or type one and press Enter.")
  );
  const start = el("div", "start");
  START.forEach((c) => start.append(button(c, c, "cmd")));
  welcome.append(start, el("p", "hint", "Type help to see everything. Nothing here runs real commands: it only shows my portfolio."));
  out.append(welcome);
  setNext(START);

  if (fine) input.focus({ preventScroll: true });
})();
