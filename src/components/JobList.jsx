import JobCard from "./JobCard";

function JobList({
  jobs = [],
  savedIds,
  onSave,
  onSelect,
  onApply,
  onDelete,
  canDeleteJob,
}) {
  if (jobs.length === 0) {
    return (
      <div className="empty-state">
        <h3 className="empty-state__title">No jobs found</h3>
        <p className="empty-state__sub">
          Try adjusting your search or filter criteria.
        </p>
      </div>
    );
  }

  return (
    <div className="jobs-grid">
      {jobs.map((job) => (
        <JobCard
          key={job.id}
          job={job}
          isSaved={savedIds?.has(job.id)}
          onSave={onSave}
          onSelect={onSelect}
          onApply={onApply}
          onDelete={onDelete}
          canDelete={canDeleteJob?.(job)}
        />
      ))}
    </div>
  );
}

export default JobList;
