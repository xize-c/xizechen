// 所有内容都在这里改，不用动组件代码
export type Item = {
  title: string;
  sub?: string;       // 机构 / 角色
  date?: string;
  desc?: string;
  link?: string;
  image?: string;     // 放在 public/images/ 下，如 "/images/lab.jpg"
  award?: boolean;    // 获奖条目：显示 Award 标记
};

export const profile = {
  name: "Xize (Zee) Chen  陈熙泽",
  photo: "/images/me.jpg",
  school: "University of California San Diego",
  college: "Jacobs School of Engineering",
  major: "Computer Science, CSE",
  email: "xic131@ucsd.edu",
  email_personal: "xize.chen.dev@gmail.com",
  github: "https://github.com/xize-c",
  linkedin: "https://www.linkedin.com/in/xizechen",
  cv: "/cv.pdf", // 放在 public/cv.pdf
  intro: [
    "Hi, I'm Zee, a CS major at UC San Diego. I'm originally from Hohhot, Inner Mongolia, China. My research interests include Artificial Intelligence, Computer Vision, and Cybersecurity.",
    "I’m currently looking for opportunities to explore research and internship experiences. If you’re interested in collaborating or would like to connect, feel free to reach out to me by email.",
  ],
};

export const news: Item[] = [
  { date: "2026-11", title: "Won the Outstanding Evaluation Design Award at the Galileo Hackathon (AI for Science), UC San Diego HDSI", desc: "My task \"GhostLight: Seeing a Living Cell with 64 Flashes of Light\" (biological imaging) was recognized in Track 1 (Task Design).", link: "https://siderius.scitra.org/hackathon", image: "/images/galileo-award.png", award: true },
  { date: "2026-11", title: "Participated in SanD Hacks 2026", desc: "Built Academic Compass with a team of four: \"Discover Opportunities. Navigate Your Future.\"", link: "https://devpost.com/software/academic-compass", image: "/images/academic-compass.jpg" },
  { date: "2026-10", title: "Participated in the Solix AI Hackathon 2026", desc: "Built GhostLight: Low-Dose Imaging for Drug Discovery with a teammate, using AI-designed light patterns to image living cells with far less light.", link: "https://devpost.com/software/ghostlight-low-dose-imaging-for-drug-discovery", image: "/images/ghostlight-solix.jpg" },
];

export const research: Item[] = [
  { title: "Research Intern", sub: "Prof. Ninghua Zhu, Institute of Semiconductors, Chinese Academy of Sciences (CAS)", date: "Aug. 2025 – Aug. 2026",
    desc: "Processed and analyzed experimental data for a year-long research project on optoelectronic devices and integrated photonics, gaining hands-on exposure to experimental design and lab workflows. Selected via a competitive national program at the China Adolescents Science & Technology Innovation Contest Finals.", image: "/images/lab2.jpg" },
  { title: "Student Researcher", sub: "Prof. Guanglai Gao, China Talent Program, Inner Mongolia University", date: "Dec. 2023 – Dec. 2024",
    desc: "Built an AI lecture-note generator that turns class recordings into notes with timestamps, summaries, and screenshots, designing the full pipeline of video processing, speech recognition (ASR), and LLM summarization. Registered as Chinese Software Copyright No. 2025SR1231431; scored 96/100 in the program’s final evaluation and was selected for a national exchange of 80 top students at Huazhong University of Science and Technology.", image: "/images/lab1.jpg" },
  { title: "Student Researcher, Generation AI @ SCPKU", sub: "Advisor: Minglong Li, Stanford Center at Peking University", date: "May 2024 – Jul. 2024",
    desc: "Implemented a computational ghost imaging (CGI) simulation pipeline in Python and designed a compact U-Net for low-resolution image reconstruction. Proposed DMGI, a DDPM-based diffusion method for optimizing ghost-imaging light patterns, and authored the paper “Optimization of Light Source Structure in Ghost Imaging Based on a Diffusion Model Derived from DDPM.” Received an A+ final evaluation (top 15% of participants).", image: "/images/lab0.jpg" },
];

export const projects: Item[] = [
  { title: "「Long Term」 DMGI: Diffusion-Model-Optimized Illumination for Ghost Imaging", sub: "Ongoing since 2024 · Python, PyTorch", date: "2024 – Present",
    desc: "Started at the Stanford Center at Peking University (2024) with the paper “Optimization of Light Source Structure in Ghost Imaging Based on a Diffusion Model Derived from DDPM,” which uses a DDPM-style model to design the light patterns of a computational ghost imaging system instead of using random speckle. In 2026 I rebuilt it as GhostLight, an application to low-dose imaging of living cells: an adaptive U-Net designs 64 patterns over 8 rounds and reaches mean SSIM ≈0.66 on unseen BloodMNIST cell images vs. ≈0.14 for random patterns, using 29× fewer exposures and 28× less light. The GhostLight task also won the Outstanding Evaluation Design Award at the Galileo Hackathon (UCSD HDSI).",
    link: "https://github.com/xize-c/GhostLight", image: "/images/dmgi-framework-labeled.png" },
  { title: "AI Classroom Note-Generation System", sub: "China Talent Program · Chinese Software Copyright No. 2025SR1231431", date: "2024",
    desc: "Turns lecture recordings into structured notes with timestamps, summaries, and key screenshots, using a pipeline of video processing, speech recognition (ASR), and LLM summarization. Click the title to view the (redacted) software copyright certificate.",
    link: "/copyright-cert-en.pdf", image: "/images/copyright-cert-en.jpg" },
  { title: "Bluetooth-Controlled High-Altitude Airship", sub: "Future Technology Camp (China Talent Program) · University of Electronic Science and Technology of China (UESTC) · Arduino (ESP32), Bluetooth", date: "Aug. 2024",
    desc: "In a one-week team project at the UESTC Future Technology Camp, built a remotely controlled airship on an ESP32-based Arduino board that pairs with a smartphone app over Bluetooth. Worked across the control program, circuit wiring, and phone-to-board communication; the airship flew and responded reliably to app commands. Earned a recommendation letter from Prof. Zhongxiao Yang (UESTC) for my work at the workshop.",
    link: "https://www.imast.org.cn/c/2024-08-26/30393.shtml", image: "/images/airship.jpg" },
];

export const publications: Item[] = [
  
];
// Add Volunteer Work
export const activities: Item[] = [
  { title: "Teaching Assistant, Course XXX", sub: "XXX University", date: "2025" },
  { title: "Member, XXX Club", date: "2024 – Present", image: "/images/club.jpg" },
];

export const honors: Item[] = [
  { title: "China Association for Science and Technology (CAST) Chairman’s Award (with ¥5000)", sub: "39th China Adolescents Science & Technology Innovation Contest", date: "2025"},
  { title: "GalaxyCore Special Award (with ¥10000)", sub: "Sponsored by GalaxyCore Inc., 39th China Adolescents Science & Technology Innovation Contest", date: "2025" },
  { title: "Platinum Division", sub: "USA Computing Olympiad (USACO)", date: "2026" },
  { title: "Outstanding Scholar in Computer Science (top 80/1800)", sub: "China Talent Program (YINGCAIJIHUA)", date: "2024" },
  { title: "Outstanding Award (Top 10%)", sub: "National Olympiad in AI (NOAI)", date: "2025" },
  { title: "Outstanding Evaluation Design Award — \"GhostLight\" (Biological Imaging)", sub: "Galileo Hackathon: AI for Science, Track 1 (Task Design), UC San Diego HDSI & NSF", date: "2026", link: "https://siderius.scitra.org/hackathon" },
];
