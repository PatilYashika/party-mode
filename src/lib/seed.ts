import crypto from "node:crypto";
import { dbExec, dbGet, dbRun } from "./db";
import { hashPassword } from "./password";

export { hashPassword };

let seedInFlight: Promise<void> | null = null;

function getDemoStudentPassword(): string {
  if (process.env.DEMO_USER_PASSWORD) return process.env.DEMO_USER_PASSWORD;
  if (process.env.NODE_ENV === "production") return crypto.randomBytes(20).toString("hex");
  return "demo123";
}

function getDemoAdminPassword(): string {
  if (process.env.DEMO_ADMIN_PASSWORD) return process.env.DEMO_ADMIN_PASSWORD;
  if (process.env.NODE_ENV === "production") return crypto.randomBytes(24).toString("hex");
  return "admin123";
}

export async function ensureSeeded(): Promise<void> {
  const userRow = await dbGet("SELECT COUNT(*) as count FROM users");
  const vendorRow = await dbGet("SELECT COUNT(*) as count FROM vendors");
  if (Number(userRow?.count || 0) === 0 || Number(vendorRow?.count || 0) === 0) {
    if (!seedInFlight) {
      seedInFlight = seedDatabase(false).finally(() => {
        seedInFlight = null;
      });
    }
    await seedInFlight;
  }
}

export async function seedDatabase(resetAll = false): Promise<void> {
  if (resetAll) {
    await dbExec(`
      DELETE FROM ai_plans;
      DELETE FROM notifications;
      DELETE FROM reviews;
      DELETE FROM tracking;
      DELETE FROM bookings;
      DELETE FROM tastings;
      DELETE FROM quotations;
      DELETE FROM shortlists;
      DELETE FROM services;
      DELETE FROM packages;
      DELETE FROM vendors;
      DELETE FROM events;
      DELETE FROM sessions;
      DELETE FROM users;
    `);
  }

  const now = new Date().toISOString();
  const studentPass = hashPassword(getDemoStudentPassword());
  const adminPass = hashPassword(getDemoAdminPassword());

  // 1. Seed Users
  const insertUserSql = `
    INSERT INTO users (id, name, email, phone, college, college_location, department, year_of_study, committee_name, role, password_hash, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (id) DO NOTHING
  `;

  await dbRun(insertUserSql, [
    "user-demo-student",
    "Aarav Mehta",
    "aarav.mehta@vjti.edu.in",
    "+91 98204 51120",
    "NMIMS's Mukesh Patel School of Technology Management and Engineering",
    "Vile Parle West, Mumbai",
    "Computer Engineering",
    "Third Year (TY B.Tech)",
    "MPSTME Student Council & Tech Committee",
    "student_organiser",
    studentPass,
    now,
  ]);

  await dbRun(insertUserSql, [
    "user-demo-committee",
    "Sneha Kulkarni",
    "sneha.k@coep.ac.in",
    "+91 97654 21890",
    "COEP Technological University",
    "Shivajinagar, Pune",
    "Electronics & Telecommunication",
    "Final Year (B.Tech)",
    "MindSpark Committee",
    "committee_member",
    studentPass,
    now,
  ]);

  await dbRun(insertUserSql, [
    "user-demo-admin",
    "Priya Nair",
    "admin@partymode.demo",
    "+91 98110 77800",
    "Swiggy Party Mode Operations (Demo)",
    "Bengaluru / Mumbai Ops Hub",
    "Bulk Events & Catering Ops",
    "Staff",
    "Platform Administration",
    "admin",
    adminPass,
    now,
  ]);

  // 2. Seed 10 Fictional Demo Vendors (8 Event-Ready Partners + 2 Swiggy Restaurant Discovery Listings)
  const insertVendorSql = `
    INSERT INTO vendors (
      id, business_name, tagline, description, image_url, gallery_urls, location, city,
      cuisines, rating, review_count, price_per_plate_min, price_per_plate_max,
      minimum_order, maximum_capacity, advance_booking_days, preparation_time_hours,
      delivery_radius_km, delivery_distance_km, dietary_options,
      has_vegetarian, has_jain, has_vegan, buffet_setup_available,
      serving_staff_available, disposable_cutlery_available, food_tasting_available,
      tasting_charge, availability_status, listing_type, event_ready_status,
      capacity_verified, dietary_confirmed, additional_services_available,
      verification_note, contact_person, contact_phone, is_demo
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (id) DO NOTHING
  `;

  const vendorsData = [
    {
      id: "vendor-annapurna",
      business_name: "Annapurna Campus Kitchens (Demo)",
      tagline: "High-volume North Indian & Veg Bulk Catering for College Fests",
      description:
        "Fictional demo partner specialising in punctual, budget-friendly bulk lunches and festival thalis for 50–500 students. Dedicated Jain preparation counter without onion or garlic.",
      image_url: "/images/vendors/north-indian.jpg",
      gallery_urls: ["/images/vendors/north-indian.jpg", "/images/vendors/jain.jpg"],
      location: "Vile Parle West, Mumbai",
      city: "Mumbai",
      cuisines: ["North Indian", "Multi-cuisine", "Street food"],
      rating: 4.7,
      review_count: 142,
      price_per_plate_min: 108,
      price_per_plate_max: 165,
      minimum_order: 50,
      maximum_capacity: 500,
      advance_booking_days: 2,
      preparation_time_hours: 4,
      delivery_radius_km: 15,
      delivery_distance_km: 1.1,
      dietary_options: ["Pure Vegetarian", "Jain Food", "Vegan on Request"],
      has_vegetarian: 1,
      has_jain: 1,
      has_vegan: 1,
      buffet_setup_available: 1,
      serving_staff_available: 1,
      disposable_cutlery_available: 1,
      food_tasting_available: 1,
      tasting_charge: 0,
      availability_status: "available",
      listing_type: "event_ready_partner",
      event_ready_status: 1,
      capacity_verified: 1,
      dietary_confirmed: 1,
      additional_services_available: 1,
      verification_note: "Demo partner record: capacity (500 plates) and Jain kitchen partition documented in prototype data.",
      contact_person: "Rajesh Sharma (Demo)",
      contact_phone: "+91 98201 00101",
    },
    {
      id: "vendor-sattvic",
      business_name: "Sattvic Bhojanalaya & Jain Caterers (Demo)",
      tagline: "100% Pure Veg & Dedicated Sattvic Jain Campus Catering",
      description:
        "Fictional demo caterer operating a dedicated no-onion, no-garlic kitchen wing alongside standard North Indian & Gujarati vegetarian menus. Ideal for cultural fests with strict Jain dietary counts.",
      image_url: "/images/vendors/jain.jpg",
      gallery_urls: ["/images/vendors/jain.jpg", "/images/vendors/north-indian.jpg"],
      location: "Juhu / Vile Parle West, Mumbai",
      city: "Mumbai",
      cuisines: ["North Indian", "Multi-cuisine"],
      rating: 4.8,
      review_count: 118,
      price_per_plate_min: 115,
      price_per_plate_max: 170,
      minimum_order: 40,
      maximum_capacity: 400,
      advance_booking_days: 2,
      preparation_time_hours: 3.5,
      delivery_radius_km: 12,
      delivery_distance_km: 1.5,
      dietary_options: ["Pure Vegetarian", "Jain Food"],
      has_vegetarian: 1,
      has_jain: 1,
      has_vegan: 0,
      buffet_setup_available: 1,
      serving_staff_available: 1,
      disposable_cutlery_available: 1,
      food_tasting_available: 1,
      tasting_charge: 250,
      availability_status: "available",
      listing_type: "event_ready_partner",
      event_ready_status: 1,
      capacity_verified: 1,
      dietary_confirmed: 1,
      additional_services_available: 1,
      verification_note: "Demo partner record: dedicated Jain utensils and separate thermal containers documented.",
      contact_person: "Kiran Sanghvi (Demo)",
      contact_phone: "+91 98201 00102",
    },
    {
      id: "vendor-dakshin",
      business_name: "Dakshin Feast Express (Demo)",
      tagline: "Authentic South Indian Breakfast, Lunch & Live Dosa Counters",
      description:
        "Fictional demo partner built for morning workshops, hackathons, and campus seminars. Offers crisp dosas, idli-vada combos, bisibele bath, and curd rice in insulated bulk trays.",
      image_url: "/images/vendors/south-indian.jpg",
      gallery_urls: ["/images/vendors/south-indian.jpg"],
      location: "Andheri West, Mumbai",
      city: "Mumbai",
      cuisines: ["South Indian"],
      rating: 4.6,
      review_count: 96,
      price_per_plate_min: 95,
      price_per_plate_max: 140,
      minimum_order: 30,
      maximum_capacity: 350,
      advance_booking_days: 1,
      preparation_time_hours: 3,
      delivery_radius_km: 14,
      delivery_distance_km: 2.1,
      dietary_options: ["Pure Vegetarian", "Jain Food", "Vegan"],
      has_vegetarian: 1,
      has_jain: 1,
      has_vegan: 1,
      buffet_setup_available: 0,
      serving_staff_available: 0,
      disposable_cutlery_available: 1,
      food_tasting_available: 1,
      tasting_charge: 0,
      availability_status: "available",
      listing_type: "event_ready_partner",
      event_ready_status: 1,
      capacity_verified: 1,
      dietary_confirmed: 1,
      additional_services_available: 1,
      verification_note: "Demo partner record: morning hackathon and seminar bulk delivery slots available.",
      contact_person: "Subramanian Iyer (Demo)",
      contact_phone: "+91 98201 00103",
    },
    {
      id: "vendor-sahyadri",
      business_name: "Sahyadri Royal Caterers (Demo)",
      tagline: "Grand Maharashtrian & North Indian Campus Festival Buffets",
      description:
        "Fictional large-capacity demo caterer equipped for 100–500 attendee cultural festivals and farewell dinners with full chafing-dish buffet setups and uniformed serving staff.",
      image_url: "/images/vendors/maharashtrian.jpg",
      gallery_urls: ["/images/vendors/maharashtrian.jpg", "/images/vendors/north-indian.jpg"],
      location: "Santacruz West, Mumbai",
      city: "Mumbai",
      cuisines: ["Maharashtrian", "North Indian", "Street food"],
      rating: 4.5,
      review_count: 84,
      price_per_plate_min: 120,
      price_per_plate_max: 190,
      minimum_order: 80,
      maximum_capacity: 500,
      advance_booking_days: 3,
      preparation_time_hours: 5,
      delivery_radius_km: 18,
      delivery_distance_km: 2.6,
      dietary_options: ["Pure Vegetarian", "Non-Veg Available", "Jain Food"],
      has_vegetarian: 1,
      has_jain: 1,
      has_vegan: 0,
      buffet_setup_available: 1,
      serving_staff_available: 1,
      disposable_cutlery_available: 1,
      food_tasting_available: 1,
      tasting_charge: 500,
      availability_status: "available",
      listing_type: "event_ready_partner",
      event_ready_status: 1,
      capacity_verified: 1,
      dietary_confirmed: 1,
      additional_services_available: 1,
      verification_note: "Demo partner record: 500-guest buffet hardware and 8 serving staff on roster.",
      contact_person: "Prashant Deshmukh (Demo)",
      contact_phone: "+91 98201 00104",
    },
    {
      id: "vendor-wokspice",
      business_name: "Wok & Spice Campus Bulk (Demo)",
      tagline: "High-Energy Indo-Chinese Combos for Hackathons & Tech Fests",
      description:
        "Fictional demo kitchen optimised for overnight hackathons, tech fests, and student club nights. Leak-proof meal boxes and bulk buffet pans with Jain manchurian & fried rice options.",
      image_url: "/images/vendors/chinese.jpg",
      gallery_urls: ["/images/vendors/chinese.jpg"],
      location: "Andheri East / Vile Parle, Mumbai",
      city: "Mumbai",
      cuisines: ["Chinese", "Multi-cuisine"],
      rating: 4.4,
      review_count: 73,
      price_per_plate_min: 112,
      price_per_plate_max: 155,
      minimum_order: 40,
      maximum_capacity: 300,
      advance_booking_days: 1,
      preparation_time_hours: 3,
      delivery_radius_km: 12,
      delivery_distance_km: 1.8,
      dietary_options: ["Vegetarian", "Jain Option", "Vegan"],
      has_vegetarian: 1,
      has_jain: 1,
      has_vegan: 1,
      buffet_setup_available: 0,
      serving_staff_available: 0,
      disposable_cutlery_available: 1,
      food_tasting_available: 0,
      tasting_charge: 0,
      availability_status: "available",
      listing_type: "event_ready_partner",
      event_ready_status: 1,
      capacity_verified: 1,
      dietary_confirmed: 1,
      additional_services_available: 1,
      verification_note: "Demo partner record: 300-box capacity; delivery & eco-cutlery included.",
      contact_person: "Rohan Malhotra (Demo)",
      contact_phone: "+91 98201 00105",
    },
    {
      id: "vendor-chowpatty",
      business_name: "Bombay Chowpatty Counters (Demo)",
      tagline: "Live Street Food, Pav Bhaji & High-Tea Chaat Stations",
      description:
        "Fictional demo specialist for evening cultural events, sports meets, and high-tea receptions. Features live pav bhaji & chaat counters with dedicated Jain counters.",
      image_url: "/images/vendors/streetfood.jpg",
      gallery_urls: ["/images/vendors/streetfood.jpg"],
      location: "Juhu Tara Road, Mumbai",
      city: "Mumbai",
      cuisines: ["Street food", "Maharashtrian"],
      rating: 4.6,
      review_count: 109,
      price_per_plate_min: 90,
      price_per_plate_max: 135,
      minimum_order: 50,
      maximum_capacity: 450,
      advance_booking_days: 2,
      preparation_time_hours: 3.5,
      delivery_radius_km: 15,
      delivery_distance_km: 1.6,
      dietary_options: ["Pure Vegetarian", "Jain Food"],
      has_vegetarian: 1,
      has_jain: 1,
      has_vegan: 0,
      buffet_setup_available: 1,
      serving_staff_available: 1,
      disposable_cutlery_available: 1,
      food_tasting_available: 1,
      tasting_charge: 0,
      availability_status: "available",
      listing_type: "event_ready_partner",
      event_ready_status: 1,
      capacity_verified: 1,
      dietary_confirmed: 1,
      additional_services_available: 1,
      verification_note: "Demo partner record: live counters and Jain bhaji cauldron supported.",
      contact_person: "Nitin Patel (Demo)",
      contact_phone: "+91 98201 00106",
    },
    {
      id: "vendor-crust",
      business_name: "Campus Crust & Pasta Co. (Demo)",
      tagline: "Continental Pasta Trays, Focaccia Sandwiches & Baked Treats",
      description:
        "Fictional demo vendor catering department seminars, guest lectures, and placement drives with Continental & Italian meal boxes and seminar high-tea spreads.",
      image_url: "/images/vendors/continental.jpg",
      gallery_urls: ["/images/vendors/continental.jpg"],
      location: "Bandra East, Mumbai",
      city: "Mumbai",
      cuisines: ["Continental", "Italian"],
      rating: 4.5,
      review_count: 61,
      price_per_plate_min: 140,
      price_per_plate_max: 210,
      minimum_order: 25,
      maximum_capacity: 200,
      advance_booking_days: 1,
      preparation_time_hours: 2.5,
      delivery_radius_km: 14,
      delivery_distance_km: 5.4,
      dietary_options: ["Vegetarian", "Vegan"],
      has_vegetarian: 1,
      has_jain: 0,
      has_vegan: 1,
      buffet_setup_available: 1,
      serving_staff_available: 0,
      disposable_cutlery_available: 1,
      food_tasting_available: 1,
      tasting_charge: 300,
      availability_status: "limited",
      listing_type: "event_ready_partner",
      event_ready_status: 1,
      capacity_verified: 1,
      dietary_confirmed: 1,
      additional_services_available: 1,
      verification_note: "Demo partner record: capacity capped at 200; ideal for seminars & placement panels.",
      contact_person: "Meera D'Souza (Demo)",
      contact_phone: "+91 98201 00107",
    },
    {
      id: "vendor-maharaja",
      business_name: "Grand Maharaja Banquets (Demo)",
      tagline: "Full-Service Multi-Cuisine Banquets with Buffet & Table Decor",
      description:
        "Fictional premium demo caterer for flagship college fests, annual days, and alumni meets. Complete end-to-end buffet counters, chafing dishes, and uniformed hospitality crew.",
      image_url: "/images/vendors/north-indian.jpg",
      gallery_urls: ["/images/vendors/north-indian.jpg", "/images/vendors/maharashtrian.jpg"],
      location: "Lower Parel, Mumbai",
      city: "Mumbai",
      cuisines: ["Multi-cuisine", "North Indian", "Chinese"],
      rating: 4.9,
      review_count: 158,
      price_per_plate_min: 145,
      price_per_plate_max: 240,
      minimum_order: 100,
      maximum_capacity: 500,
      advance_booking_days: 4,
      preparation_time_hours: 6,
      delivery_radius_km: 20,
      delivery_distance_km: 6.1,
      dietary_options: ["Pure Vegetarian", "Jain Food", "Non-Veg Available"],
      has_vegetarian: 1,
      has_jain: 1,
      has_vegan: 1,
      buffet_setup_available: 1,
      serving_staff_available: 1,
      disposable_cutlery_available: 1,
      food_tasting_available: 1,
      tasting_charge: 600,
      availability_status: "available",
      listing_type: "event_ready_partner",
      event_ready_status: 1,
      capacity_verified: 1,
      dietary_confirmed: 1,
      additional_services_available: 1,
      verification_note: "Demo partner record: highest rated full-service banquet caterer in prototype catalog.",
      contact_person: "Vikram Oberoi (Demo)",
      contact_phone: "+91 98201 00108",
    },
    // Standard Swiggy Discovery Listings (NOT Event-Ready Partners!)
    {
      id: "vendor-biryani-bowl",
      business_name: "Biryani & Bowl Collective (Demo Discovery)",
      tagline: "Swiggy Restaurant Discovery Listing · Delivery Meal Boxes Only",
      description:
        "Standard restaurant discovery listing (not a verified Event-Ready Partner). Suitable for small club lunches via meal boxes; bulk catering capacity and buffet services are not verified.",
      image_url: "/images/vendors/north-indian.jpg",
      gallery_urls: ["/images/vendors/north-indian.jpg"],
      location: "JVPD Scheme, Vile Parle West, Mumbai",
      city: "Mumbai",
      cuisines: ["North Indian", "Multi-cuisine"],
      rating: 4.3,
      review_count: 320,
      price_per_plate_min: 130,
      price_per_plate_max: 175,
      minimum_order: 20,
      maximum_capacity: 150,
      advance_booking_days: 0,
      preparation_time_hours: 1.5,
      delivery_radius_km: 8,
      delivery_distance_km: 0.7,
      dietary_options: ["Vegetarian", "Non-Veg Available"],
      has_vegetarian: 1,
      has_jain: 0,
      has_vegan: 0,
      buffet_setup_available: 0,
      serving_staff_available: 0,
      disposable_cutlery_available: 1,
      food_tasting_available: 0,
      tasting_charge: 0,
      availability_status: "unverified",
      listing_type: "swiggy_discovery",
      event_ready_status: 0,
      capacity_verified: 0,
      dietary_confirmed: 0,
      additional_services_available: 0,
      verification_note: "Standard Swiggy discovery listing — event-specific bulk capacity & catering services require direct quotation confirmation.",
      contact_person: "Restaurant Desk",
      contact_phone: "+91 98201 00109",
    },
    {
      id: "vendor-udupi-express",
      business_name: "Udupi Corner Express (Demo Discovery)",
      tagline: "Swiggy Restaurant Discovery Listing · Quick Veg Combos",
      description:
        "Standard restaurant discovery listing for quick breakfast & snack boxes up to 120 packs. Does not offer buffet setup or serving staff.",
      image_url: "/images/vendors/south-indian.jpg",
      gallery_urls: ["/images/vendors/south-indian.jpg"],
      location: "Irla, Vile Parle West, Mumbai",
      city: "Mumbai",
      cuisines: ["South Indian"],
      rating: 4.2,
      review_count: 245,
      price_per_plate_min: 85,
      price_per_plate_max: 115,
      minimum_order: 20,
      maximum_capacity: 120,
      advance_booking_days: 0,
      preparation_time_hours: 1.5,
      delivery_radius_km: 6,
      delivery_distance_km: 0.6,
      dietary_options: ["Pure Vegetarian"],
      has_vegetarian: 1,
      has_jain: 0,
      has_vegan: 1,
      buffet_setup_available: 0,
      serving_staff_available: 0,
      disposable_cutlery_available: 1,
      food_tasting_available: 0,
      tasting_charge: 0,
      availability_status: "unverified",
      listing_type: "swiggy_discovery",
      event_ready_status: 0,
      capacity_verified: 0,
      dietary_confirmed: 0,
      additional_services_available: 0,
      verification_note: "Standard Swiggy discovery listing — bulk capacity is illustrative only until confirmed.",
      contact_person: "Order Counter",
      contact_phone: "+91 98201 00110",
    },
  ];

  for (const v of vendorsData) {
    await dbRun(insertVendorSql, [
      v.id,
      v.business_name,
      v.tagline,
      v.description,
      v.image_url,
      JSON.stringify(v.gallery_urls),
      v.location,
      v.city,
      JSON.stringify(v.cuisines),
      v.rating,
      v.review_count,
      v.price_per_plate_min,
      v.price_per_plate_max,
      v.minimum_order,
      v.maximum_capacity,
      v.advance_booking_days,
      v.preparation_time_hours,
      v.delivery_radius_km,
      v.delivery_distance_km,
      JSON.stringify(v.dietary_options),
      v.has_vegetarian,
      v.has_jain,
      v.has_vegan,
      v.buffet_setup_available,
      v.serving_staff_available,
      v.disposable_cutlery_available,
      v.food_tasting_available,
      v.tasting_charge,
      v.availability_status,
      v.listing_type,
      v.event_ready_status,
      v.capacity_verified,
      v.dietary_confirmed,
      v.additional_services_available,
      v.verification_note,
      v.contact_person,
      v.contact_phone,
      1,
    ]);
  }

  // 3. Seed Packages
  const insertPackageSql = `
    INSERT INTO packages (id, vendor_id, package_name, description, menu_items, price_per_person, minimum_quantity, dietary_options, meal_types)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (id) DO NOTHING
  `;

  const packagesData = [
    {
      id: "pkg-anna-1",
      vendor_id: "vendor-annapurna",
      package_name: "Campus Cultural Fest Veg + Jain Lunch",
      description: "Balanced student fest lunch with vegetable pulao, paneer curry, rotis, salad, gulab jamun, and dedicated Jain batch.",
      menu_items: ["Vegetable Pulao", "Paneer Butter Masala", "Tawa Roti (2 pcs)", "Kachumber Salad", "Gulab Jamun (1 pc)", "Separate Jain Batch Available"],
      price_per_person: 108,
      minimum_quantity: 100,
      dietary_options: ["Pure Vegetarian", "Jain Food"],
      meal_types: ["Lunch", "Dinner"],
    },
    {
      id: "pkg-anna-2",
      vendor_id: "vendor-annapurna",
      package_name: "Festive Maharaja Veg Thali",
      description: "Upgraded fest combo with dal fry, paneer subzi, jeera rice, butter naan, boondi raita & sweet.",
      menu_items: ["Jeera Rice", "Paneer Kadhai", "Dal Tadka", "Butter Naan / Roti", "Boondi Raita", "Moong Dal Halwa"],
      price_per_person: 145,
      minimum_quantity: 50,
      dietary_options: ["Pure Vegetarian", "Jain Food"],
      meal_types: ["Lunch", "Dinner"],
    },
    {
      id: "pkg-sat-1",
      vendor_id: "vendor-sattvic",
      package_name: "Sattvic Cultural Lunch Combo",
      description: "100% pure veg with dedicated no-onion, no-garlic Jain serving containers.",
      menu_items: ["Peas & Saffron Pulao", "Shahi Paneer (Jain option)", "Phulka Roti (3 pcs)", "Dal Fry", "Fresh Salad", "Kesar Rasmalai"],
      price_per_person: 118,
      minimum_quantity: 50,
      dietary_options: ["Pure Vegetarian", "Jain Food"],
      meal_types: ["Lunch", "Dinner"],
    },
    {
      id: "pkg-sat-2",
      vendor_id: "vendor-sattvic",
      package_name: "Sattvic High-Tea & Snacks Pack",
      description: "Dry snacks box for workshops & department events.",
      menu_items: ["Khaman Dhokla (3 pcs)", "Jain Samosa (1 pc)", "Masala Chai / Coffee", "Kaju Katli (1 pc)"],
      price_per_person: 115,
      minimum_quantity: 40,
      dietary_options: ["Pure Vegetarian", "Jain Food"],
      meal_types: ["Evening snacks", "High tea"],
    },
    {
      id: "pkg-dak-1",
      vendor_id: "vendor-dakshin",
      package_name: "Dakshin Workshop Breakfast Box",
      description: "Idli, medu vada, upma, sambar & two chutneys packed hot.",
      menu_items: ["Steamed Idli (3 pcs)", "Medu Vada (1 pc)", "Rava Kesari", "Hot Sambar", "Coconut & Tomato Chutney"],
      price_per_person: 95,
      minimum_quantity: 30,
      dietary_options: ["Pure Vegetarian", "Vegan"],
      meal_types: ["Breakfast", "Evening snacks"],
    },
    {
      id: "pkg-dak-2",
      vendor_id: "vendor-dakshin",
      package_name: "South Indian Mini-Meal Buffet",
      description: "Bisibele bath, curd rice, masala dosa/uttapam, papad & payasam.",
      menu_items: ["Bisibele Bath", "Curd Rice", "Mini Masala Uttapam", "Appalam & Pickle", "Semiya Payasam"],
      price_per_person: 125,
      minimum_quantity: 50,
      dietary_options: ["Pure Vegetarian", "Jain Food"],
      meal_types: ["Lunch", "Dinner"],
    },
    {
      id: "pkg-sah-1",
      vendor_id: "vendor-sahyadri",
      package_name: "Sahyadri Campus Fest Buffet",
      description: "Rich Maharashtrian & North Indian menu suited for 150–500 guests.",
      menu_items: ["Masala Bhat", "Paneer Kolhapuri", "Chana Masala", "Chapati / Puri", "Koshimbir", "Puran Poli / Gulab Jamun"],
      price_per_person: 120,
      minimum_quantity: 100,
      dietary_options: ["Pure Vegetarian", "Jain Food"],
      meal_types: ["Lunch", "Dinner"],
    },
    {
      id: "pkg-wok-1",
      vendor_id: "vendor-wokspice",
      package_name: "Hackathon Midnight Fuel Combo",
      description: "Veg fried rice, hakka noodles, dry manchurian & spring roll box.",
      menu_items: ["Veg Fried Rice", "Veg Hakka Noodles", "Veg Manchurian Gravy", "Crispy Spring Roll (2 pcs)", "Chilli Garlic Sauce"],
      price_per_person: 118,
      minimum_quantity: 40,
      dietary_options: ["Vegetarian", "Jain Option", "Vegan"],
      meal_types: ["Lunch", "Dinner", "Evening snacks"],
    },
    {
      id: "pkg-chow-1",
      vendor_id: "vendor-chowpatty",
      package_name: "Mumbai Fest Street Food Counter",
      description: "Butter pav bhaji (with Jain bhaji counter), veg pulao & gulab jamun.",
      menu_items: ["Mumbai Pav Bhaji (2 Pav)", "Tawa Pulao", "Boondi Raita", "Masala Chaas", "Gulab Jamun"],
      price_per_person: 110,
      minimum_quantity: 50,
      dietary_options: ["Pure Vegetarian", "Jain Food"],
      meal_types: ["Lunch", "Evening snacks", "Dinner"],
    },
    {
      id: "pkg-crust-1",
      vendor_id: "vendor-crust",
      package_name: "Seminar Gourmet Pasta & Panini Box",
      description: "Ideal for guest speakers, placement panels & workshops.",
      menu_items: ["Penne Arrabbiata", "Grilled Herb Panini", "Garlic Bread (2 pcs)", "Chocolate Brownie"],
      price_per_person: 155,
      minimum_quantity: 25,
      dietary_options: ["Vegetarian", "Vegan"],
      meal_types: ["Lunch", "High tea"],
    },
    {
      id: "pkg-mah-1",
      vendor_id: "vendor-maharaja",
      package_name: "Grand Cultural Gala Buffet",
      description: "Multi-cuisine showcase with 2 starters, 2 mains, breads, rice & dessert.",
      menu_items: ["Hara Bhara Kabab", "Paneer Tikka Masala", "Dal Makhani", "Veg Dum Biryani", "Assorted Indian Breads", "Ice Cream / Rasmalai"],
      price_per_person: 160,
      minimum_quantity: 100,
      dietary_options: ["Pure Vegetarian", "Jain Food"],
      meal_types: ["Lunch", "Dinner"],
    },
  ];

  for (const p of packagesData) {
    await dbRun(insertPackageSql, [
      p.id,
      p.vendor_id,
      p.package_name,
      p.description,
      JSON.stringify(p.menu_items),
      p.price_per_person,
      p.minimum_quantity,
      JSON.stringify(p.dietary_options),
      JSON.stringify(p.meal_types),
    ]);
  }

  // 4. Seed Additional Services (Section 13)
  const insertServiceSql = `
    INSERT INTO services (id, vendor_id, partner_name, service_name, category, description, estimated_price, pricing_unit, availability, is_demo)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    ON CONFLICT (id) DO NOTHING
  `;

  const servicesData = [
    ["srv-staff", "vendor-annapurna", "Annapurna Event Crew (Demo)", "Food-Serving Staff (4 Stewards)", "Staffing", "Uniformed stewards for portion control, counter replenishment, and guest assistance for up to 4 hours.", 2400, "per 4-hr shift", "available"],
    ["srv-buffet", "vendor-annapurna", "Annapurna Event Crew (Demo)", "Full Buffet Setup & Chafing Dishes", "Buffet", "Insulated stainless-steel chafing dishes with fuel warmers, serving ladles, and buffet risers.", 1800, "per setup", "available"],
    ["srv-counters", "vendor-chowpatty", "Bombay Chowpatty Counters (Demo)", "Live Food Counters (2 Stations)", "Counters", "Covered live food counter stalls with sneeze guards and electrical/burner setup.", 2500, "per event", "available"],
    ["srv-plates", null, "EcoCampus Supplies (Demo Partner)", "Biodegradable Bagasse Plates (Pack of 100)", "Disposables", "Sturdy 3-compartment sugarcane bagasse plates suitable for hot curries and rice.", 650, "per 100 plates", "available"],
    ["srv-cutlery", null, "EcoCampus Supplies (Demo Partner)", "Birchwood Spoon, Fork & Napkin Kits (100 sets)", "Cutlery", "Individually wrapped eco-friendly wooden cutlery and thick paper napkins.", 450, "per 100 kits", "available"],
    ["srv-equip", "vendor-sahyadri", "Sahyadri Royal Caterers (Demo)", "Serving Equipment & Insulated Cambros", "Equipment", "Heavy-duty thermal food transporters, tongs, and beverage dispensers.", 1200, "per event", "available"],
    ["srv-presentation", "vendor-maharaja", "Grand Maharaja Banquets (Demo)", "Basic Food Presentation & Menu Placards", "Presentation", "Printed dish labels (Vegetarian / Jain clearly marked) and neat buffet styling.", 900, "per event", "on_request"],
    ["srv-tables", "vendor-sahyadri", "Sahyadri Royal Caterers (Demo)", "Table & Counter Arrangements (4 Tables + Cloth)", "Arrangements", "6-ft folding banquet tables with crisp orange/white skirting for campus quads.", 2200, "per 4 tables", "available"],
  ];

  for (const s of servicesData) {
    await dbRun(insertServiceSql, s as (string | number | null)[]);
  }

  // 5. Seed 3 Example Events (Section 21)
  const insertEventSql = `
    INSERT INTO events (
      id, user_id, event_name, event_category, event_date, meal_time, start_time, serving_time,
      college_name, venue, address, city, state, pin_code, map_location,
      attendee_count, min_attendees, max_attendees, vegetarian_count, jain_count, other_dietary,
      total_budget, budget_per_person, cuisines, meal_types, dietary_preferences,
      custom_food_preferences, additional_requirements, special_instructions, status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (id) DO NOTHING
  `;

  // Event 1: Adappt (250 people — matches Competition Demo scenario!)
  await dbRun(insertEventSql, [
    "evt-cultural-250",
    "user-demo-student",
    "Adappt",
    "Cultural event",
    "2026-12-24",
    "Lunch",
    "10:00",
    "13:00",
    "NMIMS's Mukesh Patel School of Technology Management and Engineering",
    "Main Auditorium & JVPD Quadrangle",
    "Bhakti Vedanta Swami Marg, JVPD Scheme, Vile Parle West",
    "Mumbai",
    "Maharashtra",
    "400056",
    "19.1075° N, 72.8373° E · NMIMS MPSTME, Vile Parle West",
    250,
    230,
    265,
    250,
    30,
    "Separate Jain counter clearly labelled for 30 students",
    30000,
    120,
    JSON.stringify(["North Indian", "Multi-cuisine"]),
    JSON.stringify(["Lunch"]),
    JSON.stringify(["Pure vegetarian", "Jain food"]),
    "Mild spice preference, hot gulab jamun dessert",
    JSON.stringify(["Buffet setup", "Serving staff", "Disposable plates and cutlery"]),
    "Ensure Jain food arrives in sealed labelled containers 15 minutes before serving.",
    "planning",
    now,
    now,
  ]);

  // Event 2: Indian Automation Games (150 people)
  await dbRun(insertEventSql, [
    "evt-techfest-150",
    "user-demo-student",
    "Indian Automation Games",
    "Technical festival",
    "2026-12-28",
    "Dinner",
    "09:00",
    "20:30",
    "NMIMS's Mukesh Patel School of Technology Management and Engineering",
    "Robotics & Automation Arena",
    "Bhakti Vedanta Swami Marg, JVPD Scheme, Vile Parle West",
    "Mumbai",
    "Maharashtra",
    "400056",
    "19.1076° N, 72.8371° E · NMIMS MPSTME Robotics Wing",
    150,
    140,
    160,
    130,
    10,
    "20 non-veg or egg option acceptable if packed separately",
    18750,
    125,
    JSON.stringify(["Chinese", "Multi-cuisine"]),
    JSON.stringify(["Dinner"]),
    JSON.stringify(["Pure vegetarian", "Jain food"]),
    "Easy-to-eat meal boxes near competition bays",
    JSON.stringify(["Food delivery only", "Disposable plates and cutlery"]),
    "Deliver to JVPD Main Gate security desk; call organiser on arrival.",
    "booked",
    now,
    now,
  ]);

  // Event 3: BuildAndGrow AI Hackathon (60 people)
  await dbRun(insertEventSql, [
    "evt-workshop-60",
    "user-demo-student",
    "BuildAndGrow AI Hackathon",
    "Hackathon",
    "2026-12-20",
    "Breakfast",
    "09:30",
    "11:00",
    "NMIMS's Mukesh Patel School of Technology Management and Engineering",
    "Computer Labs & Seminar Hall 302",
    "Bhakti Vedanta Swami Marg, JVPD Scheme, Vile Parle West",
    "Mumbai",
    "Maharashtra",
    "400056",
    "19.1073° N, 72.8375° E · NMIMS MPSTME Academic Wing",
    60,
    55,
    65,
    60,
    5,
    "Include filter coffee/tea flasks",
    6000,
    100,
    JSON.stringify(["South Indian", "Street food"]),
    JSON.stringify(["Breakfast", "High tea"]),
    JSON.stringify(["Pure vegetarian", "Jain food"]),
    "Fresh hot sambar and coconut chutney",
    JSON.stringify(["Food delivery only", "Disposable plates and cutlery"]),
    "Completed hackathon breakfast order.",
    "completed",
    now,
    now,
  ]);

  // 6. Seed Shortlists
  const insertShortlistSql = `
    INSERT INTO shortlists (id, user_id, event_id, vendor_id, created_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (id) DO NOTHING
  `;
  await dbRun(insertShortlistSql, ["sh-1", "user-demo-student", "evt-cultural-250", "vendor-annapurna", now]);
  await dbRun(insertShortlistSql, ["sh-2", "user-demo-student", "evt-cultural-250", "vendor-sattvic", now]);
  await dbRun(insertShortlistSql, ["sh-3", "user-demo-student", "evt-cultural-250", "vendor-sahyadri", now]);

  // 7. Seed Quotations
  const insertQuotationSql = `
    INSERT INTO quotations (
      id, event_id, vendor_id, user_id, event_name, vendor_name, event_date, delivery_time, venue,
      quantity, vegetarian_count, jain_count, budget_per_person, menu, price_per_plate,
      food_subtotal, delivery_charges, additional_service_charges, taxes, total_amount,
      advance_payment, balance_payment, selected_services, special_instructions, vendor_notes,
      validity_date, terms, status, is_simulated, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    ON CONFLICT (id) DO NOTHING
  `;

  await dbRun(insertQuotationSql, [
    "qt-cultural-anna",
    "evt-cultural-250",
    "vendor-annapurna",
    "user-demo-student",
    "Adappt",
    "Annapurna Campus Kitchens (Demo)",
    "2026-12-24",
    "12:45",
    "Main Auditorium & JVPD Quadrangle, NMIMS MPSTME Mumbai",
    250,
    250,
    30,
    120,
    JSON.stringify([
      { name: "Vegetable Pulao", category: "Rice" },
      { name: "Paneer Butter Masala", category: "Main Course" },
      { name: "Tawa Roti (2 pcs per plate)", category: "Breads" },
      { name: "Fresh Kachumber Salad", category: "Accompaniment" },
      { name: "Hot Gulab Jamun (1 pc)", category: "Dessert" },
      { name: "Separate 30-pax Jain Meal Batch (No Onion/Garlic)", category: "Dietary Special" },
    ]),
    108,
    27000,
    0,
    1800,
    1440,
    30240,
    9072,
    21168,
    JSON.stringify(["Full Buffet Setup & Chafing Dishes"]),
    "Please keep Jain trays completely separate with clear placards.",
    "Simulated demo vendor quote: Free campus delivery offered for 250+ plates. Dedicated Jain containers confirmed.",
    "2026-12-22",
    "30% simulated advance to confirm slot; remaining 70% on delivery. Final headcount lock 24 hrs prior.",
    "received",
    now,
    now,
  ]);

  await dbRun(insertQuotationSql, [
    "qt-techfest-wok",
    "evt-techfest-150",
    "vendor-wokspice",
    "user-demo-student",
    "Indian Automation Games",
    "Wok & Spice Campus Bulk (Demo)",
    "2026-12-28",
    "20:15",
    "Robotics & Automation Arena, NMIMS MPSTME Mumbai",
    150,
    150,
    10,
    125,
    JSON.stringify([
      { name: "Veg Fried Rice", category: "Main" },
      { name: "Veg Hakka Noodles", category: "Main" },
      { name: "Veg Manchurian Gravy", category: "Side" },
      { name: "Jain Manchurian & Rice Box (10 packs)", category: "Dietary Special" },
    ]),
    118,
    17700,
    400,
    0,
    905,
    19005,
    5700,
    13305,
    JSON.stringify(["Biodegradable Bagasse Plates (Pack of 100)"]),
    "Deliver hot before 8:15 PM.",
    "Simulated demo quotation accepted for hackathon dinner.",
    "2026-12-26",
    "Standard demo bulk terms.",
    "accepted",
    now,
    now,
  ]);

  // 8. Seed Bookings & Tracking
  const insertBookingSql = `
    INSERT INTO bookings (
      id, event_id, vendor_id, quotation_id, user_id, booking_reference,
      event_name, event_date, serving_time, venue, vendor_name, vendor_phone,
      confirmed_menu, attendee_count, vegetarian_count, jain_count, selected_services,
      price_per_plate, food_subtotal, delivery_charges, service_charges, taxes,
      total_amount, payment_method, payment_status, booking_status, is_simulated, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    ON CONFLICT (id) DO NOTHING
  `;

  await dbRun(insertBookingSql, [
    "bk-techfest-150",
    "evt-techfest-150",
    "vendor-wokspice",
    "qt-techfest-wok",
    "user-demo-student",
    "SPM-2026-7842",
    "Indian Automation Games",
    "2026-12-28",
    "20:30",
    "Robotics & Automation Arena, NMIMS MPSTME Mumbai",
    "Wok & Spice Campus Bulk (Demo)",
    "+91 98201 00105",
    JSON.stringify([
      { name: "Veg Fried Rice", category: "Main" },
      { name: "Veg Hakka Noodles", category: "Main" },
      { name: "Veg Manchurian Gravy", category: "Side" },
      { name: "Jain Manchurian & Rice Box (10 packs)", category: "Dietary Special" },
    ]),
    150,
    150,
    10,
    JSON.stringify(["Disposable plates and cutlery"]),
    118,
    17700,
    400,
    0,
    905,
    19005,
    "upi",
    "simulated_paid",
    "vendor_preparing",
    now,
  ]);

  await dbRun(insertBookingSql, [
    "bk-workshop-60",
    "evt-workshop-60",
    "vendor-dakshin",
    "qt-workshop-dak",
    "user-demo-student",
    "SPM-2026-6410",
    "BuildAndGrow AI Hackathon",
    "2026-12-20",
    "11:00",
    "Computer Labs & Seminar Hall 302, NMIMS MPSTME Mumbai",
    "Dakshin Feast Express (Demo)",
    "+91 98201 00103",
    JSON.stringify([
      { name: "Steamed Idli (3 pcs)", category: "Breakfast" },
      { name: "Medu Vada (1 pc)", category: "Breakfast" },
      { name: "Hot Sambar & Chutneys", category: "Accompaniment" },
      { name: "Filter Coffee Flasks", category: "Beverage" },
    ]),
    60,
    60,
    5,
    JSON.stringify(["Disposable plates and cutlery"]),
    95,
    5700,
    250,
    0,
    298,
    6248,
    "pay_on_terms",
    "simulated_paid",
    "order_delivered",
    now,
  ]);

  const insertTrackingSql = `
    INSERT INTO tracking (id, booking_id, stage, status_label, description, timestamp, is_simulated)
    VALUES (?, ?, ?, ?, ?, ?, 1)
    ON CONFLICT (id) DO NOTHING
  `;

  await dbRun(insertTrackingSql, ["trk-1", "bk-techfest-150", "booking_confirmed", "Booking Confirmed", "Simulated bulk booking confirmed with Wok & Spice Campus Bulk (Demo).", now]);
  await dbRun(insertTrackingSql, ["trk-2", "bk-techfest-150", "vendor_preparing", "Vendor Preparing Order", "Kitchen prep scheduled and ingredients allocated for 150 meal boxes.", now]);

  await dbRun(insertTrackingSql, ["trk-3", "bk-workshop-60", "booking_confirmed", "Booking Confirmed", "Simulated booking confirmed with Dakshin Feast Express (Demo).", now]);
  await dbRun(insertTrackingSql, ["trk-4", "bk-workshop-60", "order_delivered", "Order Delivered", "All 60 breakfast boxes and coffee flasks delivered to Room 302.", now]);

  // 9. Seed Reviews (for vendor profiles)
  const insertReviewSql = `
    INSERT INTO reviews (
      id, booking_id, vendor_id, user_id, user_name, college, event_name,
      food_quality, taste, quantity, timeliness, pricing_transparency, vendor_coordination,
      overall_rating, tags, feedback, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (id) DO NOTHING
  `;

  await dbRun(insertReviewSql, [
    "rev-1",
    "bk-workshop-60",
    "vendor-dakshin",
    "user-demo-student",
    "Aarav Mehta",
    "NMIMS MPSTME Mumbai",
    "BuildAndGrow AI Hackathon",
    5, 5, 5, 5, 4, 5, 4.8,
    JSON.stringify(["On-time delivery", "Hot & fresh", "Generous portions"]),
    "Idlis and sambar arrived steaming hot 10 minutes before the BuildAndGrow AI Hackathon morning break. Everyone loved the chutneys!",
    now,
  ]);

  await dbRun(insertReviewSql, [
    "rev-2",
    "bk-techfest-150",
    "vendor-annapurna",
    "user-demo-committee",
    "Sneha Kulkarni",
    "COEP Technological University",
    "MindSpark Annual Tech Meet",
    5, 5, 4, 5, 5, 5, 4.8,
    JSON.stringify(["Dedicated Jain arrangement", "Transparent pricing", "Great coordination"]),
    "Handled 280 plates smoothly with a clearly separated Jain counter. No confusion during peak lunch rush.",
    now,
  ]);

  // 10. Seed Notifications
  const insertNotifSql = `
    INSERT INTO notifications (id, user_id, title, message, type, link, is_read, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (id) DO NOTHING
  `;

  await dbRun(insertNotifSql, [
    "notif-1",
    "user-demo-student",
    "New quotation received",
    "Annapurna Campus Kitchens (Demo) sent an itemised quote of ₹108/plate for Adappt.",
    "success",
    "/quotations",
    0,
    now,
  ]);
  await dbRun(insertNotifSql, [
    "notif-2",
    "user-demo-student",
    "Preparation started for Indian Automation Games",
    "Wok & Spice Campus Bulk (Demo) moved booking SPM-2026-7842 to Vendor Preparing Order (simulated).",
    "info",
    "/bookings",
    0,
    now,
  ]);
  await dbRun(insertNotifSql, [
    "notif-3",
    "user-demo-student",
    "AI Food Planner ready",
    "Try generating a structured ₹30,000 Adappt food plan for 250 attendees.",
    "ai",
    "/ai-planner",
    1,
    now,
  ]);
}
