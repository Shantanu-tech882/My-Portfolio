// Keep the two downloadable editions in src/assets in sync with these details.
export const resume = {
  role: 'Creative & Full-Stack Developer',
  location: 'Chakradharpur, Jharkhand, India',
  summary:
    'I build web and mobile apps for students and small businesses. I use AI to automate repetitive tasks so I can spend more time on debugging and design. One example is a Playwright script that tests my portfolio across 36 combinations of screen size, theme and motion settings.',
  degree: 'Bachelor of Computer Applications (BCA)',
  specialization: 'Artificial Intelligence and Deep Learning',
  year: 'Second year',
  grade: 'CGPA 8.2',
  college: 'Arka Jain University, Jamshedpur, Jharkhand',
  projects: [
    {
      id: 'outstand',
      tech: 'Next.js, React Native, TypeScript, Firebase',
      bullets: [
        'Built a web and mobile study planner that turns a syllabus into a weekly plan with daily tasks.',
        'Integrated an AI tutor, practice quizzes and a focus timer into the same study space.',
      ],
    },
    {
      id: 'powerhouse',
      tech: 'HTML, CSS, JavaScript',
      bullets: [
        'Designed a mobile-friendly gym site with a training zone gallery and a weekly workout planner.',
        'Built a calculator that shows visitors the full membership cost, including the joining fee.',
      ],
    },
  ],
  skills: [
    ['Programming', 'JavaScript, TypeScript, Python, Java, C, SQL'],
    ['Web and mobile', 'React, Next.js, React Native, HTML, CSS'],
    ['Backend and data', 'Node.js, Firebase, PostgreSQL, MongoDB'],
    ['Developer tools', 'Git, GitHub, Antigravity, Playwright'],
  ],
  achievements: [
    [
      'Smart India Internal Hackathon 2026',
      'Placed second with a six-person team at Arka Jain University.',
    ],
    ['NPTEL, IIT Kharagpur', 'Programming in Java and Management Information System (Elite).'],
    ['IBM', 'Cloud Fundamentals.'],
  ],
  personal: [
    ['Languages', 'English, Hindi and Bengali'],
    ['Interests', 'Playing football and cricket, travelling and spending time in nature.'],
  ],
} as const
