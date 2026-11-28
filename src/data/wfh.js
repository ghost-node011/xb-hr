/** True when this employee is still on probation. */
export function isOnProbation(employee) {
  return employee?.employmentStatus === "Probation";
}
