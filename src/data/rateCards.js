// Multiple standard rate cards — Standard_V1 (the original standard rate
// card — always first/default, and what every new card seeds from) plus a
// couple of vertical-specific samples (Pharma needs temperature-controlled
// handling, priced at a premium over Standard_V1). Sample data only, to
// demo the rate-card picker UI in ClientPricingConfiguration.jsx; a
// client's own tier discount still only ever applies off whichever card is
// active.

import { STANDARD_MATRIX } from './pricing.js'

function scaledMatrix(multiplier) {
  return STANDARD_MATRIX.map((row) => row.map((v) => Math.round(v * multiplier * 20) / 20))
}

export const RATE_CARDS_SEED = [
  { id: 'standard-v1', code: 'STA001', intraRate: 4, modes: ['Surface'], name: 'Standard_V1', description: 'LetsTransport standard base freight', isGeneral: true, matrix: STANDARD_MATRIX.map((row) => [...row]) },
  { id: 'lt-standard-rate-card', code: 'LTS001', intraRate: 4, modes: ['Surface'], name: 'LT_Standard_Rate_Card', description: 'LetsTransport standard base freight', matrix: STANDARD_MATRIX.map((row) => [...row]) },
  { id: 'pharma-01', code: 'PHA001', intraRate: 5, modes: ['Surface', 'Air'], name: 'Pharma-01', description: 'Temperature-controlled pharma, 12% above standard', matrix: scaledMatrix(1.12) },
  { id: 'pharma-02', code: 'PHA002', intraRate: 4.5, modes: ['Surface'], name: 'Pharma-02', description: 'Temperature-controlled pharma, 8% above standard', matrix: scaledMatrix(1.08) },
]

export function slugFromCode(code) {
  return code.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

// Starter suggestions for the Code combobox in "Create rate card" — picking
// one doesn't create anything by itself, and typing a code not in this list
// is just as valid (the combobox offers to create it on the fly).
export const INDUSTRY_CODES = [
  'PHARMA',
  'FMCG',
  'ELECTRONICS',
  'CONSTRUCTION',
  'AUTOMOTIVE',
  'TEXTILES',
  'AGRICULTURE',
  'CHEMICALS',
  'RETAIL',
  'FURNITURE',
  'E-COMMERCE',
  'PERISHABLES',
]
