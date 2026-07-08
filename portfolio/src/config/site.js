// Personal data, projects, experience — edit this file to update content
export const siteConfig = {
  name: 'Aditya Pandey',
  title: 'Full-Stack Developer',
  subtitle: 'Cloud & AI Enthusiast',
  bio: 'Passionate developer navigating the intersection of Full-Stack Development, Cloud Computing, and Artificial Intelligence. I build structured, scalable applications and continuously push the boundaries of modern web technology.',
  email: 'ap294105@gmail.com',
  socials: {
    github: 'https://github.com/ap294105-cloud',
    gmail: 'mailto:ap294105@gmail.com',
    donate: 'https://www.buymeacoffee.com/ap294105',
  },
  navLinks: [
    { label: 'Home', href: '#hero' },
    { label: 'About', href: '#about' },
    { label: 'Projects', href: '#projects' },
    { label: 'Experience', href: '#experience' },
    { label: 'Donate', href: '#donate' },
    { label: 'Contact', href: '#contact' },
  ],
  skills: [
    { name: 'React', icon: '⚛️', proficiency: 90 },
    { name: 'JavaScript', icon: '🟨', proficiency: 92 },
    { name: 'Python', icon: '🐍', proficiency: 85 },
    { name: 'Node.js', icon: '🟢', proficiency: 80 },
    { name: 'TypeScript', icon: '🔷', proficiency: 78 },
    { name: 'Google Cloud', icon: '☁️', proficiency: 75 },
    { name: 'Three.js', icon: '🎨', proficiency: 70 },
    { name: 'AI / ML', icon: '🤖', proficiency: 68 },
  ],
  projects: [
    {
      title: 'Omni-Chat (WhatsApp Clone)',
      description:
        'A real-time chat application featuring real-time messaging, user authentication, and a responsive UI inspired by WhatsApp.',
      tags: ['React', 'Node.js', 'Socket.io', 'MongoDB'],
      image: null,
      github: 'https://github.com/ap294105-cloud/whatsapp-clone',
      live: 'https://omni-chat-nv83.onrender.com',
    },
    {
      title: 'OmniStudy AI',
      description:
        'An AI-integrated study platform with intelligent tutoring, cloud deployment, and a mobile companion app.',
      tags: ['React', 'Node.js', 'AI', 'Google Cloud'],
      image: null,
      github: 'https://github.com/ap294105-cloud/omnistudy-ai',
      live: 'https://omnistudy-ai.onrender.com',
    },
    {
      title: 'School Management System',
      description:
        'Full-stack utility software for managing student records, attendance, and administrative workflows. (Currently under development)',
      tags: ['Python', 'JavaScript', 'Full-Stack'],
      image: null,
      github: 'https://github.com/ap294105-cloud/Academix-School-Management-System-At-Industrial-Grade',
      live: 'https://academix-school-management-system-at.onrender.com',
    },
    {
      title: 'Portfolio 3D',
      description:
        'This immersive 3D portfolio website built with React Three Fiber, GSAP scroll animations, and cinematic design.',
      tags: ['Three.js', 'R3F', 'GSAP', 'React'],
      image: null,
      github: '#',
      live: '#',
    },
  ],
  experience: [
    {
      role: 'Full-Stack Developer',
      company: 'Self / Freelance',
      period: '2024 — Present',
      highlights: [
        'Built and deployed multiple full-stack web applications',
        'Integrated AI APIs (Groq) into scalable projects',
        'Managed cloud infrastructure on Google Cloud Platform',
      ],
    },
    {
      role: 'Diploma in CS & Engineering',
      company: 'Chattrapati Shahuji Maharaj Govt Polytechnic College, Ambedkarnagar',
      period: 'Present',
      highlights: [
        'Passed 12th standard with Computer Science',
        'Building end-to-end projects combining web and AI technologies',
        'Preparing for Google Associate Cloud Engineer certification',
      ],
    },
  ],
};
