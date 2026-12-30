/**
 * Crown Drive seed script — idempotent.
 * Creates roles/permissions, branches, the vehicle catalogue, shop products,
 * coupons, company settings and (when DEMO_MODE=true) clearly-labelled demo
 * accounts plus sample transactions so the dashboards have real data.
 *
 * No Super Admin is seeded: the first Super Admin is created through the
 * secure /setup wizard (or `npm run seed:admin` with env credentials).
 */
import { pool, withTransaction, query } from './pool.js';
import { ROLE_DEFINITIONS, PERMISSIONS, ROLE_PERMISSIONS } from '../config/constants.js';
import { hashPassword } from '../utils/crypto.js';
import { config } from '../config/env.js';
import { VEHICLE_ROWS, IMAGE_POOL, imageUrl, slugify } from './data/vehicles.js';
import { ensurePrivateFile } from '../services/firstSignin.js';

const BRANCHES = [
  {
    slug: 'beverly-hills', name: 'Crown Drive Beverly Hills', address: '9200 Wilshire Blvd', city: 'Beverly Hills',
    state: 'CA', zip: '90212', phone: '+1 (310) 555-0140', email: 'beverlyhills@crowndrive.example',
    lat: 34.0669, lng: -118.4001, manager_name: 'Daniel Reyes',
    hours: [
      { day: 'Mon–Fri', open: '08:00', close: '20:00' },
      { day: 'Saturday', open: '09:00', close: '18:00' },
      { day: 'Sunday', open: '10:00', close: '16:00' },
    ],
    rental_policies: { minAge: 21, deposit: 500, mileagePerDay: 200, lateFeePerHour: 35, fuelPolicy: 'Full-to-full' },
    delivery_options: { enabled: true, radiusMiles: 35, fee: 79 },
  },
  {
    slug: 'miami', name: 'Crown Drive Miami', address: '1450 Brickell Ave', city: 'Miami',
    state: 'FL', zip: '33131', phone: '+1 (305) 555-0182', email: 'miami@crowndrive.example',
    lat: 25.7617, lng: -80.1918, manager_name: 'Sofia Alvarez',
    hours: [
      { day: 'Mon–Fri', open: '08:00', close: '20:00' },
      { day: 'Saturday', open: '09:00', close: '19:00' },
      { day: 'Sunday', open: '10:00', close: '16:00' },
    ],
    rental_policies: { minAge: 21, deposit: 500, mileagePerDay: 200, lateFeePerHour: 35, fuelPolicy: 'Full-to-full' },
    delivery_options: { enabled: true, radiusMiles: 40, fee: 69 },
  },
  {
    slug: 'manhattan', name: 'Crown Drive Manhattan', address: '350 5th Ave', city: 'New York',
    state: 'NY', zip: '10118', phone: '+1 (212) 555-0117', email: 'manhattan@crowndrive.example',
    lat: 40.7484, lng: -73.9857, manager_name: 'Marcus Bennett',
    hours: [
      { day: 'Mon–Fri', open: '07:00', close: '21:00' },
      { day: 'Saturday', open: '08:00', close: '20:00' },
      { day: 'Sunday', open: '09:00', close: '17:00' },
    ],
    rental_policies: { minAge: 23, deposit: 750, mileagePerDay: 150, lateFeePerHour: 45, fuelPolicy: 'Full-to-full' },
    delivery_options: { enabled: true, radiusMiles: 25, fee: 99 },
  },
  {
    slug: 'chicago', name: 'Crown Drive Chicago', address: '401 N Michigan Ave', city: 'Chicago',
    state: 'IL', zip: '60611', phone: '+1 (312) 555-0164', email: 'chicago@crowndrive.example',
    lat: 41.8896, lng: -87.6244, manager_name: 'Elena Petrova',
    hours: [
      { day: 'Mon–Fri', open: '08:00', close: '19:00' },
      { day: 'Saturday', open: '09:00', close: '18:00' },
      { day: 'Sunday', open: 'Closed', close: 'Closed' },
    ],
    rental_policies: { minAge: 21, deposit: 500, mileagePerDay: 200, lateFeePerHour: 30, fuelPolicy: 'Full-to-full' },
    delivery_options: { enabled: true, radiusMiles: 30, fee: 75 },
  },
  {
    slug: 'dallas', name: 'Crown Drive Dallas', address: '1717 Main St', city: 'Dallas',
    state: 'TX', zip: '75201', phone: '+1 (214) 555-0139', email: 'dallas@crowndrive.example',
    lat: 32.7809, lng: -96.8021, manager_name: 'James Carter',
    hours: [
      { day: 'Mon–Fri', open: '08:00', close: '20:00' },
      { day: 'Saturday', open: '09:00', close: '19:00' },
      { day: 'Sunday', open: '10:00', close: '16:00' },
    ],
    rental_policies: { minAge: 21, deposit: 450, mileagePerDay: 250, lateFeePerHour: 30, fuelPolicy: 'Full-to-full' },
    delivery_options: { enabled: true, radiusMiles: 45, fee: 65 },
  },
  {
    slug: 'las-vegas', name: 'Crown Drive Las Vegas', address: '3600 S Las Vegas Blvd', city: 'Las Vegas',
    state: 'NV', zip: '89109', phone: '+1 (702) 555-0125', email: 'lasvegas@crowndrive.example',
    lat: 36.1128, lng: -115.1733, manager_name: 'Olivia Chen',
    hours: [
      { day: 'Mon–Sun', open: '07:00', close: '23:00' },
    ],
    rental_policies: { minAge: 21, deposit: 600, mileagePerDay: 200, lateFeePerHour: 40, fuelPolicy: 'Full-to-full' },
    delivery_options: { enabled: true, radiusMiles: 30, fee: 85 },
  },
];

const PRODUCT_CATEGORIES = [
  ['car-care', 'Car Care', 'Premium detailing and protection for every finish.'],
  ['interior', 'Interior', 'Comfort, style and protection for your cabin.'],
  ['exterior', 'Exterior', 'Upgrade the look and presence of your vehicle.'],
  ['electronics', 'Electronics', 'Smart accessories, cameras and charging.'],
  ['performance', 'Performance', 'Engine, braking and suspension upgrades.'],
  ['accessories', 'Accessories', 'Practical essentials for daily driving.'],
];

const PRODUCTS = [
  ['car-care', 'Ceramic Coating Kit', 89.99, 119.99, 42, 'Professional-grade 9H ceramic coating with applicator pads and surface prep.'],
  ['car-care', 'Foam Wash Cannon', 39.99, 54.99, 88, 'Snow foam cannon with adjustable nozzle for a touch-free pre-wash.'],
  ['car-care', 'Microfiber Towel Set', 29.99, 39.99, 140, 'Six premium 500 GSM microfiber towels, lint-free and scratch-safe.'],
  ['car-care', 'Interior Detailer Spray', 18.99, 24.99, 210, 'pH-balanced interior cleaner for leather, vinyl and plastics.'],
  ['interior', 'Nappa Leather Seat Covers', 249.0, 329.0, 18, 'Tailored Nappa leather covers with breathable perforation.'],
  ['interior', 'All-Weather Floor Mats', 119.0, 149.0, 64, 'Custom-fit TPE mats with raised edges and anti-slip backing.'],
  ['interior', 'Ambient Lighting Kit', 79.0, 99.0, 51, 'App-controlled 64-colour ambient lighting with music sync.'],
  ['interior', 'Memory Foam Neck Pillows', 49.0, 65.0, 120, 'Ergonomic memory-foam headrest pillows with washable covers.'],
  ['exterior', 'Carbon Fiber Mirror Caps', 189.0, 239.0, 27, 'Real carbon-fibre overlay caps with UV-resistant clear coat.'],
  ['exterior', 'LED Headlight Upgrade', 229.0, 289.0, 33, '6000K LED upgrade with CANbus error-free adapters.'],
  ['exterior', 'Roof Rack Cross Bars', 199.0, 249.0, 44, 'Aerodynamic aluminium cross bars, lockable and load-rated.'],
  ['exterior', 'Mud Flaps Set', 59.0, 79.0, 95, 'Durable all-weather mud flaps with vehicle-specific fitment.'],
  ['electronics', '4K Dash Camera', 179.0, 229.0, 58, '4K front + 1080p rear recording with night vision and parking mode.'],
  ['electronics', 'Wireless Car Charger', 49.0, 69.0, 130, '15W Qi wireless charging mount with smart grip.'],
  ['electronics', 'OBD2 Scanner', 69.0, 89.0, 76, 'Bluetooth OBD2 diagnostic scanner with live data and codes.'],
  ['electronics', 'Tire Pressure Monitor', 39.0, 54.0, 110, 'Solar-powered TPMS with four external sensors.'],
  ['performance', 'Cold Air Intake', 299.0, 379.0, 22, 'Mandrel-bent intake with washable filter and heat shield.'],
  ['performance', 'Performance Brake Pads', 149.0, 189.0, 48, 'Low-dust ceramic pads with high-temperature compound.'],
  ['performance', 'Cat-Back Exhaust', 749.0, 949.0, 12, 'T304 stainless cat-back system with a deep, refined tone.'],
  ['performance', 'Suspension Coilover Kit', 1199.0, 1499.0, 8, 'Height and damping adjustable coilovers for street and track.'],
  ['accessories', 'Indoor Car Cover', 99.0, 129.0, 70, 'Breathable satin-lined cover with mirror pockets and lock point.'],
  ['accessories', 'Trunk Organizer', 39.0, 54.0, 160, 'Collapsible trunk organizer with insulated cooler compartment.'],
  ['accessories', 'Emergency Roadside Kit', 59.0, 79.0, 85, 'Jumper cables, compressor, triangle, gloves and first-aid pouch.'],
  ['accessories', 'Magnetic Phone Mount', 24.99, 34.99, 220, 'N52 magnet mount with 360° rotation and air-vent clip.'],
];

const DEMO_USERS = [
  ['customer@autolux.demo', 'Demo Customer', 'customer', 0],
  ['admin@autolux.demo', 'Demo Administrator', 'admin', 0],
  ['branch@autolux.demo', 'Demo Branch Manager', 'branch_manager', 1],
  ['fleet@autolux.demo', 'Demo Fleet Manager', 'fleet_manager', 2],
  ['sales@autolux.demo', 'Demo Sales Manager', 'sales_manager', 3],
  ['rental@autolux.demo', 'Demo Rental Manager', 'rental_manager', 4],
  ['finance@autolux.demo', 'Demo Finance Manager', 'finance_manager', 5],
  ['support@autolux.demo', 'Demo Support Agent', 'support', 0],
];

function vehicleFeatures(category, fuel, transmission) {
  const base = ['Air Conditioning', 'Bluetooth', 'Backup Camera', 'Cruise Control', 'Keyless Entry', 'USB Ports'];
  const byCategory = {
    Sedan: ['Apple CarPlay', 'Android Auto', 'Lane Assist', 'Blind Spot Monitor'],
    SUV: ['Apple CarPlay', 'Roof Rails', 'Power Liftgate', 'All-Wheel Drive'],
    Luxury: ['Heated & Ventilated Seats', 'Panoramic Roof', 'Premium Sound', '360° Camera', 'Adaptive Cruise'],
    Sports: ['Sport Suspension', 'Launch Control', 'Performance Brakes', 'Sport Exhaust', 'Track Mode'],
    Pickup: ['Tow Package', 'Bed Liner', '4WD', 'Trailer Brake Controller'],
    Electric: ['Fast Charging', 'Autopilot', 'Regenerative Braking', 'Heat Pump', 'Over-the-Air Updates'],
    Hybrid: ['Regenerative Braking', 'EV Mode', 'Eco Scoring', 'Smart Key'],
    Van: ['Cargo Shelving', 'Parking Sensors', 'Sliding Doors', 'Heavy-Duty Suspension'],
    Minivan: ['Power Sliding Doors', 'Third-Row Seating', 'Stow-n-Go Seating', 'Rear Entertainment'],
    Commercial: ['Tow Package', 'Payload Package', 'Fleet Telematics', 'Upfit Ready'],
  };
  const list = [...base, ...(byCategory[category] || [])];
  if (fuel === 'Electric') list.push('DC Fast Charge');
  if (transmission === 'Manual') list.push('6-Speed Manual');
  return [...new Set(list)].slice(0, 12);
}

function vehicleDescription(v) {
  const [make, model, year, category, fuel, transmission, seats, doors, engine, hp] = v;
  return `The ${year} ${make} ${model} is a premium ${category.toLowerCase()} combining ${hp} hp from its ${engine} ` +
    `with a ${transmission.toLowerCase()} transmission. Seating ${seats} with ${doors} doors, it delivers a refined, ` +
    `confident drive with ${fuel.toLowerCase()} efficiency — ideal for business travel, family journeys and weekend escapes. ` +
    `Each Crown Drive vehicle is inspected, detailed and maintained to the highest standard before every handover.`;
}

async function seedRoles() {
  await withTransaction(async (db) => {
    for (const role of ROLE_DEFINITIONS) {
      await db.query(
        `INSERT INTO roles (key, name, level) VALUES ($1,$2,$3)
         ON CONFLICT (key) DO UPDATE SET name = EXCLUDED.name, level = EXCLUDED.level`,
        [role.key, role.name, role.level],
      );
    }
    for (const [key, label, grp] of PERMISSIONS) {
      await db.query(
        `INSERT INTO permissions (key, label, grp) VALUES ($1,$2,$3)
         ON CONFLICT (key) DO UPDATE SET label = EXCLUDED.label, grp = EXCLUDED.grp`,
        [key, label, grp],
      );
    }
    await db.query('DELETE FROM role_permissions');
    for (const [roleKey, perms] of Object.entries(ROLE_PERMISSIONS)) {
      const list = perms.includes('*') ? PERMISSIONS.map(([p]) => p) : perms;
      for (const perm of list) {
        await db.query(
          'INSERT INTO role_permissions (role_key, permission_key) VALUES ($1,$2) ON CONFLICT DO NOTHING',
          [roleKey, perm],
        );
      }
    }
  });
  console.log(`✓ roles, permissions and grants`);
}

async function seedBranches() {
  const ids = [];
  for (const b of BRANCHES) {
    const { rows } = await query(
      `INSERT INTO branches (slug,name,address,city,state,zip,phone,email,hours,manager_name,status,lat,lng,rental_policies,delivery_options)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'active',$11,$12,$13,$14)
       ON CONFLICT (slug) DO UPDATE SET name=EXCLUDED.name, phone=EXCLUDED.phone, email=EXCLUDED.email,
         hours=EXCLUDED.hours, lat=EXCLUDED.lat, lng=EXCLUDED.lng, rental_policies=EXCLUDED.rental_policies,
         delivery_options=EXCLUDED.delivery_options
       RETURNING id`,
      [b.slug, b.name, b.address, b.city, b.state, b.zip, b.phone, b.email, JSON.stringify(b.hours),
        b.manager_name, b.lat, b.lng, JSON.stringify(b.rental_policies), JSON.stringify(b.delivery_options)],
    );
    ids.push(rows[0].id);
  }
  console.log(`✓ ${ids.length} branches`);
  return ids;
}

async function upsertUser(email, fullName, roleKey, branchId, password) {
  const existing = await query('SELECT id FROM users WHERE lower(email)=lower($1)', [email]);
  if (existing.rows.length) {
    await query(
      `UPDATE users SET role_key=$2, branch_id=COALESCE(branch_id,$3), status='active' WHERE id=$1`,
      [existing.rows[0].id, roleKey, branchId],
    );
    return existing.rows[0].id;
  }
  const hash = await hashPassword(password);
  const { rows } = await query(
    `INSERT INTO users (email,password_hash,full_name,role_key,branch_id,status,email_verified_at,language)
     VALUES ($1,$2,$3,$4,$5,'active',now(),'en') RETURNING id`,
    [email, hash, fullName, roleKey, branchId],
  );
  return rows[0].id;
}

async function seedUsers(branchIds, vehicles) {
  const ids = {};
  if (config.demoMode) {
    for (const [email, name, role, branchIdx] of DEMO_USERS) {
      ids[email] = await upsertUser(email, name, role, branchIds[branchIdx], config.demoPassword);
    }
    // attach branch managers
    for (let i = 0; i < BRANCHES.length; i += 1) {
      const mgrEmail = `manager${i + 1}@autolux.demo`;
      const mgrId = await upsertUser(mgrEmail, `${BRANCHES[i].manager_name} (Demo)`, 'branch_manager', branchIds[i], config.demoPassword);
      await query('UPDATE branches SET manager_id=$1 WHERE id=$2', [mgrId, branchIds[i]]);
    }
    console.log(`✓ ${Object.keys(ids).length} demo accounts + branch managers (password from DEMO_PASSWORD)`);
  }
  return ids;
}

async function seedVehicles(branchIds) {
  let created = 0;
  for (let i = 0; i < VEHICLE_ROWS.length; i += 1) {
    const v = VEHICLE_ROWS[i];
    const [make, model, year, category, fuel, transmission, seats, doors, engine, hp, msrp, daily] = v;
    const slug = `${slugify(make)}-${slugify(model)}-${year}-${i + 1}`;
    const forSale = i % 3 === 0;
    const used = forSale && i % 2 === 0;
    const images = [0, 3, 7, 11].map((offset) => imageUrl(IMAGE_POOL[(i + offset) % IMAGE_POOL.length]));
    const weekly = Math.round(daily * 5.5 * 100) / 100;
    const monthly = Math.round(daily * 20 * 100) / 100;
    const salePrice = Math.round(msrp * 0.96 * 100) / 100;

    const { rows } = await query(
      `INSERT INTO vehicles
        (slug,make,model,year,category,description,transmission,fuel_type,seats,doors,engine,horsepower,
         mileage,condition,features,images,main_image,rental_price_daily,rental_price_weekly,rental_price_monthly,
         market_price,sale_price,branch_id,status,available_for_rent,available_for_sale,is_featured,rating,
         vin,plate)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,true,$25,$26,$27,$28,$29)
       ON CONFLICT (slug) DO NOTHING
       RETURNING id`,
      [slug, make, model, year, category, vehicleDescription(v), transmission, fuel, seats, doors, engine, hp,
        used ? 14000 + (i % 6) * 7500 : 0, used ? 'certified' : 'new',
        JSON.stringify(vehicleFeatures(category, fuel, transmission)), JSON.stringify(images), images[0],
        daily, weekly, monthly, msrp, forSale ? salePrice : null, branchIds[i % branchIds.length],
        'available', forSale, i % 7 === 0, Math.round((4.5 + (i % 5) * 0.1) * 100) / 100,
        `ALX${String(2024000 + i)}VIN${String(i).padStart(4, '0')}`, `ALX ${String(1000 + i)}`],
    );
    if (rows.length) {
      created += 1;
      if (forSale) {
        await query(
          `INSERT INTO sales_listings (vehicle_id, price, market_price, condition, status, description)
           VALUES ($1,$2,$3,$4,'active',$5) ON CONFLICT (vehicle_id) DO NOTHING`,
          [rows[0].id, salePrice, msrp, used ? 'certified' : 'new', vehicleDescription(v)],
        );
      }
      await query(
        `INSERT INTO vehicle_history (vehicle_id, event, mileage, notes) VALUES ($1,'added',0,'Added to fleet from seed catalogue')`,
        [rows[0].id],
      );
    }
  }
  console.log(`✓ ${created} new vehicles seeded (${VEHICLE_ROWS.length} total catalogue rows)`);
}

async function seedProducts() {
  const catIds = {};
  for (let i = 0; i < PRODUCT_CATEGORIES.length; i += 1) {
    const [slug, name, description] = PRODUCT_CATEGORIES[i];
    const { rows } = await query(
      `INSERT INTO product_categories (slug,name,description,sort_order) VALUES ($1,$2,$3,$4)
       ON CONFLICT (slug) DO UPDATE SET name=EXCLUDED.name, description=EXCLUDED.description
       RETURNING id`,
      [slug, name, description, i],
    );
    catIds[slug] = rows[0].id;
  }

  let created = 0;
  for (let i = 0; i < PRODUCTS.length; i += 1) {
    const [cat, name, price, compareAt, stock, description] = PRODUCTS[i];
    const slug = slugify(name);
    const { rows } = await query(
      `INSERT INTO products (slug,name,sku,category_id,description,price,compare_at_price,stock,images,specs,featured,status,rating)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'[]'::jsonb,$9,$10,'active',$11)
       ON CONFLICT (slug) DO NOTHING RETURNING id`,
      [slug, name, `ALX-${cat.toUpperCase().slice(0, 3)}-${String(100 + i)}`, catIds[cat], description, price, compareAt,
        stock, JSON.stringify({ Brand: 'Crown Drive', Category: cat, Warranty: '12 months' }),
        i % 5 === 0, Math.round((4.5 + (i % 4) * 0.1) * 100) / 100],
    );
    if (rows.length) created += 1;
  }
  console.log(`✓ shop: ${PRODUCT_CATEGORIES.length} categories, ${created} new products`);
}

async function seedCoupons() {
  const coupons = [
    ['WELCOME10', 'percent', 10, 0, null, 1000],
    ['AUTOLUX25', 'fixed', 25, 150, null, 500],
    ['SUMMER15', 'percent', 15, 200, null, 300],
  ];
  for (const [code, type, value, min, expires, limit] of coupons) {
    await query(
      `INSERT INTO coupons (code,type,value,min_subtotal,expires_at,usage_limit,active)
       VALUES ($1,$2,$3,$4,$5,$6,true) ON CONFLICT (code) DO NOTHING`,
      [code, type, value, min, expires, limit],
    );
  }
  console.log('✓ coupons');
}

async function seedSettings() {
  const settings = {
    brand: { name: 'Crown Drive', tagline: 'Drive the Extraordinary', email: 'hello@crowndrive.example', phone: '+1 (800) 555-0199' },
    social: {},
    taxes: { rate: 0.0825, label: 'Sales tax' },
    rental: {
      minAge: 21, deposit: 500, mileagePerDay: 200, lateFeePerHour: 35,
      graceMinutes: 29, fuelPolicy: 'Full-to-full', cancellationWindowHours: 24,
      insuranceOptions: [
        { key: 'basic', name: 'Basic Protection', perDay: 0, description: 'State-minimum liability only.' },
        { key: 'standard', name: 'Standard Protection', perDay: 19, description: 'Liability plus collision damage waiver.' },
        { key: 'premium', name: 'Premium Protection', perDay: 39, description: 'Zero-deductible coverage, glass and tyres included.' },
      ],
      extras: [
        { key: 'gps', name: 'GPS Navigation', perDay: 9 },
        { key: 'child_seat', name: 'Child Seat', perDay: 12 },
        { key: 'additional_driver', name: 'Additional Driver', perDay: 15 },
        { key: 'wifi', name: 'Mobile Wi-Fi', perDay: 11 },
      ],
    },
    shop: { freeShippingThreshold: 150, standardShipping: 12, pickupEnabled: true, taxRate: 0.0825 },
    termsVersion: '2026-01',
    maintenance: { defaultServiceMiles: 7500 },
  };
  for (const [key, value] of Object.entries(settings)) {
    await query(
      `INSERT INTO company_settings (key,value) VALUES ($1,$2)
       ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now()`,
      [key, JSON.stringify(value)],
    );
  }
  console.log('✓ company settings');
}

async function seedDemoTransactions(demoUserIds, branchIds) {
  const { rows: existing } = await query('SELECT count(*)::int AS n FROM reservations');
  if (existing[0].n > 0) {
    console.log('↷ transactions already present — skipping demo transactions');
    return;
  }
  const customerId = demoUserIds['customer@autolux.demo'];
  if (!customerId) return;

  const { rows: vehicles } = await query('SELECT id, rental_price_daily, sale_price FROM vehicles ORDER BY created_at LIMIT 12');
  if (!vehicles.length) return;

  const now = Date.now();
  const day = 86_400_000;
  const reservationSeeds = [
    { offset: -45, days: 4, status: 'completed', paid: 1, vehicle: 0 },
    { offset: -20, days: 3, status: 'completed', paid: 1, vehicle: 1 },
    { offset: 2, days: 5, status: 'confirmed', paid: 0.3, vehicle: 2 },
    { offset: 9, days: 2, status: 'awaiting_payment', paid: 0, vehicle: 3 },
    { offset: -1, days: 6, status: 'active', paid: 1, vehicle: 4 },
    { offset: 20, days: 3, status: 'cancelled', paid: 0, vehicle: 5 },
  ];

  let refSeq = 1;
  for (const r of reservationSeeds) {
    const v = vehicles[r.vehicle % vehicles.length];
    const daily = Number(v.rental_price_daily);
    const subtotal = daily * r.days;
    const insurance = 19 * r.days;
    const tax = Math.round((subtotal + insurance) * 0.0825 * 100) / 100;
    const total = Math.round((subtotal + insurance + tax) * 100) / 100;
    const deposit = 500;
    const paid = Math.round(total * r.paid * 100) / 100;
    const pickup = new Date(now + r.offset * day);
    const ret = new Date(now + (r.offset + r.days) * day);
    const ref = `ALX-R-${String(1000 + refSeq)}`;
    refSeq += 1;
    const { rows } = await query(
      `INSERT INTO reservations
        (reference,user_id,vehicle_id,pickup_branch_id,return_branch_id,pickup_at,return_at,days,status,pricing,
         subtotal,insurance_total,total,deposit,amount_paid,balance_due,delivery_type,driver)
       VALUES ($1,$2,$3,$4,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'branch',$16)
       RETURNING id`,
      [ref, customerId, v.id, branchIds[0], pickup, ret, r.days, r.status,
        JSON.stringify({ daily, days: r.days, insurance, tax, deposit }), subtotal, insurance, total, deposit, paid,
        Math.max(0, Math.round((total - paid) * 100) / 100),
        JSON.stringify({ fullName: 'Demo Customer', licenseNumber: 'D1234567', licenseRegion: 'CA', licenseExpiresAt: '2028-05-01' })],
    );
    if (paid > 0) {
      await query(
        `INSERT INTO payments (reference,user_id,provider,amount,status,purpose,related_type,related_id,meta)
         VALUES ($1,$2,'mock',$3,'paid','rental','reservation',$4,$5) ON CONFLICT (reference) DO NOTHING`,
        [`ALX-P-${String(1000 + refSeq)}`, customerId, paid, rows[0].id, JSON.stringify({ seeded: true })],
      );
    }
  }
  console.log('✓ demo reservations');

  const { rows: products } = await query('SELECT id,name,price FROM products ORDER BY created_at LIMIT 4');
  if (products.length) {
    const orderSets = [
      { items: [[0, 1], [1, 2]], status: 'delivered_or_completed', pay: 'paid' },
      { items: [[2, 1]], status: 'processing', pay: 'paid' },
      { items: [[3, 2], [0, 1]], status: 'pending', pay: 'unpaid' },
    ];
    let oseq = 1;
    for (const set of orderSets) {
      const items = set.items.map(([idx, qty]) => {
        const p = products[idx % products.length];
        return { p, qty, total: Number(p.price) * qty };
      });
      const subtotal = Math.round(items.reduce((s, i) => s + i.total, 0) * 100) / 100;
      const shipping = subtotal >= 150 ? 0 : 12;
      const tax = Math.round(subtotal * 0.0825 * 100) / 100;
      const total = Math.round((subtotal + shipping + tax) * 100) / 100;
      const status = set.status === 'delivered_or_completed' ? 'completed' : set.status;
      const { rows } = await query(
        `INSERT INTO product_orders
          (reference,user_id,subtotal,discount,shipping_fee,tax,total,status,payment_status,delivery_type,shipping_address)
         VALUES ($1,$2,$3,0,$4,$5,$6,$7,$8,'shipping',$9) RETURNING id`,
        [`ALX-O-${String(1000 + oseq)}`, customerId, subtotal, shipping, tax, total, status, set.pay,
          JSON.stringify({ line1: '1200 Ocean Drive', city: 'Miami', state: 'FL', zip: '33139', country: 'US' })],
      );
      for (const item of items) {
        await query(
          `INSERT INTO order_items (order_id,product_id,name,unit_price,qty,total) VALUES ($1,$2,$3,$4,$5,$6)`,
          [rows[0].id, item.p.id, item.p.name, item.p.price, item.qty, item.total],
        );
      }
      if (set.pay === 'paid') {
        await query(
          `INSERT INTO payments (reference,user_id,provider,amount,status,purpose,related_type,related_id,meta)
           VALUES ($1,$2,'mock',$3,'paid','shop_order','product_order',$4,$5) ON CONFLICT (reference) DO NOTHING`,
          [`ALX-P-O-${1000 + oseq}`, customerId, total, rows[0].id, JSON.stringify({ seeded: true })],
        );
      }
      oseq += 1;
    }
    console.log('✓ demo product orders');
  }

  const contacts = [
    ['Laura Mitchell', 'laura.mitchell@example.com', 'Rental enquiry — Beverly Hills', 'Hello, I would like to rent an SUV for a week in July. Could you confirm availability and delivery to LAX?', 'new'],
    ['Omar Haddad', 'omar.haddad@example.com', 'Fleet partnership', 'We are a production company looking for a monthly fleet arrangement. Please contact me to discuss rates.', 'read'],
    ['Grace Kim', 'grace.kim@example.com', 'Order status', 'My order ALX-O-1001 shows processing. Can you confirm the estimated delivery date?', 'replied'],
  ];
  for (const [name, email, subject, message, status] of contacts) {
    await query(
      `INSERT INTO contact_messages (name,email,subject,message,consent,status,email_status)
       VALUES ($1,$2,$3,$4,true,$5,'mocked')`,
      [name, email, subject, message, status],
    );
  }
  console.log('✓ demo contact messages');

  for (let i = 0; i < 5; i += 1) {
    await query(
      `INSERT INTO notifications (user_id,type,title,body) VALUES ($1,'system',$2,$3)`,
      [customerId, i === 0 ? 'Welcome to Crown Drive' : 'Reservation update', i === 0
        ? 'Your Crown Drive account is ready. Explore the fleet and book your first drive.'
        : 'There has been an update to one of your reservations.'],
    );
  }
  await query(
    `INSERT INTO favorites (user_id, vehicle_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`,
    [customerId, vehicles[0].id],
  );
  console.log('✓ demo notifications & favourites');
}

async function main() {
  const started = Date.now();
  if (process.argv.includes('--if-empty')) {
    const { rows } = await query("SELECT 1 FROM company_settings WHERE key = 'termsVersion'");
    if (rows.length) {
      console.log('Existing catalogue found. Skipping seed.');
      await pool.end();
      return;
    }
  }
  await ensurePrivateFile();
  await seedRoles();
  const branchIds = await seedBranches();
  await seedVehicles(branchIds);
  await seedProducts();
  await seedCoupons();
  await seedSettings();
  const demoIds = await seedUsers(branchIds);
  await seedDemoTransactions(demoIds, branchIds);
  console.log(`\n✅ Seed complete in ${((Date.now() - started) / 1000).toFixed(1)}s`);
  if (config.demoMode) {
    console.log(`Demo accounts use password: ${config.demoPassword}`);
  }
  console.log('Super Admin: open the website and complete /setup');
  await pool.end();
}

main().catch(async (err) => {
  console.error('✖ Seed failed:', err.message);
  console.error(err.stack);
  await pool.end().catch(() => {});
  process.exit(1);
});
