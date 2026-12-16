// A small agent that runs in the browser. It reads the question, then either
// filters the projects or finds the best entry, and moves the page there.
const CV = "Joao_Guerra_CV.pdf";
const LINKEDIN = "https://www.linkedin.com/in/guerra-joao/";
const GITHUB = "https://github.com/JoaoGuerra16";

// Asking about one of these shows that project first.
const projects = [
  { id: "bid-and-go", words: "bid bidgo logistics auction truck", answer: "Bid&Go settles transport jobs by reverse auction, on web and mobile." },
  { id: "ridemate", words: "ridemate ride rides sharing", answer: "RideMate is an Android app that coordinates shared rides." },
  { id: "game-agent", words: "game clash clans bot", answer: "This agent plays Clash of Clans by looking at the screen." },
  { id: "pathfinding", words: "pathfinding engine graph graphs dijkstra", answer: "This Java engine calculates routes over weighted graphs." },
  { id: "document-analyzer", words: "document documents analyzer pdf pdfs", answer: "The document analyzer, still in development, will answer questions about PDFs." },
];

// Asking about one of these filters the projects.
const topics = [
  { label: "AI", words: "ai ia artificial intelligence inteligencia machine learning llm llms agent agents", ids: ["game-agent", "document-analyzer"], note: "João also worked on AI features at MITMYNID." },
  { label: "computer vision", words: "vision yolo yolov8 ocr opencv paddleocr", ids: ["game-agent"], note: "João also integrated computer vision at MITMYNID." },
  { label: "RAG", words: "rag retrieval chromadb", ids: ["document-analyzer"] },
  { label: "React", words: "react", ids: ["bid-and-go", "document-analyzer"], note: "João also used React-Admin at MITMYNID." },
  { label: "Python", words: "python", ids: ["game-agent", "document-analyzer"] },
  { label: "FastAPI", words: "fastapi", ids: ["document-analyzer"] },
  { label: "C# and .NET", words: "c# csharp net dotnet", ids: ["bid-and-go"] },
  { label: "SQL", words: "sql", ids: ["bid-and-go"] },
  { label: "Flutter", words: "flutter", ids: ["bid-and-go"] },
  { label: "Kotlin", words: "kotlin", ids: ["ridemate"] },
  { label: "Firebase", words: "firebase firestore", ids: ["ridemate"] },
  { label: "Android", words: "android", ids: ["ridemate"] },
  { label: "mobile apps", words: "mobile", ids: ["bid-and-go", "ridemate"] },
  { label: "web apps", words: "web website", ids: ["bid-and-go", "document-analyzer"] },
  { label: "Java", words: "java", ids: ["pathfinding"] },
  { label: "algorithms", words: "algorithm algorithms", ids: ["pathfinding"] },
];

// Everything else. "go" is where the page moves, "spot" is what it underlines.
const entries = [
  {
    name: "All projects",
    words: "projects project projetos portfolio built made work",
    answer: "Here are all five projects.",
    go: "projects",
  },
  {
    name: "Experience",
    words: "experience experiencia worked work job jobs intern internship career company mitmynid activelink",
    answer: "João was a software engineering intern at MITMYNID and an IT support intern at Activelink.",
    go: "experience",
    spot: ["mitmynid", "activelink"],
  },
  {
    name: "Education",
    words: "education degree study studied university school graduate diploma cybersecurity formacao curso",
    answer: "João has a Bachelor's degree in Computer Engineering and a diploma in cybersecurity and networks.",
    go: "experience",
    spot: ["degree", "diploma"],
  },
  {
    name: "Skills",
    words: "skills skill stack technologies tech tools languages frameworks programming backend frontend full-stack javascript typescript node docker postgresql loopback pytorch git figma",
    answer: "João works full-stack, mostly with JavaScript, TypeScript, Python and C#.",
    go: "skills",
  },
  {
    name: "Spoken languages",
    words: "speak spoken english portuguese ingles portugues",
    answer: "João is a native Portuguese speaker and has B2 level English.",
    go: "skills",
    spot: ["spoken"],
  },
  {
    name: "Contact",
    words: "contact contacto email message linkedin github reach hire touch talk",
    answer: "Send João a message on LinkedIn. The code is on GitHub.",
    links: [["LinkedIn", LINKEDIN], ["GitHub", GITHUB]],
  },
  {
    name: "Resume",
    words: "resume cv curriculo curriculum",
    answer: "Here is the resume. It opens in a new tab.",
    links: [["Open the resume", CV]],
  },
];

const ignored = new Set("a an and are about as at can could did do does for from has have he her him his how i in is it joao guerra know me my of on or please s see show tell that the their them they to use used uses was what whats when where which who why with would you your".split(" "));

function words(text) {
  const plain = text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  return (plain.match(/[a-z0-9#+-]+/g) || []).filter((word) => !ignored.has(word));
}

const hits = (item, terms) => {
  const known = item.words.split(" ");
  return terms.filter((term) => known.includes(term)).length;
};

const best = (items, terms) =>
  items.map((item) => ({ item, score: hits(item, terms) }))
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score)[0]?.item;

const titleOf = (id) => document.querySelector(`#${id} h3`).textContent;
const list = (items, word) => (items.length > 1 ? `${items.slice(0, -1).join(", ")} ${word} ${items.at(-1)}` : items[0]);

// Decide what to do with a question.
function plan(terms) {
  const project = best(projects, terms);
  if (project) {
    return {
      steps: [`find_project("${titleOf(project.id)}")`],
      answer: project.answer,
      filter: { ids: [project.id], label: titleOf(project.id) },
      go: "projects",
    };
  }

  const asked = topics.filter((topic) => hits(topic, terms));
  if (asked.length) {
    const every = projects.map((item) => item.id);
    const both = every.filter((id) => asked.every((topic) => topic.ids.includes(id)));
    const ids = both.length ? both : every.filter((id) => asked.some((topic) => topic.ids.includes(id)));
    const label = list(asked.map((topic) => topic.label), both.length ? "and" : "or");
    const note = asked.length === 1 && asked[0].note ? ` ${asked[0].note}` : "";
    return {
      steps: [`filter_projects("${label}")`, `${ids.length} of ${every.length} projects matched`],
      answer: `${ids.length} of ${every.length} projects ${ids.length === 1 ? "involves" : "involve"} ${label}: ${list(ids.map(titleOf), "and")}.${note}`,
      filter: { ids, label },
      go: "projects",
    };
  }

  const entry = best(entries, terms);
  if (entry) return { ...entry, steps: [`read("${entry.name}")`] };
  return { steps: ["0 results"], answer: "I couldn't find that in this portfolio. Try asking about AI, a technology, experience or contacts." };
}

/* Page actions */

const grid = document.querySelector(".projects");
const cards = [...grid.children];
const bar = document.getElementById("filter-bar");
const still = matchMedia("(prefers-reduced-motion: reduce)");

function showProjects(filter) {
  const update = () => {
    const chosen = (card) => !filter || filter.ids.includes(card.id);
    const order = [...cards.filter(chosen), ...cards.filter((card) => !chosen(card))];
    order.forEach((card, index) => {
      card.classList.toggle("wide", filter ? chosen(card) : index === 0);
      card.classList.toggle("dim", !chosen(card));
      grid.append(card);
    });
    grid.classList.toggle("thirds", Boolean(filter) && cards.length - filter.ids.length === 3);
    bar.hidden = !filter;
    if (filter) bar.querySelector("strong").textContent = filter.label;
  };
  if (document.startViewTransition && !still.matches) document.startViewTransition(update);
  else update();
}

function spot(ids = []) {
  document.querySelectorAll(".spot").forEach((element) => element.classList.remove("spot"));
  ids.forEach((id) => document.getElementById(id).classList.add("spot"));
}

const pause = (ms) => new Promise((done) => setTimeout(done, ms));
const wait = (ms) => pause(still.matches ? 0 : ms);

// Give people time to read. If they start scrolling or typing, leave them there.
async function moveTo(id) {
  let stay = false;
  const cancel = () => { stay = true; };
  const signals = ["wheel", "touchstart", "keydown", "pointerdown"];
  signals.forEach((name) => addEventListener(name, cancel, { passive: true }));
  await pause(1500);
  signals.forEach((name) => removeEventListener(name, cancel));
  if (stay) return;
  const section = document.getElementById(id);
  section.scrollIntoView();
  section.querySelector("h2").focus({ preventScroll: true });
  await wait(700);
}

/* Conversation */

const agent = document.getElementById("agent");
const log = document.getElementById("agent-log");
const form = document.getElementById("agent-form");
const input = document.getElementById("agent-input");
let busy = false;

function add(parent, tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  parent.append(element);
  log.scrollTop = log.scrollHeight;
  return element;
}

async function ask(question) {
  if (busy || !question.trim()) return;
  busy = true;
  const terms = words(question);
  const result = plan(terms);

  const asked = add(log, "p", "question", question.trim());
  const steps = add(log, "ul", "steps", "");
  const trace = [`search("${terms.join(" ")}")`, ...result.steps];
  if (result.go) trace.push(`go_to("${result.go}")`);
  for (const step of trace) {
    await wait(350);
    add(steps, "li", "", step);
  }

  await wait(350);
  add(log, "p", "answer", result.answer);
  const links = result.links || (result.go ? [["Take me there", `#${result.go}`]] : []);
  if (links.length) {
    const row = add(log, "p", "links", "");
    for (const [label, href] of links) {
      const link = add(row, "a", "", label);
      link.href = href;
      if (!href.startsWith("#")) {
        link.target = "_blank";
        link.rel = "noopener";
      }
    }
  }
  log.scrollTop += asked.getBoundingClientRect().top - log.getBoundingClientRect().top;

  if (result.go) {
    spot(result.spot);
    await moveTo(result.go);
    if (result.go === "projects") showProjects(result.filter);
  }
  busy = false;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (busy) return;
  ask(input.value);
  input.value = "";
});

document.getElementById("agent-menu").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (button) ask(button.textContent);
});

document.getElementById("show-all").addEventListener("click", () => {
  showProjects();
  document.querySelector("#projects h2").focus({ preventScroll: true });
});

const back = document.getElementById("back");
// The margin ignores the strip of the agent still showing under the header.
new IntersectionObserver(([entry]) => { back.hidden = entry.isIntersecting; }, { rootMargin: "-160px 0px 0px" }).observe(agent);

agent.hidden = false;
