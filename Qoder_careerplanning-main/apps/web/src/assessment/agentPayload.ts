import type { AssessmentAgentContext, AssessmentReport } from "./types";
import { assessmentAgentContextSchema } from "./services/validation";

export function toAssessmentAgentContext(report: AssessmentReport): AssessmentAgentContext {
  return assessmentAgentContextSchema.parse({
    schemaVersion: "pathmap-assessment-agent-v1",
    bankVersion: report.bankVersion,
    completedAt: report.completedAt,
    profileSummary: report.profileSummary,
    dimensions: report.dimensions,
    careerExploration: report.careerExploration,
    disclaimer: report.disclaimer,
  });
}
