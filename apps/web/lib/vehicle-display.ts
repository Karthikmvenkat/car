// Display helpers shared by the admin vehicle review and edit screens.

/** Labels for the specification keys written by the lookup and the wizard. */
export const SPEC_LABELS: Record<string, string> = {
  engineCapacity: 'Engine capacity',
  engineType: 'Engine type',
  maxPower: 'Maximum power',
  maxTorque: 'Maximum torque',
  cylinders: 'Number of cylinders',
  valves: 'Valves',
  induction: 'Induction',
  mileage: 'Mileage / fuel efficiency',
  topSpeed: 'Top speed',
  acceleration: '0–100 acceleration',
  length: 'Length',
  width: 'Width',
  height: 'Height',
  wheelbase: 'Wheelbase',
  groundClearance: 'Ground clearance',
  kerbWeight: 'Kerb weight',
  bootSpace: 'Boot space',
  fuelTank: 'Fuel tank capacity',
  airbags: 'Airbags',
  abs: 'ABS',
  ebd: 'EBD',
  esc: 'ESC',
  ncapRating: 'NCAP rating',
  safetyFeatures: 'Other safety features',
  seatingCapacity: 'Seating capacity',
  doors: 'Number of doors',
  wheelSize: 'Wheel size',
  tyreSize: 'Tyre size',
  infotainment: 'Infotainment',
  warranty: 'Manufacturer warranty',
};

const ACRONYMS = new Set(['abs', 'ebd', 'esc', 'ncap', 'ac', 'usb', 'led', 'drl', 'tpms', 'isofix']);

/** "engineCapacity" → "Engine Capacity"; unknown custom keys stay readable. */
export function specLabel(key: string) {
  if (SPEC_LABELS[key]) return SPEC_LABELS[key];
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w+/g, (word) => (ACRONYMS.has(word.toLowerCase()) ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1)));
}

export const FEATURE_CATEGORIES = ['Safety', 'Comfort', 'Technology', 'Exterior', 'Other'] as const;

/** Category for the fixed equipment names returned by the manufacturer lookup. */
const FEATURE_GROUPS: Array<{ category: string; names: string[] }> = [
  { category: 'Safety', names: ['ABS', 'EBD', 'ESC', 'Traction Control', 'Hill Hold Assist', 'Hill Descent Control', 'Rear Parking Sensors', 'Front Parking Sensors', '360° Camera', 'Rear Camera', 'Airbags', 'TPMS', 'ISOFIX'] },
  { category: 'Comfort', names: ['Automatic Climate Control', 'Rear AC Vents', 'Cruise Control', 'Adaptive Cruise Control', 'Keyless Entry', 'Push Button Start', 'Ventilated Seats', 'Heated Seats', 'Electrically Adjustable Seats', 'Memory Seats', 'Sunroof', 'Panoramic Sunroof'] },
  { category: 'Technology', names: ['Touchscreen Infotainment', 'Android Auto', 'Apple CarPlay', 'Wireless Android Auto', 'Wireless Apple CarPlay', 'Bluetooth', 'Navigation', 'Digital Instrument Cluster', 'Wireless Charging', 'Connected Car Technology'] },
  { category: 'Exterior', names: ['LED Headlights', 'DRLs', 'Alloy Wheels', 'Roof Rails', 'Fog Lamps', 'Automatic Headlamps', 'Rain-Sensing Wipers'] },
];

const FEATURE_CATEGORY = new Map<string, string>(
  FEATURE_GROUPS.flatMap((group) => group.names.map((name) => [name, group.category] as const)),
);

export function featureCategory(name: string, stored?: string | null) {
  const value = (stored ?? '').trim();
  if (value && value.toLowerCase() !== 'custom') return value;
  return FEATURE_CATEGORY.get(name) ?? 'Other';
}

export function groupFeatures(features: Array<{ name: string; category: string | null }>) {
  const groups = new Map<string, string[]>();
  for (const feature of features) {
    const category = featureCategory(feature.name, feature.category);
    groups.set(category, [...(groups.get(category) ?? []), feature.name]);
  }
  return [...groups.entries()].sort(([a], [b]) => {
    const order = (value: string) => {
      const index = (FEATURE_CATEGORIES as readonly string[]).indexOf(value);
      return index === -1 ? FEATURE_CATEGORIES.length : index;
    };
    return order(a) - order(b) || a.localeCompare(b);
  });
}
