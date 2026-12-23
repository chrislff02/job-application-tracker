import { Router } from "express";
import prisma from "../lib/prisma";
import { authenticateToken, AuthRequest } from "../middleware/auth";
import { calculateMetrics } from "../lib/metrics";
import { ApplicationStatus } from "../generated/prisma/client";

const router = Router();

// The relations calculateMetrics needs for each application
const metricsSelect = {
  status: true,
  appliedDate: true,
  interviews: { select: { id: true } },
  activities: {
    select: {
      type: true,
      fromStatus: true,
      toStatus: true,
      createdAt: true,
    },
    orderBy: { createdAt: "asc" },
  },
} as const;

// Dashboard Stats
router.get("/stats", authenticateToken, async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }

    // Calculate Monday at midnight for current local server week
    const startOfWeek = new Date();

    startOfWeek.setHours(0, 0, 0, 0);

    const currentDay = startOfWeek.getDay();
    const daysSinceMonday = currentDay === 0 ? 6 : currentDay - 1;

    startOfWeek.setDate(startOfWeek.getDate() - daysSinceMonday);

    // These queries are independent, so run them in parallel
    const [
      totalApplications,
      applicationsThisWeek,
      interviewStageCount,
      offers,
      applications,
    ] = await Promise.all([
      prisma.application.count({
        where: {
          userId,
        },
      }),

      prisma.application.count({
        where: {
          userId,
          createdAt: {
            gte: startOfWeek,
          },
        },
      }),

      prisma.application.count({
        where: {
          userId,
          status: {
            in: [
              ApplicationStatus.PHONE_SCREEN,
              ApplicationStatus.INTERVIEW,
              ApplicationStatus.FINAL_INTERVIEW,
            ],
          },
        },
      }),

      prisma.application.count({
        where: {
          userId,
          status: ApplicationStatus.OFFER,
        },
      }),

      prisma.application.findMany({
        where: {
          userId,
        },
        select: metricsSelect,
      }),
    ]);

    const { responseRate, interviewRate } = calculateMetrics(applications);

    return res.json({
      totalApplications,
      applicationsThisWeek,
      interviews: interviewStageCount,
      offers,
      responseRate,
      interviewConversionRate: interviewRate,
    });
  } catch (error) {
    console.error("Get dashboard stats error:", error);

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
});

// Dashboard Overview
router.get("/overview", authenticateToken, async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }

    const now = new Date();

    // Load the 2 dashboard sections together so that neither
    // query depends on the result of the other
    const [recentApplications, upcomingInterviews] = await Promise.all([
      prisma.application.findMany({
        where: {
          userId,
        },
        select: {
          id: true,
          company: true,
          position: true,
          status: true,
          location: true,
          createdAt: true,
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 5,
      }),

      prisma.interview.findMany({
        where: {
          application: {
            userId,
          },
          dateTime: {
            gte: now,
          },
        },
        select: {
          id: true,
          type: true,
          dateTime: true,
          interviewer: true,
          application: {
            select: {
              id: true,
              company: true,
              position: true,
            },
          },
        },
        orderBy: {
          dateTime: "asc",
        },
        take: 5,
      }),
    ]);

    return res.json({
      recentApplications,
      upcomingInterviews,
    });
  } catch (error) {
    console.error("Get dashboard overview error:", error);

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
});

// Analytics
router.get("/analytics", authenticateToken, async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }

    const applications = await prisma.application.findMany({
      where: {
        userId,
      },
      select: {
        ...metricsSelect,
        source: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    const totalApplications = applications.length;

    // Count how many apps currently belong to each status
    const statusCounts = new Map<ApplicationStatus, number>();

    for (const application of applications) {
      statusCounts.set(
        application.status,
        (statusCounts.get(application.status) ?? 0) + 1,
      );
    }

    const statusDistribution = Array.from(statusCounts.entries()).map(
      ([status, count]) => ({
        status,
        count,
      }),
    );

    // Group apps by date they were added to the tracker
    const applicationsByDate = new Map<string, number>();

    for (const application of applications) {
      const date = application.createdAt.toISOString().split("T")[0];

      applicationsByDate.set(date, (applicationsByDate.get(date) ?? 0) + 1);
    }

    const applicationsOverTime = Array.from(applicationsByDate.entries()).map(
      ([date, count]) => ({
        date,
        count,
      }),
    );

    // Group appss by source, Missing sources are displayed
    // under "Unknown" instead of being excluded
    const sourceCounts = new Map<string, number>();

    for (const application of applications) {
      const source = application.source || "Unknown";

      sourceCounts.set(source, (sourceCounts.get(source) ?? 0) + 1);
    }

    const applicationSources = Array.from(sourceCounts.entries()).map(
      ([source, count]) => ({
        source,
        count,
      }),
    );

    const {
      interviewRate,
      rejectionRate,
      offerRate,
      averageResponseTimeDays,
    } = calculateMetrics(applications);

    return res.json({
      applicationsOverTime,
      applicationSources,
      statusDistribution,
      interviewRate,
      rejectionRate,
      offerRate,
      averageResponseTimeDays,
    });
  } catch (error) {
    console.error("Get analytics error:", error);

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
});

export default router;
