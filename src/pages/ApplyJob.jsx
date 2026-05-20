import { useEffect, useMemo, useState } from "react";

import { useAuth } from "../context/AuthContext";
import {
  applyToJob,
  fetchCv,
  fetchMyApplications,
  saveCv,
  updateApplication,
} from "../services/api";

const emptyProfile = {
  fullName: "",
  email: "",
  phone: "",
  currentRole: "",
  skills: "",
  summary: "",
  expectedSalary: "",
};

const statusLabels = {
  submitted: "Submitted",
  reviewing: "In review",
  accepted: "Accepted",
  rejected: "Declined",
};

function initials(name = "HF") {
  return String(name)
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function statusLabel(status = "submitted") {
  return statusLabels[status] || "Submitted";
}

function AuthPrompt({ onNavigate }) {
  return (
    <section className="workspace-card auth-required">
      <p className="eyebrow">Apply securely</p>
      <h1>Login to apply for this job.</h1>
      <p>Your CV, profile details, and application progress stay tied to your account.</p>
      <div className="button-row">
        <button className="btn btn--primary" type="button" onClick={() => onNavigate("login")}>
          Login
        </button>
        <button className="btn btn--outline" type="button" onClick={() => onNavigate("signup")}>
          Join
        </button>
      </div>
    </section>
  );
}

function profileFromCv(cv, user) {
  if (!cv) {
    return {
      ...emptyProfile,
      fullName: user?.name || user?.full_name || "",
      email: user?.email || "",
    };
  }

  return {
    fullName: cv.fullName || user?.name || user?.full_name || "",
    email: cv.email || user?.email || "",
    phone: cv.phone || "",
    currentRole: cv.currentRole || "",
    skills: cv.skills || "",
    summary: cv.summary || "",
    expectedSalary: cv.expectedSalary || "",
  };
}

function applicationToJob(application) {
  if (!application) return null;

  return {
    id: application.jobId,
    title: application.jobTitle,
    company: application.company,
    location: application.jobLocation,
    source: "local",
    postedByUserId: application.postedByUserId,
  };
}

function ApplyJobPage({ job, application: initialApplication, onBack, onNavigate }) {
  const { user, isAuthenticated } = useAuth();
  const [profile, setProfile] = useState(emptyProfile);
  const [coverLetter, setCoverLetter] = useState("");
  const [cvFile, setCvFile] = useState(null);
  const [savedCv, setSavedCv] = useState(null);
  const [existingApplication, setExistingApplication] = useState(initialApplication || null);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resolvedJob = job || applicationToJob(existingApplication);
  const jobTitle = resolvedJob?.title || "Selected role";
  const company = resolvedJob?.company || "HireFlow";
  const defaultCoverLetter = useMemo(
    () => `I am interested in ${jobTitle} at ${company}.`,
    [company, jobTitle]
  );

  useEffect(() => {
    if (!isAuthenticated) return;

    let isMounted = true;

    const loadApplicationWorkspace = async () => {
      try {
        const [cv, applications] = await Promise.all([
          fetchCv().catch(() => null),
          fetchMyApplications().catch(() => []),
        ]);

        if (!isMounted) return;

        const matchedApplication =
          initialApplication ||
          applications.find((application) => {
            return String(application.jobId) === String(resolvedJob?.id);
          });

        setSavedCv(cv);
        setProfile(profileFromCv(cv, user));
        setExistingApplication(matchedApplication || null);
        setCoverLetter(matchedApplication?.coverLetter || defaultCoverLetter);
      } catch (error) {
        if (isMounted) {
          setMessage(error instanceof Error ? error.message : "Could not load your profile.");
        }
      }
    };

    loadApplicationWorkspace();

    return () => {
      isMounted = false;
    };
  }, [
    defaultCoverLetter,
    initialApplication,
    isAuthenticated,
    resolvedJob?.id,
    user,
  ]);

  if (!isAuthenticated) {
    return (
      <div className="workspace-page">
        <AuthPrompt onNavigate={onNavigate} />
      </div>
    );
  }

  if (!resolvedJob?.id) {
    return (
      <div className="workspace-page">
        <section className="workspace-card">
          <p className="eyebrow">Apply</p>
          <h1>Choose a HireFlow job first.</h1>
          <p>Open a manually posted job and click Apply to submit your CV.</p>
          <button className="btn btn--primary" type="button" onClick={() => onNavigate("jobs")}>
            Browse jobs
          </button>
        </section>
      </div>
    );
  }

  const setField = (field, value) => {
    setProfile((current) => ({ ...current, [field]: value }));
  };

  const submitApplication = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage("");

    try {
      const payload = new FormData();

      Object.entries(profile).forEach(([key, value]) => {
        payload.append(key, value || "");
      });

      if (cvFile) {
        payload.append("cvFile", cvFile);
      }

      const saved = await saveCv(payload);
      setSavedCv(saved);
      setCvFile(null);

      if (existingApplication?.id) {
        const updated = await updateApplication(existingApplication.id, { coverLetter });
        setExistingApplication(updated);
        setMessage("Application updated. Your profile now has the latest CV details.");
        return;
      }

      const result = await applyToJob(resolvedJob, { coverLetter });
      setExistingApplication(result?.data || null);
      setMessage("Application submitted. You can track progress from your profile.");
    } catch (error) {
      if (error?.status === 409) {
        const applications = await fetchMyApplications().catch(() => []);
        const duplicate = applications.find((application) => {
          return String(application.jobId) === String(resolvedJob.id);
        });

        if (duplicate) {
          setExistingApplication(duplicate);
          setMessage("You already applied for this job. You can update the application here.");
          setIsSubmitting(false);
          return;
        }
      }

      setMessage(error instanceof Error ? error.message : "Could not submit application.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="workspace-page workspace-page--split apply-page">
      <section className="workspace-card">
        <button className="detail-back" type="button" onClick={onBack || (() => onNavigate("jobs"))}>
          Back to job
        </button>
        <p className="eyebrow">{existingApplication ? "Update application" : "Apply now"}</p>
        <h1>{jobTitle}</h1>
        <p>
          {company} - {resolvedJob.location || "Remote"}
        </p>

        <form className="job-form" onSubmit={submitApplication}>
          <label>
            Full name
            <input
              value={profile.fullName}
              onChange={(event) => setField("fullName", event.target.value)}
              required
            />
          </label>
          <label>
            Email
            <input
              type="email"
              value={profile.email}
              onChange={(event) => setField("email", event.target.value)}
              required
            />
          </label>
          <label>
            Phone
            <input value={profile.phone} onChange={(event) => setField("phone", event.target.value)} />
          </label>
          <label>
            Current role
            <input
              value={profile.currentRole}
              onChange={(event) => setField("currentRole", event.target.value)}
            />
          </label>
          <label>
            Expected salary
            <input
              value={profile.expectedSalary}
              onChange={(event) => setField("expectedSalary", event.target.value)}
            />
          </label>
          <label className="job-form__wide">
            Skills
            <input value={profile.skills} onChange={(event) => setField("skills", event.target.value)} />
          </label>
          <label className="job-form__wide">
            Short profile summary
            <textarea
              value={profile.summary}
              onChange={(event) => setField("summary", event.target.value)}
              rows="4"
            />
          </label>
          <label className="job-form__wide">
            Cover letter
            <textarea
              value={coverLetter}
              onChange={(event) => setCoverLetter(event.target.value)}
              rows="5"
              required
            />
          </label>
          <label className="job-form__wide">
            CV file
            <input
              type="file"
              accept=".pdf,.doc,.docx,.txt,.rtf"
              onChange={(event) => setCvFile(event.target.files?.[0] || null)}
            />
            <small className="input-help">
              {cvFile
                ? `Ready to submit: ${cvFile.name}`
                : savedCv?.hasFile
                  ? `Current CV: ${savedCv.fileName}`
                  : "Upload a PDF, DOC, DOCX, TXT, or RTF CV."}
            </small>
          </label>
          <div className="button-row job-form__wide">
            <button className="btn btn--primary" type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? "Saving..."
                : existingApplication
                  ? "Update application"
                  : "Submit application"}
            </button>
            <button className="btn btn--outline" type="button" onClick={() => onNavigate("profile")}>
              View profile
            </button>
          </div>
        </form>

        {message && <p className="form-message">{message}</p>}
      </section>

      <aside className="workspace-card apply-summary">
        <div className="apply-summary__logo">{initials(company)}</div>
        <p className="eyebrow">Application packet</p>
        <h2>{company}</h2>
        <dl className="detail-facts">
          <div>
            <dt>Progress</dt>
            <dd>
              <span className={`status-pill status-pill--${existingApplication?.status || "submitted"}`}>
                {statusLabel(existingApplication?.status)}
              </span>
            </dd>
          </div>
          <div>
            <dt>CV</dt>
            <dd>{cvFile?.name || savedCv?.fileName || "Not uploaded"}</dd>
          </div>
          <div>
            <dt>Profile</dt>
            <dd>{profile.currentRole || "Role not set"}</dd>
          </div>
        </dl>
        <p>
          Submitting saves your CV/profile first, then attaches the latest version to this
          application for the recruiter to review.
        </p>
      </aside>
    </div>
  );
}

export default ApplyJobPage;
