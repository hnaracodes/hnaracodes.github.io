export interface Link { label: string; href: string; note?: string }

export interface Project {
  id: 'llama-emotion' | 'syncode' | 'guideglass';
  name: string;
  summary: string;
  details: string[];
  role: string;
  stack: string[];
  links: Link[];
}

export interface Experience { org: string; role: string; dates: string; text: string; points?: string[]; stack?: string[] }
export interface SkillGroup { name: string; items: string[] }
export interface Research {
  id: string;
  title: string;
  role: string;
  venue: string;
  text: string;
  award?: string;
  ongoing?: boolean;
  links: Link[];
}

export const site = {
  name: 'Hruday Nara',
  intro: 'I study computer science at Carnegie Mellon, class of 2029, and build AI systems people can actually use.',
  title: 'Hruday Nara, software and AI engineer at Carnegie Mellon',
  description:
    'Hruday Nara builds AI systems people can use. Dig down through shipped projects, team work and published research.',
  contactLine: "I'm looking for software and AI engineering roles, and I'm always up for talking research.",
  email: { label: 'Email', href: 'mailto:hrudayiitb@gmail.com' } satisfies Link,
  github: { label: 'GitHub', href: 'https://github.com/hnaracodes' } satisfies Link,
  linkedin: { label: 'LinkedIn', href: 'https://www.linkedin.com/in/sai-hruday-nara' } satisfies Link,
};

export const projects: Project[] = [
  {
    id: 'llama-emotion',
    name: 'Llama-Emotion',
    summary: "Steers a language model's tone from inside the model instead of through the prompt.",
    details: [
      "A small spiking network, modeled on the brain's amygdala, turns the feeling of a conversation into a signal that nudges a frozen Llama 3.2 1B through its hidden states.",
      'It beat activation steering of equal strength in 5 of 6 comparisons and lost none.',
      'The whole stack runs on one consumer GPU, with the model quantized to 4 bits and a compressed KV cache.',
    ],
    role: 'Creator',
    stack: ['PyTorch', 'Spiking neural networks', 'bitsandbytes', 'Modal'],
    links: [{ label: 'Read the code', href: 'https://github.com/hnaracodes/Llama-Emotion' }],
  },
  {
    id: 'syncode',
    name: 'SynCode',
    summary: 'Share one live AI coding session with your whole team.',
    details: [
      'Everyone opens the same link, watches the same agent work, and can step in to redirect it mid-task.',
      'When the agent tries something risky, anyone in the room can block it, and the agent adapts to the reason they give.',
      'More than 20 people have used it, including student teams at CMU.',
    ],
    role: 'Creator',
    stack: ['TypeScript', 'Electron', 'WebSockets', 'Claude Agent SDK'],
    links: [
      { label: 'Read the code', href: 'https://github.com/hnaracodes/Nexus' },
      {
        label: 'Open the live app',
        href: 'https://dltozz9cdhnjh.cloudfront.net/',
        note: 'Starting a room needs an Anthropic API key.',
      },
    ],
  },
  {
    id: 'guideglass',
    name: 'GuideGlass',
    summary: 'Camera-based smart glasses that help visually impaired people get around.',
    details: [
      'They spot obstacles with just a camera and give turn-by-turn walking directions.',
      'Hazard alerts run on the device in under 100 ms, so they never wait behind the slower cloud model.',
      'I led AI development and a team of 6 engineers, and we tested it with 6 users.',
    ],
    role: 'R&D lead',
    stack: ['Kotlin', 'ML Kit', 'MiDaS V2', 'Gemini Live', 'Maps SDK'],
    links: [{ label: 'Read the code', href: 'https://github.com/hnaracodes/GuideGlass' }],
  },
];

export const experience: Experience[] = [
  {
    org: 'Carnegie Mellon Racing',
    role: 'Driverless team',
    dates: 'Fall 2026 to now',
    text: 'I work on how the autonomous race car sees the track and plans its path.',
    points: [
      "I'm making the LiDAR filtering much better at telling the ground apart from cones, and one change cut its error in half (50%).",
      "I'm fixing LiDAR lag. A sweep takes time, so at speed the car has already moved before it finishes and cones show up smeared or late. I'm correcting each point for the car's motion and cutting delays, so the planner sees cones where they really are.",
      'I improved SLAM, which builds the map of cones, so it agrees on cone colors and shows why it matches cones the way it does. I also cut the car’s wobble by lining up rows of cones on the skidpad.',
    ],
    stack: ['ROS 2', 'C++', 'GTSAM', 'PCL', 'Eigen', 'Hesai LiDAR'],
  },
  {
    org: 'ScottyLabs',
    role: 'Labrador committee',
    dates: 'Fall 2026 to now',
    text: "I'm co-building BusyTartan, which shows how crowded places on campus are. A Raspberry Pi counts people on the device with YOLO, and Flutter and web apps show the result.",
  },
  {
    org: 'LG Hacks',
    role: 'Founder and lead organizer',
    dates: 'March 2024 to October 2025',
    text: 'I started a student hackathon that drew more than 400 people across 2 events. I led 8 organizers and we raised over $10K for each one.',
  },
];

export const skills: SkillGroup[] = [
  { name: 'Languages', items: ['Python', 'Java', 'C', 'Kotlin', 'TypeScript/JavaScript', 'SQL'] },
  {
    name: 'AI and ML',
    items: ['PyTorch', 'TensorFlow', 'scikit-learn', 'YOLO', 'RAG', 'LoRA', 'Quantization', 'LangGraph', 'MCP'],
  },
  {
    name: 'Apps and infrastructure',
    items: ['Electron', 'Flutter', 'Android', 'Next.js', 'FastAPI', 'WebSockets', 'Redis', 'PostgreSQL', 'Docker', 'Modal', 'Linux', 'Git'],
  },
];

export const research: Research[] = [
  {
    id: 'chaos',
    title: 'Predicting chaotic systems from their starting point',
    role: 'Second author, led a 10-person team',
    venue: 'ICBBT 2025, IEEE Xplore',
    text: 'I designed the time-step framework for predicting where a chaotic system will go from its initial conditions alone, with no history of how it moved. Error stayed under 0.05 RMSE for 52 steps on multi-pendulum systems and 65 steps on Mackey-Glass blood cell production dynamics.',
    award: 'Best Oral Presentation, top 8 of 200+',
    links: [
      { label: 'Read it on IEEE Xplore', href: 'https://ieeexplore.ieee.org/document/11276693' },
      { label: 'Read the arXiv preprint', href: 'https://arxiv.org/abs/2504.13453' },
    ],
  },
  {
    id: 'tpu',
    title: 'Teaching a small model to write TPU kernels',
    role: 'Team of 3',
    venue: 'Started November 2026',
    ongoing: true,
    text: "We're fine-tuning a small Gemma model to turn plain JAX code into Pallas kernels that run correctly and fast on real TPUs. I built the oracle that grades every kernel: it has to compile, match the reference on 3 seeds and reach at least 0.7x the speed of XLA. We'll test it on JAXBench against the untrained model.",
    links: [{ label: 'Read the code', href: 'https://github.com/Art4v/gemma-hackathon-research' }],
  },
  {
    id: 'cardiac',
    title: 'A patient-specific heart model for drug safety',
    role: 'Personal project',
    venue: 'Started September 2026',
    ongoing: true,
    text: "I'm building a model of the heart's electrical activity, calibrated to each person's ECG, to test whether it predicts how a drug changes their QT interval better than the standard population model. It's early, so there are no results yet.",
    links: [],
  },
  {
    id: 'spud',
    title: 'Where computer-use agents cross the line',
    role: 'Undergraduate researcher, SPUD Lab',
    venue: 'Carnegie Mellon, September 2026 to now',
    text: "I study when AI agents that control a computer overstep someone's privacy. I'm also helping build the lab's sandbox, where people approve an agent's actions before they run.",
    links: [],
  },
  {
    id: 'xu',
    title: 'MRI synthesis and protein localization',
    role: 'Undergraduate researcher, Xu Lab',
    venue: 'Carnegie Mellon, October 2026 to now',
    text: "I'm training a diffusion model that turns a segmentation map into a realistic MRI scan, without matched pairs to learn from. I was also picked for the lab's cryo-ET project, where I'm working toward locating proteins in chromatophores.",
    links: [],
  },
  {
    id: 'fluorine',
    title: 'Faster chemical shift predictions for fluorine',
    role: 'Co-author',
    venue: 'Artificial Intelligence Chemistry (Elsevier), 2024',
    text: 'I trained and tuned 13 models on 501 compounds. The best one had an average error of 3.31 ppm and cut a calculation that takes hundreds of seconds down to milliseconds.',
    links: [{ label: 'Read the paper', href: 'https://www.sciencedirect.com/science/article/pii/S2949747724000368' }],
  },
];
