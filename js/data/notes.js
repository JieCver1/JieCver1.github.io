/* =====================================================================
   NOTES — what I studied and wrote down:
   course note collections, study guides, thesis and research.
   Rule of thumb: "Is it knowledge I collected or researched?" → here.
   kind: 'research' → shown in the observatory; everything else → a card in the book of cards.
   Give each entry an `icon` (it is drawn in the middle of its card).

   Template for a course-notes entry:
   {
     id: 'notes-ml', featured: false, kind: 'notes', date: { start: '2025-09', end: '2026-01' },
     short: 'ML notes', title: 'Machine Learning — course notes', meta: 'PoliMi · A.Y. 2025–26', icon: '📒',
     desc: ['What the collection covers.'], tech: ['LaTeX'],
     links: [{ label: 'Read the notes', url: 'https://…' }]
   }
   ===================================================================== */
export const NOTES = [
  {
    id: 'research', featured: true, kind: 'research', date: { ongoing: true }, shape: 'dome', short: 'Thesis · Brain MRI', title: 'Now: predicting how the brain changes',
    meta: 'MSc thesis · AIRLab · ongoing', icon: '🧠', color: '#e8907e',
    desc: [
      "My MSc thesis at AIRLab: generative models that predict how a patient's brain MRI will change, starting from their earlier scans.",
      'I am exploring latent diffusion models on longitudinal ADNI and OASIS-3 data, and building the full pipeline myself: data processing and multi-GPU training in PyTorch, run with SLURM on the EuroHPC Karolina supercomputer.'
    ],
    tech: ['PyTorch', 'Latent diffusion', 'Multi-GPU training', 'SLURM', 'ADNI · OASIS-3', 'EuroHPC Karolina'],
    note: 'Ongoing research, no public code yet.',
    links: []
  },
  {
    id: 'interview', featured: false, kind: 'notes', date: { start: '2026-10', end: '2026-12' }, shape: 'bookshelf', short: 'Interview prep', title: 'Tech interview prep roadmap',
    meta: 'Oct – Dec 2026', icon: '📚', color: '#9ccfb8',
    desc: ['LeetCode problems in 12 patterns, each with a template, explanation, Python solution and tests, plus a study checklist for ML, AI and software-engineer roles.'],
    tech: ['Python', 'pytest'],
    links: [{ label: 'View repository', url: 'https://github.com/JieCver1/Tech-Interview-Prep-Roadmap' }]
  }
];
