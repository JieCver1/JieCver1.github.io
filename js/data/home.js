/* =====================================================================
   J-320 (HOME) — who I am. Keep this small: About, and later CV / contact.
   Rule of thumb: "Is it about me rather than something I did?" → here.
   J-320 entries are placed by hand with pos: [x, z] (0,0 = the north pole).
   ===================================================================== */
export const HOME = [
  {
    id: 'about', shape: 'rose', short: 'About me', title: 'Jie Chen', meta: 'Hello from J-320 👋', icon: '🌹',
    color: '#f5c87a', pos: [0, 0],
    // About me opens as a traveller's passport from J-320 (see ui/panel.js, aboutPage)
    layout: 'passport',
    passport: {
      photo: 'img/profile.png', photoAlt: 'Pixel-art portrait of Jie Chen',
      monogram: 'JC', // shown if there is no photo
      fields: [
        ['Name', 'Jie Chen'],
        ['Home', 'Asteroid J-320'],
        ['Based in', 'Italy'],
        ['Studying', 'MSc CSE · PoliMi (AIRLab)'],
        ['Speaks', 'EN · IT · ZH'],
        ['Builds', 'Generative AI & Deep Learning · Recommenders · LLM agents · Medical imaging']
      ],
      status: 'Open to ML/AI roles & research',
      mrz: ['P<J320<CHEN<<JIE<<<<<<<<<<<<<<<<<<<<<<', 'ML<AI<ENGINEER<<POLIMI<AIRLAB<<<<<<<2026']
    },
    signature: '— Jie, from J-320',
    pointIcons: { Programming: '⌨️', 'Tools & ML': '🧪', Languages: '🗣️' },
    desc: [
      'MSc student in Computer Science & Engineering at Politecnico di Milano (AIRLab). I build machine-learning systems end to end with my team: recommender systems, LLM agents with retrieval, and deep-learning models for medical imaging.',
      "Based in Italy, working in English, Italian and Chinese. I'm open to ML/AI engineering roles and research collaborations, so feel free to reach out."
    ],
    stats: [['13', 'projects, 2022 – 2026'], ['Top 3', 'of 41 teams, real-time LLM quiz agent'], ['3', 'working languages: EN · IT · ZH']],
    pointsTitle: 'Skills',
    points: [
      'Programming — Python, Java, C, SQL',
      'Tools & ML — PyTorch, NumPy, XGBoost, Git, SLURM (multi-GPU HPC), RAG, tool-calling agents, LLM evaluation, Diffusion Models, AI coding assistants',
      'Languages — Chinese (Native), Italian (Near-native), English (Proficient), French and Japanese (Beginner)'
    ],
    factsTitle: 'Fun facts',
    facts: [
      'I really like durian pizza. Yes, durian, on pizza.',
      'As a kid I was sure I had magic like Sakura from Cardcaptor Sakura, and that I was secretly very talented at it. Unfortunately, it is still a secret.',
      { art: 'prince', fancy: true, text: '“What is essential is invisible to the eye.”', cite: 'the fox, The Little Prince' }
    ],
    tech: [],
    linksFirst: true,
    links: [
      // opens a Gmail compose window in a new tab, addressed to me
      { label: 'jie20.chen@gmail.com', email: 'jie20.chen@gmail.com',
        url: 'https://mail.google.com/mail/?view=cm&fs=1&to=jie20.chen@gmail.com' },
      // the CV: put the PDF at cv/Jie_Chen_CV.pdf; `download` saves it instead of leaving the planet
      { label: 'Download CV (PDF)', url: 'cv/Jie_Chen_CV.pdf', download: 'Jie_Chen_CV.pdf' },
      { label: 'GitHub · JieCver1', url: 'https://github.com/JieCver1', ghost: true }
    ]
  }
];
