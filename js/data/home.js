/* =====================================================================
   B-612 (HOME) — who I am. Keep this small: About, and later CV / contact.
   Rule of thumb: "Is it about me rather than something I did?" → here.
   B-612 entries are placed by hand with pos: [x, z] (0,0 = the north pole).
   ===================================================================== */
export const HOME = [
  {
    id: 'about', shape: 'rose', short: 'About me', title: 'Jie Chen', meta: 'Hello 👋', icon: '🌹',
    color: '#f5c87a', pos: [0, 0],
    desc: [
      'Student at Politecnico di Milano (AIRLab). I build machine-learning systems — recommenders, LLM agents and deep-learning models for medical images — and the software around them.',
      "Based in Italy. I work in English, Italian, French and Chinese. Let's talk about ML engineering roles and research."
    ],
    stats: [['13', 'projects, 2022 – 2026'], ['26 / 71', 'solo rank, RecSys Kaggle challenge'], ['30L', 'VHDL logic-design grade']],
    pointsTitle: "Tools I've shipped with",
    points: [
      'Machine learning — PyTorch, XGBoost, scikit-learn, Optuna, llama.cpp, Hugging Face, FAISS, BM25, rerankers',
      'Languages — Python, Java, C and C++, VHDL, SQL',
      'Systems — CUDA, MPI, OpenMP, HPC clusters (EuroHPC), ROS, RISC-V toolchain',
      'Engineering — Git, pytest, JUnit, Maven, LaTeX, Alloy, UML'
    ],
    tech: [],
    links: [{ label: 'GitHub · JieCver1', url: 'https://github.com/JieCver1' }]
  }
];
