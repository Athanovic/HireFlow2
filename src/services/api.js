const REMOTIVE_API_URL = "https://remotive.com/api/remote-jobs";
const DEFAULT_TIMEOUT = 12000;
const LOCAL_JOBS_KEY = "hireflow_local_jobs";
const LOCAL_CVS_KEY = "hireflow_local_cvs";
const LOCAL_APPLICATIONS_KEY = "hireflow_local_applications";
const APPLICATION_STATUSES = new Set(["submitted", "reviewing", "accepted", "rejected"]);

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(
  /\/$/,
  ""
);

export const TOKEN_KEY = "authToken";
export const USER_KEY = "authUser";

export const apiUrl = (path = "") => {
  const safePath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${safePath}`;
};

const hasBackendApi = () => Boolean(API_BASE_URL) || import.meta.env.DEV;

const canUseStorage = () => {
  return typeof window !== "undefined" && Boolean(window.localStorage);
};

const readStoredJson = (key, fallback) => {
  if (!canUseStorage()) return fallback;

  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
};

const writeStoredJson = (key, value) => {
  if (!canUseStorage()) return;

  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable in private or locked-down browser contexts.
  }
};

const getStoredUser = () => {
  return readStoredJson(USER_KEY, null) || readStoredJson("hireflow_user", null);
};

export const getAuthToken = () => {
  return (
    localStorage.getItem(TOKEN_KEY) ||
    localStorage.getItem("hireflow_auth_token")
  );
};

export const authHeaders = () => {
  const token = getAuthToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const safeText = (value, fallback = "") => {
  if (value === undefined || value === null) return fallback;
  return String(value);
};

const isValidUrl = (url = "") => {
  const value = safeText(url).trim();

  return (
    value &&
    value !== "#" &&
    value !== "/" &&
    value.toLowerCase() !== "javascript:void(0)"
  );
};

const buildQueryString = (params = {}) => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      searchParams.append(key, String(value).trim());
    }
  });

  return searchParams.toString();
};

const createTimeoutController = (timeout = DEFAULT_TIMEOUT) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  return { controller, timeoutId };
};

export const stripHtml = (html = "") => {
  return safeText(html)
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&rsquo;/g, "'")
    .replace(/&lsquo;/g, "'")
    .replace(/&rdquo;/g, '"')
    .replace(/&ldquo;/g, '"')
    .replace(/&mdash;/g, "--")
    .replace(/&ndash;/g, "-")
    .replace(/\s{2,}/g, " ")
    .trim();
};

export const normalizeType = (type = "") => {
  const value = safeText(type).toLowerCase().replace(/[_\s-]/g, "");

  if (value === "all" || value === "alltypes" || value === "any") return "all";
  if (value.includes("fulltime") || value === "full") return "full-time";
  if (value.includes("contract")) return "contract";
  if (value.includes("parttime") || value === "part") return "part-time";
  if (value.includes("freelance")) return "freelance";
  if (value.includes("remote")) return "remote";

  return value || "remote";
};

export const normalizeTags = (tags = []) => {
  if (Array.isArray(tags)) {
    return tags.map(String).filter(Boolean).slice(0, 8);
  }

  if (typeof tags === "string") {
    const trimmed = tags.trim();
    if (!trimmed) return [];

    try {
      const parsed = JSON.parse(trimmed);

      if (Array.isArray(parsed)) {
        return parsed.map(String).filter(Boolean).slice(0, 8);
      }
    } catch {
      // Fall through to comma-separated parsing.
    }

    return trimmed
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean)
      .slice(0, 8);
  }

  return [];
};

export const LOGO_COLORS = [
  { bg: "#1C233A", color: "#7C8CFF" },
  { bg: "#1A2A20", color: "#34D399" },
  { bg: "#2A1A2A", color: "#C084FC" },
  { bg: "#2A2218", color: "#FCD34D" },
  { bg: "#1A1F2A", color: "#67E8F9" },
  { bg: "#2A1A1A", color: "#FB7185" },
  { bg: "#182028", color: "#38BDF8" },
  { bg: "#201C28", color: "#A78BFA" },
];

export const DEMO_JOBS = [
  {
    id: 1,
    title: "Frontend Developer",
    company: "HireFlow",
    companyLogo: "",
    category: "engineering",
    rawCategory: "software-dev",
    jobType: "full-time",
    location: "Nairobi, Kenya",
    salary: "KES 80k-120k",
    postedAt: "Today",
    description:
      "Build responsive, pixel-perfect interfaces using React and TypeScript. You'll own the component library, collaborate with designers in Figma, and ship features that thousands of job seekers interact with daily.",
    fullDescription:
      "Build responsive, pixel-perfect interfaces using React and TypeScript. You'll own the component library, collaborate with designers in Figma, and ship features that thousands of job seekers interact with daily. Strong knowledge of CSS, accessibility standards, and performance optimisation is expected.",
    tags: ["React", "TypeScript", "CSS", "Figma"],
    featured: true,
  },
  {
    id: 2,
    title: "Backend Engineer",
    company: "M-Pesa Africa",
    companyLogo: "",
    category: "engineering",
    rawCategory: "software-dev",
    jobType: "full-time",
    location: "Nairobi, Kenya",
    salary: "KES 100k-150k",
    postedAt: "Today",
    description:
      "Design and build high-throughput REST and GraphQL APIs that process millions of financial transactions daily across Africa.",
    fullDescription:
      "Design and build high-throughput REST and GraphQL APIs that process millions of financial transactions daily across Africa. You'll work on distributed systems, ensure high uptime, and mentor junior engineers.",
    tags: ["Node.js", "PostgreSQL", "Redis", "AWS"],
    featured: true,
  },
  {
    id: 3,
    title: "UX/UI Designer",
    company: "Andela",
    companyLogo: "",
    category: "design",
    rawCategory: "design",
    jobType: "full-time",
    location: "Remote",
    salary: "$55k-$80k",
    postedAt: "1 day ago",
    description:
      "Translate user research and business requirements into elegant, intuitive product experiences using Figma and usability testing.",
    fullDescription:
      "Translate user research and business requirements into elegant, intuitive product experiences. You'll run usability tests, create wireframes and high-fidelity prototypes in Figma, and present design decisions to stakeholders.",
    tags: ["Figma", "User Research", "Prototyping", "Accessibility"],
    featured: false,
  },
  {
    id: 4,
    title: "Data Analyst",
    company: "Safaricom",
    companyLogo: "",
    category: "digital",
    rawCategory: "data",
    jobType: "full-time",
    location: "Nairobi, Kenya",
    salary: "KES 70k-100k",
    postedAt: "2 days ago",
    description:
      "Analyse customer behaviour, network performance, and revenue data to surface actionable insights with SQL and dashboards.",
    fullDescription:
      "Analyse customer behaviour, network performance, and revenue data to surface actionable insights. You'll build dashboards in Tableau, write complex SQL queries, and present findings to senior leadership weekly.",
    tags: ["SQL", "Python", "Tableau", "Excel"],
    featured: false,
  },
  {
    id: 5,
    title: "Digital Marketing Manager",
    company: "Jumia",
    companyLogo: "",
    category: "marketing",
    rawCategory: "marketing",
    jobType: "full-time",
    location: "Lagos, Nigeria",
    salary: "$40k-$60k",
    postedAt: "2 days ago",
    description:
      "Lead digital marketing channels including paid social, SEO, email campaigns, and influencer partnerships.",
    fullDescription:
      "Lead all digital marketing channels including paid social, SEO, email campaigns, and influencer partnerships. You'll set KPIs, manage a team of specialists, and own performance marketing growth.",
    tags: ["SEO", "Google Ads", "Meta", "Analytics"],
    featured: false,
  },
  {
    id: 6,
    title: "Mobile Engineer (React Native)",
    company: "Copia Global",
    companyLogo: "",
    category: "engineering",
    rawCategory: "mobile",
    jobType: "full-time",
    location: "Nairobi, Kenya",
    salary: "KES 90k-130k",
    postedAt: "1 day ago",
    description:
      "Build offline-first mobile features for a commerce app serving underserved communities across East Africa.",
    fullDescription:
      "Build offline-first mobile features for our commerce app serving underserved communities across East Africa. You'll work with Redux, Firebase, Expo, and automated testing.",
    tags: ["React Native", "Redux", "Firebase", "Expo"],
    featured: false,
  },
  {
    id: 7,
    title: "DevOps Engineer",
    company: "Pezesha",
    companyLogo: "",
    category: "engineering",
    rawCategory: "devops",
    jobType: "contract",
    location: "Remote",
    salary: "KES 80k-110k",
    postedAt: "3 days ago",
    description:
      "Own CI/CD pipelines, containerise microservices with Docker and Kubernetes, and manage infrastructure on AWS.",
    fullDescription:
      "Own our CI/CD pipelines, containerise microservices with Docker and Kubernetes, and manage infrastructure-as-code on AWS using Terraform.",
    tags: ["Docker", "Kubernetes", "AWS", "Terraform"],
    featured: false,
  },
  {
    id: 8,
    title: "Product Manager",
    company: "Flutterwave",
    companyLogo: "",
    category: "management",
    rawCategory: "product",
    jobType: "full-time",
    location: "Remote",
    salary: "$70k-$100k",
    postedAt: "3 days ago",
    description:
      "Define and execute the roadmap for a payments API product used by businesses across Africa.",
    fullDescription:
      "Define and execute the roadmap for our payments API product. You'll work cross-functionally with engineering, design, and sales to prioritise features and measure impact.",
    tags: ["Product Strategy", "Roadmap", "API", "Fintech"],
    featured: false,
  },
  {
    id: 9,
    title: "Financial Analyst",
    company: "Equity Bank",
    companyLogo: "",
    category: "finance",
    rawCategory: "finance",
    jobType: "full-time",
    location: "Nairobi, Kenya",
    salary: "KES 65k-90k",
    postedAt: "4 days ago",
    description:
      "Prepare financial models, variance analyses, and budget forecasts for retail banking teams.",
    fullDescription:
      "Prepare monthly financial models, variance analyses, and budget forecasts for the retail banking division. You'll support senior management with ad-hoc analysis and presentations.",
    tags: ["Excel", "Financial Modelling", "Accounting", "PowerPoint"],
    featured: false,
  },
  {
    id: 10,
    title: "Content Strategist",
    company: "Talent Hub",
    companyLogo: "",
    category: "marketing",
    rawCategory: "content",
    jobType: "part-time",
    location: "Remote",
    salary: "KES 45k-70k",
    postedAt: "2 days ago",
    description:
      "Develop editorial calendars, write SEO articles, and manage freelance writers to grow organic traffic.",
    fullDescription:
      "Develop editorial calendars, write long-form SEO articles, and manage freelance writers to produce content that drives organic visitors.",
    tags: ["SEO", "Content Writing", "Ahrefs", "WordPress"],
    featured: false,
  },
  {
    id: 11,
    title: "Brand Designer",
    company: "Colored",
    companyLogo: "",
    category: "design",
    rawCategory: "design",
    jobType: "freelance",
    location: "Remote",
    salary: "$35-$60/hr",
    postedAt: "5 days ago",
    description:
      "Create cohesive visual identities for startups, including logos, colour systems, typography, and guidelines.",
    fullDescription:
      "Create cohesive visual identities for early-stage startups: logos, colour systems, typography, and brand guidelines.",
    tags: ["Branding", "Illustrator", "Figma", "Typography"],
    featured: false,
  },
  {
    id: 12,
    title: "Python Backend Developer",
    company: "Ajua",
    companyLogo: "",
    category: "development",
    rawCategory: "software-dev",
    jobType: "part-time",
    location: "Nairobi, Kenya",
    salary: "KES 40k-60k",
    postedAt: "5 days ago",
    description:
      "Build and maintain data ingestion microservices using Flask, Celery, Redis, and Pytest.",
    fullDescription:
      "Build and maintain data ingestion microservices using Flask and Celery. You'll write unit tests with Pytest and improve pipeline reliability.",
    tags: ["Python", "Flask", "Celery", "Redis"],
    featured: false,
  },
];

const mapCategory = (category = "", title = "", tags = []) => {
  const combined = [
    safeText(category),
    safeText(title),
    ...(Array.isArray(tags) ? tags.map(String) : []),
  ]
    .join(" ")
    .toLowerCase();

  if (
    combined.includes("software") ||
    combined.includes("engineer") ||
    combined.includes("developer") ||
    combined.includes("frontend") ||
    combined.includes("backend") ||
    combined.includes("devops") ||
    combined.includes("react") ||
    combined.includes("node") ||
    combined.includes("python")
  ) {
    return "engineering";
  }

  if (
    combined.includes("design") ||
    combined.includes("designer") ||
    combined.includes("ux") ||
    combined.includes("ui") ||
    combined.includes("brand")
  ) {
    return "design";
  }

  if (
    combined.includes("marketing") ||
    combined.includes("seo") ||
    combined.includes("content") ||
    combined.includes("growth") ||
    combined.includes("social")
  ) {
    return "marketing";
  }

  if (
    combined.includes("data") ||
    combined.includes("analytics") ||
    combined.includes("analyst") ||
    combined.includes("machine learning") ||
    combined.includes("ai") ||
    combined.includes("ml")
  ) {
    return "digital";
  }

  if (
    combined.includes("manager") ||
    combined.includes("management") ||
    combined.includes("product") ||
    combined.includes("project") ||
    combined.includes("operations")
  ) {
    return "management";
  }

  if (
    combined.includes("finance") ||
    combined.includes("account") ||
    combined.includes("sales") ||
    combined.includes("business")
  ) {
    return "finance";
  }

  return "development";
};

const formatDate = (dateValue) => {
  if (!dateValue) return "Recently";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "Recently";
  }

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
};

const normalizeJob = (job = {}) => {
  const fullDescription = stripHtml(
    job.fullDescription || job.description || job.description_text || ""
  );

  const title = safeText(job.title, "Untitled Job");
  const company = safeText(job.company || job.company_name, "Unknown Company");
  const tags = normalizeTags(job.tags).slice(0, 5);
  const rawCategory = safeText(job.rawCategory || job.category, "General");
  const source = safeText(job.source, "Remotive");
  const createdAt = job.createdAt || job.created_at || job.publication_date || "";
  const updatedAt = job.updatedAt || job.updated_at || createdAt;

  return {
    id:
      job.id ??
      `${company}-${title}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, ""),

    externalId: job.externalId || job.external_id || "",
    title,
    company,
    companyLogo: safeText(job.companyLogo || job.company_logo || job.company_logo_url, ""),
    category: job.category
      ? mapCategory(job.category, title, tags)
      : mapCategory(rawCategory, title, tags),
    rawCategory,
    jobType: normalizeType(job.jobType || job.job_type || job.type || "remote"),
    location: safeText(
      job.location || job.candidate_required_location,
      "Remote"
    ),
    salary: safeText(job.salary, ""),
    description:
      fullDescription.length > 260
        ? `${fullDescription.slice(0, 260)}...`
        : fullDescription || "No description available yet.",
    fullDescription: fullDescription || "No description available yet.",
    url: isValidUrl(job.url) ? safeText(job.url) : "",
    applicationUrl: isValidUrl(job.applicationUrl || job.application_url)
      ? safeText(job.applicationUrl || job.application_url)
      : "",
    applyUrl: isValidUrl(job.applyUrl || job.apply_url) ? safeText(job.applyUrl || job.apply_url) : "",
    tags,
    postedAt: job.postedAt || job.posted_at || formatDate(job.publication_date),
    source,
    sourceName: job.sourceName || job.source_name || (source === "local" ? "HireFlow" : source),
    featured: Boolean(job.featured),
    postedByUserId: job.postedByUserId ?? job.posted_by_user_id ?? job.employer_id ?? null,
    createdAt,
    updatedAt,
    isLocalDraft: Boolean(job.isLocalDraft || job.is_local_draft || job.storage === "browser"),
  };
};

const jobTime = (job = {}) => {
  const values = [
    job.updatedAt,
    job.createdAt,
    job.postedAt,
    job.publication_date,
    job.updated_at,
    job.created_at,
    job.posted_at,
  ];

  for (const value of values) {
    if (!value || value === "Just now" || value === "Today") continue;

    const time = new Date(value).getTime();
    if (!Number.isNaN(time)) return time;
  }

  return job.postedAt === "Just now" || job.postedAt === "Today" ? Date.now() : 0;
};

const sortJobsByFreshness = (jobs = []) => {
  return [...jobs].sort((left, right) => jobTime(right) - jobTime(left));
};

const isLocalJobId = (id) => String(id || "").startsWith("local-job-");

const readLocalJobs = () => {
  const jobs = readStoredJson(LOCAL_JOBS_KEY, []);

  return sortJobsByFreshness(Array.isArray(jobs) ? jobs.map(normalizeJob) : []);
};

const readMyLocalJobs = () => {
  const currentUser = getStoredUser();
  const currentUserId = currentUser?.id;

  if (!currentUserId) return readLocalJobs();

  return readLocalJobs().filter((job) => {
    return !job.postedByUserId || String(job.postedByUserId) === String(currentUserId);
  });
};

const writeLocalJobs = (jobs = []) => {
  writeStoredJson(LOCAL_JOBS_KEY, sortJobsByFreshness(jobs.map(normalizeJob)));
};

const localJobFromPayload = (payload = {}, existingJob = {}) => {
  const now = new Date().toISOString();
  const currentUser = getStoredUser();
  const description = payload.description || payload.fullDescription || existingJob.fullDescription || "";

  return normalizeJob({
    ...existingJob,
    ...payload,
    id:
      existingJob.id ||
      `local-job-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    source: "local",
    sourceName: "HireFlow",
    storage: "browser",
    jobType: payload.jobType || payload.job_type || existingJob.jobType || "remote",
    description,
    fullDescription: description,
    tags: normalizeTags(payload.tags ?? existingJob.tags),
    postedAt: existingJob.postedAt || "Just now",
    createdAt: existingJob.createdAt || now,
    updatedAt: now,
    postedByUserId: existingJob.postedByUserId || currentUser?.id || null,
    isLocalDraft: true,
  });
};

const createLocalJob = (payload = {}) => {
  const job = localJobFromPayload(payload);
  writeLocalJobs([job, ...readLocalJobs()]);
  return job;
};

const updateLocalJob = (id, payload = {}) => {
  const jobs = readLocalJobs();
  const index = jobs.findIndex((job) => String(job.id) === String(id));

  if (index === -1) {
    throw new Error("Job was not found in this browser.");
  }

  const updatedJob = localJobFromPayload(payload, jobs[index]);
  const nextJobs = [...jobs];
  nextJobs[index] = updatedJob;
  writeLocalJobs(nextJobs);

  return updatedJob;
};

const deleteLocalJob = (id) => {
  const jobs = readLocalJobs();
  const nextJobs = jobs.filter((job) => String(job.id) !== String(id));
  writeLocalJobs(nextJobs);

  return jobs.length !== nextJobs.length;
};

const normalizeApplicationStatus = (status = "submitted") => {
  const value = safeText(status, "submitted").trim().toLowerCase();

  if (value === "declined") return "rejected";

  return APPLICATION_STATUSES.has(value) ? value : "submitted";
};

const normalizeApplication = (application = {}) => {
  const now = new Date().toISOString();

  return {
    id: application.id,
    userId: application.userId ?? application.user_id ?? "",
    jobId: application.jobId ?? application.job_id ?? "",
    cvId: application.cvId ?? application.cv_id ?? null,
    coverLetter: safeText(application.coverLetter || application.cover_letter, ""),
    status: normalizeApplicationStatus(application.status),
    createdAt: application.createdAt || application.created_at || now,
    updatedAt: application.updatedAt || application.updated_at || application.createdAt || now,
    jobTitle: safeText(application.jobTitle || application.job_title, "Selected job"),
    company: safeText(application.company, "HireFlow"),
    jobLocation: safeText(application.jobLocation || application.job_location, "Remote"),
    applicantName: safeText(application.applicantName || application.applicant_name, "Applicant"),
    applicantEmail: safeText(application.applicantEmail || application.applicant_email, ""),
    cvFileName: safeText(application.cvFileName || application.cv_file_name, ""),
    cvCurrentRole: safeText(application.cvCurrentRole || application.cv_current_role, ""),
    cvSkills: safeText(application.cvSkills || application.cv_skills, ""),
    cvSummary: safeText(application.cvSummary || application.cv_summary, ""),
    cvPhone: safeText(application.cvPhone || application.cv_phone, ""),
    cvExpectedSalary: safeText(
      application.cvExpectedSalary || application.cv_expected_salary,
      ""
    ),
    postedByUserId: application.postedByUserId ?? application.employer_id ?? null,
    storage: application.storage || "",
  };
};

const getCurrentUserId = () => {
  const currentUser = getStoredUser();
  return currentUser?.id === undefined || currentUser?.id === null
    ? ""
    : String(currentUser.id);
};

const isFormDataPayload = (payload) => {
  return typeof FormData !== "undefined" && payload instanceof FormData;
};

const isFileValue = (value) => {
  return typeof File !== "undefined" && value instanceof File;
};

const formDataToObject = (payload) => {
  if (!isFormDataPayload(payload)) return payload || {};

  const data = {};

  payload.forEach((value, key) => {
    if (isFileValue(value)) {
      if (value.name) {
        data[key] = {
          name: value.name,
          size: value.size,
          type: value.type,
          lastModified: value.lastModified,
        };
      }
      return;
    }

    data[key] = value;
  });

  return data;
};

const normalizeLocalCv = (cv = {}) => {
  const currentUser = getStoredUser();
  const now = new Date().toISOString();
  const userId = cv.userId ?? cv.user_id ?? currentUser?.id ?? "";
  const fileName = safeText(cv.fileName || cv.file_name || cv.original_filename, "");

  return {
    id: cv.id || `local-cv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    userId,
    fullName: safeText(cv.fullName || cv.full_name || currentUser?.name || ""),
    email: safeText(cv.email || currentUser?.email || ""),
    phone: safeText(cv.phone, ""),
    currentRole: safeText(cv.currentRole || cv.current_role, ""),
    skills: safeText(cv.skills, ""),
    summary: safeText(cv.summary, ""),
    expectedSalary: safeText(cv.expectedSalary || cv.expected_salary, ""),
    fileName: fileName || "profile.json",
    fileSize: Number(cv.fileSize || cv.file_size || 0),
    fileType: safeText(cv.fileType || cv.file_type, ""),
    hasFile: Boolean(cv.hasFile || (fileName && fileName !== "profile.json")),
    storage: "browser",
    createdAt: cv.createdAt || cv.created_at || now,
    updatedAt: now,
  };
};

const readLocalCvs = () => {
  const cvs = readStoredJson(LOCAL_CVS_KEY, []);
  return Array.isArray(cvs) ? cvs.map(normalizeLocalCv) : [];
};

const writeLocalCvs = (cvs = []) => {
  writeStoredJson(LOCAL_CVS_KEY, cvs.map(normalizeLocalCv));
};

const readMyLocalCv = () => {
  const currentUserId = getCurrentUserId();
  if (!currentUserId) return null;

  return (
    readLocalCvs()
      .filter((cv) => String(cv.userId) === currentUserId)
      .sort((left, right) => jobTime(right) - jobTime(left))[0] || null
  );
};

const localCvFromPayload = (payload = {}, existingCv = {}) => {
  const data = formDataToObject(payload);
  const cvFile = data.cvFile || data.cv || data.resume;
  const fileName = safeText(cvFile?.name || data.fileName || existingCv.fileName, "");
  const currentUser = getStoredUser();

  return normalizeLocalCv({
    ...existingCv,
    ...data,
    userId: existingCv.userId || currentUser?.id,
    fullName: data.fullName || data.full_name || existingCv.fullName || currentUser?.name,
    email: data.email || existingCv.email || currentUser?.email,
    fileName: fileName || existingCv.fileName || "profile.json",
    fileSize: cvFile?.size || existingCv.fileSize || 0,
    fileType: cvFile?.type || existingCv.fileType || "",
    hasFile: Boolean(fileName || existingCv.hasFile),
  });
};

const saveLocalCv = (payload = {}) => {
  const currentUserId = getCurrentUserId();

  if (!currentUserId) {
    throw new Error("Sign in before submitting your CV.");
  }

  const cvs = readLocalCvs();
  const index = cvs.findIndex((cv) => String(cv.userId) === currentUserId);
  const cv = localCvFromPayload(payload, index >= 0 ? cvs[index] : {});
  const nextCvs = [...cvs];

  if (index >= 0) {
    nextCvs[index] = cv;
  } else {
    nextCvs.push(cv);
  }

  writeLocalCvs(nextCvs);
  return cv;
};

const deleteLocalCv = () => {
  const currentUserId = getCurrentUserId();

  if (!currentUserId) {
    throw new Error("Sign in before deleting your CV.");
  }

  const nextCvs = readLocalCvs().filter((cv) => String(cv.userId) !== currentUserId);
  writeLocalCvs(nextCvs);

  const nextApplications = readLocalApplications().map((application) => {
    if (String(application.userId) !== currentUserId) return application;

    return normalizeApplication({
      ...application,
      cvId: null,
      cvFileName: "",
      cvCurrentRole: "",
      cvSkills: "",
      cvSummary: "",
      cvPhone: "",
      cvExpectedSalary: "",
      updatedAt: new Date().toISOString(),
    });
  });

  writeLocalApplications(nextApplications);

  return true;
};

const readLocalApplications = () => {
  const applications = readStoredJson(LOCAL_APPLICATIONS_KEY, []);
  return Array.isArray(applications) ? applications.map(normalizeApplication) : [];
};

const writeLocalApplications = (applications = []) => {
  writeStoredJson(LOCAL_APPLICATIONS_KEY, applications.map(normalizeApplication));
};

const findLocalJob = (jobOrId) => {
  if (jobOrId && typeof jobOrId === "object") return normalizeJob(jobOrId);

  return (
    readLocalJobs().find((job) => String(job.id) === String(jobOrId)) ||
    getJobById(jobOrId) ||
    null
  );
};

const applicationPayload = (payload = "") => {
  if (typeof payload === "string") return { coverLetter: payload };
  if (!payload || typeof payload !== "object") return {};

  return payload;
};

const cvSnapshot = (cv, currentUser = {}) => {
  return {
    cvId: cv?.id || null,
    applicantName:
      cv?.fullName ||
      currentUser.name ||
      currentUser.full_name ||
      currentUser.username ||
      "Applicant",
    applicantEmail: cv?.email || currentUser.email || "",
    cvFileName: cv?.hasFile ? cv.fileName : "",
    cvCurrentRole: cv?.currentRole || "",
    cvSkills: cv?.skills || "",
    cvSummary: cv?.summary || "",
    cvPhone: cv?.phone || "",
    cvExpectedSalary: cv?.expectedSalary || "",
  };
};

const createLocalApplication = (jobOrId, payload = "") => {
  const currentUser = getStoredUser();

  if (!currentUser?.id) {
    throw new Error("Sign in before applying so HireFlow can track your application.");
  }

  const job = findLocalJob(jobOrId);
  const jobId = job?.id ?? jobOrId;

  if (!jobId) {
    throw new Error("Valid jobId is required.");
  }

  const applications = readLocalApplications();
  const existing = applications.find((application) => {
    return (
      String(application.userId) === String(currentUser.id) &&
      String(application.jobId) === String(jobId)
    );
  });

  if (existing) {
    const error = new Error("Already applied for this job.");
    error.status = 409;
    throw error;
  }

  const cv = readMyLocalCv();
  const now = new Date().toISOString();
  const data = applicationPayload(payload);
  const application = normalizeApplication({
    id: `local-application-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    userId: currentUser.id,
    jobId,
    coverLetter: safeText(data.coverLetter || data.cover_letter),
    status: "submitted",
    createdAt: now,
    updatedAt: now,
    jobTitle: job?.title || "Selected job",
    company: job?.company || "HireFlow",
    jobLocation: job?.location || "Remote",
    ...cvSnapshot(cv, currentUser),
    postedByUserId: job?.postedByUserId || null,
    storage: "browser",
  });

  writeLocalApplications([application, ...applications]);

  return application;
};

const readMyLocalApplications = () => {
  const currentUserId = getCurrentUserId();
  if (!currentUserId) return [];

  return readLocalApplications().filter((application) => {
    return String(application.userId) === currentUserId;
  });
};

const readVisibleLocalApplications = () => {
  const currentUser = getStoredUser();
  if (!currentUser?.id) return [];

  const applications = readLocalApplications();
  if (currentUser.role === "admin") return applications;

  if (currentUser.role === "employer") {
    const ownedJobIds = new Set(
      readLocalJobs()
        .filter((job) => String(job.postedByUserId) === String(currentUser.id))
        .map((job) => String(job.id))
    );

    return applications.filter((application) => {
      return (
        String(application.postedByUserId) === String(currentUser.id) ||
        ownedJobIds.has(String(application.jobId))
      );
    });
  }

  return readMyLocalApplications();
};

const updateLocalApplicationStatus = (id, status) => {
  const applications = readLocalApplications();
  const index = applications.findIndex((application) => String(application.id) === String(id));

  if (index === -1) {
    throw new Error("Application was not found in this browser.");
  }

  const updatedApplication = {
    ...applications[index],
    status: normalizeApplicationStatus(status),
    updatedAt: new Date().toISOString(),
  };
  const nextApplications = [...applications];
  nextApplications[index] = updatedApplication;
  writeLocalApplications(nextApplications);

  return updatedApplication;
};

const updateLocalApplication = (id, payload = {}) => {
  const currentUser = getStoredUser();

  if (!currentUser?.id) {
    throw new Error("Sign in before updating your application.");
  }

  const applications = readLocalApplications();
  const index = applications.findIndex((application) => String(application.id) === String(id));

  if (index === -1) {
    throw new Error("Application was not found in this browser.");
  }

  const existingApplication = applications[index];
  const canUpdate =
    String(existingApplication.userId) === String(currentUser.id) ||
    currentUser.role === "admin";

  if (!canUpdate) {
    throw new Error("You can only update your own applications.");
  }

  const data = applicationPayload(payload);
  const cv = readMyLocalCv();
  const updatedApplication = normalizeApplication({
    ...existingApplication,
    ...cvSnapshot(cv, currentUser),
    coverLetter:
      data.coverLetter !== undefined || data.cover_letter !== undefined
        ? safeText(data.coverLetter || data.cover_letter)
        : existingApplication.coverLetter,
    updatedAt: new Date().toISOString(),
  });
  const nextApplications = [...applications];
  nextApplications[index] = updatedApplication;
  writeLocalApplications(nextApplications);

  return updatedApplication;
};

const deleteLocalApplication = (id) => {
  const applications = readLocalApplications();
  const nextApplications = applications.filter((application) => {
    return String(application.id) !== String(id);
  });

  writeLocalApplications(nextApplications);
};

const shouldUseLocalFallback = (error) => {
  if (!hasBackendApi()) return true;
  if (error instanceof SyntaxError || error instanceof TypeError) return true;

  const message = error instanceof Error ? error.message : String(error || "");
  const status = error?.status;

  if (/failed to fetch|networkerror|unexpected token|proxy error/i.test(message)) {
    return true;
  }

  if (status === 404 || status === 405) {
    return /route not found|method not allowed|request failed/i.test(message);
  }

  if (status >= 500 && /request failed/i.test(message)) {
    return true;
  }

  return false;
};

const getJobsArrayFromResponse = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.jobs)) return data.jobs;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.results)) return data.results;

  return [];
};

const fetchFromUrl = async (url, timeout = DEFAULT_TIMEOUT) => {
  const { controller, timeoutId } = createTimeoutController(timeout);

  try {
    const response = await fetch(url, {
      method: "GET",
      signal: controller.signal,
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Server responded with ${response.status}.`);
    }

    return await response.json();
  } finally {
    clearTimeout(timeoutId);
  }
};

export const readApiError = async (response, fallback = "Request failed") => {
  try {
    const data = await response.json();
    return data?.error || data?.message || fallback;
  } catch {
    return fallback;
  }
};

export const apiRequest = async (path, options = {}) => {
  const response = await fetch(apiUrl(path), options);

  if (!response.ok) {
    const error = new Error(await readApiError(response));
    error.status = response.status;
    throw error;
  }

  return response.json();
};

const buildJobsUrl = ({ baseUrl, search = "", category = "", limit = 40 }) => {
  const isRemotive = baseUrl.includes("remotive.com");

  const params = isRemotive
    ? {
        search,
        category: category && category !== "All" ? category : "",
      }
    : {
        search,
        category: category && category !== "All" ? category : "",
        limit,
      };

  const queryString = buildQueryString(params);

  return queryString ? `${baseUrl}?${queryString}` : baseUrl;
};

const getJobIdentity = (job = {}) => {
  const externalId = safeText(job.externalId || job.id).trim();
  const source = safeText(job.source).trim().toLowerCase();

  if (externalId && source) return `${source}:${externalId}`.toLowerCase();
  if (externalId) return externalId.toLowerCase();

  return [job.company, job.title, job.location]
    .map((value) => safeText(value).trim().toLowerCase())
    .filter(Boolean)
    .join("|");
};

const mergeJobs = (jobGroups = [], limit = 40) => {
  const seen = new Set();
  const merged = [];

  jobGroups.flat().forEach((job) => {
    const normalized = normalizeJob(job);
    const key = getJobIdentity(normalized);

    if (!normalized.title || !normalized.company || !key || seen.has(key)) {
      return;
    }

    seen.add(key);
    merged.push(normalized);
  });

  return sortJobsByFreshness(merged).slice(0, Number(limit) || 40);
};

export const fetchJobs = async ({
  search = "",
  searchTerm = "",
  category = "",
  limit = 40,
  timeout = DEFAULT_TIMEOUT,
} = {}) => {
  const finalSearch = search || searchTerm;

  const urls = [
    buildJobsUrl({
      baseUrl: REMOTIVE_API_URL,
      search: finalSearch,
      category,
      limit,
    }),
  ];

  if (hasBackendApi()) {
    urls.unshift(
      buildJobsUrl({
        baseUrl: apiUrl("/api/jobs"),
        search: finalSearch,
        category,
        limit,
      })
    );
  }

  const results = await Promise.allSettled(
    urls.map((url) => fetchFromUrl(url, timeout))
  );

  const jobGroups = [
    readLocalJobs(),
    ...results
    .filter((result) => result.status === "fulfilled")
    .map((result) => getJobsArrayFromResponse(result.value)),
  ];

  const mergedJobs = mergeJobs(jobGroups, limit);

  if (mergedJobs.length > 0) {
    return mergedJobs;
  }

  return DEMO_JOBS.slice(0, Number(limit) || 40);
};

export const fetchApiKeys = async () => {
  const data = await apiRequest("/api/api-keys", {
    headers: authHeaders(),
  });

  return data?.data || [];
};

export const createApiKey = async (name = "HireFlow API Key") => {
  const data = await apiRequest("/api/api-keys", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
    },
    body: JSON.stringify({ name }),
  });

  return data;
};

export const revokeApiKey = async (id) => {
  return apiRequest(`/api/api-keys/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
};

export const toggleApiKey = async (id) => {
  return apiRequest(`/api/api-keys/${id}/toggle`, {
    method: "PATCH",
    headers: authHeaders(),
  });
};

export const createJob = async (payload) => {
  if (!hasBackendApi()) return createLocalJob(payload);

  try {
    const data = await apiRequest("/api/jobs", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(),
      },
      body: JSON.stringify(payload),
    });

    return data?.data ? normalizeJob(data.data) : data;
  } catch (error) {
    if (shouldUseLocalFallback(error)) return createLocalJob(payload);
    throw error;
  }
};

export const updateJob = async (id, payload) => {
  if (isLocalJobId(id) || !hasBackendApi()) return updateLocalJob(id, payload);

  try {
    const data = await apiRequest(`/api/jobs/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(),
      },
      body: JSON.stringify(payload),
    });

    return data?.data ? normalizeJob(data.data) : data;
  } catch (error) {
    if (shouldUseLocalFallback(error)) return updateLocalJob(id, payload);
    throw error;
  }
};

export const deleteJob = async (id) => {
  if (isLocalJobId(id) || !hasBackendApi()) {
    deleteLocalJob(id);
    return { message: "Job deleted successfully" };
  }

  try {
    return await apiRequest(`/api/jobs/${id}`, {
      method: "DELETE",
      headers: authHeaders(),
    });
  } catch (error) {
    if (shouldUseLocalFallback(error)) {
      deleteLocalJob(id);
      return { message: "Job deleted successfully" };
    }

    throw error;
  }
};

export const fetchMyJobs = async () => {
  const localJobs = readMyLocalJobs();

  if (!hasBackendApi()) return localJobs;

  try {
    const data = await apiRequest("/api/jobs/mine", {
      headers: authHeaders(),
    });

    return mergeJobs([localJobs, getJobsArrayFromResponse(data)], 200);
  } catch (error) {
    if (shouldUseLocalFallback(error)) return localJobs;
    throw error;
  }
};

export const applyToJob = async (jobOrId, coverLetter = "") => {
  const jobId = typeof jobOrId === "object" ? jobOrId?.id : jobOrId;
  const payload = applicationPayload(coverLetter);
  const requestBody = {
    ...payload,
    jobId,
    coverLetter: safeText(payload.coverLetter || payload.cover_letter),
  };

  if (isLocalJobId(jobId) || !hasBackendApi()) {
    const application = createLocalApplication(jobOrId, payload);
    return {
      message: "Application submitted successfully",
      data: application,
    };
  }

  try {
    const response = await apiRequest("/api/applications", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(),
      },
      body: JSON.stringify(requestBody),
    });

    return response?.data
      ? { ...response, data: normalizeApplication(response.data) }
      : response;
  } catch (error) {
    if (shouldUseLocalFallback(error)) {
      const application = createLocalApplication(jobOrId, payload);
      return {
        message: "Application submitted successfully",
        data: application,
      };
    }

    throw error;
  }
};

export const fetchMyApplications = async () => {
  if (!hasBackendApi()) return readMyLocalApplications();

  try {
    const data = await apiRequest("/api/applications/my", {
      headers: authHeaders(),
    });

    return (data?.data || []).map(normalizeApplication);
  } catch (error) {
    if (shouldUseLocalFallback(error)) return readMyLocalApplications();
    throw error;
  }
};

export const fetchApplications = async () => {
  if (!hasBackendApi()) return readVisibleLocalApplications();

  try {
    const data = await apiRequest("/api/applications", {
      headers: authHeaders(),
    });

    return (data?.data || []).map(normalizeApplication);
  } catch (error) {
    if (shouldUseLocalFallback(error)) return readVisibleLocalApplications();
    throw error;
  }
};

export const updateApplication = async (id, payload = {}) => {
  if (String(id || "").startsWith("local-application-") || !hasBackendApi()) {
    return updateLocalApplication(id, payload);
  }

  const data = applicationPayload(payload);

  try {
    const response = await apiRequest(`/api/applications/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(),
      },
      body: JSON.stringify(data),
    });

    return response?.data ? normalizeApplication(response.data) : normalizeApplication(response);
  } catch (error) {
    if (shouldUseLocalFallback(error)) return updateLocalApplication(id, data);
    throw error;
  }
};

export const updateApplicationStatus = async (id, status) => {
  if (String(id || "").startsWith("local-application-") || !hasBackendApi()) {
    return updateLocalApplicationStatus(id, status);
  }

  try {
    const data = await apiRequest(`/api/applications/${id}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(),
      },
      body: JSON.stringify({ status }),
    });

    return data?.data ? normalizeApplication(data.data) : data;
  } catch (error) {
    if (shouldUseLocalFallback(error)) return updateLocalApplicationStatus(id, status);
    throw error;
  }
};

export const deleteApplication = async (id) => {
  if (String(id || "").startsWith("local-application-") || !hasBackendApi()) {
    deleteLocalApplication(id);
    return { message: "Application deleted" };
  }

  try {
    return await apiRequest(`/api/applications/${id}`, {
      method: "DELETE",
      headers: authHeaders(),
    });
  } catch (error) {
    if (shouldUseLocalFallback(error)) {
      deleteLocalApplication(id);
      return { message: "Application deleted" };
    }

    throw error;
  }
};

export const fetchCv = async () => {
  if (!hasBackendApi()) return readMyLocalCv();

  try {
    const data = await apiRequest("/api/cvs/me", {
      headers: authHeaders(),
    });

    return data?.data || null;
  } catch (error) {
    if (shouldUseLocalFallback(error)) return readMyLocalCv();
    throw error;
  }
};

export const saveCv = async (payload) => {
  if (!hasBackendApi()) return saveLocalCv(payload);

  const isFormData = isFormDataPayload(payload);

  try {
    const data = await apiRequest("/api/cvs", {
      method: "POST",
      headers: isFormData
        ? authHeaders()
        : {
            "Content-Type": "application/json",
            ...authHeaders(),
          },
      body: isFormData ? payload : JSON.stringify(payload),
    });

    return data?.data;
  } catch (error) {
    if (shouldUseLocalFallback(error)) return saveLocalCv(payload);
    throw error;
  }
};

export const deleteCv = async () => {
  if (!hasBackendApi()) {
    deleteLocalCv();
    return { message: "CV deleted" };
  }

  try {
    return await apiRequest("/api/cvs/me", {
      method: "DELETE",
      headers: authHeaders(),
    });
  } catch (error) {
    if (shouldUseLocalFallback(error)) {
      deleteLocalCv();
      return { message: "CV deleted" };
    }

    throw error;
  }
};

export const fetchAdminOverview = async () => {
  return apiRequest("/api/admin/overview", {
    headers: authHeaders(),
  });
};

export const filterJobs = (
  jobs = [],
  { searchTerm = "", search = "", category = "All", filterType = "", type = "" } = {}
) => {
  const query = safeText(searchTerm || search).trim().toLowerCase();
  const selectedCategory = safeText(category, "All").toLowerCase();
  const selectedType = normalizeType(filterType || type);

  return jobs.filter((job = {}) => {
    const title = safeText(job.title).toLowerCase();
    const company = safeText(job.company).toLowerCase();
    const location = safeText(job.location).toLowerCase();
    const rawCategory = safeText(job.rawCategory).toLowerCase();
    const jobCategory = safeText(job.category).toLowerCase();
    const jobType = normalizeType(job.jobType || job.type);
    const description = safeText(job.description).toLowerCase();
    const tags = normalizeTags(job.tags);

    const matchesSearch =
      !query ||
      title.includes(query) ||
      company.includes(query) ||
      location.includes(query) ||
      rawCategory.includes(query) ||
      jobCategory.includes(query) ||
      description.includes(query) ||
      tags.some((tag) => safeText(tag).toLowerCase().includes(query));

    const matchesCategory =
      selectedCategory === "all" ||
      jobCategory === selectedCategory ||
      rawCategory === selectedCategory;

    const matchesType =
      !filterType ||
      selectedType === "all" ||
      selectedType === "all-types" ||
      jobType === selectedType ||
      (selectedType === "remote" && location.includes("remote"));

    return matchesSearch && matchesCategory && matchesType;
  });
};

export const getApplyUrl = (job = {}) => {
  if (isValidUrl(job.applyUrl)) return job.applyUrl;
  if (isValidUrl(job.applicationUrl)) return job.applicationUrl;
  if (isValidUrl(job.url)) return job.url;

  const title = encodeURIComponent(job.title || "Job");
  const company = encodeURIComponent(job.company || "HireFlow");

  return `mailto:careers@hireflow.com?subject=Application for ${title} at ${company}`;
};

export const openApplyUrl = (job = {}) => {
  const applyUrl = getApplyUrl(job);

  if (!applyUrl) return;

  window.open(applyUrl, "_blank", "noopener,noreferrer");
};

export const getCategories = (jobs = DEMO_JOBS) => {
  return ["All", ...new Set(jobs.map((job) => job.category).filter(Boolean))];
};

export const getJobTypes = (jobs = DEMO_JOBS) => {
  return [
    "All Types",
    ...new Set(jobs.map((job) => job.jobType || job.type).filter(Boolean)),
  ];
};

export const getJobById = (id, jobs = DEMO_JOBS) => {
  return jobs.find((job) => String(job.id) === String(id)) || null;
};

export const fetchJobById = async (id) => {
  if (!id) return null;

  const localJob = readLocalJobs().find((job) => String(job.id) === String(id));
  if (localJob) return localJob;

  const demoJob = getJobById(id);

  try {
    if (!hasBackendApi()) return demoJob;

    const data = await fetchFromUrl(apiUrl(`/api/jobs/${id}`));

    if (data?.data) {
      return normalizeJob(data.data);
    }
  } catch {
    // Fall back below.
  }

  return demoJob;
};

export const fetchCategories = async () => {
  return getCategories();
};

export const fetchJobTypes = async () => {
  return getJobTypes();
};
