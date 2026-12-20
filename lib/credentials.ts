type CertificateImage = {
  src: `/certificates/${string}`;
  width: number;
  height: number;
};

export type Credential = {
  id: string;
  category: "Achievement" | "Course certification" | "Internship" | "Virtual Job Simulation";
  title: string;
  issuer: string;
  date?: string;
  description: string;
  featured?: boolean;
  certificate: CertificateImage & { pdf?: `/certificates/${string}.pdf` };
};

export const credentials: readonly Credential[] = [
  {
    id: "hardwired",
    category: "Achievement",
    title: "Hardwired INFOTSAV’25 — Finalist",
    issuer: "ABV-IIITM Gwalior",
    date: "October 12, 2025",
    description: "Secured a finalist position as part of Team Gemini.",
    featured: true,
    certificate: { src: "/certificates/hardwired-infotsav.webp", width: 1600, height: 1131 },
  },
  {
    id: "prime-aiml",
    category: "Course certification",
    title: "Prime AI/ML — Certificate of Completion",
    issuer: "Apna College",
    description: "Successfully completed the Prime AI/ML course.",
    certificate: {
      src: "/certificates/prime-aiml.preview.webp", width: 1800, height: 1273,
      pdf: "/certificates/prime-aiml.pdf",
    },
  },
  {
    id: "emertxe",
    category: "Internship",
    title: "MERN Stack Internship",
    issuer: "Emertxe",
    date: "August 12 – September 16, 2026",
    description: "Successfully completed an online internship and developed HomelyHub — Property Booking Platform.",
    certificate: {
      src: "/certificates/emertxe-mern.preview.webp", width: 1800, height: 1273,
      pdf: "/certificates/emertxe-mern.pdf",
    },
  },
  {
    id: "bcg-x-forage",
    category: "Virtual Job Simulation",
    title: "BCG X – Data Science Job Simulation",
    issuer: "BCG X via Forage",
    date: "December 19, 2026",
    description: "Completed practical tasks in business problem framing, exploratory data analysis, data cleaning, feature engineering, machine learning modeling and evaluation.",
    certificate: {
      src: "/certificates/bcg-x-forage.preview.webp", width: 1800, height: 1275,
      pdf: "/certificates/bcg-x-forage.pdf",
    },
  },
];
