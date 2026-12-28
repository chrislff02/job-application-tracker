export interface PaginationData {
  page: number;
  limit: number;
  totalApplications: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

interface PaginationProps {
  pagination: PaginationData;
  loading: boolean;
  onPrevious: () => void;
  onNext: () => void;
}

function Pagination({
  pagination,
  loading,
  onPrevious,
  onNext,
}: PaginationProps) {
  return (
    <div className="pagination">
      <button
        type="button"
        disabled={loading || !pagination.hasPreviousPage}
        onClick={onPrevious}
      >
        Previous
      </button>

      <span>
        Page {pagination.page} of {pagination.totalPages}
      </span>

      <button
        type="button"
        disabled={loading || !pagination.hasNextPage}
        onClick={onNext}
      >
        Next
      </button>
    </div>
  );
}

export default Pagination;
