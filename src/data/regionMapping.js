// Shared foundation for Custom Region Definition — used both per-client (the
// "Define Client Region & Pricing" builder in the New Client wizard) and as
// reusable, named templates (Client Pricing > Client Mapping, built ahead of
// time so a sales exec doesn't have to redo the same negotiated region set
// for every sibling client). A template and a client's own region set are
// the exact same shape — a template is just one that isn't attached to a
// client yet.
import { ZONES, ZONE_CLASSIFICATIONS } from './pricing.js'
import { CITIES as SHEET_CITIES, buildStandardRegionsFromSheet } from './geoMaster.js'

// Same state/city coverage already used for Client ODA List's picker
// (NewClient.jsx's ODA_PINCODE_DIRECTORY), just dropped to the pincode-less
// granularity a region actually needs. Kept as its own small copy here
// rather than importing NewClient.jsx's version, since that file is a page
// component, not a data module other pages should depend on.
export const STATE_CITY_DIRECTORY = {
  Maharashtra: ['Mumbai', 'Pune', 'Nagpur'],
  Karnataka: ['Bengaluru', 'Mysuru'],
  Delhi: ['New Delhi'],
  Haryana: ['Gurugram', 'Faridabad'],
  'Tamil Nadu': ['Chennai', 'Coimbatore'],
  Gujarat: ['Ahmedabad', 'Surat'],
}

// A region built by cloning Standard starts empty of cities — this fills in
// the obvious ones for free by reading the same ZONE_CLASSIFICATIONS text
// shown in the Region Definition reference modal, word-matching each
// directory city against it. Words under 4 chars are skipped so "New Delhi"
// doesn't false-match on "New", and the caller claims cities zone-by-zone in
// ZONES order so a city mentioned in two descriptions (e.g. Mumbai, named
// once as West 1's coverage and again inside West 2's "excl. Mumbai") lands
// with whichever zone is listed first, not both.
function cityMatchesZoneText(city, description) {
  const text = description.toLowerCase()
  return city
    .split(' ')
    .filter((word) => word.length >= 4)
    .some((word) => text.includes(word.toLowerCase()))
}

let regionRowSeq = 1
let templateSeq = 1

export function freshRegionId() {
  return `region-${regionRowSeq++}`
}

// Clones the 13 standard regions as a starting point and best-effort assigns
// directory cities into them — real coverage, no separate dataset to
// maintain. Whatever doesn't match any zone's text just stays unmapped for
// ops to place by hand.
export function buildRegionsFromStandard() {
  const claimed = new Set()
  return ZONES.map((zone) => {
    const cities = []
    Object.entries(STATE_CITY_DIRECTORY).forEach(([state, cityList]) => {
      cityList.forEach((city) => {
        const key = `${state}|${city}`
        if (!claimed.has(key) && cityMatchesZoneText(city, ZONE_CLASSIFICATIONS[zone])) {
          claimed.add(key)
          cities.push({ state, city })
        }
      })
    })
    return { id: freshRegionId(), name: zone, cities }
  })
}

// Named, reusable region + pricing sets, built ahead of onboarding from
// Client Pricing > Client Mapping. Picking one in the New Client wizard's
// "Pull existing mapping" option clones it (see cloneRegionTemplate) rather
// than referencing it directly, so a client's own edits afterward never
// mutate the shared template.
// Seeded with one template, as production has: "Test Template for my North 1
// Sales Team" with 4 regions (A1, A2, S1, S2). Production's city lists aren't
// known here, so the 7 North 1 cities from the Geography sheet are split
// across the four regions as sample coverage.
function seedTemplate() {
  const north1 = SHEET_CITIES.filter((c) => c.region === 'North 1').map((c) => ({ state: c.state, city: c.name }))
  const groups = [north1.slice(0, 2), north1.slice(2, 4), north1.slice(4, 6), north1.slice(6)]
  return {
    id: 'region-tpl-seed-1',
    name: 'Test Template for my North 1 Sales Team',
    regions: ['A1', 'A2', 'S1', 'S2'].map((name, i) => ({ id: `seed-tpl-${name}`, name, cities: groups[i] })),
    overrides: {},
    defaultRate: '',
  }
}
const sheetCity = (c) => ({ state: c.state, city: c.name })

// North East Special (Government): 6 regions grouped by state. Also the region
// set of the LT_North_East_Govt_Special_RateCard. Grouping is demo coverage.
const NE_GOVT_GROUPS = [
  ['Assam', ['Assam']],
  ['Meghalaya', ['Meghalaya']],
  ['Tripura', ['Tripura']],
  ['Manipur', ['Manipur']],
  ['Nagaland', ['Nagaland']],
  ['Mizoram, Arunachal & Sikkim', ['Mizoram', 'Arunachal Pradesh', 'Sikkim']],
]
export function buildNorthEastGovtRegions() {
  return NE_GOVT_GROUPS.map(([name, states], i) => ({
    id: `ne-special-${i + 1}`,
    name,
    code: `NESP${i + 1}`,
    cities: SHEET_CITIES.filter((c) => states.includes(c.state)).map(sheetCity),
  }))
}

// Four zones, built by merging the 13 standard regions (North 1-3, West 1-2,
// South 1-4, East 1-2 + North East 1-2) so coverage stays exactly the sheet's.
function fourZonesRegions() {
  const zoneOf = (region) => (region.startsWith('North East') || region.startsWith('East') ? 'East' : region.split(' ')[0])
  return ['North', 'West', 'South', 'East'].map((zone) => ({
    id: `four-zones-${zone.toLowerCase()}`,
    name: zone,
    cities: SHEET_CITIES.filter((c) => zoneOf(c.region) === zone).map(sheetCity),
  }))
}

// Metro cities vs everything else (demo split).
const METRO_CITIES = ['Delhi', 'Mumbai', 'Bengaluru', 'Chennai', 'Kolkata', 'Hyderabad', 'Pune', 'Ahmedabad']
function metroRestRegions() {
  return [
    { id: 'metro-rest-metro', name: 'Metro Cities', cities: SHEET_CITIES.filter((c) => METRO_CITIES.includes(c.name)).map(sheetCity) },
    { id: 'metro-rest-rest', name: 'Rest of India', cities: SHEET_CITIES.filter((c) => !METRO_CITIES.includes(c.name)).map(sheetCity) },
  ]
}

function sampleTemplates() {
  let n = 0
  return [
    { id: 'region-tpl-standard-13', name: 'Standard_13_Regions', description: 'LetsTransport standard 13 regions from the Location Master. Start here for most clients.', regions: buildStandardRegionsFromSheet(() => `std13-${++n}`), overrides: {}, defaultRate: '' },
    { id: 'region-tpl-four-zones', name: 'Four_Zones', description: 'North, West, South and East (East includes North East). Simple zone-wise pricing.', regions: fourZonesRegions(), overrides: {}, defaultRate: '' },
    { id: 'region-tpl-ne-govt', name: 'North_East_Govt_6_Regions', description: 'Six North East regions for Government consignments (demo coverage).', regions: buildNorthEastGovtRegions(), overrides: {}, defaultRate: '' },
    { id: 'region-tpl-metro-rest', name: 'Metro_and_Rest_of_India', description: 'Eight metro cities as one region, all other cities as another (demo coverage).', regions: metroRestRegions(), overrides: {}, defaultRate: '' },
  ]
}

export const REGION_TEMPLATES = [...sampleTemplates(), seedTemplate()]

export function addRegionTemplate(name) {
  const template = { id: `region-tpl-${templateSeq++}`, name, description: '', regions: [], overrides: {}, defaultRate: '' }
  REGION_TEMPLATES.push(template)
  return template
}

export function deleteRegionTemplate(id) {
  const idx = REGION_TEMPLATES.findIndex((t) => t.id === id)
  if (idx !== -1) REGION_TEMPLATES.splice(idx, 1)
}

export function updateRegionTemplate(id, patch) {
  const template = REGION_TEMPLATES.find((t) => t.id === id)
  if (template) Object.assign(template, patch)
  return template
}

// Deep-clones a template's regions/overrides with fresh ids so a client's
// own copy is fully independent of both the template and any other client
// who already pulled from it.
export function cloneRegionTemplate(templateId) {
  const template = REGION_TEMPLATES.find((t) => t.id === templateId)
  if (!template) return null
  const idMap = new Map()
  const regions = template.regions.map((r) => {
    const id = freshRegionId()
    idMap.set(r.id, id)
    return { id, name: r.name, cities: r.cities.map((c) => ({ ...c })) }
  })
  const overrides = {}
  Object.entries(template.overrides).forEach(([key, value]) => {
    const [originId, destId] = key.split('|')
    const newOriginId = idMap.get(originId)
    const newDestId = idMap.get(destId)
    if (newOriginId && newDestId) overrides[`${newOriginId}|${newDestId}`] = value
  })
  return { regions, overrides, defaultRate: template.defaultRate, sourceTemplateName: template.name }
}
