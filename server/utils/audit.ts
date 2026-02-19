export const createAuditEntry = (
  action: string,
  oldStage: string | null,
  newStage: string,
  actor: string,
) => {
  return {
    action,
    oldStage,
    newStage,
    actor,
    timestamp: new Date(),
  };
};
