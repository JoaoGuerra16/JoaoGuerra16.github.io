// Search by meaning. A small language model runs in the visitor's browser and turns
// the question and every passage of content.js into vectors; the closest passages win.
// It only ever shows text that is already on the site, and the question stays on the
// page. Nothing is downloaded until the first search.
(function () {
  const C = window.CONTENT;
  const LIB = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.4.0";
  const MODEL = "Xenova/all-MiniLM-L6-v2";
  const REVISION = "751bff37182d3f1213fa05d7196b954e230abad9"; // pinned, so results do not change by themselves
  const CLOSE = 0.4; // below this similarity a passage is not a real match

  // ---------- passages, all taken from content.js ----------
  // `text` is what the visitor sees. `match` is what gets compared with the question:
  // usually the same text, or one of the `topics` that say what it is about.
  const home = (hash) => (document.body.dataset.page === "home" ? hash : "index.html" + hash);
  const passages = [];
  const add = (item, text, topics) => [text, ...(topics || [])].forEach((match) => passages.push({ item, text, match }));
  C.projects.forEach((p) => {
    const item = { name: p.name, kind: "Project", href: "project.html?p=" + p.id };
    add(item, p.summary, p.topics);
    p.details.forEach((t) => add(item, t));
    p.decisions.forEach((d) => add(item, d.text));
    add(item, "Built with " + p.stack.join(", ") + ".");
  });
  C.experience.forEach((e) => add({ name: `${e.title}, ${e.place}`, kind: "Experience", href: home("#experience") }, e.text, [...e.text.split(/(?<=\.) /), ...(e.topics || [])]));
  C.education.forEach((e) => add({ name: e.title, kind: "Education", href: home("#education") }, `${e.place}, ${e.when}.`, [e.title, ...(e.topics || [])]));
  C.skills.forEach(([group, list]) => add({ name: group, kind: "Skills", href: home("#skills") }, list.join(", ") + ".", [group]));
  add({ name: "Contact", kind: "Contact", href: home("#contact") }, "LinkedIn, GitHub and CV.", ["Contact, reach, hire"]);

  // the words that carry the question, without "has he worked with..."
  const COMMON = new Set("a an the and or has have had did does do is he she it i me my his him they their of in on to at with for from about what which where who how when any can could would this that you your are was were been know knows known worked work works working use used uses using ever tell show experience experienced joão guerra".split(" "));
  const words = (t) => (t.toLowerCase().match(/[\p{L}\p{N}#+.]+/gu) || []).map((w) => w.replace(/\.+$/, "")).filter((w) => w && !COMMON.has(w));
  const wordScore = (q, t) => {
    const want = words(q), have = new Set(words(t));
    return want.length ? want.filter((w) => have.has(w)).length / want.length : 0;
  };
  const notEnglish = (q) => /[ãõçáéíóúâêôà]/i.test(q.replace(/joão/gi, "")) || /\b(ele|com|que|sabe|tem|trabalhou|fez|quais|onde|como|uma?|projetos?)\b/i.test(q);

  // ---------- the model ----------
  let ready = null;
  const loadModel = (progress) => {
    if (!ready) {
      ready = (async () => {
        const { pipeline } = await import(LIB);
        const files = {};
        const extract = await pipeline("feature-extraction", MODEL, {
          revision: REVISION,
          dtype: "q8",
          progress_callback: (e) => {
            if (e.status !== "progress" || !e.total) return;
            files[e.file] = [e.loaded, e.total];
            const [l, t] = Object.values(files).reduce((s, f) => [s[0] + f[0], s[1] + f[1]], [0, 0]);
            progress(l, t);
          },
        });
        const embed = async (text) => (await extract(text, { pooling: "mean", normalize: true })).data.slice();
        for (const p of passages) p.vector = await embed(p.match);
        return embed;
      })();
      ready.catch(() => { ready = null; }); // let the next search try again
    }
    return ready;
  };
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);

  // best passage of each project, job, course or skill group
  const rank = (score) => {
    const best = new Map();
    passages.forEach((p) => {
      const r = score(p);
      if (r && r.rank > (best.get(p.item)?.rank ?? 0)) best.set(p.item, { item: p.item, text: p.text, ...r });
    });
    const list = [...best.values()].sort((a, b) => b.rank - a.rank);
    return list.filter((f) => f.rank >= list[0].rank * 0.6).slice(0, 3); // drop the ones far behind the best
  };

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };

  function finder() {
    const box = el("div", "finder");
    const form = el("form", "ask-form");
    form.setAttribute("role", "search");
    const input = el("input");
    Object.assign(input, { type: "search", maxLength: 200, required: true, autocomplete: "off", placeholder: "Ask in English" });
    input.setAttribute("aria-label", "Question about my work, in English");
    const go = el("button", "btn fill", "Search");
    form.append(input, go);

    const tries = el("div", "tries");
    [["Mobile apps", "Has he built a mobile app?"], ["Language models", "Experience with language models"], ["Security", "Does he know about security?"]].forEach(([label, q]) => {
      const b = el("button", "usable", label);
      b.type = "button";
      b.addEventListener("click", () => { input.value = q; run(q); });
      tries.append(b);
    });

    const status = el("p", "fstatus", "AI search in your browser. First use downloads 30 MB.");
    status.setAttribute("role", "status");
    const bar = el("progress", "fbar");
    bar.max = 1;
    bar.hidden = true;
    bar.setAttribute("aria-label", "Downloading the model");
    const out = el("ol", "found");
    box.append(form, tries, status, bar, out);

    let last = 0;
    async function run(question) {
      const q = question.trim();
      if (!q) return;
      const mine = ++last; // only the latest question may write its answer
      out.replaceChildren();
      if (notEnglish(q)) {
        status.classList.remove("quiet");
        status.textContent = "Please ask in English.";
        return;
      }
      tries.hidden = true;
      status.classList.remove("quiet");
      let found, note;
      try {
        status.textContent = "Loading the model…";
        const embed = await loadModel((l, t) => {
          bar.hidden = false;
          bar.value = l / t;
          if (l >= t) status.textContent = "Reading the portfolio…";
        });
        bar.hidden = true;
        if (mine !== last) return;
        const v = await embed(words(q).join(" ") || q);
        if (mine !== last) return;
        // similarity decides; the exact word (Python, C#) helps, as names say little to the model
        found = rank((p) => {
          const near = dot(v, p.vector), same = wordScore(q, p.match);
          return near >= CLOSE || same >= 0.5 ? { rank: near + 0.25 * same, near } : null;
        });
      } catch (err) {
        console.warn("The model could not be loaded, using word search.", err);
        bar.hidden = true;
        if (mine !== last) return;
        found = rank((p) => { const same = wordScore(q, p.item.name + " " + p.match); return same ? { rank: same } : null; });
        note = "The model could not be loaded, so this is a plain word search.";
      }
      status.textContent = found.length ? note || `${found.length} found` : "Nothing on this site is close to that.";
      status.classList.toggle("quiet", found.length > 0 && !note); // still read out by screen readers
      tries.hidden = found.length > 0;
      found.forEach((f) => {
        const li = el("li");
        const link = el("a", "hit-link");
        link.href = f.item.href;
        const head = el("span", "hit-head");
        head.append(el("strong", null, f.item.name));
        if (f.near != null) head.append(el("span", "hit-score", Math.round(f.near * 100) + "%"));
        link.append(head, el("span", "hit-text", f.text));
        if (f.near != null) link.setAttribute("aria-label", `${f.item.name}, ${Math.round(f.near * 100)}% similar. ${f.text}`);
        li.append(link);
        out.append(li);
      });
    }
    form.addEventListener("submit", (e) => { e.preventDefault(); run(input.value); });
    return { box, input };
  }

  // ---------- the button in the corner and its panel ----------
  const corner = el("div", "corner");
  const panel = el("section", "ask-panel");
  panel.id = "ask-panel";
  panel.hidden = true;
  panel.setAttribute("aria-label", "Ask my portfolio");
  const top = el("div", "ask-top");
  const shut = el("button", "ask-close", "Close");
  shut.type = "button";
  top.append(el("strong", null, "Ask my portfolio"), shut);
  const { box, input } = finder();
  panel.append(top, box);
  const open = el("button", "ask-open", "Ask my portfolio");
  open.type = "button";
  open.setAttribute("aria-expanded", "false");
  open.setAttribute("aria-controls", "ask-panel");
  const toggle = (show, focus) => {
    panel.hidden = !show;
    open.hidden = show;
    open.setAttribute("aria-expanded", String(show));
    if (focus !== false) (show ? input : open).focus();
  };
  open.addEventListener("click", () => toggle(true));
  shut.addEventListener("click", () => toggle(false));
  panel.addEventListener("keydown", (e) => { if (e.key === "Escape") toggle(false); });
  // on a phone the panel covers the page, so following a result closes it
  panel.addEventListener("click", (e) => { if (e.target.closest(".hit-link") && innerWidth <= 860) toggle(false, false); });
  corner.append(panel, open);
  document.body.append(corner);
})();
