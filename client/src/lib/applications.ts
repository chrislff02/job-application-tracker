// Values and helpers shared by the application pages

export const APPLICATION_STATUSES = [
  "SAVED",
  "APPLIED",
  "ASSESSMENT",
  "PHONE_SCREEN",
  "INTERVIEW",
  "FINAL_INTERVIEW",
  "OFFER",
  "REJECTED",
  "WITHDRAWN",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const APPLICATION_SOURCES = [
  "LinkedIn",
  "Indeed",
  "Company Website",
  "Referral",
  "Recruiter",
  "Other",
];

export interface Application {
  id: number;
  company: string;
  position: string;
  status: ApplicationStatus;
  appliedDate: string | null;
  location: string | null;
  salary: string | null;
  source: string | null;
  jobUrl: string | null;
  notes: string | null;
  recruiterName: string | null;
  recruiterEmail: string | null;
}

export interface ApplicationFormValues {
  company: string;
  position: string;
  status: string;
  appliedDate: string;
  location: string;
  salary: string;
  source: string;
  jobUrl: string;
  notes: string;
  recruiterName: string;
  recruiterEmail: string;
}

// "PHONE_SCREEN" becomes "Phone Screen"
export function formatStatus(status: string) {
  return status
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

// Applied dates have no time, so format in UTC to keep the same day
export function formatAppliedDate(date: string | null) {
  if (!date) {
    return "—";
  }

  return new Date(date).toLocaleDateString("en-US", {
    timeZone: "UTC",
  });
}
