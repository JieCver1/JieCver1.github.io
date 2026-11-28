/* =====================================================================
   CONTENT — each entry becomes a building on the planet (or orbiting planet).
   pos: [x, z] on a flat map around the north pole (0,0 = top of planet)
   shape: rose | about | tower | dome | lab | pyramid | cards  (featured)
          hut | chip | rack | robot                            (minor: true → outer ring)
   ===================================================================== */
export const PROJECTS = [
  {
    id: 'about', shape: 'rose', short: 'About me', title: 'Jie Chen', meta: 'Hello 👋', icon: '🌹',
    color: '#f5c87a', pos: [0, 0],
    desc: [
      'Student at Politecnico di Milano (AIRLab). I build machine-learning systems — recommenders, LLM agents and deep-learning models for medical images — and the software around them.',
      "Based in Italy. I work in English, Italian, French and Chinese. Let's talk about ML engineering roles and research."
    ],
    stats: [['12', 'projects, 2023 – 2026'], ['26 / 71', 'solo rank, RecSys Kaggle challenge'], ['30L', 'VHDL logic-design grade']],
    pointsTitle: "Tools I've shipped with",
    points: [
      'Machine learning — PyTorch, XGBoost, scikit-learn, Optuna, llama.cpp, Hugging Face, FAISS, BM25, rerankers',
      'Languages — Python, Java, C and C++, VHDL, SQL',
      'Systems — CUDA, MPI, OpenMP, HPC clusters (EuroHPC), ROS, RISC-V toolchain',
      'Engineering — Git, pytest, JUnit, Maven, LaTeX, Alloy, UML'
    ],
    tech: [],
    links: [{ label: 'GitHub · JieCver1', url: 'https://github.com/JieCver1' }]
  },

  {
    id: 'discord',
    planet: true,
    short: 'Everlight',
    title: 'Everlight · Discord Community',
    meta: 'Mutual Aid · Co-Building',
    icon: '🏮',
    color: '#ffcf70',
    pos: [0, 0],
    desc: [
      'A shared beacon in the dark—a community built around helping each other learn, build, and keep going.',
      'Whether you are debugging a stubborn model, polishing a design, or just looking for company while working, every member adds a little light for the next traveler.'
    ],
    pointsTitle: 'What happens here',
    points: [
      'Share progress, unblock each other on code & design, and celebrate small wins',
      'Co-working rooms, resource exchanges, and honest peer feedback',
      'Open to builders, learners, and curious travelers'
    ],
    tech: ['Discord', 'Everlight', 'Community'],
    links: [
      { label: 'Join Everlight on Discord →', url: 'https://discord.gg/your-invite-code' }
    ]
  },

  /* ---------- featured ---------- */
  {
    id: 'recsys', shape: 'pyramid', short: 'RecSys', title: 'Two-stage recommender for the PoliMi RecSys Challenge',
    meta: 'Solo · Nov 2025 – Jan 2026 · Kaggle', icon: '🎬', color: '#8cc7a6', pos: [-7, -4.5],
    desc: [
      'Recommend 20 new movies per user from 3.8M implicit interactions (27k users, 7k items). Ten collaborative-filtering models, tuned with Optuna, generate 150 candidates per user through reciprocal-rank fusion; an XGBoost pairwise ranker reorders them using 39 features per pair.',
      'Linear hybrids plateaued near 0.509 Recall@20. The learned reranker added the last half point and finished at 96.8% of the winning score. The repo is a cleaned rewrite with a leak-free training protocol, tests and a written analysis of what to fix next.'
    ],
    stats: [['26 / 71', 'final rank, solo'], ['0.5144', 'private Recall@20'], ['96.8%', 'of the winning score']],
    pointsTitle: 'Leaderboard journey',
    points: ['ItemKNN + TopPop — 0.0773', 'SLIM, tuned — 0.5053', 'SLIM + iALS hybrid — 0.5095', 'XGBoost reranker v7 — 0.5144 (winner: 0.5315)'],
    tech: ['Python', 'SLIM · EASE-R · RP3β · iALS', 'XGBoost', 'Optuna', 'pytest'],
    links: [{ label: 'View repository', url: 'https://github.com/JieCver1/Recsys-challenge-polimi-2025-2026' }]
  },
  {
    id: 'millionaire', shape: 'tower', short: 'Poli-Millionaire', title: 'Poli-Millionaire: an LLM agent that plays a quiz show',
    meta: 'Team of 4 · Spring 2026 · NLP course', icon: '🤖', color: '#86b6d6', pos: [7, -4.5],
    img: 'img/robot_game.jpg', imgAlt: 'Illustration of a robot contestant facing a quiz question on a game-show screen',
    desc: [
      'An autonomous agent answers Who Wants to Be a Millionaire-style questions in text or audio, under a 30-second limit, on two Kaggle T4 GPUs. A shared core runs Gemma 4 26B A4B (quantised, llama.cpp) with chain-of-thought, and calls optional blocks only when the topic needs them: SymPy tools for maths, DuckDuckGo or Wikipedia retrieval with a BGE reranker, and faster-whisper for speech.',
      'Five rounds of experiments covered model families from 1B to 46B, prompting strategies, MoE models, RAG setups and ensemble voting.'
    ],
    stats: [['54.28%', 'overall accuracy'], ['4.74 s', 'mean latency'], ['~8.1', 'levels survived per game']],
    tech: ['llama.cpp', 'RAG · FAISS · BM25', 'SymPy', 'faster-whisper'],
    links: [{ label: 'View repository', url: 'https://github.com/YanaSiao/RAG-Agent-System' }]
  },
  {
    id: 'an2dl', shape: 'lab', short: 'AN2DL', title: 'Two deep-learning challenges: time series and histopathology',
    meta: 'Team of 3 · A.Y. 2025–26 · AN2DL course', icon: '🧪', color: '#e8a87c', pos: [-7.5, 4.5],
    desc: [
      'Challenge 1 classifies pain level from 180 timesteps of joint data, with 77% of samples in one class. Windowing gave the biggest jump; the final CNN → LSTM → Transformer model with attention pooling and focal loss reached F1 0.96.',
      'Challenge 2 predicts a breast-tumour subtype from 691 noisy slides. Cleaning the data and training on mask-guided patches with a pretrained ResNet18 beat every larger architecture we tried.'
    ],
    stats: [['F1 0.96', 'time-series leaderboard'], ['99%', 'of the top team'], ['F1 0.384', 'histopathology test']],
    pointsTitle: 'What moved the needle',
    points: ['RNN baseline 0.90 → windowed RNN 0.93 → + attention 0.95', 'CNN + LSTM + Transformer with focal loss → 0.96', 'Histology: CNN from scratch 0.229 → ResNet18 + patches, CV 0.384'],
    tech: ['PyTorch', 'LSTM · Transformer', 'ResNet18', 'Focal loss'],
    links: [{ label: 'View repository', url: 'https://github.com/Lv1g1/AN2DL-Challenge' }]
  },
  {
    id: 'codex', shape: 'cards', short: 'Codex Naturalis', title: 'Codex Naturalis: a networked board game in Java',
    meta: 'Team of 4 · A.Y. 2023–24 · Software Engineering', icon: '🃏', color: '#f2c46d', pos: [7.5, 4.5],
    img: 'img/codex.jpg', imgAlt: 'Codex Naturalis game window: player scores, chat, and a board of placed cards',
    desc: ['The full board game with an MVC architecture, playable over both RMI and sockets, from a terminal or a JavaFX interface. We completed the highest grade tier, with all three advanced features.'],
    stats: [['96%', 'method test coverage'], ['85%', 'line test coverage'], ['3 / 3', 'advanced features']],
    pointsTitle: 'Highlights',
    points: ['Complete rules, TUI and GUI', 'RMI and socket networking', 'Chat, multiple matches and disconnection resilience', '96% method and 85% line test coverage on model and controller'],
    tech: ['Java', 'JavaFX', 'RMI · Sockets', 'JUnit', 'Maven'],
    links: [{ label: 'View repository', url: 'https://github.com/Programmer245/IS24-AM32' }]
  },
  {
    id: 'research', shape: 'dome', short: 'Thesis · Brain MRI', title: 'Now: predicting how the brain changes',
    meta: 'Thesis research · ongoing', icon: '🧠', color: '#e8907e', pos: [0, 8.5],
    desc: ["My thesis work builds sequence-aware generative models that predict a patient's next brain MRI from their earlier scans. I train on longitudinal ADNI and OASIS-3 data, with compute on the Karolina supercomputer through EuroHPC."],
    tech: ['Generative models', 'Longitudinal MRI', 'ADNI · OASIS-3', 'EuroHPC Karolina'],
    note: 'Ongoing research, no public code yet.',
    links: []
  },

  /* ---------- more projects (outer ring) ---------- */
  {
    id: 'interview', shape: 'hut', minor: true, short: 'Interview prep', title: 'Tech interview prep roadmap',
    meta: 'Oct – Dec 2026', icon: '📚', color: '#9ccfb8', pos: [12.8, 0],
    desc: ['LeetCode problems in 12 patterns, each with a template, explanation, Python solution and tests, plus a study checklist for ML, AI and software-engineer roles.'],
    tech: ['Python', 'pytest'],
    links: [{ label: 'View repository', url: 'https://github.com/JieCver1/Tech-Interview-Prep-Roadmap' }]
  },
  {
    id: 'vhdl', shape: 'chip', minor: true, short: 'VHDL', title: 'VHDL logic design',
    meta: 'Feb – Jul 2024 · Final grade 30L / 30L', icon: '🔌', color: '#f0d27a', pos: [-7.3, -10.5],
    desc: ['A hardware module in VHDL that filters memory sequences and tracks a credibility value for each datum, verified with testbenches.'],
    tech: ['VHDL', 'Testbenches'],
    links: [{ label: 'View repository', url: 'https://github.com/JieCver1/Prova-finale-reti-logiche' }]
  },
  {
    id: 'ros', shape: 'robot', minor: true, short: 'ROS robotics', title: 'Robot odometry and navigation',
    meta: 'Team of 3 · Mar – Aug 2024 · Robotics', icon: '🦾', color: '#e89a7b', pos: [-12.8, 0],
    desc: ['Nodes for GPS-to-odometry and lidar remapping, then mapping from a bag, a Stage simulation of a Scout Mini robot and a goal-publisher node for the navigation stack.'],
    tech: ['C++', 'ROS'],
    links: [{ label: 'View repository', url: 'https://github.com/JieCver1/Robotics_Project_Two' }]
  },
  {
    id: 'rasd', shape: 'hut', minor: true, short: 'RASD & design', title: 'Requirements and design documents',
    meta: 'Oct 2024 – Feb 2025 · Software Engineering 2', icon: '📐', color: '#8fb5cf', pos: [-7.3, 10.5],
    desc: ['A full RASD and design document for an internship platform, with UML and use-case diagrams and an Alloy model of the domain.'],
    tech: ['LaTeX', 'UML', 'Alloy'],
    links: [{ label: 'View repository', url: 'https://github.com/JieCver1/BonfantiChen' }]
  },
  {
    id: 'hpc', shape: 'rack', minor: true, short: 'HPC', title: 'High-performance computing',
    meta: 'Apr – Jul 2025 · HPC course', icon: '⚡', color: '#8fd0d0', pos: [7.3, -10.5],
    desc: ['Fourteen lab modules from OpenMP and MPI to SIMD, OpenACC, CUDA, cache blocking, profiling and PyTorch.'],
    tech: ['C++', 'CUDA', 'MPI', 'OpenMP'],
    links: [{ label: 'View repository', url: 'https://github.com/JieCver1/hpsc-2025' }]
  },
  {
    id: 'ux', shape: 'hut', minor: true, short: 'UXplorers', title: 'UXplorers',
    meta: 'Team · Oct 2023 – Apr 2024 · HCI', icon: '🧭', color: '#e6b8a2', pos: [7.3, 10.5],
    desc: ['A human-computer interaction project: need-finding interviews, low- and medium-fidelity prototypes, heuristic evaluation and user testing.'],
    tech: ['Prototyping', 'User testing'],
    links: [{ label: 'View repository', url: 'https://github.com/SteveOrDan/UXplorers' }]
  }
];