import { Link } from "react-router-dom";

import {
  formatAppliedDate,
  formatStatus,
  type Application,
} from "../lib/applications";

interface ApplicationListProps {
  applications: Application[];
  loading: boolean;
  hasFilters: boolean;
  deletingApplicationId: number | null;
  onEdit: (application: Application) => void;
  onDelete: (id: number) => void;
}

// Shows a table on wide screens and cards on mobile
function ApplicationList({
  applications,
  loading,
  hasFilters,
  deletingApplicationId,
  onEdit,
  onDelete,
}: ApplicationListProps) {
  return (
    <div className="applications-table-wrapper">
      {loading ? (
        <div className="applications-state">
          <div className="loading-spinner"></div>
          <p>Loading applications...</p>
        </div>
      ) : applications.length === 0 ? (
        <div className="applications-state">
          <h3>
            {hasFilters
              ? "No matching applications"
              : "No applications yet"}
          </h3>

          <p>
            {hasFilters
              ? "Try changing your search or filters."
              : "Add your first job application to get started."}
          </p>
        </div>
      ) : (
        <>
          <table className="applications-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Position</th>
                <th>Status</th>
                <th>Applied Date</th>
                <th>Location</th>
                <th>Salary</th>
                <th>Source</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {applications.map((application) => (
                <tr key={application.id}>
                  <td>
                    <Link to={`/applications/${application.id}`}>
                      {application.company}
                    </Link>
                  </td>

                  <td>
                    <Link to={`/applications/${application.id}`}>
                      {application.position}
                    </Link>
                  </td>

                  <td>
                    <span className="status-badge">
                      {formatStatus(application.status)}
                    </span>
                  </td>

                  <td>{formatAppliedDate(application.appliedDate)}</td>

                  <td>{application.location || "—"}</td>
                  <td>{application.salary || "—"}</td>
                  <td>{application.source || "—"}</td>

                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        disabled={deletingApplicationId === application.id}
                        onClick={() => onEdit(application)}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        disabled={deletingApplicationId === application.id}
                        onClick={() =>
                          onDelete(application.id)
                        }
                      >
                        {deletingApplicationId === application.id
                          ? "Deleting..."
                          : "Delete"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mobile-applications-list">
            {applications.map((application) => (
              <div className="mobile-application-card" key={application.id}>
                <div className="mobile-application-card-header">
                  <div>
                    <Link
                      className="mobile-application-company"
                      to={`/applications/${application.id}`}
                    >
                      {application.company}
                    </Link>

                    <Link
                      className="mobile-application-position"
                      to={`/applications/${application.id}`}
                    >
                      {application.position}
                    </Link>
                  </div>

                  <span className="status-badge">
                    {formatStatus(application.status)}
                  </span>
                </div>

                <div className="mobile-application-details">
                  <div className="mobile-detail-row">
                    <span className="mobile-detail-label">
                      Applied Date
                    </span>
                    <span>
                      {formatAppliedDate(application.appliedDate)}
                    </span>
                  </div>

                  <div className="mobile-detail-row">
                    <span className="mobile-detail-label">Location</span>
                    <span>{application.location || "—"}</span>
                  </div>

                  <div className="mobile-detail-row">
                    <span className="mobile-detail-label">Salary</span>
                    <span>{application.salary || "—"}</span>
                  </div>

                  <div className="mobile-detail-row">
                    <span className="mobile-detail-label">Source</span>
                    <span>{application.source || "—"}</span>
                  </div>
                </div>

                <div className="mobile-application-actions">
                  <button
                    type="button"
                    disabled={deletingApplicationId === application.id}
                    onClick={() => onEdit(application)}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    disabled={deletingApplicationId === application.id}
                    onClick={() => onDelete(application.id)}
                  >
                    {deletingApplicationId === application.id
                      ? "Deleting..."
                      : "Delete"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default ApplicationList;
