// The standard genetic code (NCBI translation table 1), for the codon chart on screen.
const BASES = 'UCAG';
const AA = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG';
const THREE = { A: 'Ala', R: 'Arg', N: 'Asn', D: 'Asp', C: 'Cys', Q: 'Gln', E: 'Glu', G: 'Gly', H: 'His', I: 'Ile',
  L: 'Leu', K: 'Lys', M: 'Met', F: 'Phe', P: 'Pro', S: 'Ser', T: 'Thr', W: 'Trp', Y: 'Tyr', V: 'Val', '*': 'Stop' };

export const CODONS = {};
for (let i = 0; i < 64; i++) CODONS[BASES[i >> 4] + BASES[(i >> 2) & 3] + BASES[i & 3]] = THREE[AA[i]];

/** Three-letter amino acid (or 'Stop') for an RNA codon. */
export const aminoAcid = (codon) => CODONS[codon.toUpperCase()];

/** The chart as rows[first][second] = [[codon, aa] x 4 (third base U C A G)]. */
export const chart = () => [...BASES].map((a) => [...BASES].map((b) => [...BASES].map((c) => [a + b + c, CODONS[a + b + c]])));
export { BASES };
