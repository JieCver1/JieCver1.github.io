/* =====================================================================
   WORKSHOP PLANET — things I built (personal, course and competition projects).
   Rule of thumb: "Is it something I built?" → it goes here.

   Each entry becomes a building, placed automatically (featured first, then
   newest first). Fields:
     id, title, short, featured (big building), kind ('personal' | 'course' | 'competition'),
     date: { start: 'YYYY-MM', end: 'YYYY-MM' } or { ongoing: true },
     meta, icon, color (optional — defaults to the shared palette), shape (optional),
     desc[], stats[[value, label]], pointsTitle, points[], tech[], links[{label, url}],
     img, imgAlt, note, related: ['other-id']
   shapes: tower | dome | lab | pyramid | cards | hut | chip | rack | robot | lamphouse | bookshelf
   ===================================================================== */
export const PROJECTS = [
  {
    id: 'recsys', featured: true, kind: 'competition', date: { start: '2025-11', end: '2026-01' }, shape: 'pyramid', short: 'RecSys', title: 'Two-stage recommender for the PoliMi RecSys Challenge',
    meta: 'Solo · Nov 2025 – Jan 2026 · Kaggle', icon: '🎬', color: '#8cc7a6',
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
    id: 'millionaire', featured: true, kind: 'course', date: { start: '2026-03', end: '2026-07' }, shape: 'tower', short: 'Poli-Millionaire', title: 'Poli-Millionaire: an LLM agent that plays a quiz show',
    meta: 'Team of 4 · Spring 2026 · NLP course', icon: '🤖', color: '#86b6d6',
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
    id: 'an2dl', featured: true, kind: 'course', date: { start: '2025-10', end: '2026-02' }, shape: 'lab', short: 'AN2DL', title: 'Two deep-learning challenges: time series and histopathology',
    meta: 'Team of 3 · A.Y. 2025–26 · AN2DL course', icon: '🧪', color: '#e8a87c',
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
    id: 'codex', featured: true, kind: 'course', date: { start: '2024-02', end: '2024-07' }, shape: 'cards', short: 'Codex Naturalis', title: 'Codex Naturalis: a networked board game in Java',
    meta: 'Team of 4 · A.Y. 2023–24 · Software Engineering', icon: '🃏', color: '#f2c46d',
    img: 'img/codex.jpg', imgAlt: 'Codex Naturalis game window: player scores, chat, and a board of placed cards',
    desc: ['The full board game with an MVC architecture, playable over both RMI and sockets, from a terminal or a JavaFX interface. We completed the highest grade tier, with all three advanced features.'],
    stats: [['96%', 'method test coverage'], ['85%', 'line test coverage'], ['3 / 3', 'advanced features']],
    pointsTitle: 'Highlights',
    points: ['Complete rules, TUI and GUI', 'RMI and socket networking', 'Chat, multiple matches and disconnection resilience', '96% method and 85% line test coverage on model and controller'],
    tech: ['Java', 'JavaFX', 'RMI · Sockets', 'JUnit', 'Maven'],
    links: [{ label: 'View repository', url: 'https://github.com/Programmer245/IS24-AM32' }]
  },
  {
    id: 'vhdl', featured: false, kind: 'course', date: { start: '2024-02', end: '2024-07' }, shape: 'chip', short: 'VHDL', title: 'VHDL logic design',
    meta: 'Feb – Jul 2024 · Final grade 30L / 30L', icon: '🔌', color: '#f0d27a',
    desc: ['A hardware module in VHDL that filters memory sequences and tracks a credibility value for each datum, verified with testbenches.'],
    tech: ['VHDL', 'Testbenches'],
    links: [{ label: 'View repository', url: 'https://github.com/JieCver1/Prova-finale-reti-logiche' }]
  },
  {
    id: 'ros', featured: false, kind: 'course', date: { start: '2024-03', end: '2024-08' }, shape: 'robot', short: 'ROS robotics', title: 'Robot odometry and navigation',
    meta: 'Team of 3 · Mar – Aug 2024 · Robotics', icon: '🦾', color: '#e89a7b',
    desc: ['Nodes for GPS-to-odometry and lidar remapping, then mapping from a bag, a Stage simulation of a Scout Mini robot and a goal-publisher node for the navigation stack.'],
    tech: ['C++', 'ROS'],
    links: [{ label: 'View repository', url: 'https://github.com/JieCver1/Robotics_Project_Two' }]
  },
  {
    id: 'rasd', featured: false, kind: 'course', date: { start: '2024-10', end: '2025-02' }, shape: 'hut', short: 'RASD & design', title: 'Requirements and design documents',
    meta: 'Oct 2024 – Feb 2025 · Software Engineering 2', icon: '📐', color: '#8fb5cf',
    desc: ['A full RASD and design document for an internship platform, with UML and use-case diagrams and an Alloy model of the domain.'],
    tech: ['LaTeX', 'UML', 'Alloy'],
    links: [{ label: 'View repository', url: 'https://github.com/JieCver1/BonfantiChen' }]
  },
  {
    id: 'hpc', featured: false, kind: 'course', date: { start: '2025-04', end: '2025-07' }, shape: 'rack', short: 'HPC', title: 'High-performance computing',
    meta: 'Apr – Jul 2025 · HPC course', icon: '⚡', color: '#8fd0d0',
    desc: ['Fourteen lab modules from OpenMP and MPI to SIMD, OpenACC, CUDA, cache blocking, profiling and PyTorch.'],
    tech: ['C++', 'CUDA', 'MPI', 'OpenMP'],
    links: [{ label: 'View repository', url: 'https://github.com/JieCver1/hpsc-2025' }]
  },
  {
    id: 'ux', featured: false, kind: 'course', date: { start: '2023-10', end: '2024-04' }, shape: 'hut', short: 'UXplorers', title: 'UXplorers',
    meta: 'Team · Oct 2023 – Apr 2024 · HCI', icon: '🧭', color: '#e6b8a2',
    desc: ['A human-computer interaction project: need-finding interviews, low- and medium-fidelity prototypes, heuristic evaluation and user testing.'],
    tech: ['Prototyping', 'User testing'],
    links: [{ label: 'View repository', url: 'https://github.com/SteveOrDan/UXplorers' }]
  }
];
