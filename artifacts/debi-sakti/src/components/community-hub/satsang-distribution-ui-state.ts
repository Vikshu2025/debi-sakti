export function getDistributionActionVisibility(
  status: string | undefined,
  scheduledAt: string | null | undefined,
  now = Date.now(),
) {
  const scheduledTestIsDue = status === "scheduled"
    && Boolean(scheduledAt)
    && Date.parse(scheduledAt ?? "") <= now;
  return {
    canDispatch: status === "approved" || scheduledTestIsDue,
    canRetry: status === "failed" || status === "needs_review",
  };
}
