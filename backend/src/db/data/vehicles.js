/**
 * Crown Drive seed catalogue — 100 genuine production vehicle models.
 *
 * Prices are *reference estimates* compiled from public manufacturer/MSRP
 * information for illustration and seeding. They are NOT live market quotes.
 * Actual Crown Drive prices are stored separately (sale_price / rental_* columns)
 * and can be changed by authorised administrators in the dashboard.
 *
 * Row format:
 * [make, model, year, category, fuel, transmission, seats, doors, engine, hp, msrpUsd, dailyRentUsd]
 */
export const VEHICLE_ROWS = [
  // ── Sedans ──────────────────────────────────────────────────────────────
  ['Toyota', 'Camry', 2024, 'Sedan', 'Gasoline', 'Automatic', 5, 4, '2.5L I4', 203, 28500, 65],
  ['Honda', 'Accord', 2024, 'Sedan', 'Gasoline', 'Automatic', 5, 4, '1.5L Turbo I4', 192, 27900, 65],
  ['Hyundai', 'Sonata', 2024, 'Sedan', 'Gasoline', 'Automatic', 5, 4, '2.5L I4', 191, 26500, 60],
  ['Nissan', 'Altima', 2024, 'Sedan', 'Gasoline', 'Automatic', 5, 4, '2.5L I4', 188, 25500, 58],
  ['Kia', 'K5', 2024, 'Sedan', 'Gasoline', 'Automatic', 5, 4, '1.6L Turbo I4', 180, 26400, 58],
  ['Mazda', 'Mazda6', 2023, 'Sedan', 'Gasoline', 'Automatic', 5, 4, '2.5L I4', 187, 24000, 55],
  ['Volkswagen', 'Jetta', 2024, 'Sedan', 'Gasoline', 'Automatic', 5, 4, '1.5L Turbo I4', 158, 21500, 52],
  ['Chevrolet', 'Malibu', 2024, 'Sedan', 'Gasoline', 'Automatic', 5, 4, '1.5L Turbo I4', 160, 25500, 55],
  ['Subaru', 'Legacy', 2024, 'Sedan', 'Gasoline', 'CVT', 5, 4, '2.5L Flat-4', 182, 24700, 56],
  ['Chrysler', '300', 2023, 'Sedan', 'Gasoline', 'Automatic', 5, 4, '3.6L V6', 292, 37000, 70],

  // ── SUVs ────────────────────────────────────────────────────────────────
  ['Toyota', 'RAV4', 2024, 'SUV', 'Gasoline', 'Automatic', 5, 5, '2.5L I4', 203, 29500, 70],
  ['Honda', 'CR-V', 2024, 'SUV', 'Gasoline', 'CVT', 5, 5, '1.5L Turbo I4', 190, 30000, 72],
  ['Mazda', 'CX-5', 2024, 'SUV', 'Gasoline', 'Automatic', 5, 5, '2.5L I4', 187, 28500, 68],
  ['Hyundai', 'Tucson', 2024, 'SUV', 'Gasoline', 'Automatic', 5, 5, '2.5L I4', 187, 28000, 66],
  ['Kia', 'Sportage', 2024, 'SUV', 'Gasoline', 'Automatic', 5, 5, '2.5L I4', 187, 27500, 66],
  ['Nissan', 'Rogue', 2024, 'SUV', 'Gasoline', 'CVT', 5, 5, '1.5L Turbo I3', 201, 28800, 68],
  ['Subaru', 'Forester', 2024, 'SUV', 'Gasoline', 'CVT', 5, 5, '2.5L Flat-4', 182, 28500, 67],
  ['Ford', 'Escape', 2024, 'SUV', 'Gasoline', 'Automatic', 5, 5, '1.5L Turbo I3', 180, 29000, 66],
  ['Chevrolet', 'Equinox', 2024, 'SUV', 'Gasoline', 'Automatic', 5, 5, '1.5L Turbo I4', 175, 27500, 65],
  ['Jeep', 'Cherokee', 2023, 'SUV', 'Gasoline', 'Automatic', 5, 5, '2.4L I4', 180, 38000, 75],

  // ── Luxury ──────────────────────────────────────────────────────────────
  ['Mercedes-Benz', 'E-Class', 2024, 'Luxury', 'Gasoline', 'Automatic', 5, 4, '2.0L Turbo I4', 255, 63000, 145],
  ['BMW', '5 Series', 2024, 'Luxury', 'Gasoline', 'Automatic', 5, 4, '2.0L Turbo I4', 255, 58000, 140],
  ['Audi', 'A6', 2024, 'Luxury', 'Gasoline', 'Automatic', 5, 4, '2.0L Turbo I4', 261, 59000, 140],
  ['Lexus', 'ES', 2024, 'Luxury', 'Gasoline', 'CVT', 5, 4, '2.5L I4', 203, 43000, 110],
  ['Cadillac', 'CT5', 2024, 'Luxury', 'Gasoline', 'Automatic', 5, 4, '2.0L Turbo I4', 237, 39000, 105],
  ['Genesis', 'G80', 2024, 'Luxury', 'Gasoline', 'Automatic', 5, 4, '2.5L Turbo I4', 300, 54000, 130],
  ['Volvo', 'S90', 2024, 'Luxury', 'Gasoline', 'Automatic', 5, 4, '2.0L Turbo I4', 295, 57000, 135],
  ['Mercedes-Benz', 'GLE', 2024, 'Luxury', 'Gasoline', 'Automatic', 5, 5, '2.0L Turbo I4', 255, 65000, 155],
  ['BMW', 'X5', 2024, 'Luxury', 'Gasoline', 'Automatic', 5, 5, '3.0L Turbo I6', 375, 68000, 165],
  ['Audi', 'Q7', 2024, 'Luxury', 'Gasoline', 'Automatic', 7, 5, '3.0L Turbo V6', 335, 60000, 160],

  // ── Sports ──────────────────────────────────────────────────────────────
  ['Porsche', '911 Carrera', 2024, 'Sports', 'Gasoline', 'PDK', 4, 2, '3.0L Twin-Turbo Flat-6', 379, 120000, 320],
  ['Chevrolet', 'Corvette Stingray', 2024, 'Sports', 'Gasoline', 'Automatic', 2, 2, '6.2L V8', 490, 68000, 250],
  ['Ford', 'Mustang GT', 2024, 'Sports', 'Gasoline', 'Manual', 4, 2, '5.0L V8', 486, 44000, 175],
  ['Dodge', 'Challenger R/T', 2023, 'Sports', 'Gasoline', 'Automatic', 5, 2, '5.7L V8', 375, 41000, 165],
  ['Nissan', 'Z', 2024, 'Sports', 'Gasoline', 'Manual', 2, 2, '3.0L Twin-Turbo V6', 400, 43000, 170],
  ['Toyota', 'GR Supra', 2024, 'Sports', 'Gasoline', 'Automatic', 2, 2, '3.0L Turbo I6', 382, 57000, 195],
  ['BMW', 'M4 Competition', 2024, 'Sports', 'Gasoline', 'Automatic', 4, 2, '3.0L Twin-Turbo I6', 503, 80000, 240],
  ['Audi', 'RS5', 2024, 'Sports', 'Gasoline', 'Automatic', 4, 2, '2.9L Twin-Turbo V6', 444, 79000, 235],
  ['Mercedes-AMG', 'C63 S E Performance', 2024, 'Sports', 'Hybrid', 'Automatic', 5, 4, '2.0L Turbo I4 PHEV', 671, 85000, 260],
  ['Porsche', '718 Cayman', 2024, 'Sports', 'Gasoline', 'PDK', 2, 2, '2.0L Turbo Flat-4', 300, 72000, 220],

  // ── Pickup trucks ───────────────────────────────────────────────────────
  ['Ford', 'F-150', 2024, 'Pickup', 'Gasoline', 'Automatic', 5, 4, '3.5L EcoBoost V6', 400, 42000, 95],
  ['Chevrolet', 'Silverado 1500', 2024, 'Pickup', 'Gasoline', 'Automatic', 5, 4, '5.3L V8', 355, 43000, 95],
  ['RAM', '1500', 2024, 'Pickup', 'Gasoline', 'Automatic', 5, 4, '5.7L HEMI V8', 395, 45000, 98],
  ['Toyota', 'Tacoma', 2024, 'Pickup', 'Gasoline', 'Automatic', 5, 4, '2.4L Turbo I4', 278, 32000, 80],
  ['GMC', 'Sierra 1500', 2024, 'Pickup', 'Gasoline', 'Automatic', 5, 4, '5.3L V8', 355, 44000, 96],
  ['Nissan', 'Frontier', 2024, 'Pickup', 'Gasoline', 'Automatic', 5, 4, '3.8L V6', 310, 31000, 78],
  ['Honda', 'Ridgeline', 2024, 'Pickup', 'Gasoline', 'Automatic', 5, 4, '3.5L V6', 280, 40000, 85],
  ['Jeep', 'Gladiator', 2024, 'Pickup', 'Gasoline', 'Automatic', 5, 4, '3.6L V6', 285, 40000, 88],
  ['Toyota', 'Tundra', 2024, 'Pickup', 'Gasoline', 'Automatic', 5, 4, '3.4L Twin-Turbo V6', 389, 41000, 96],
  ['Ford', 'Ranger', 2024, 'Pickup', 'Gasoline', 'Automatic', 5, 4, '2.3L Turbo I4', 270, 34000, 80],

  // ── Electric ────────────────────────────────────────────────────────────
  ['Tesla', 'Model 3', 2024, 'Electric', 'Electric', 'Automatic', 5, 4, 'Dual Motor AWD', 271, 39000, 90],
  ['Tesla', 'Model Y', 2024, 'Electric', 'Electric', 'Automatic', 5, 5, 'Dual Motor AWD', 384, 45000, 100],
  ['Tesla', 'Model S', 2024, 'Electric', 'Electric', 'Automatic', 5, 4, 'Dual Motor AWD', 670, 80000, 190],
  ['Tesla', 'Model X', 2024, 'Electric', 'Electric', 'Automatic', 6, 5, 'Dual Motor AWD', 670, 82000, 200],
  ['Ford', 'Mustang Mach-E', 2024, 'Electric', 'Electric', 'Automatic', 5, 5, 'Extended Range AWD', 346, 45000, 95],
  ['Hyundai', 'Ioniq 5', 2024, 'Electric', 'Electric', 'Automatic', 5, 5, 'Dual Motor AWD', 320, 45000, 95],
  ['Kia', 'EV6', 2024, 'Electric', 'Electric', 'Automatic', 5, 5, 'Dual Motor AWD', 320, 44000, 92],
  ['BMW', 'i4 eDrive40', 2024, 'Electric', 'Electric', 'Automatic', 5, 4, 'Single Motor RWD', 335, 57000, 120],
  ['Audi', 'Q4 e-tron', 2024, 'Electric', 'Electric', 'Automatic', 5, 5, 'Dual Motor quattro', 295, 50000, 110],
  ['Mercedes-Benz', 'EQE', 2024, 'Electric', 'Electric', 'Automatic', 5, 4, 'Dual Motor 4MATIC', 288, 75000, 165],

  // ── Hybrid ──────────────────────────────────────────────────────────────
  ['Toyota', 'Prius', 2024, 'Hybrid', 'Hybrid', 'Automatic', 5, 4, '2.0L Hybrid I4', 196, 28000, 58],
  ['Toyota', 'Corolla Hybrid', 2024, 'Hybrid', 'Hybrid', 'CVT', 5, 4, '1.8L Hybrid I4', 138, 24000, 50],
  ['Honda', 'Insight', 2022, 'Hybrid', 'Hybrid', 'Automatic', 5, 4, '1.5L Hybrid I4', 151, 26000, 52],
  ['Hyundai', 'Elantra Hybrid', 2024, 'Hybrid', 'Hybrid', 'Automatic', 5, 4, '1.6L Hybrid I4', 139, 25000, 52],
  ['Kia', 'Niro Hybrid', 2024, 'Hybrid', 'Hybrid', 'Automatic', 5, 5, '1.6L Hybrid I4', 139, 28000, 55],
  ['Toyota', 'RAV4 Hybrid', 2024, 'Hybrid', 'Hybrid', 'CVT', 5, 5, '2.5L Hybrid I4', 219, 32000, 75],
  ['Honda', 'CR-V Hybrid', 2024, 'Hybrid', 'Hybrid', 'CVT', 5, 5, '2.0L Hybrid I4', 204, 34000, 78],
  ['Ford', 'Escape Hybrid', 2024, 'Hybrid', 'Hybrid', 'CVT', 5, 5, '2.5L Hybrid I4', 192, 32000, 72],
  ['Lexus', 'RX 450h+', 2024, 'Hybrid', 'Hybrid', 'CVT', 5, 5, '3.5L Hybrid V6', 308, 58000, 130],
  ['Toyota', 'Highlander Hybrid', 2024, 'Hybrid', 'Hybrid', 'CVT', 7, 5, '2.5L Hybrid I4', 243, 42000, 100],

  // ── Vans ────────────────────────────────────────────────────────────────
  ['Mercedes-Benz', 'Sprinter', 2024, 'Van', 'Diesel', 'Automatic', 12, 3, '2.0L Turbo Diesel I4', 170, 48000, 140],
  ['Ford', 'Transit', 2024, 'Van', 'Gasoline', 'Automatic', 12, 3, '3.5L V6', 275, 45000, 130],
  ['RAM', 'ProMaster', 2024, 'Van', 'Gasoline', 'Automatic', 12, 3, '3.6L V6', 276, 44000, 128],
  ['Chevrolet', 'Express', 2024, 'Van', 'Gasoline', 'Automatic', 12, 3, '4.3L V6', 276, 40000, 115],
  ['Nissan', 'NV3500', 2024, 'Van', 'Gasoline', 'Automatic', 12, 3, '5.6L V8', 375, 42000, 120],
  ['Volkswagen', 'Transporter', 2024, 'Van', 'Diesel', 'Automatic', 9, 3, '2.0L TDI I4', 148, 45000, 125],
  ['Toyota', 'Hiace', 2024, 'Van', 'Diesel', 'Automatic', 12, 4, '2.8L Turbo Diesel I4', 174, 44000, 120],
  ['Mercedes-Benz', 'Vito', 2024, 'Van', 'Diesel', 'Automatic', 8, 4, '2.0L Turbo Diesel I4', 163, 46000, 128],
  ['Ford', 'E-Transit', 2024, 'Van', 'Electric', 'Automatic', 3, 3, 'Electric Motor', 266, 51000, 135],
  ['GMC', 'Savana', 2024, 'Van', 'Gasoline', 'Automatic', 12, 3, '4.3L V6', 276, 41000, 118],

  // ── Minivans ────────────────────────────────────────────────────────────
  ['Honda', 'Odyssey', 2024, 'Minivan', 'Gasoline', 'Automatic', 8, 5, '3.5L V6', 280, 39000, 85],
  ['Toyota', 'Sienna', 2024, 'Minivan', 'Hybrid', 'CVT', 8, 5, '2.5L Hybrid I4', 245, 38000, 85],
  ['Kia', 'Carnival', 2024, 'Minivan', 'Gasoline', 'Automatic', 8, 5, '3.5L V6', 290, 37000, 82],
  ['Chrysler', 'Pacifica', 2024, 'Minivan', 'Gasoline', 'Automatic', 8, 5, '3.6L V6', 287, 39000, 85],
  ['Chrysler', 'Pacifica Hybrid', 2024, 'Minivan', 'Hybrid', 'Automatic', 7, 5, '3.6L PHEV V6', 260, 51000, 95],
  ['Dodge', 'Grand Caravan', 2020, 'Minivan', 'Gasoline', 'Automatic', 7, 5, '3.6L V6', 283, 30000, 72],
  ['Ford', 'Transit Connect', 2023, 'Minivan', 'Gasoline', 'Automatic', 7, 5, '2.0L I4', 162, 35000, 75],
  ['Mercedes-Benz', 'Metris', 2023, 'Minivan', 'Gasoline', 'Automatic', 8, 5, '2.0L Turbo I4', 208, 38000, 82],
  ['Mercedes-Benz', 'EQV', 2024, 'Minivan', 'Electric', 'Automatic', 8, 5, 'Electric Motor', 204, 75000, 145],
  ['Volkswagen', 'Multivan', 2024, 'Minivan', 'Hybrid', 'Automatic', 7, 5, '1.4L PHEV I4', 218, 55000, 120],

  // ── Commercial ──────────────────────────────────────────────────────────
  ['Ford', 'F-250 Super Duty', 2024, 'Commercial', 'Gasoline', 'Automatic', 5, 4, '6.8L V8', 405, 46000, 110],
  ['Chevrolet', 'Silverado 2500HD', 2024, 'Commercial', 'Gasoline', 'Automatic', 5, 4, '6.6L V8', 401, 48000, 115],
  ['RAM', '2500', 2024, 'Commercial', 'Diesel', 'Automatic', 5, 4, '6.7L Cummins I6', 370, 52000, 120],
  ['Isuzu', 'NPR-HD', 2024, 'Commercial', 'Diesel', 'Automatic', 3, 2, '5.2L Turbo Diesel I4', 215, 58000, 145],
  ['Ford', 'Transit Cutaway', 2024, 'Commercial', 'Gasoline', 'Automatic', 2, 2, '3.5L V6', 275, 42000, 110],
  ['Mercedes-Benz', 'Sprinter Cab Chassis', 2024, 'Commercial', 'Diesel', 'Automatic', 3, 2, '2.0L Turbo Diesel I4', 170, 47000, 125],
  ['RAM', '3500', 2024, 'Commercial', 'Diesel', 'Automatic', 5, 4, '6.7L Cummins I6', 400, 56000, 130],
  ['Chevrolet', 'Express Cutaway', 2024, 'Commercial', 'Gasoline', 'Automatic', 2, 2, '4.3L V6', 276, 40000, 105],
  ['GMC', 'Savana Cutaway', 2024, 'Commercial', 'Gasoline', 'Automatic', 2, 2, '4.3L V6', 276, 40500, 105],
  ['Freightliner', 'Sprinter 2500', 2024, 'Commercial', 'Diesel', 'Automatic', 3, 3, '2.0L Turbo Diesel I4', 170, 52000, 135],
];

/** Public Unsplash photos (Unsplash License). The UI falls back to local art if any URL fails. */
export const IMAGE_POOL = [
  'photo-1503376780353-7e6692767b70',
  'photo-1555215695-3004980ad54e',
  'photo-1494976388531-d1058494cdd8',
  'photo-1544636331-e26879cd4d9b',
  'photo-1552519507-da3b142c6e3d',
  'photo-1583121274602-3e2820c69888',
  'photo-1502877338535-766e1452684a',
  'photo-1533473359331-0135ef1b58bf',
  'photo-1511919884226-fd3cad34687c',
  'photo-1549317661-bd32c8ce0db2',
  'photo-1553440569-bcc63803a83d',
  'photo-1568605117036-5fe5e7bab0b7',
  'photo-1571607388263-1044f9ea01dd',
  'photo-1605559424843-9e4c228bf1c2',
  'photo-1617531653332-bd46c24f2068',
  'photo-1618843479313-40f8afb4b4d8',
  'photo-1606664515524-ed2f786a0bd6',
  'photo-1580273916550-e323be2ae537',
  'photo-1550355291-bbee04a92027',
  'photo-1580274455191-1c62238fa333',
  'photo-1621007947382-bb3c3994e3fb',
  'photo-1616422285623-13ff0162193c',
  'photo-1493238792000-8113da705763',
  'photo-1507136566006-cfc505b114fc',
];

export function imageUrl(id, width = 1200) {
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`;
}

export function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/\+/g, ' plus ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
