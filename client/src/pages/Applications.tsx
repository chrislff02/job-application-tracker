import { useCallback, useEffect, useState } from "react";
import api from "../api/api";
import ApplicationFilters from "../components/ApplicationFilters";
import ApplicationForm from "../components/ApplicationForm";
import ApplicationList from "../components/ApplicationList";
import Pagination, { type PaginationData } from "../components/Pagination";
import {
  type Application,
  type ApplicationFormValues,
} from "../lib/applications";
import "./Applications.css";

const emptyForm: ApplicationFormValues = {
  company: "",
  position: "",
  status: "SAVED",
  appliedDate: "",
  location: "",
  salary: "",
  source: "",
  jobUrl: "",
  notes: "",
  recruiterName: "",
  recruiterEmail: "",
};

function Applications() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState<PaginationData>({
    page: 1,
    limit: 10,
    totalApplications: 0,
    totalPages: 1,
    hasPreviousPage: false,
    hasNextPage: false,
  });

  // Search, filter & sorting controls
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [source, setSource] = useState("");
  const [sort, setSort] = useState("createdAt");
  const [order, setOrder] = useState("desc");

  // Track individual request states so buttons can provide
  // feedback & prevent duplicate submissions
  const [addingApplication, setAddingApplication] = useState(false);
  const [updatingApplication, setUpdatingApplication] = useState(false);
  const [deletingApplicationId, setDeletingApplicationId] = useState<
    number | null
  >(null);

  // Add app form state
  const [showForm, setShowForm] = useState(false);
  const [addForm, setAddForm] = useState<ApplicationFormValues>(emptyForm);

  // Edit app form state
  const [editingApplication, setEditingApplication] =
    useState<Application | null>(null);

  const [editForm, setEditForm] = useState<ApplicationFormValues>(emptyForm);

  const fetchApplications = useCallback(
    async (pageToFetch: number) => {
      const response = await api.get("/applications", {
        params: {
          search: search || undefined,
          status: status || undefined,
          source: source || undefined,
          sort,
          order,
          page: pageToFetch,
          limit: 10,
        },
      });

      return response.data;
    },
    [search, status, source, sort, order],
  );

  useEffect(() => {
    let cancelled = false;

    const loadApplications = async () => {
      try {
        /*
         * Yield once before changing state, keeps effect focused
         * on synchronizing the component with the API rather than causing
         * an immediate synchronous state update during the effect itself
         */
        await Promise.resolve();

        if (cancelled) {
          return;
        }

        setLoading(true);
        setError("");

        const data = await fetchApplications(page);

        if (cancelled) {
          return;
        }

        setApplications(data.applications);
        setPagination(data.pagination);
      } catch {
        if (!cancelled) {
          setError("Unable to load applications. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadApplications();

    // Ignore results from outdated request after dependencies change
    // or component unmounts
    return () => {
      cancelled = true;
    };
  }, [fetchApplications, page]);

  const refreshApplications = async (pageToFetch: number) => {
    try {
      setLoading(true);
      setError("");

      const data = await fetchApplications(pageToFetch);

      setApplications(data.applications);
      setPagination(data.pagination);
    } catch {
      setError("Unable to load applications. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const updateAddForm = (field: keyof ApplicationFormValues, value: string) => {
    setAddForm((currentForm) => ({
      ...currentForm,
      [field]: value,
    }));
  };

  const updateEditForm = (
    field: keyof ApplicationFormValues,
    value: string,
  ) => {
    setEditForm((currentForm) => ({
      ...currentForm,
      [field]: value,
    }));
  };

  const handleAddApplication = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    try {
      setError("");
      setAddingApplication(true);

      await api.post("/applications", {
        company: addForm.company,
        position: addForm.position,
        status: addForm.status,
        appliedDate: addForm.appliedDate || null,
        location: addForm.location || null,
        salary: addForm.salary || null,
        source: addForm.source || null,
        jobUrl: addForm.jobUrl || null,
        notes: addForm.notes || null,
        recruiterName: addForm.recruiterName || null,
        recruiterEmail: addForm.recruiterEmail || null,
      });

      setAddForm(emptyForm);
      setShowForm(false);

      if (page !== 1) {
        setPage(1);
      } else {
        await refreshApplications(1);
      }
    } catch {
      setError("Unable to add application");
    } finally {
      setAddingApplication(false);
    }
  };

  const startEditing = (application: Application) => {
    setEditingApplication(application);

    setEditForm({
      company: application.company,
      position: application.position,
      status: application.status,
      appliedDate: application.appliedDate
        ? application.appliedDate.slice(0, 10)
        : "",
      location: application.location || "",
      salary: application.salary || "",
      source: application.source || "",
      jobUrl: application.jobUrl || "",
      notes: application.notes || "",
      recruiterName: application.recruiterName || "",
      recruiterEmail: application.recruiterEmail || "",
    });

    setShowForm(false);
  };

  const handleUpdateApplication = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!editingApplication) {
      return;
    }

    try {
      setError("");
      setUpdatingApplication(true);

      await api.put(`/applications/${editingApplication.id}`, {
        company: editForm.company,
        position: editForm.position,
        status: editForm.status,
        appliedDate: editForm.appliedDate || null,
        location: editForm.location || null,
        salary: editForm.salary || null,
        source: editForm.source || null,
        jobUrl: editForm.jobUrl || null,
        notes: editForm.notes || null,
        recruiterName: editForm.recruiterName || null,
        recruiterEmail: editForm.recruiterEmail || null,
      });

      setEditingApplication(null);
      setEditForm(emptyForm);

      await refreshApplications(page);
    } catch {
      setError("Unable to update application");
    } finally {
      setUpdatingApplication(false);
    }
  };

  const handleDeleteApplication = async (id: number) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this application?",
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");
      setDeletingApplicationId(id);

      await api.delete(`/applications/${id}`);

      /*
       * If deleted record was final item on a later page,
       * move back one page instead of leaving the user on an empty page
       */
      const isLastItemOnPage = applications.length === 1 && page > 1;

      if (isLastItemOnPage) {
        setPage(page - 1);
      } else {
        await refreshApplications(page);
      }
    } catch {
      setError("Unable to delete application");
    } finally {
      setDeletingApplicationId(null);
    }
  };

  return (
    <div className="applications-page">
      <div className="applications-container">
        <div className="applications-header">
          <h1>Applications</h1>

          <button
            className="add-application-button"
            type="button"
            onClick={() => {
              setEditingApplication(null);
              setEditForm(emptyForm);
              setAddForm(emptyForm);
              setShowForm(true);
              setError("");
            }}
          >
            + Add Application
          </button>
        </div>

        {showForm && (
          <ApplicationForm
            values={addForm}
            onChange={updateAddForm}
            onSubmit={handleAddApplication}
            onCancel={() => {
              setShowForm(false);
              setAddForm(emptyForm);
              setError("");
            }}
            submitLabel="Save Application"
            isSubmitting={addingApplication}
          />
        )}

        {editingApplication && (
          <ApplicationForm
            values={editForm}
            onChange={updateEditForm}
            onSubmit={handleUpdateApplication}
            onCancel={() => {
              setEditingApplication(null);
              setEditForm(emptyForm);
              setError("");
            }}
            submitLabel="Save Changes"
            isSubmitting={updatingApplication}
          />
        )}

        {error && <div className="applications-error">{error}</div>}

        <ApplicationFilters
          search={search}
          status={status}
          source={source}
          sort={sort}
          order={order}
          onSearchChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          onStatusChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
          onSourceChange={(value) => {
            setSource(value);
            setPage(1);
          }}
          onSortChange={(value) => {
            setSort(value);
            setPage(1);
          }}
          onOrderChange={(value) => {
            setOrder(value);
            setPage(1);
          }}
        />

        <ApplicationList
          applications={applications}
          loading={loading}
          hasFilters={Boolean(search || status || source)}
          deletingApplicationId={deletingApplicationId}
          onEdit={startEditing}
          onDelete={handleDeleteApplication}
        />

        {pagination.totalApplications > 0 && (
          <Pagination
            pagination={pagination}
            loading={loading}
            onPrevious={() => setPage((currentPage) => currentPage - 1)}
            onNext={() => setPage((currentPage) => currentPage + 1)}
          />
        )}
      </div>
    </div>
  );
}

export default Applications;
