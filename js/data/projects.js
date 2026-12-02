/* =====================================================================
   THE WORKSHOP (tech lab) — things I built.
   Rule of thumb: "Is it something I built?" → it goes here.

   Inside the workshop, projects stand on benches grouped by `kind`:
     'competition' | 'bsc-final' (BSc final projects) | 'course' | 'personal'
   Within a group: featured first, then newest first. Fields:
     id, title, short, featured, kind,
     date: { start: 'YYYY-MM', end: 'YYYY-MM' } or { ongoing: true },
     meta, icon, color (optional — defaults to the shared palette), shape (the model on the bench),
     desc[], stats[[value, label]], pointsTitle, points[], tech[], links[{label, url}],
     img, imgAlt, note, related: ['other-id']
   shapes: tower | dome | lab | pyramid | cards | hut | chip | rack | robot | rbtree | lamphouse | bookshelf
   ===================================================================== */
export const PROJECTS = [
  /* ---------- competitions ---------- */
  {
    id: 'recsys', featured: true, kind: 'competition', date: { start: '2025-11', end: '2026-01' }, shape: 'pyramid',
    short: 'RecSys Challenge', title: 'Two-stage recommender for the PoliMi RecSys Challenge',
    meta: 'Solo · Kaggle · Nov 2025 – Jan 2026', icon: '🎬', color: '#8cc7a6',
    desc: [
      'Recommend 20 new movies to each user from 3.8M implicit interactions (27k users, 7k items).',
      'Stage 1: ten collaborative-filtering models, tuned with Optuna, generate 150 candidates per user, merged by reciprocal-rank fusion. Stage 2: an XGBoost learning-to-rank model reorders them using 39 features per user–item pair.',
      'Linear hybrids stopped improving around 0.509 Recall@20; the learned reranker added the last half point. The repo is a cleaned rewrite with a leak-free training setup, tests and notes on what to try next.'
    ],
    stats: [['0.5144', 'Recall@20 (private board)'], ['96.8%', 'of the winning score'], ['26 / 71', 'final rank, solo']],
    pointsTitle: 'Leaderboard journey',
    points: ['ItemKNN + TopPop — 0.0773', 'SLIM, tuned — 0.5053', 'SLIM + iALS hybrid — 0.5095', 'XGBoost reranker — 0.5144 (winner: 0.5315)'],
    tech: ['Python', 'XGBoost', 'Learning-to-Rank', 'SLIM · EASE-R · RP3β · iALS', 'Optuna', 'pytest'],
    links: [{ label: 'View repository', url: 'https://github.com/JieCver1/Recsys-challenge-polimi-2025-2026' }]
  },

  /* ---------- course projects ---------- */
  {
    id: 'millionaire', featured: true, kind: 'course', date: { start: '2026-03', end: '2026-07' }, shape: 'tower',
    short: 'Agentic RAG quiz', title: 'Agentic RAG quiz system (Poli-Millionaire)',
    meta: 'Team of 4 · NLP course · Spring 2026', icon: '🤖', color: '#86b6d6',
    img: 'img/robot_game.jpg', imgAlt: 'Illustration of a robot contestant facing a quiz question on a game-show screen',
    desc: [
      'An agent that plays a "Who Wants to Be a Millionaire" style quiz in real time, answering text or audio questions within a 30-second limit on two Kaggle T4 GPUs.',
      'A shared core (Gemma, quantised with llama.cpp, with chain-of-thought) routes each question to the tools it needs: Wikipedia or web retrieval with a BGE reranker, SymPy for maths, faster-whisper for speech. Five rounds of experiments compared 6+ LLM families (1B to 46B), prompting, MoE models, RAG setups and ensemble voting.'
    ],
    stats: [['Top 3', 'of 41 teams'], ['4.7 s', 'average answer time (30 s limit)'], ['54.3%', 'overall accuracy']],
    tech: ['Python', 'LLMs', 'RAG', 'Tool calling', 'llama.cpp', 'FAISS · BM25', 'faster-whisper'],
    links: [{ label: 'View repository', url: 'https://github.com/YanaSiao/RAG-Agent-System' }]
  },
  {
    id: 'an2dl', featured: true, kind: 'course', date: { start: '2025-10', end: '2026-02' }, shape: 'lab',
    short: 'Deep learning challenges', title: 'Two deep-learning challenges: time series and histopathology',
    meta: 'Team of 3 · AN2DL course · 2025–26', icon: '🧪', color: '#e8a87c',
    desc: [
      'Challenge 1: classify pain level from 180 time steps of joint data, where 77% of samples are one class. Windowing gave the biggest jump; the final CNN → LSTM → Transformer model with attention pooling and focal loss reached F1 0.96.',
      'Challenge 2: predict a breast-tumour subtype from 691 noisy slides. Cleaning the data and training a pretrained ResNet18 on mask-guided patches beat every larger architecture we tried.'
    ],
    stats: [['F1 0.96', 'time-series leaderboard'], ['99%', 'of the top team'], ['F1 0.384', 'histopathology test']],
    pointsTitle: 'What moved the needle',
    points: ['RNN baseline 0.90 → windowed RNN 0.93 → + attention 0.95', 'CNN + LSTM + Transformer with focal loss → 0.96', 'Histology: CNN from scratch 0.229 → ResNet18 + patches, CV 0.384'],
    tech: ['PyTorch', 'CNN · LSTM · Transformer', 'ResNet18', 'Focal loss'],
    links: [{ label: 'View repository', url: 'https://github.com/Lv1g1/AN2DL-Challenge' }]
  },
  {
    id: 'hpc', featured: false, kind: 'course', date: { start: '2025-04', end: '2025-07' }, shape: 'rack',
    short: 'HPC labs', title: 'High Performance Scientific Computing',
    meta: 'HPC course · Apr – Jul 2025', icon: '⚡', color: '#8fd0d0',
    desc: ['Fourteen lab modules on making code fast: OpenMP and MPI parallelism, SIMD, OpenACC and CUDA on GPUs, cache blocking, profiling, and PyTorch.'],
    tech: ['C++', 'CUDA', 'MPI', 'OpenMP'],
    links: [{ label: 'View repository', url: 'https://github.com/JieCver1/hpsc-2025' }]
  },
  {
    id: 'rasd', featured: false, kind: 'course', date: { start: '2024-10', end: '2025-02' }, shape: 'hut',
    short: 'RASD & design', title: 'Requirements and design documents',
    meta: 'Software Engineering 2 · Oct 2024 – Feb 2025', icon: '📐', color: '#8fb5cf',
    desc: ['A complete requirements document (RASD) and design document for an internship platform, with UML and use-case diagrams and an Alloy model of the domain.'],
    tech: ['LaTeX', 'UML', 'Alloy'],
    links: [{ label: 'View repository', url: 'https://github.com/JieCver1/BonfantiChen' }]
  },
  {
    id: 'ros2', featured: false, kind: 'course', date: { start: '2024-05', end: '2024-08' }, shape: 'robot',
    short: 'Robotics 2', title: 'Robotics project 2: mapping and navigation',
    meta: 'Team of 3 · Robotics course · May – Aug 2024', icon: '🦾', color: '#e89a7b',
    desc: ['Builds a map from a recorded bag, simulates a Scout Mini robot in Stage, and sends it goals through a goal-publisher node for the ROS navigation stack.'],
    tech: ['C++', 'ROS'],
    related: ['ros1'],
    links: [{ label: 'View repository', url: 'https://github.com/JieCver1/Robotics_Project_Two' }]
  },
  {
    id: 'ros1', featured: false, kind: 'course', date: { start: '2024-03', end: '2024-05' }, shape: 'robot',
    short: 'Robotics 1', title: 'Robotics project 1: odometry',
    meta: 'Team of 3 · Robotics course · Mar – May 2024', icon: '🛰️', color: '#e8907e',
    desc: ['ROS nodes that turn GPS data into odometry and remap lidar data, so the robot knows where it is.'],
    tech: ['C++', 'ROS'],
    related: ['ros2'],
    links: [{ label: 'View repository', url: 'https://github.com/Programmer245/Robotics_Project_One' }]
  },
  {
    id: 'ux', featured: false, kind: 'course', date: { start: '2023-10', end: '2024-04' }, shape: 'hut',
    short: 'UXplorers', title: 'UXplorers',
    meta: 'Team · HCI course · Oct 2023 – Apr 2024', icon: '🧭', color: '#e6b8a2',
    desc: ['A human-computer interaction project: interviews to find user needs, low- and medium-fidelity prototypes, heuristic evaluation and user testing.'],
    tech: ['Prototyping', 'User testing'],
    links: [{ label: 'View repository', url: 'https://github.com/SteveOrDan/UXplorers' }]
  },

  /* ---------- BSc final projects (together they make up the bachelor's thesis grade) ---------- */
  {
    id: 'codex', featured: true, kind: 'bsc-final', date: { start: '2024-02', end: '2024-07' }, shape: 'cards',
    short: 'Codex Naturalis', title: 'Codex Naturalis: a networked board game in Java',
    meta: 'BSc final project · Team of 4 · Feb – Jul 2024 · 30L/30L', icon: '🃏', color: '#f2c46d',
    img: 'img/codex.jpg', imgAlt: 'Codex Naturalis game window: player scores, chat, and a board of placed cards',
    desc: ['The full board game in Java, built with an MVC architecture. It plays over both RMI and sockets, from a terminal or a JavaFX interface, and reached the highest grade tier with all three advanced features.'],
    stats: [['30L', 'final grade'], ['96%', 'method test coverage'], ['85%', 'line test coverage']],
    pointsTitle: 'Highlights',
    points: ['Complete rules, terminal UI and JavaFX GUI', 'RMI and socket networking', 'Chat, multiple matches and recovery from disconnections'],
    tech: ['Java', 'JavaFX', 'RMI · Sockets', 'JUnit', 'Maven'],
    links: [{ label: 'View repository', url: 'https://github.com/Programmer245/IS24-AM32' }]
  },
  {
    id: 'vhdl', featured: false, kind: 'bsc-final', date: { start: '2024-02', end: '2024-07' }, shape: 'chip',
    short: 'Digital logic (VHDL)', title: 'Digital logic design in VHDL',
    meta: 'BSc final project · Feb – Jul 2024 · 30L/30L', icon: '🔌', color: '#f0d27a',
    desc: ['A hardware module written in VHDL that filters sequences stored in memory and keeps track of a credibility value for each datum, verified with testbenches.'],
    stats: [['30L', 'final grade']],
    tech: ['VHDL', 'Testbenches'],
    links: [{ label: 'View repository', url: 'https://github.com/JieCver1/Prova-finale-reti-logiche' }]
  },
  {
    id: 'api', featured: false, kind: 'bsc-final', date: { start: '2022', end: '2023' }, shape: 'rbtree',
    short: 'Algorithms (C)', title: 'Highway route planner in C',
    meta: 'BSc final project · A.Y. 2022–23 · 27/30L', icon: '🛣️', color: '#e8a87c',
    desc: [
      'A program that manages service stations along a highway, each with electric cars of different ranges, and plans the route with the fewest stops between two stations.',
      'Stations are kept in a red-black tree written by hand, so adding, removing and finding them is fast.'
    ],
    stats: [['27/30L', 'final grade']],
    tech: ['C', 'Red-black tree', 'Algorithms'],
    links: [{ label: 'View repository', url: 'https://github.com/JieCver1/Prova-finale-API' }]
  }
];
