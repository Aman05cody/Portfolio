export const profile = {
  name: "Aman Prasad Bari",
  roles: ["AI/ML Enthusiast", "CSE (IoT) Undergraduate", "Problem Solver"],
  location: "Kolkata, India",
  email: "amanprasadbari05@gmail.com",
  githubUsername: "Aman05cody",
  github: "https://github.com/Aman05cody",
  linkedin: "https://www.linkedin.com/in/aman-prasad-bari/",
  availability: "Open to AI/ML internships, projects, and collaborations.",
  resumePath: "/Aman_Prasad_Bari_Resume_Nophone_2026-12.pdf",
  portrait: {
    src: "/profile/aman-prasad-bari.webp",
    alt: "Aman Prasad Bari wearing glasses and a black shirt",
  } as PortfolioImage | null,
};

export const education = {
  degree: "B.Tech in Computer Science & Engineering (IoT)",
  college: "Techno Main Salt Lake",
  university: "MAKAUT",
  years: "2024–2028",
  cgpa: "8.09/10" as string | null,
};

export const schoolEducation = [
  {
    level: "Higher Secondary Education",
    school: "Maria’s Day School, Howrah",
    qualification: "ISC (Class XII)",
    year: "2024",
    score: "95.5%",
  },
  {
    level: "Secondary Education",
    school: "Maria’s Day School, Howrah",
    qualification: "ICSE (Class X)",
    year: "2022",
    score: "96.4%",
  },
];

export const discovery = {
  topic: "portfolio",
  allowForks: false,
  // Matching ignores capitals and separators. Add any renamed repository here.
  excludedRepositories: [
    "AttendIQ",
    "AttendIQ — Smart Attendance + Focus Tracker",
    "SkyGuard",
    "SkyGuard-AI",
    "AI-Text-Summarizer", // Temporarily hidden. Remove this entry to allow topic-based discovery again.
  ],
};

export type PortfolioImage = { src: string; alt: string };
export type Project = {
  repository: string;
  repoUrl: string;
  title: string;
  category?: string;
  art?: "pose" | "face" | "text";
  description?: string;
  technologies: string[];
  link?: { url: string; label: string };
  analyticsLink?: { url: string; label: string };
  evidenceLinks?: { url: string; label: string }[];
  image?: PortfolioImage;
  screenshots?: string[];
  featured?: boolean;
  order?: number;
  language?: string | null;
  updatedAt?: string;
  topics?: string[];
  defaultBranch?: string;
  caseStudy?: {
    problem?: string;
    approach?: string;
    features?: string[];
    results?: string;
    limitations?: string;
  };
};

// An entry can be removed once the repository's portfolio topic and metadata are ready.
export const featuredProjects: Project[] = [
  {
    repository: "RetailIQ",
    repoUrl: "https://github.com/Aman05cody/RetailIQ",
    title: "RetailIQ — Full-Stack E-commerce & Business Intelligence Platform",
    category: "3D Commerce · Business Intelligence",
    image: {
      src: "/projects/retailiq-studio.webp",
      alt: "Live RetailIQ Studio Edit dark-mode storefront with interactive 3D headphone model",
    },
    description: "An interactive Three.js storefront with PostgreSQL-backed checkout, protected inventory and operational reporting. Its separate historical Olist warehouse analyzes 99,441 placed orders across six dashboards, 16 SQL analytical views and 49 authored DAX measures.",
    technologies: ["Next.js", "TypeScript", "Three.js", "FastAPI", "PostgreSQL", "Python ETL", "SQL", "Power BI", "DAX"],
    link: { url: "https://retail-iq-smoky.vercel.app/", label: "Live application" },
    analyticsLink: { url: "https://retailiq-web-five.vercel.app/", label: "Analytics dashboard" },
    evidenceLinks: [
      { url: "/projects/retailiq-historical.webp", label: "Historical BI screenshot (live)" },
      { url: "/projects/retailiq-admin-local.webp", label: "Admin screenshot (local test)" },
    ],
    featured: true,
    order: -1,
  },
  {
    repository: "RetainIQ",
    repoUrl: "https://github.com/Aman05cody/RetainIQ",
    title: "RetainIQ",
    category: "AI Customer Intelligence & Retention Platform",
    image: {
      src: "/projects/retainiq.webp",
      alt: "Live RetainIQ executive dashboard for the IBM Telco benchmark",
    },
    screenshots: ["/projects/retainiq.webp", "/projects/retainiq-map.webp"],
    description: "Analyzes churn risk for 7,043 IBM Telco benchmark customers with SHAP explanations, customer segmentation, a PCA map, financial exposure, retention scenarios, and an evidence-based analytics Copilot.",
    technologies: ["Python", "scikit-learn", "SHAP", "PostgreSQL", "FastAPI", "Next.js"],
    link: { url: "https://retain-iq-three.vercel.app", label: "Live demo" },
    featured: true,
    order: 0,
    caseStudy: {
      problem: "Subscription teams need evidence to decide which customers to review for retention.",
      approach: "Versioned churn and segmentation models feed SQL rollups through a scoped FastAPI service.",
      features: ["Churn propensity with SHAP", "K-Means and PCA", "Financial exposure and retention scenarios", "Analytics Copilot"],
      results: "The public benchmark reconciles 7,043 customers and 1,869 observed churns.",
      limitations: "Exposure is a benchmark proxy. Retention scenarios depend on user-supplied assumptions.",
    },
  },
  {
    repository: "RepSense---AI-Gym-Coach",
    repoUrl: "https://github.com/Aman05cody/RepSense---AI-Gym-Coach",
    title: "RepSense",
    category: "AI Gym Coach",
    art: "pose",
    image: {
      src: "/projects/repsense.webp",
      alt: "RepSense welcome screen and training profile setup",
    },
    description: "Counts reps and sets from camera pose landmarks, tracks exercise form, and saves workout history. Groq powers the coaching feedback.",
    technologies: ["Python", "Streamlit", "MediaPipe", "OpenCV", "SQLite", "Groq API"],
    link: { url: "https://repsense-ai-gym-coach.netlify.app/", label: "Landing page" },
    featured: true,
    order: 1,
  },
  {
    repository: "snapclass-AI-Attendance",
    repoUrl: "https://github.com/Aman05cody/snapclass-AI-Attendance",
    title: "SnapClass",
    category: "AI Attendance System",
    art: "face",
    image: {
      src: "/projects/snapclass.webp",
      alt: "SnapClass home screen with separate student and teacher portals",
    },
    description: "Matches faces in classroom photos and voices in audio clips to enrolled students. Teachers review matches and save attendance to Supabase.",
    technologies: ["Python", "Streamlit", "dlib", "Resemblyzer", "librosa", "Supabase"],
    link: { url: "https://snapclass-landing-cyan.vercel.app/", label: "Landing page" },
    featured: true,
    order: 2,
  },
  {
    repository: "Expense-Budget-AI",
    repoUrl: "https://github.com/Aman05cody/Expense-Budget-AI",
    title: "Expense Budget AI",
    category: "Smart Spending Tracker",
    image: {
      src: "/projects/expense-budget-ai.webp",
      alt: "Expense Budget AI demo dashboard with savings, income, spending, and cash-flow charts",
    },
    description: "Imports CSV, Excel, and text-based PDF statements, suggests transaction categories, tracks budget limits, and forecasts spending. Exports filtered reports to PDF and Excel.",
    technologies: ["Python", "Streamlit", "pandas", "scikit-learn", "SQLite", "Plotly"],
    link: { url: "https://expense-budget-ai.streamlit.app/", label: "Live demo" },
    featured: true,
    order: 3,
  },
  {
    repository: "HomelyHub",
    repoUrl: "https://github.com/Aman05cody/HomelyHub",
    title: "HomelyHub",
    category: "Property Booking Platform · Emertxe Internship",
    image: {
      src: "/projects/homelyhub.webp",
      alt: "HomelyHub property discovery page with rental listings and a destination search bar",
    },
    description: "A holiday rental platform for searching stays, publishing listings, managing bookings, and planning trips with an AI itinerary assistant.",
    technologies: ["React", "Node.js", "Express", "MongoDB", "ImageKit", "Groq API"],
    link: { url: "https://homelyhubpt.netlify.app/", label: "Live demo" },
    featured: true,
    order: 4,
  },
  {
    repository: "DocuMind",
    repoUrl: "https://github.com/Aman05cody/DocuMind",
    title: "DocuMind",
    category: "Document Intelligence & Knowledge Retrieval",
    art: "text",
    image: {
      src: "/projects/documind.webp",
      alt: "DocuMind local workspace preview from Phase 6",
    },
    description: "Indexes PDF, DOCX, TXT and Markdown documents locally, with keyword retrieval and clickable source passages. The live sample workspace contains 12 documents and 36 passages, with retrieval-only evidence.",
    technologies: ["Python", "FastAPI", "Next.js", "TypeScript", "SQLite", "BM25"],
    link: { url: "https://frontend-gilt-eight-34.vercel.app/", label: "Live demo" },
    featured: true,
    order: 5,
    caseStudy: {
      problem: "Find relevant document evidence without losing the original source context.",
      approach: "Parse and chunk documents, index text, rank matching passages and expose the original excerpts.",
      features: ["Local private accounts", "Four document formats", "Keyword retrieval", "Clickable source passages"],
      results: "On 20 labeled answerable synthetic queries, keyword Recall@5 was 0.775 and MRR was 0.750. All 75 returned references were verified against the stored passages.",
      limitations: "Public demo is read-only. Hosted private persistence, current neural inference and live Groq answers remain unverified.",
    },
  },
];
