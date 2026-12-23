import { ApplicationStatus } from "../generated/prisma/enums";

// Statuses that mean the employer got back to you
const RESPONSE_STATUSES = new Set<ApplicationStatus>([
  ApplicationStatus.ASSESSMENT,
  ApplicationStatus.PHONE_SCREEN,
  ApplicationStatus.INTERVIEW,
  ApplicationStatus.FINAL_INTERVIEW,
  ApplicationStatus.OFFER,
  ApplicationStatus.REJECTED,
]);

const INTERVIEW_STATUSES = new Set<ApplicationStatus>([
  ApplicationStatus.PHONE_SCREEN,
  ApplicationStatus.INTERVIEW,
  ApplicationStatus.FINAL_INTERVIEW,
  ApplicationStatus.OFFER,
]);

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export interface MetricsApplication {
  status: ApplicationStatus;
  appliedDate: Date | null;
  interviews: { id: number }[];
  // Must be ordered from oldest to newest
  activities: {
    type: string;
    fromStatus: ApplicationStatus | null;
    toStatus: ApplicationStatus | null;
    createdAt: Date;
  }[];
}

function calculatePercentage(count: number, total: number) {
  if (total === 0) {
    return 0;
  }

  return Number(((count / total) * 100).toFixed(1));
}

// Every status an application has ever had, including its current one
function reachedStatuses(application: MetricsApplication) {
  const reached = new Set<ApplicationStatus>([application.status]);

  for (const { fromStatus, toStatus } of application.activities) {
    if (fromStatus) reached.add(fromStatus);
    if (toStatus) reached.add(toStatus);
  }

  return reached;
}

// Days from applying to the first recorded employer response
function responseTimeDays(application: MetricsApplication) {
  const { appliedDate, interviews, activities } = application;

  if (!appliedDate) {
    return null;
  }

  const firstResponse = activities.find(
    (activity) =>
      (activity.toStatus && RESPONSE_STATUSES.has(activity.toStatus)) ||
      // Ignore the history of interviews that have all been deleted
      (activity.type === "INTERVIEW_CREATED" && interviews.length > 0),
  );

  if (!firstResponse) {
    return null;
  }

  const days =
    (firstResponse.createdAt.getTime() - appliedDate.getTime()) / MS_PER_DAY;

  // Negative times happen if the applied date is edited later
  return days >= 0 ? days : null;
}

export function calculateMetrics(applications: MetricsApplication[]) {
  let sent = 0;
  let responses = 0;
  let interviewed = 0;
  let rejections = 0;
  let offers = 0;
  const responseTimes: number[] = [];

  for (const application of applications) {
    const reached = reachedStatuses(application);
    const hasInterview = application.interviews.length > 0;

    const responded =
      hasInterview ||
      [...reached].some((status) => RESPONSE_STATUSES.has(status));

    // Saved jobs that were never applied to are not counted
    const wasSent =
      responded ||
      application.appliedDate !== null ||
      reached.has(ApplicationStatus.APPLIED);

    if (!wasSent) {
      continue;
    }

    sent += 1;

    if (responded) responses += 1;

    if (
      hasInterview ||
      [...reached].some((status) => INTERVIEW_STATUSES.has(status))
    ) {
      interviewed += 1;
    }

    if (reached.has(ApplicationStatus.REJECTED)) rejections += 1;
    if (reached.has(ApplicationStatus.OFFER)) offers += 1;

    const days = responseTimeDays(application);

    if (days !== null) responseTimes.push(days);
  }

  const totalDays = responseTimes.reduce((sum, days) => sum + days, 0);

  return {
    responseRate: calculatePercentage(responses, sent),
    interviewRate: calculatePercentage(interviewed, sent),
    rejectionRate: calculatePercentage(rejections, sent),
    offerRate: calculatePercentage(offers, sent),
    averageResponseTimeDays: responseTimes.length
      ? Number((totalDays / responseTimes.length).toFixed(1))
      : 0,
  };
}
