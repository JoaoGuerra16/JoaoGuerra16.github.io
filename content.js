// All the text of the console lives here. Nothing in this file is run as a
// command: the console only reads it and draws it.
window.CONTENT = {
  name: "João Guerra",
  cv: "Joao_Guerra_CV.pdf",
  linkedin: "https://www.linkedin.com/in/guerra-joao/",
  github: "https://github.com/JoaoGuerra16",

  about: [
    "I'm João, a software developer.",
    "I have a degree in Computer Engineering and I work full-stack. I like putting AI to work inside real applications: agents, computer vision, language processing and generative AI.",
  ],

  // Optional fields: problem (string), features (array), demo (url).
  // A field that is missing is simply not shown.
  projects: [
    {
      id: "bid-and-go",
      name: "Bid&Go",
      summary: "A logistics platform for web and mobile where transport jobs are settled by reverse auction: the price goes down with each bid.",
      details: ["The work centred on a REST API, system integration and real-time order management."],
      stack: ["C#", ".NET Core", "React", "Flutter", "SQL"],
      github: "https://github.com/LDSGrupo04",
    },
    {
      id: "ridemate",
      name: "RideMate",
      summary: "An Android app that coordinates shared rides between drivers and passengers, with seat requests, pickup points and routes on the map.",
      details: ["It is offline-first: a local Room database syncs with Firestore."],
      stack: ["Kotlin", "Jetpack Compose", "Room", "Firebase", "Google Maps SDK"],
      github: "https://github.com/JoaoGuerra16/ridemate-android",
    },
    {
      id: "game-agent",
      name: "Autonomous AI game agent",
      summary: "An agent that plays Clash of Clans by looking at the screen.",
      details: [
        "YOLOv8 finds the buildings, PaddleOCR reads the resources, and a rule-based system decides where to click.",
        "It started as a team project; this is my own version.",
      ],
      stack: ["Python", "YOLOv8", "PaddleOCR", "OpenCV", "PyAutoGUI"],
      github: "https://github.com/JoaoGuerra16/autonomous-ai-game-agent",
    },
    {
      id: "pathfinding",
      name: "Graph and pathfinding engine",
      summary: "A Java engine that models a domain as a weighted graph and calculates routes through it.",
      details: ["I wrote every data structure from scratch, from lists and queues to trees and heaps."],
      stack: ["Java 17", "Gradle", "JUnit 5"],
      github: "https://github.com/JoaoGuerra16/java-graph-pathfinding-engine",
    },
    {
      id: "document-analyzer",
      name: "AI document analyzer",
      status: "In development",
      summary: "A retrieval-augmented system for uploading PDFs and asking questions about them in a chat.",
      stack: ["FastAPI", "React", "ChromaDB", "LLMs"],
      github: "https://github.com/JoaoGuerra16/ai-document-analyzer",
    },
  ],

  experience: [
    {
      when: "Feb 2026 to May 2026",
      title: "Software engineering intern",
      place: "MITMYNID",
      text: "I worked full-stack on a clinical web platform built with React-Admin, LoopBack 4 and PostgreSQL. I integrated computer vision and NLP microservices, and added generative AI through the Google Gemini API.",
    },
    {
      when: "Feb 2022 to Jul 2022",
      title: "IT support intern",
      place: "Activelink",
      text: "I repaired and maintained computer equipment, gave customers technical support, and ran penetration tests on FTP and SMB services.",
    },
  ],

  education: [
    {
      when: "2022 to 2026",
      title: "Bachelor's degree in Computer Engineering",
      place: "Escola Superior de Tecnologia e Gestão, Felgueiras",
    },
    {
      when: "2020 to 2022",
      title: "Higher Professional Diploma in Cybersecurity, Networks and IT Systems",
      place: "Escola Superior de Tecnologia e Gestão, Felgueiras",
    },
  ],

  skills: [
    ["Languages", ["JavaScript", "TypeScript", "Python", "C#", "Kotlin", "Java"]],
    ["Front end", ["React", "React-Admin", "HTML", "CSS"]],
    ["Back end", ["Node.js", "LoopBack 4", "REST APIs", "FastAPI", ".NET Core"]],
    ["AI", ["Computer vision", "NLP", "Generative AI", "PyTorch"]],
    ["Data and tools", ["PostgreSQL", "Firebase", "Docker", "Git", "Scrum", "Figma"]],
    ["Spoken languages", ["Portuguese (native)", "English (B2)"]],
  ],
};
