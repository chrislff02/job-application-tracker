import {
  APPLICATION_SOURCES,
  APPLICATION_STATUSES,
  formatStatus,
} from "../lib/applications";

interface ApplicationFiltersProps {
  search: string;
  status: string;
  source: string;
  sort: string;
  order: string;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onSourceChange: (value: string) => void;
  onSortChange: (value: string) => void;
  onOrderChange: (value: string) => void;
}

function ApplicationFilters({
  search,
  status,
  source,
  sort,
  order,
  onSearchChange,
  onStatusChange,
  onSourceChange,
  onSortChange,
  onOrderChange,
}: ApplicationFiltersProps) {
  return (
    <div className="application-controls">
      <input
        type="text"
        placeholder="Search applications..."
        aria-label="Search applications"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
      />

      <select
        aria-label="Filter by status"
        value={status}
        onChange={(event) => onStatusChange(event.target.value)}
      >
        <option value="">All Statuses</option>
        {APPLICATION_STATUSES.map((status) => (
          <option key={status} value={status}>
            {formatStatus(status)}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter by source"
        value={source}
        onChange={(event) => onSourceChange(event.target.value)}
      >
        <option value="">All Sources</option>
        {APPLICATION_SOURCES.map((source) => (
          <option key={source} value={source}>
            {source}
          </option>
        ))}
      </select>

      <select
        aria-label="Sort by"
        value={sort}
        onChange={(event) => onSortChange(event.target.value)}
      >
        <option value="createdAt">Date Added</option>
        <option value="company">Company</option>
        <option value="position">Position</option>
        <option value="appliedDate">Applied Date</option>
      </select>

      <select
        aria-label="Sort order"
        value={order}
        onChange={(event) => onOrderChange(event.target.value)}
      >
        <option value="desc">Descending</option>
        <option value="asc">Ascending</option>
      </select>
    </div>
  );
}

export default ApplicationFilters;
