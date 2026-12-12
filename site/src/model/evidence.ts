/**
 * Published-series summaries checked against original articles/supplements.
 * Fixed endpoint: h <= 18%, strict euploid result. ND assumed below threshold
 * for Spath; LOD unspecified. These summaries DO NOT calibrate scenario inputs.
 */
export const jointEvidence = [
  { key: 'ji', publication: 'ji2021', locator: 'Table 3, p. 3256', variant: 'm.3697G>A', n: 15, h: 1, confirmedEuploid: 3, joint: 0, informative: 14 },
  { key: 'spathB', publication: 'spath2021', locator: 'Supplemental Table 3, pp. 1–2', variant: 'm.8993T>G', n: 14, h: 14, confirmedEuploid: 10, joint: 10, informative: 14 },
  { key: 'spathD', publication: 'spath2021', locator: 'Supplemental Table 3, pp. 2–3', variant: 'm.3243A>G', n: 9, h: 8, confirmedEuploid: 3, joint: 3, informative: 9 },
  { key: 'hu', publication: 'hu2026', locator: 'Fig. 2; embryo results E3, E6, E8', variant: 'm.3250T>C (VUS)', n: 6, h: 6, confirmedEuploid: 3, joint: 3, informative: 6 },
  { key: 'tofilo', publication: 'tofilo2026', locator: 'Table 1; Results', variant: 'm.14487T>C', n: 6, h: 3, confirmedEuploid: 3, joint: 1, informative: 6 },
] as const

/**
 * Spath 2021, Supplemental Table 3. Group-level counts only. There is one
 * TE biopsy from A among 15 otherwise indistinguishable ND records (A + B).
 * A also has two whole-embryo results, ND and 88.7%. D's observations can
 * be selected directly by participant_id because D alone had m.3243A>G.
 */
export const spathA = { te: { k: 1, n: 1 }, all: { k: 2, n: 3 } } as const
