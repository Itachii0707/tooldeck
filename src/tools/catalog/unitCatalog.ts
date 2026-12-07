export interface UnitDef {
  id: string;
  label: string;
  symbol: string;
  /** Value of 1 unit in base unit (ignored for temperature) */
  toBase: number;
}

export type UnitFamilyId =
  | 'length'
  | 'mass'
  | 'temperature'
  | 'area'
  | 'volume'
  | 'speed'
  | 'storage'
  | 'bandwidth'
  | 'time'
  | 'frequency'
  | 'energy'
  | 'power'
  | 'pressure'
  | 'angle'
  | 'css';

export const UNIT_FAMILIES: Record<UnitFamilyId, { name: string; units: UnitDef[] }> = {
  length: {
    name: 'Length',
    units: [
      { id: 'mm', label: 'Millimeter', symbol: 'mm', toBase: 0.001 },
      { id: 'cm', label: 'Centimeter', symbol: 'cm', toBase: 0.01 },
      { id: 'm', label: 'Meter', symbol: 'm', toBase: 1 },
      { id: 'km', label: 'Kilometer', symbol: 'km', toBase: 1000 },
      { id: 'in', label: 'Inch', symbol: 'in', toBase: 0.0254 },
      { id: 'ft', label: 'Foot', symbol: 'ft', toBase: 0.3048 },
      { id: 'yd', label: 'Yard', symbol: 'yd', toBase: 0.9144 },
      { id: 'mi', label: 'Mile', symbol: 'mi', toBase: 1609.344 },
      { id: 'nmi', label: 'Nautical Mile', symbol: 'nmi', toBase: 1852 },
      { id: 'um', label: 'Micrometer', symbol: 'µm', toBase: 1e-6 },
      { id: 'nm', label: 'Nanometer', symbol: 'nm', toBase: 1e-9 },
      { id: 'mil', label: 'Mil / Thou', symbol: 'mil', toBase: 0.0000254 },
    ],
  },
  mass: {
    name: 'Mass & Weight',
    units: [
      { id: 'ug', label: 'Microgram', symbol: 'µg', toBase: 1e-9 },
      { id: 'mg', label: 'Milligram', symbol: 'mg', toBase: 1e-6 },
      { id: 'g', label: 'Gram', symbol: 'g', toBase: 0.001 },
      { id: 'kg', label: 'Kilogram', symbol: 'kg', toBase: 1 },
      { id: 't', label: 'Metric Ton', symbol: 't', toBase: 1000 },
      { id: 'oz', label: 'Ounce', symbol: 'oz', toBase: 0.028349523125 },
      { id: 'lb', label: 'Pound', symbol: 'lb', toBase: 0.45359237 },
      { id: 'st', label: 'Stone', symbol: 'st', toBase: 6.35029318 },
      { id: 'ct', label: 'Carat', symbol: 'ct', toBase: 0.0002 },
    ],
  },
  temperature: {
    name: 'Temperature',
    units: [
      { id: 'c', label: 'Celsius', symbol: '°C', toBase: 1 },
      { id: 'f', label: 'Fahrenheit', symbol: '°F', toBase: 1 },
      { id: 'k', label: 'Kelvin', symbol: 'K', toBase: 1 },
      { id: 'r', label: 'Rankine', symbol: '°R', toBase: 1 },
    ],
  },
  area: {
    name: 'Area',
    units: [
      { id: 'mm2', label: 'Square Millimeter', symbol: 'mm²', toBase: 1e-6 },
      { id: 'cm2', label: 'Square Centimeter', symbol: 'cm²', toBase: 1e-4 },
      { id: 'm2', label: 'Square Meter', symbol: 'm²', toBase: 1 },
      { id: 'ha', label: 'Hectare', symbol: 'ha', toBase: 10000 },
      { id: 'km2', label: 'Square Kilometer', symbol: 'km²', toBase: 1e6 },
      { id: 'in2', label: 'Square Inch', symbol: 'in²', toBase: 0.00064516 },
      { id: 'ft2', label: 'Square Foot', symbol: 'ft²', toBase: 0.09290304 },
      { id: 'yd2', label: 'Square Yard', symbol: 'yd²', toBase: 0.83612736 },
      { id: 'ac', label: 'Acre', symbol: 'ac', toBase: 4046.8564224 },
      { id: 'mi2', label: 'Square Mile', symbol: 'mi²', toBase: 2589988.110336 },
    ],
  },
  volume: {
    name: 'Volume',
    units: [
      { id: 'ml', label: 'Milliliter', symbol: 'mL', toBase: 0.001 },
      { id: 'l', label: 'Liter', symbol: 'L', toBase: 1 },
      { id: 'm3', label: 'Cubic Meter', symbol: 'm³', toBase: 1000 },
      { id: 'tsp', label: 'Teaspoon (US)', symbol: 'tsp', toBase: 0.00492892 },
      { id: 'tbsp', label: 'Tablespoon (US)', symbol: 'tbsp', toBase: 0.0147868 },
      { id: 'floz', label: 'Fluid Ounce (US)', symbol: 'fl oz', toBase: 0.0295735 },
      { id: 'cup', label: 'Cup (US)', symbol: 'cup', toBase: 0.236588 },
      { id: 'pt', label: 'Pint (US)', symbol: 'pt', toBase: 0.473176 },
      { id: 'qt', label: 'Quart (US)', symbol: 'qt', toBase: 0.946353 },
      { id: 'gal', label: 'Gallon (US)', symbol: 'gal', toBase: 3.785411784 },
    ],
  },
  speed: {
    name: 'Speed',
    units: [
      { id: 'ms', label: 'Meters / second', symbol: 'm/s', toBase: 1 },
      { id: 'kmh', label: 'Kilometers / hour', symbol: 'km/h', toBase: 1 / 3.6 },
      { id: 'mph', label: 'Miles / hour', symbol: 'mph', toBase: 0.44704 },
      { id: 'knot', label: 'Knot', symbol: 'kn', toBase: 0.514444 },
      { id: 'fts', label: 'Feet / second', symbol: 'ft/s', toBase: 0.3048 },
      { id: 'mach', label: 'Mach (Sea Level)', symbol: 'M', toBase: 340.29 },
    ],
  },
  storage: {
    name: 'Digital Storage',
    units: [
      { id: 'bit', label: 'Bit', symbol: 'b', toBase: 0.125 },
      { id: 'byte', label: 'Byte', symbol: 'B', toBase: 1 },
      { id: 'kb', label: 'Kilobyte (10³)', symbol: 'KB', toBase: 1000 },
      { id: 'mb', label: 'Megabyte (10⁶)', symbol: 'MB', toBase: 1e6 },
      { id: 'gb', label: 'Gigabyte (10⁹)', symbol: 'GB', toBase: 1e9 },
      { id: 'tb', label: 'Terabyte (10¹²)', symbol: 'TB', toBase: 1e12 },
      { id: 'kib', label: 'Kibibyte (2¹⁰)', symbol: 'KiB', toBase: 1024 },
      { id: 'mib', label: 'Mebibyte (2²⁰)', symbol: 'MiB', toBase: 1048576 },
      { id: 'gib', label: 'Gibibyte (2³⁰)', symbol: 'GiB', toBase: 1073741824 },
      { id: 'tib', label: 'Tebibyte (2⁴⁰)', symbol: 'TiB', toBase: 1099511627776 },
    ],
  },
  bandwidth: {
    name: 'Data Rate / Bandwidth',
    units: [
      { id: 'bps', label: 'Bits / second', symbol: 'bps', toBase: 1 },
      { id: 'kbps', label: 'Kilobits / sec', symbol: 'Kbps', toBase: 1000 },
      { id: 'mbps', label: 'Megabits / sec', symbol: 'Mbps', toBase: 1e6 },
      { id: 'gbps', label: 'Gigabits / sec', symbol: 'Gbps', toBase: 1e9 },
      { id: 'kbs', label: 'Kilobytes / sec', symbol: 'KB/s', toBase: 8000 },
      { id: 'mbs', label: 'Megabytes / sec', symbol: 'MB/s', toBase: 8e6 },
      { id: 'gbs', label: 'Gigabytes / sec', symbol: 'GB/s', toBase: 8e9 },
    ],
  },
  time: {
    name: 'Time',
    units: [
      { id: 'ns', label: 'Nanosecond', symbol: 'ns', toBase: 1e-9 },
      { id: 'us', label: 'Microsecond', symbol: 'µs', toBase: 1e-6 },
      { id: 'ms', label: 'Millisecond', symbol: 'ms', toBase: 0.001 },
      { id: 's', label: 'Second', symbol: 's', toBase: 1 },
      { id: 'min', label: 'Minute', symbol: 'min', toBase: 60 },
      { id: 'hr', label: 'Hour', symbol: 'hr', toBase: 3600 },
      { id: 'day', label: 'Day', symbol: 'd', toBase: 86400 },
      { id: 'wk', label: 'Week', symbol: 'wk', toBase: 604800 },
      { id: 'yr', label: 'Year (365d)', symbol: 'yr', toBase: 31536000 },
    ],
  },
  frequency: {
    name: 'Frequency',
    units: [
      { id: 'hz', label: 'Hertz', symbol: 'Hz', toBase: 1 },
      { id: 'khz', label: 'Kilohertz', symbol: 'kHz', toBase: 1000 },
      { id: 'mhz', label: 'Megahertz', symbol: 'MHz', toBase: 1e6 },
      { id: 'ghz', label: 'Gigahertz', symbol: 'GHz', toBase: 1e9 },
      { id: 'rpm', label: 'Revolutions / min', symbol: 'RPM', toBase: 1 / 60 },
    ],
  },
  energy: {
    name: 'Energy',
    units: [
      { id: 'j', label: 'Joule', symbol: 'J', toBase: 1 },
      { id: 'kj', label: 'Kilojoule', symbol: 'kJ', toBase: 1000 },
      { id: 'cal', label: 'Calorie (th)', symbol: 'cal', toBase: 4.184 },
      { id: 'kcal', label: 'Kilocalorie (Food)', symbol: 'kcal', toBase: 4184 },
      { id: 'wh', label: 'Watt-hour', symbol: 'Wh', toBase: 3600 },
      { id: 'kwh', label: 'Kilowatt-hour', symbol: 'kWh', toBase: 3.6e6 },
      { id: 'btu', label: 'BTU', symbol: 'BTU', toBase: 1055.056 },
    ],
  },
  power: {
    name: 'Power',
    units: [
      { id: 'w', label: 'Watt', symbol: 'W', toBase: 1 },
      { id: 'kw', label: 'Kilowatt', symbol: 'kW', toBase: 1000 },
      { id: 'mw', label: 'Megawatt', symbol: 'MW', toBase: 1e6 },
      { id: 'hp', label: 'Horsepower (mech)', symbol: 'hp', toBase: 745.699872 },
      { id: 'btuh', label: 'BTU / hour', symbol: 'BTU/h', toBase: 0.293071 },
    ],
  },
  pressure: {
    name: 'Pressure',
    units: [
      { id: 'pa', label: 'Pascal', symbol: 'Pa', toBase: 1 },
      { id: 'kpa', label: 'Kilopascal', symbol: 'kPa', toBase: 1000 },
      { id: 'bar', label: 'Bar', symbol: 'bar', toBase: 100000 },
      { id: 'psi', label: 'PSI', symbol: 'psi', toBase: 6894.757 },
      { id: 'atm', label: 'Atmosphere', symbol: 'atm', toBase: 101325 },
      { id: 'mmhg', label: 'mmHg / Torr', symbol: 'mmHg', toBase: 133.322 },
    ],
  },
  angle: {
    name: 'Angle',
    units: [
      { id: 'deg', label: 'Degree', symbol: '°', toBase: 1 },
      { id: 'rad', label: 'Radian', symbol: 'rad', toBase: 180 / Math.PI },
      { id: 'grad', label: 'Gradian', symbol: 'grad', toBase: 0.9 },
      { id: 'turn', label: 'Turn', symbol: 'turn', toBase: 360 },
      { id: 'arcmin', label: 'Arcminute', symbol: '′', toBase: 1 / 60 },
    ],
  },
  css: {
    name: 'Typography & CSS (16px Base)',
    units: [
      { id: 'px', label: 'Pixels', symbol: 'px', toBase: 1 },
      { id: 'rem', label: 'Root EM (16px)', symbol: 'rem', toBase: 16 },
      { id: 'em', label: 'EM (16px)', symbol: 'em', toBase: 16 },
      { id: 'pt', label: 'Points', symbol: 'pt', toBase: 96 / 72 },
      { id: 'pc', label: 'Picas', symbol: 'pc', toBase: 16 },
      { id: 'in', label: 'CSS Inches', symbol: 'in', toBase: 96 },
      { id: 'cm', label: 'CSS Centimeters', symbol: 'cm', toBase: 96 / 2.54 },
      { id: 'mm', label: 'CSS Millimeters', symbol: 'mm', toBase: 96 / 25.4 },
    ],
  },
};

export interface UnitToolSpec {
  id: string;
  title: string;
  summary: string;
  family: UnitFamilyId;
  from: string;
  to: string;
  defaultValue?: number;
  keywords?: string[];
}

export const UNIT_CATALOG: UnitToolSpec[] = [
  // Length (18)
  { id: 'mm-to-cm', title: 'mm to cm Converter', summary: 'Convert millimeters to centimeters instantly', family: 'length', from: 'mm', to: 'cm', defaultValue: 100 },
  { id: 'cm-to-mm', title: 'cm to mm Converter', summary: 'Convert centimeters to millimeters instantly', family: 'length', from: 'cm', to: 'mm', defaultValue: 12 },
  { id: 'cm-to-inches', title: 'cm to Inches Converter', summary: 'Convert centimeters to inches accurately', family: 'length', from: 'cm', to: 'in', defaultValue: 30 },
  { id: 'inches-to-cm', title: 'Inches to cm Converter', summary: 'Convert inches to centimeters accurately', family: 'length', from: 'in', to: 'cm', defaultValue: 12 },
  { id: 'mm-to-inches', title: 'mm to Inches Converter', summary: 'Convert millimeters to inches with precision', family: 'length', from: 'mm', to: 'in', defaultValue: 25.4 },
  { id: 'inches-to-mm', title: 'Inches to mm Converter', summary: 'Convert inches to millimeters for engineering', family: 'length', from: 'in', to: 'mm', defaultValue: 1 },
  { id: 'meters-to-feet', title: 'Meters to Feet Converter', summary: 'Convert meters to feet and view all length units', family: 'length', from: 'm', to: 'ft', defaultValue: 10 },
  { id: 'feet-to-meters', title: 'Feet to Meters Converter', summary: 'Convert feet to meters accurately', family: 'length', from: 'ft', to: 'm', defaultValue: 100 },
  { id: 'km-to-miles', title: 'km to Miles Converter', summary: 'Convert kilometers to statute miles', family: 'length', from: 'km', to: 'mi', defaultValue: 10 },
  { id: 'miles-to-km', title: 'Miles to km Converter', summary: 'Convert miles to kilometers', family: 'length', from: 'mi', to: 'km', defaultValue: 26.2 },
  { id: 'yards-to-meters', title: 'Yards to Meters Converter', summary: 'Convert yards to meters', family: 'length', from: 'yd', to: 'm', defaultValue: 100 },
  { id: 'meters-to-yards', title: 'Meters to Yards Converter', summary: 'Convert meters to yards', family: 'length', from: 'm', to: 'yd', defaultValue: 100 },
  { id: 'feet-to-inches', title: 'Feet to Inches Converter', summary: 'Convert feet directly to inches', family: 'length', from: 'ft', to: 'in', defaultValue: 6 },
  { id: 'inches-to-feet', title: 'Inches to Feet Converter', summary: 'Convert inches to decimal feet', family: 'length', from: 'in', to: 'ft', defaultValue: 72 },
  { id: 'nautical-miles-to-km', title: 'Nautical Miles to km', summary: 'Convert nautical miles to kilometers', family: 'length', from: 'nmi', to: 'km', defaultValue: 10 },
  { id: 'km-to-nautical-miles', title: 'km to Nautical Miles', summary: 'Convert kilometers to nautical miles', family: 'length', from: 'km', to: 'nmi', defaultValue: 100 },
  { id: 'micrometers-to-mm', title: 'Micrometers to mm', summary: 'Convert micrometers (µm) to millimeters', family: 'length', from: 'um', to: 'mm', defaultValue: 500 },
  { id: 'mil-to-mm', title: 'Mil (Thou) to mm', summary: 'Convert PCB mil / thou thickness to millimeters', family: 'length', from: 'mil', to: 'mm', defaultValue: 62 },

  // Mass & Weight (12)
  { id: 'kg-to-lbs', title: 'kg to Pounds (lbs)', summary: 'Convert kilograms to pounds', family: 'mass', from: 'kg', to: 'lb', defaultValue: 70 },
  { id: 'lbs-to-kg', title: 'Pounds (lbs) to kg', summary: 'Convert pounds to kilograms', family: 'mass', from: 'lb', to: 'kg', defaultValue: 150 },
  { id: 'grams-to-ounces', title: 'Grams to Ounces', summary: 'Convert grams to ounces', family: 'mass', from: 'g', to: 'oz', defaultValue: 250 },
  { id: 'ounces-to-grams', title: 'Ounces to Grams', summary: 'Convert ounces to grams', family: 'mass', from: 'oz', to: 'g', defaultValue: 8 },
  { id: 'mg-to-grams', title: 'Milligrams to Grams', summary: 'Convert mg to grams', family: 'mass', from: 'mg', to: 'g', defaultValue: 500 },
  { id: 'grams-to-kg', title: 'Grams to Kilograms', summary: 'Convert grams to kg', family: 'mass', from: 'g', to: 'kg', defaultValue: 1500 },
  { id: 'kg-to-grams', title: 'Kilograms to Grams', summary: 'Convert kg to grams', family: 'mass', from: 'kg', to: 'g', defaultValue: 2.5 },
  { id: 'tons-to-lbs', title: 'Metric Tons to Pounds', summary: 'Convert metric tonnes to pounds', family: 'mass', from: 't', to: 'lb', defaultValue: 1 },
  { id: 'stone-to-kg', title: 'Stone to kg Converter', summary: 'Convert British stones to kilograms', family: 'mass', from: 'st', to: 'kg', defaultValue: 11 },
  { id: 'kg-to-stone', title: 'kg to Stone Converter', summary: 'Convert kilograms to stones', family: 'mass', from: 'kg', to: 'st', defaultValue: 75 },
  { id: 'carats-to-grams', title: 'Carats to Grams', summary: 'Convert gemstone carats to grams', family: 'mass', from: 'ct', to: 'g', defaultValue: 5 },
  { id: 'mcg-to-mg', title: 'Micrograms to Milligrams', summary: 'Convert µg to mg accurately', family: 'mass', from: 'ug', to: 'mg', defaultValue: 1000 },

  // Temperature (6)
  { id: 'celsius-to-fahrenheit', title: 'Celsius to Fahrenheit', summary: 'Convert °C to °F with exact formula', family: 'temperature', from: 'c', to: 'f', defaultValue: 25 },
  { id: 'fahrenheit-to-celsius', title: 'Fahrenheit to Celsius', summary: 'Convert °F to °C with exact formula', family: 'temperature', from: 'f', to: 'c', defaultValue: 72 },
  { id: 'celsius-to-kelvin', title: 'Celsius to Kelvin', summary: 'Convert °C to Kelvin (K)', family: 'temperature', from: 'c', to: 'k', defaultValue: 20 },
  { id: 'kelvin-to-celsius', title: 'Kelvin to Celsius', summary: 'Convert Kelvin (K) to °C', family: 'temperature', from: 'k', to: 'c', defaultValue: 300 },
  { id: 'fahrenheit-to-kelvin', title: 'Fahrenheit to Kelvin', summary: 'Convert °F to Kelvin (K)', family: 'temperature', from: 'f', to: 'k', defaultValue: 98.6 },
  { id: 'celsius-to-rankine', title: 'Celsius to Rankine', summary: 'Convert °C to Rankine (°R)', family: 'temperature', from: 'c', to: 'r', defaultValue: 100 },

  // Area (10)
  { id: 'sqm-to-sqft', title: 'Square Meters to Sq Feet', summary: 'Convert m² to ft² for real estate & plans', family: 'area', from: 'm2', to: 'ft2', defaultValue: 100 },
  { id: 'sqft-to-sqm', title: 'Sq Feet to Square Meters', summary: 'Convert ft² to m² instantly', family: 'area', from: 'ft2', to: 'm2', defaultValue: 1200 },
  { id: 'acres-to-hectares', title: 'Acres to Hectares', summary: 'Convert acres to hectares', family: 'area', from: 'ac', to: 'ha', defaultValue: 10 },
  { id: 'hectares-to-acres', title: 'Hectares to Acres', summary: 'Convert hectares to acres', family: 'area', from: 'ha', to: 'ac', defaultValue: 5 },
  { id: 'sqkm-to-sqmiles', title: 'Sq km to Sq Miles', summary: 'Convert km² to mi²', family: 'area', from: 'km2', to: 'mi2', defaultValue: 50 },
  { id: 'sqmiles-to-sqkm', title: 'Sq Miles to Sq km', summary: 'Convert mi² to km²', family: 'area', from: 'mi2', to: 'km2', defaultValue: 10 },
  { id: 'acres-to-sqft', title: 'Acres to Sq Feet', summary: 'Convert acres to square feet', family: 'area', from: 'ac', to: 'ft2', defaultValue: 1 },
  { id: 'sqyd-to-sqm', title: 'Sq Yards to Sq Meters', summary: 'Convert yd² to m²', family: 'area', from: 'yd2', to: 'm2', defaultValue: 50 },
  { id: 'sqcm-to-sqin', title: 'Sq cm to Sq Inches', summary: 'Convert cm² to in²', family: 'area', from: 'cm2', to: 'in2', defaultValue: 100 },
  { id: 'hectares-to-sqm', title: 'Hectares to Sq Meters', summary: 'Convert hectares to m²', family: 'area', from: 'ha', to: 'm2', defaultValue: 2 },

  // Volume (12)
  { id: 'liters-to-gallons', title: 'Liters to Gallons (US)', summary: 'Convert liters to US gallons', family: 'volume', from: 'l', to: 'gal', defaultValue: 20 },
  { id: 'gallons-to-liters', title: 'Gallons (US) to Liters', summary: 'Convert US gallons to liters', family: 'volume', from: 'gal', to: 'l', defaultValue: 5 },
  { id: 'ml-to-floz', title: 'mL to Fluid Ounces', summary: 'Convert milliliters to US fl oz', family: 'volume', from: 'ml', to: 'floz', defaultValue: 355 },
  { id: 'floz-to-ml', title: 'Fluid Ounces to mL', summary: 'Convert US fl oz to milliliters', family: 'volume', from: 'floz', to: 'ml', defaultValue: 16 },
  { id: 'cups-to-ml', title: 'Cups to Milliliters', summary: 'Convert US cups to mL for cooking', family: 'volume', from: 'cup', to: 'ml', defaultValue: 2 },
  { id: 'ml-to-cups', title: 'Milliliters to Cups', summary: 'Convert mL to US cups', family: 'volume', from: 'ml', to: 'cup', defaultValue: 500 },
  { id: 'tbsp-to-tsp', title: 'Tablespoons to Teaspoons', summary: 'Convert tbsp to tsp', family: 'volume', from: 'tbsp', to: 'tsp', defaultValue: 3 },
  { id: 'tbsp-to-ml', title: 'Tablespoons to mL', summary: 'Convert tbsp to milliliters', family: 'volume', from: 'tbsp', to: 'ml', defaultValue: 4 },
  { id: 'pints-to-liters', title: 'Pints to Liters', summary: 'Convert US pints to liters', family: 'volume', from: 'pt', to: 'l', defaultValue: 4 },
  { id: 'quarts-to-liters', title: 'Quarts to Liters', summary: 'Convert US quarts to liters', family: 'volume', from: 'qt', to: 'l', defaultValue: 2 },
  { id: 'm3-to-liters', title: 'Cubic Meters to Liters', summary: 'Convert m³ to liters', family: 'volume', from: 'm3', to: 'l', defaultValue: 1.5 },
  { id: 'liters-to-ml', title: 'Liters to Milliliters', summary: 'Convert liters to mL', family: 'volume', from: 'l', to: 'ml', defaultValue: 2.5 },

  // Speed (6)
  { id: 'kmh-to-mph', title: 'km/h to mph Converter', summary: 'Convert kilometers per hour to miles per hour', family: 'speed', from: 'kmh', to: 'mph', defaultValue: 100 },
  { id: 'mph-to-kmh', title: 'mph to km/h Converter', summary: 'Convert miles per hour to km/h', family: 'speed', from: 'mph', to: 'kmh', defaultValue: 65 },
  { id: 'ms-to-kmh', title: 'm/s to km/h Converter', summary: 'Convert meters per second to km/h', family: 'speed', from: 'ms', to: 'kmh', defaultValue: 10 },
  { id: 'knots-to-kmh', title: 'Knots to km/h Converter', summary: 'Convert marine/aviation knots to km/h', family: 'speed', from: 'knot', to: 'kmh', defaultValue: 30 },
  { id: 'knots-to-mph', title: 'Knots to mph Converter', summary: 'Convert knots to miles per hour', family: 'speed', from: 'knot', to: 'mph', defaultValue: 25 },
  { id: 'mach-to-kmh', title: 'Mach to km/h Converter', summary: 'Convert Mach number to km/h', family: 'speed', from: 'mach', to: 'kmh', defaultValue: 1 },

  // Storage & Bandwidth (10)
  { id: 'mb-to-gb', title: 'MB to GB Converter', summary: 'Convert Megabytes to Gigabytes', family: 'storage', from: 'mb', to: 'gb', defaultValue: 2048 },
  { id: 'gb-to-mb', title: 'GB to MB Converter', summary: 'Convert Gigabytes to Megabytes', family: 'storage', from: 'gb', to: 'mb', defaultValue: 4 },
  { id: 'gb-to-tb', title: 'GB to TB Converter', summary: 'Convert Gigabytes to Terabytes', family: 'storage', from: 'gb', to: 'tb', defaultValue: 2000 },
  { id: 'bytes-to-mb', title: 'Bytes to MB / MiB', summary: 'Convert raw byte counts to MB and MiB', family: 'storage', from: 'byte', to: 'mb', defaultValue: 10485760 },
  { id: 'gib-to-gb', title: 'GiB to GB Converter', summary: 'Convert binary Gibibytes (2³⁰) to decimal GB', family: 'storage', from: 'gib', to: 'gb', defaultValue: 16 },
  { id: 'bits-to-bytes', title: 'Bits to Bytes Converter', summary: 'Convert bits to bytes, KB, and MB', family: 'storage', from: 'bit', to: 'byte', defaultValue: 256 },
  { id: 'mbps-to-mbs', title: 'Mbps to MB/s Converter', summary: 'Convert internet speed Mbps to Megabytes/sec', family: 'bandwidth', from: 'mbps', to: 'mbs', defaultValue: 100 },
  { id: 'mbs-to-mbps', title: 'MB/s to Mbps Converter', summary: 'Convert download rate MB/s to Mbps', family: 'bandwidth', from: 'mbs', to: 'mbps', defaultValue: 12.5 },
  { id: 'gbps-to-mbps', title: 'Gbps to Mbps Converter', summary: 'Convert Gigabits/sec to Megabits/sec', family: 'bandwidth', from: 'gbps', to: 'mbps', defaultValue: 1 },
  { id: 'gbps-to-mbs', title: 'Gbps to MB/s Converter', summary: 'Convert Gigabits/sec to Megabytes/sec', family: 'bandwidth', from: 'gbps', to: 'mbs', defaultValue: 2.5 },

  // Time & Frequency (6)
  { id: 'seconds-to-minutes', title: 'Seconds to Minutes', summary: 'Convert seconds to minutes and hours', family: 'time', from: 's', to: 'min', defaultValue: 300 },
  { id: 'minutes-to-hours', title: 'Minutes to Hours', summary: 'Convert minutes to decimal hours', family: 'time', from: 'min', to: 'hr', defaultValue: 150 },
  { id: 'hours-to-days', title: 'Hours to Days', summary: 'Convert hours to days and weeks', family: 'time', from: 'hr', to: 'day', defaultValue: 72 },
  { id: 'ms-to-seconds', title: 'Milliseconds to Seconds', summary: 'Convert ms latency to seconds', family: 'time', from: 'ms', to: 's', defaultValue: 1250 },
  { id: 'hz-to-rpm', title: 'Hertz (Hz) to RPM', summary: 'Convert frequency Hz to revolutions per minute', family: 'frequency', from: 'hz', to: 'rpm', defaultValue: 60 },
  { id: 'ghz-to-mhz', title: 'GHz to MHz Converter', summary: 'Convert CPU/RF Gigahertz to Megahertz', family: 'frequency', from: 'ghz', to: 'mhz', defaultValue: 3.6 },

  // Energy, Power, Pressure, Angle & CSS (10)
  { id: 'kcal-to-kj', title: 'Calories (kcal) to kJ', summary: 'Convert food kilocalories to kilojoules', family: 'energy', from: 'kcal', to: 'kj', defaultValue: 500 },
  { id: 'kwh-to-joules', title: 'kWh to Joules / MJ', summary: 'Convert kilowatt-hours to Joules and BTU', family: 'energy', from: 'kwh', to: 'kj', defaultValue: 10 },
  { id: 'watts-to-hp', title: 'Watts to Horsepower', summary: 'Convert Watts / kW to mechanical horsepower', family: 'power', from: 'kw', to: 'hp', defaultValue: 100 },
  { id: 'hp-to-kw', title: 'Horsepower to Kilowatts', summary: 'Convert mechanical hp to kW', family: 'power', from: 'hp', to: 'kw', defaultValue: 200 },
  { id: 'psi-to-bar', title: 'PSI to Bar / kPa', summary: 'Convert tire/industrial PSI to Bar and kPa', family: 'pressure', from: 'psi', to: 'bar', defaultValue: 35 },
  { id: 'bar-to-psi', title: 'Bar to PSI Converter', summary: 'Convert Bar to PSI and Atmospheres', family: 'pressure', from: 'bar', to: 'psi', defaultValue: 2.4 },
  { id: 'atm-to-kpa', title: 'Atmospheres to kPa', summary: 'Convert atm to kilopascals and mmHg', family: 'pressure', from: 'atm', to: 'kpa', defaultValue: 1 },
  { id: 'degrees-to-radians', title: 'Degrees to Radians', summary: 'Convert degrees (°) to radians and gradians', family: 'angle', from: 'deg', to: 'rad', defaultValue: 180 },
  { id: 'px-to-rem', title: 'CSS px to rem Converter', summary: 'Convert pixels to rem (16px root base)', family: 'css', from: 'px', to: 'rem', defaultValue: 24 },
  { id: 'rem-to-px', title: 'CSS rem to px Converter', summary: 'Convert rem units back to pixels', family: 'css', from: 'rem', to: 'px', defaultValue: 1.5 },
];
