// Multiple standard rate cards — Standard_V1 (the original standard rate
// card — always first/default, and what every new card seeds from) plus a
// couple of vertical-specific samples (Pharma needs temperature-controlled
// handling, priced at a premium over Standard_V1). Sample data only, to
// demo the rate-card picker UI in ClientPricingConfiguration.jsx; a
// client's own tier discount still only ever applies off whichever card is
// active.

import { STANDARD_MATRIX } from './pricing.js'
import { buildNorthEastGovtRegions } from './regionMapping.js'

// North East Special (Government): 6 custom regions (shared with the
// North_East_Govt_6_Regions template). Region membership and prices are demo values.
const NE_SPECIAL_REGIONS = buildNorthEastGovtRegions()
const NE_SPECIAL_MATRIX = NE_SPECIAL_REGIONS.map((_, i) => NE_SPECIAL_REGIONS.map((__, j) => (i === j ? 6 : 8 + ((i + j) % 4))))

export const RATE_CARDS_SEED = [
  { id: 'lt-base-ratecard-surface', type: 'General', code: 'LBS001', intraRate: 4, modes: ['Surface'], name: 'LT_Base_RateCard_Surface', description: 'LetsTransport base rate card for Surface (demo values)', isGeneral: true, matrix: STANDARD_MATRIX.map((row) => [...row]) },
  { id: 'lt-base-ratecard-rail', type: 'General', code: 'LBR001', intraRate: 4, modes: ['Rail'], name: 'LT_Base_RateCard_Rail', description: 'LetsTransport base rate card for Rail (demo values)', matrix: STANDARD_MATRIX.map((row) => [...row]) },
  { id: 'lt-base-ratecard-air', type: 'General', code: 'LBA001', intraRate: 4, modes: ['Air'], name: 'LT_Base_RateCard_Air', description: 'LetsTransport base rate card for Air (demo values)', matrix: STANDARD_MATRIX.map((row) => [...row]) },
  { id: 'lt-festive-sales', type: 'Seasonal / Festive Sales', code: 'LFS001', intraRate: 4, modes: ['Surface', 'Rail', 'Air', 'Water/Other'], name: 'LT_Festive_Sales', description: 'LetsTransport festive season rate card, all modes (demo values)', matrix: STANDARD_MATRIX.map((row) => [...row]) },
  { id: 'lt-north-east-govt-special', type: 'Government', code: 'NES001', intraRate: 4, modes: ['Surface'], name: 'LT_North_East_Govt_Special_RateCard', description: 'Special rate card for Government consignments to and within the North East, 6 custom regions (demo values)', zones: NE_SPECIAL_REGIONS.map((r) => r.name), regions: NE_SPECIAL_REGIONS, matrix: NE_SPECIAL_MATRIX },
]

// Type dropdown shared by the Create rate card box and Client Onboarding > Pricing > Add Rate Card.
export const RATE_CARD_TYPE_GROUPS = [
  { label: 'Industry', types: ['Government', 'Pharma', 'FMCG', 'E-commerce', 'Retail', 'Electronics', 'Home Appliances', 'Automotive', 'Apparel & Fashion', 'Industrial & Engineering', 'Books & Stationery', 'Furniture'] },
  { label: 'Sales based', types: ['Standard Sales', 'Temporary Sales', 'Seasonal / Festive Sales', 'Key Account Sales', 'Bulk / Volume Sales', 'One-time / Spot Sales', 'Franchise Sales'] },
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
