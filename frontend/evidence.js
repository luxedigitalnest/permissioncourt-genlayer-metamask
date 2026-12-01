/**
 * This UI compares evidence read from the contract; it does not claim
 * to reveal validator reasoning (which the deployed contract does not store).
 */
export function evidenceSummary(mandate, action, verdict) {
  const hasEvidence = typeof mandate === 'string' && typeof action === 'string' &&
    mandate.trim().length > 0 && action.trim().length > 0;
  if (!hasEvidence) return 'On-chain mandate or action could not be retrieved. No evidence comparison is available.';
  if (verdict === 'OPEN') return 'The case is open. No finalized classification has been recorded yet.';
  return 'The actual mandate and proposed action are reproduced from the GenLayer contract. Compare their constraints to the verdict. This is not a recorded explanation from the validators.';
}

export function evidenceDisclosure() {
  return 'The deployed contract records ALLOW, DENY or UNCERTAIN only. It does not store clause-level validator explanations, and does not verify the wallet signature cryptographically on-chain. Do not treat this prototype as a production permission gateway.';
}
