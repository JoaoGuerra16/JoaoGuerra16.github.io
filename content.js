// All the text of the portfolio lives here. Edit this file to change the site.
//
// Diagrams: every node sits on a grid (col, row, starting at 0). `edges` are
// [from, to] pairs and `both: true` draws an arrow at both ends.
//
// Technical decisions: write what you chose and why. The ones below only restate
// facts already known about each project, so replace or extend them with your
// real reasons, trade-offs and limits.
//
// `hidden: true` takes a project off the whole site without deleting it.
//
// `topics` are never shown. They tell the search what an entry is about, in the
// words a visitor may use, so only list things that are true of it.
window.CONTENT = {
  name: "João Guerra",
  role: "Full-stack developer putting AI into real applications.",
  about:
    "I have a degree in Computer Engineering and I work full-stack. I like putting AI to work inside real applications: agents, computer vision, language processing and generative AI.",
  cv: "Joao_Guerra_CV.pdf",
  linkedin: "https://www.linkedin.com/in/guerra-joao/",
  github: "https://github.com/JoaoGuerra16",

  projects: [
    {
      id: "game-agent",
      name: "Autonomous AI game agent",
      summary: "An agent that plays Clash of Clans by looking at the screen.",
      details: ["It started as a team project; this is my own version."],
      topics: ["Computer vision and object detection", "Reading text from images, OCR", "Autonomous agent that plays a game", "Automation", "Team project"],
      stack: ["Python", "YOLOv8", "PaddleOCR", "OpenCV", "PyAutoGUI"],
      github: "https://github.com/JoaoGuerra16/autonomous-ai-game-agent",
      diagram: {
        alt: "Pipeline: screen capture, building detection, resource reading, decision, click.",
        caption: "Each frame goes through five steps, from pixels to a click.",
        nodes: [
          { id: "cap", col: 0, row: 0, label: "Screen capture", sub: "OpenCV" },
          { id: "det", col: 0, row: 1, label: "Detect buildings", sub: "YOLOv8" },
          { id: "ocr", col: 0, row: 2, label: "Read resources", sub: "PaddleOCR" },
          { id: "dec", col: 0, row: 3, label: "Decide next action", sub: "Rule-based system" },
          { id: "clk", col: 0, row: 4, label: "Click", sub: "PyAutoGUI" },
        ],
        edges: [["cap", "det"], ["det", "ocr"], ["ocr", "dec"], ["dec", "clk"]],
      },
      decisions: [
        { title: "Seeing and deciding are separate", text: "YOLOv8 finds the buildings and PaddleOCR reads the resources. A separate rule-based system decides where to click." },
        { title: "Built twice", text: "It began as a team project. This repository is my own version of it." },
      ],
    },
    {
      id: "bid-and-go",
      name: "Bid&Go",
      summary: "A logistics platform for web and mobile where transport jobs are settled by reverse auction: the price goes down with each bid.",
      details: ["The work centred on a REST API, system integration and real-time order management."],
      topics: ["Logistics, transport and auctions", "Backend and REST API development", "Web and mobile app"],
      stack: ["C#", ".NET Core", "React", "Flutter", "SQL"],
      github: "https://github.com/LDSGrupo04",
      diagram: {
        alt: "A React web client and a Flutter mobile client talk to a REST API in .NET Core, which uses a SQL database.",
        caption: "Two clients, one REST API, one database.",
        nodes: [
          { id: "web", col: 0, row: 0, label: "Web client", sub: "React" },
          { id: "mob", col: 0, row: 2, label: "Mobile client", sub: "Flutter" },
          { id: "api", col: 1, row: 1, label: "REST API", sub: "C# · .NET Core" },
          { id: "sql", col: 2, row: 1, label: "Database", sub: "SQL" },
        ],
        edges: [["web", "api"], ["mob", "api"], ["api", "sql"]],
      },
      decisions: [
        { title: "The client has the last word", text: "The price goes down with each bid, but the lowest one does not win by itself. The client weighs price and rating, and chooses." },
        { title: "One API for web and mobile", text: "The web and mobile clients are both clients of the same REST API." },
        { title: "Real-time order management", text: "Orders are managed in real time, and the work included system integration." },
      ],
    },
    {
      id: "ridemate",
      name: "RideMate",
      summary: "An Android app that coordinates shared rides between drivers and passengers, with seat requests, pickup points and routes on the map.",
      details: ["It keeps a local Room database on the phone and shares the data through Firestore."],
      topics: ["Mobile app for Android phones", "Ride sharing", "Maps and location", "Local database and cloud sync"],
      stack: ["Kotlin", "Jetpack Compose", "Room", "Firebase", "Google Maps SDK"],
      github: "https://github.com/JoaoGuerra16/ridemate-android",
      diagram: {
        alt: "The Android app reads and writes a local Room database, which exchanges data with Firestore. The app also uses the Google Maps SDK.",
        caption: "Each change is saved on the phone and in the cloud.",
        nodes: [
          { id: "app", col: 0, row: 1, label: "Android app", sub: "Kotlin · Compose" },
          { id: "room", col: 1, row: 0, label: "Local database", sub: "Room" },
          { id: "fs", col: 2, row: 0, label: "Cloud", sub: "Firestore" },
          { id: "map", col: 1, row: 2, label: "Maps", sub: "Google Maps SDK" },
        ],
        edges: [["app", "room"], ["room", "fs", true], ["app", "map"]],
      },
      decisions: [
        { title: "A local copy and a shared one", text: "Seat requests are saved in the local Room database and then in Firestore. The app refreshes its local copy from Firestore." },
        { title: "Rides on a map", text: "Seat requests, pickup points and routes are shown on the map, through the Google Maps SDK." },
      ],
    },
    {
      id: "pathfinding",
      name: "Graph and pathfinding engine",
      summary: "A Java engine that models a domain as a weighted graph and calculates routes through it.",
      details: [
        "It runs a game: a hero crosses a building full of enemies, reaches a target and has to get out.",
        "I wrote every data structure from scratch, from lists and queues to trees and heaps.",
      ],
      topics: ["Algorithms and data structures", "Game", "Shortest path and graphs", "JUnit"],
      stack: ["Java 17", "Gradle", "JUnit 5"],
      github: "https://github.com/JoaoGuerra16/java-graph-pathfinding-engine",
      diagram: {
        alt: "A domain is modelled as a weighted graph, built on data structures written from scratch, and routes are calculated on it.",
        caption: "The graph sits on top of structures written from scratch.",
        nodes: [
          { id: "dom", col: 0, row: 0, label: "Domain", sub: "Rooms and doors" },
          { id: "gr", col: 1, row: 0, label: "Weighted graph", sub: "Java 17" },
          { id: "rt", col: 2, row: 0, label: "Route calculation", sub: "Dijkstra" },
          { id: "ds", col: 1, row: 1, label: "Data structures", sub: "Written by hand" },
        ],
        edges: [["dom", "gr"], ["gr", "rt"], ["ds", "gr"]],
      },
      decisions: [
        { title: "Data structures from scratch", text: "Lists, queues, trees and heaps are all written by hand." },
        { title: "Enemies become cost", text: "Rooms are the points of a weighted graph. A door costs 1 plus the power of the enemies in the two rooms it joins, so Dijkstra finds the safest route, not the shortest one." },
      ],
    },
    {
      id: "document-analyzer",
      name: "AI document analyzer",
      summary: "Ask questions about your PDFs and get answers that cite the page they come from. When the documents do not contain the answer, the app says so.",
      details: [
        "Clicking a citation opens the page of the PDF, with the most relevant sentence highlighted.",
        "The answers can be written by a local model through Ollama or by Gemini.",
      ],
      topics: ["Retrieval-augmented generation, RAG", "Large language models", "Chatbot that answers questions about PDF documents", "Vector database and embeddings", "Evaluating and testing AI answers, avoiding hallucinations"],
      stack: ["Python", "FastAPI", "LangChain", "ChromaDB", "Ollama", "Gemini", "JavaScript"],
      github: "https://github.com/JoaoGuerra16/ai-document-analyzer",
      diagram: {
        alt: "Upload: the PDF is split page by page and indexed in ChromaDB. Question: a follow-up is rewritten to stand alone, the 3 nearest chunks are found, and a language model answers with citations or says the answer is not there. Each citation opens its page.",
        caption: "Top row: a PDF is added. The other rows: a question is answered.",
        nodes: [
          { id: "pdf", col: 0, row: 0, label: "Upload a PDF", sub: "FastAPI" },
          { id: "split", col: 1, row: 0, label: "Split by page", sub: "pypdf · LangChain" },
          { id: "db", col: 2, row: 0, label: "Index", sub: "ChromaDB" },
          { id: "ask", col: 0, row: 1, label: "Question", sub: "HTML · JavaScript" },
          { id: "rew", col: 1, row: 1, label: "Rewrite follow-ups", sub: "LLM" },
          { id: "find", col: 2, row: 1, label: "Find 3 chunks", sub: "ChromaDB" },
          { id: "llm", col: 2, row: 2, label: "Answer or refuse", sub: "LLM" },
          { id: "cite", col: 1, row: 2, label: "Check citations", sub: "Python" },
          { id: "page", col: 0, row: 2, label: "Show cited page", sub: "PDFium" },
        ],
        edges: [["pdf", "split"], ["split", "db"], ["db", "find"], ["ask", "rew"], ["rew", "find"], ["find", "llm"], ["llm", "cite"], ["cite", "page"]],
      },
      decisions: [
        { title: "Refuse instead of guessing", text: "Chunks that are clearly unrelated are dropped, and the model must say when the rest do not contain the answer. This reduces made-up answers, it does not remove them." },
        { title: "Split page by page", text: "Every chunk belongs to exactly one page, so a citation points to the right place. The cost is that a sentence crossing a page break is cut." },
        { title: "Follow-up questions are rewritten", text: "Search only sees the question, so \"How long does it last?\" is first rewritten to stand alone. In the evaluation, the right passage was in the first 3 results for 100% of the follow-up questions, up from 86%." },
        { title: "Measured before and after", text: "The evaluation has 38 questions about three public documents, answered by a local model and compared with reference answers. Wrong or unsupported answers went from 3 to 0. The price is more refusals: on the test questions, correct answers went from 6 to 5 out of 8. The sample is small, so these numbers are indications." },
        { title: "Local or cloud models", text: "With Ollama the documents never leave the computer. With a cloud model such as Gemini, the question and the excerpts are sent to the provider." },
      ],
    },
  ],

  experience: [
    {
      when: "Feb 2026 to May 2026",
      title: "Software engineering intern",
      place: "MITMYNID",
      text: "I worked full-stack on a clinical web platform built with React-Admin, LoopBack 4 and PostgreSQL. I integrated computer vision and NLP microservices, and added generative AI through the Google Gemini API.",
      topics: ["Computer vision and NLP", "Healthcare and medical software", "Large language models", "Full-stack web development"],
    },
    {
      when: "Feb 2022 to Jul 2022",
      title: "IT support intern",
      place: "Activelink",
      text: "I repaired and maintained computer equipment, gave customers technical support, and ran penetration tests on FTP and SMB services.",
      topics: ["Security and penetration testing", "Customer support", "Hardware repair"],
    },
  ],

  education: [
    { when: "2022 to 2026", title: "Bachelor's degree in Computer Engineering", topics: ["University studies, degree"], place: "Escola Superior de Tecnologia e Gestão, Felgueiras" },
    { when: "2020 to 2022", title: "Higher Professional Diploma in Cybersecurity, Networks and IT Systems", topics: ["Cybersecurity and network security", "Studies, diploma"], place: "Escola Superior de Tecnologia e Gestão, Felgueiras" },
  ],

  skills: [
    ["Languages", ["JavaScript", "TypeScript", "Python", "C#", "Kotlin", "Java"]],
    ["Front end", ["React", "React-Admin", "HTML", "CSS"]],
    ["Back end", ["Node.js", "LoopBack 4", "REST APIs", "FastAPI", ".NET Core"]],
    ["AI", ["Computer vision", "NLP", "Generative AI", "PyTorch"]],
    ["Data and tools", ["PostgreSQL", "Firebase", "Docker", "Git", "Scrum", "Figma"]],
    ["Spoken languages", ["Portuguese (native)", "English (B2)"]],
  ],

  // Where each skill was used: project ids, or "mitmynid" for the internship.
  // A skill that is not listed here is shown as plain text.
  usedIn: {
    "JavaScript": ["document-analyzer"],
    "HTML": ["document-analyzer"],
    "CSS": ["document-analyzer"],
    "Python": ["game-agent", "document-analyzer"],
    "C#": ["bid-and-go"],
    "Kotlin": ["ridemate"],
    "Java": ["pathfinding"],
    "React": ["bid-and-go"],
    "React-Admin": ["mitmynid"],
    "LoopBack 4": ["mitmynid"],
    "REST APIs": ["bid-and-go", "document-analyzer"],
    "FastAPI": ["document-analyzer"],
    ".NET Core": ["bid-and-go"],
    "Computer vision": ["game-agent", "mitmynid"],
    "NLP": ["mitmynid"],
    "Generative AI": ["mitmynid", "document-analyzer"],
    "PostgreSQL": ["mitmynid"],
    "Firebase": ["ridemate"],
    "Scrum": ["mitmynid"],
  },

  // Add your certificates here and the section appears by itself. Put the PDF in
  // the same folder and use its file name as `file`, or use a `url`.
  // Example: { name: "Certificate name", issuer: "Issuer", year: "2025", file: "certificate.pdf" }
  certifications: [],
};

// Leave the hidden projects out everywhere: list, pages, skills and search.
(function (C) {
  const off = C.projects.filter((p) => p.hidden).map((p) => p.id);
  C.projects = C.projects.filter((p) => !p.hidden);
  Object.keys(C.usedIn).forEach((skill) => {
    C.usedIn[skill] = C.usedIn[skill].filter((id) => !off.includes(id));
    if (!C.usedIn[skill].length) delete C.usedIn[skill];
  });
})(window.CONTENT);
