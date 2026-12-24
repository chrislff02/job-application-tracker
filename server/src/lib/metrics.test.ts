import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { calculateMetrics, type MetricsApplication } from "./metrics";

type Status = MetricsApplication["status"];

function application(
  overrides: Partial<MetricsApplication> = {},
): MetricsApplication {
  return {
    status: "APPLIED",
    appliedDate: new Date("2026-01-01"),
    interviews: [],
    activities: [],
    ...overrides,
  };
}

function statusChange(fromStatus: Status, toStatus: Status, date: string) {
  return {
    type: "STATUS_CHANGED",
    fromStatus,
    toStatus,
    createdAt: new Date(date),
  };
}

describe("calculateMetrics", () => {
  it("returns zeros when there are no applications", () => {
    assert.deepEqual(calculateMetrics([]), {
      responseRate: 0,
      interviewRate: 0,
      rejectionRate: 0,
      offerRate: 0,
      averageResponseTimeDays: 0,
    });
  });

  it("leaves out saved jobs that were never applied to", () => {
    const metrics = calculateMetrics([
      application({ status: "SAVED", appliedDate: null }),
      application({ status: "REJECTED" }),
    ]);

    assert.equal(metrics.rejectionRate, 100);
  });

  it("still counts an interview after a rejection", () => {
    const metrics = calculateMetrics([
      application({
        status: "REJECTED",
        activities: [
          statusChange("APPLIED", "INTERVIEW", "2026-01-05"),
          statusChange("INTERVIEW", "REJECTED", "2026-01-09"),
        ],
      }),
    ]);

    assert.equal(metrics.interviewRate, 100);
    assert.equal(metrics.rejectionRate, 100);
  });

  it("counts a logged interview even if the status never changed", () => {
    const metrics = calculateMetrics([
      application({ interviews: [{ id: 1 }] }),
    ]);

    assert.equal(metrics.responseRate, 100);
    assert.equal(metrics.interviewRate, 100);
  });

  it("does not treat moving Saved to Applied as a response", () => {
    const metrics = calculateMetrics([
      application({
        activities: [statusChange("SAVED", "APPLIED", "2026-01-02")],
      }),
    ]);

    assert.equal(metrics.responseRate, 0);
    assert.equal(metrics.averageResponseTimeDays, 0);
  });

  it("measures response time to the first employer response", () => {
    const metrics = calculateMetrics([
      application({
        status: "OFFER",
        activities: [
          statusChange("SAVED", "APPLIED", "2026-01-01"),
          statusChange("APPLIED", "PHONE_SCREEN", "2026-01-05"),
          statusChange("PHONE_SCREEN", "OFFER", "2026-01-20"),
        ],
      }),
    ]);

    assert.equal(metrics.averageResponseTimeDays, 4);
    assert.equal(metrics.offerRate, 100);
  });
});
