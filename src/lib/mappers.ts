import type {
  AppNotification,
  Booking,
  EventServiceItem,
  FoodTasting,
  PartyEvent,
  Quotation,
  Review,
  TrackingEntry,
  User,
  Vendor,
  VendorPackage,
} from "./types";

function parseJson<T>(val: unknown, fallback: T): T {
  if (typeof val !== "string") return fallback;
  try {
    return JSON.parse(val) as T;
  } catch {
    return fallback;
  }
}

function asIso(val: unknown): string {
  if (val instanceof Date) return val.toISOString();
  return String(val ?? "");
}

export function mapUser(row: Record<string, unknown>): User {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    phone: String(row.phone),
    college: String(row.college),
    college_location: String(row.college_location),
    department: String(row.department),
    year_of_study: String(row.year_of_study),
    committee_name: String(row.committee_name),
    role: row.role as User["role"],
    created_at: asIso(row.created_at),
  };
}

export function mapEvent(row: Record<string, unknown>): PartyEvent {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    event_name: String(row.event_name),
    event_category: String(row.event_category),
    event_date: String(row.event_date),
    meal_time: String(row.meal_time),
    start_time: String(row.start_time),
    serving_time: String(row.serving_time),
    college_name: String(row.college_name),
    venue: String(row.venue),
    address: String(row.address),
    city: String(row.city),
    state: String(row.state),
    pin_code: String(row.pin_code),
    map_location: String(row.map_location),
    attendee_count: Number(row.attendee_count),
    min_attendees: Number(row.min_attendees),
    max_attendees: Number(row.max_attendees),
    vegetarian_count: Number(row.vegetarian_count),
    jain_count: Number(row.jain_count),
    other_dietary: String(row.other_dietary),
    total_budget: Number(row.total_budget),
    budget_per_person: Number(row.budget_per_person),
    cuisines: parseJson<string[]>(row.cuisines, []),
    meal_types: parseJson<string[]>(row.meal_types, []),
    dietary_preferences: parseJson<string[]>(row.dietary_preferences, []),
    custom_food_preferences: String(row.custom_food_preferences),
    additional_requirements: parseJson<string[]>(row.additional_requirements, []),
    special_instructions: String(row.special_instructions),
    status: row.status as PartyEvent["status"],
    created_at: asIso(row.created_at),
    updated_at: asIso(row.updated_at),
  };
}

export function mapPackage(row: Record<string, unknown>): VendorPackage {
  return {
    id: String(row.id),
    vendor_id: String(row.vendor_id),
    package_name: String(row.package_name),
    description: String(row.description),
    menu_items: parseJson<string[]>(row.menu_items, []),
    price_per_person: Number(row.price_per_person),
    minimum_quantity: Number(row.minimum_quantity),
    dietary_options: parseJson<string[]>(row.dietary_options, []),
    meal_types: parseJson<string[]>(row.meal_types, []),
  };
}

export function mapVendor(row: Record<string, unknown>, packages?: VendorPackage[]): Vendor {
  return {
    id: String(row.id),
    business_name: String(row.business_name),
    tagline: String(row.tagline),
    description: String(row.description),
    image_url: String(row.image_url),
    gallery_urls: parseJson<string[]>(row.gallery_urls, []),
    location: String(row.location),
    city: String(row.city),
    cuisines: parseJson<string[]>(row.cuisines, []),
    rating: Number(row.rating),
    review_count: Number(row.review_count),
    price_per_plate_min: Number(row.price_per_plate_min),
    price_per_plate_max: Number(row.price_per_plate_max),
    minimum_order: Number(row.minimum_order),
    maximum_capacity: Number(row.maximum_capacity),
    advance_booking_days: Number(row.advance_booking_days),
    preparation_time_hours: Number(row.preparation_time_hours),
    delivery_radius_km: Number(row.delivery_radius_km),
    delivery_distance_km: Number(row.delivery_distance_km),
    dietary_options: parseJson<string[]>(row.dietary_options, []),
    has_vegetarian: Boolean(row.has_vegetarian),
    has_jain: Boolean(row.has_jain),
    has_vegan: Boolean(row.has_vegan),
    buffet_setup_available: Boolean(row.buffet_setup_available),
    serving_staff_available: Boolean(row.serving_staff_available),
    disposable_cutlery_available: Boolean(row.disposable_cutlery_available),
    food_tasting_available: Boolean(row.food_tasting_available),
    tasting_charge: Number(row.tasting_charge),
    availability_status: row.availability_status as Vendor["availability_status"],
    listing_type: row.listing_type as Vendor["listing_type"],
    event_ready_status: Boolean(row.event_ready_status),
    capacity_verified: Boolean(row.capacity_verified),
    dietary_confirmed: Boolean(row.dietary_confirmed),
    additional_services_available: Boolean(row.additional_services_available),
    verification_note: String(row.verification_note),
    contact_person: String(row.contact_person),
    contact_phone: String(row.contact_phone),
    is_demo: Boolean(row.is_demo),
    packages,
  };
}

export function mapQuotation(row: Record<string, unknown>): Quotation {
  return {
    id: String(row.id),
    event_id: String(row.event_id),
    vendor_id: String(row.vendor_id),
    user_id: String(row.user_id),
    event_name: String(row.event_name),
    vendor_name: String(row.vendor_name),
    event_date: String(row.event_date),
    delivery_time: String(row.delivery_time),
    venue: String(row.venue),
    quantity: Number(row.quantity),
    vegetarian_count: Number(row.vegetarian_count),
    jain_count: Number(row.jain_count),
    budget_per_person: Number(row.budget_per_person),
    menu: parseJson(row.menu, []),
    price_per_plate: Number(row.price_per_plate),
    food_subtotal: Number(row.food_subtotal),
    delivery_charges: Number(row.delivery_charges),
    additional_service_charges: Number(row.additional_service_charges),
    taxes: Number(row.taxes),
    total_amount: Number(row.total_amount),
    advance_payment: Number(row.advance_payment),
    balance_payment: Number(row.balance_payment),
    selected_services: parseJson<string[]>(row.selected_services, []),
    special_instructions: String(row.special_instructions),
    vendor_notes: String(row.vendor_notes),
    validity_date: String(row.validity_date),
    terms: String(row.terms),
    status: row.status as Quotation["status"],
    is_simulated: Boolean(row.is_simulated),
    created_at: asIso(row.created_at),
    updated_at: asIso(row.updated_at),
  };
}

export function mapTasting(row: Record<string, unknown>): FoodTasting {
  return {
    id: String(row.id),
    event_id: String(row.event_id),
    vendor_id: String(row.vendor_id),
    user_id: String(row.user_id),
    vendor_name: String(row.vendor_name),
    event_name: String(row.event_name),
    sample_dishes: parseJson<string[]>(row.sample_dishes, []),
    preferred_date: String(row.preferred_date),
    preferred_time: String(row.preferred_time),
    sample_charge: Number(row.sample_charge),
    status: row.status as FoodTasting["status"],
    notes: String(row.notes),
    is_simulated: Boolean(row.is_simulated),
    created_at: String(row.created_at),
  };
}

export function mapService(row: Record<string, unknown>): EventServiceItem {
  return {
    id: String(row.id),
    vendor_id: row.vendor_id ? String(row.vendor_id) : null,
    partner_name: String(row.partner_name),
    service_name: String(row.service_name),
    category: String(row.category),
    description: String(row.description),
    estimated_price: Number(row.estimated_price),
    pricing_unit: String(row.pricing_unit),
    availability: row.availability as EventServiceItem["availability"],
    is_demo: Boolean(row.is_demo),
  };
}

export function mapBooking(row: Record<string, unknown>): Booking {
  return {
    id: String(row.id),
    event_id: String(row.event_id),
    vendor_id: String(row.vendor_id),
    quotation_id: String(row.quotation_id),
    user_id: String(row.user_id),
    booking_reference: String(row.booking_reference),
    event_name: String(row.event_name),
    event_date: String(row.event_date),
    serving_time: String(row.serving_time),
    venue: String(row.venue),
    vendor_name: String(row.vendor_name),
    vendor_phone: String(row.vendor_phone),
    confirmed_menu: parseJson(row.confirmed_menu, []),
    attendee_count: Number(row.attendee_count),
    vegetarian_count: Number(row.vegetarian_count),
    jain_count: Number(row.jain_count),
    selected_services: parseJson<string[]>(row.selected_services, []),
    price_per_plate: Number(row.price_per_plate),
    food_subtotal: Number(row.food_subtotal),
    delivery_charges: Number(row.delivery_charges),
    service_charges: Number(row.service_charges),
    taxes: Number(row.taxes),
    total_amount: Number(row.total_amount),
    payment_method: row.payment_method as Booking["payment_method"],
    payment_status: row.payment_status as Booking["payment_status"],
    booking_status: row.booking_status as Booking["booking_status"],
    is_simulated: Boolean(row.is_simulated),
    created_at: asIso(row.created_at),
  };
}

export function mapTracking(row: Record<string, unknown>): TrackingEntry {
  return {
    id: String(row.id),
    booking_id: String(row.booking_id),
    stage: row.stage as TrackingEntry["stage"],
    status_label: String(row.status_label),
    description: String(row.description),
    timestamp: asIso(row.timestamp),
    is_simulated: Boolean(row.is_simulated),
  };
}

export function mapReview(row: Record<string, unknown>): Review {
  return {
    id: String(row.id),
    booking_id: String(row.booking_id),
    vendor_id: String(row.vendor_id),
    user_id: String(row.user_id),
    user_name: String(row.user_name),
    college: String(row.college),
    event_name: String(row.event_name),
    food_quality: Number(row.food_quality),
    taste: Number(row.taste),
    quantity: Number(row.quantity),
    timeliness: Number(row.timeliness),
    pricing_transparency: Number(row.pricing_transparency),
    vendor_coordination: Number(row.vendor_coordination),
    overall_rating: Number(row.overall_rating),
    tags: parseJson<string[]>(row.tags, []),
    feedback: String(row.feedback),
    created_at: asIso(row.created_at),
  };
}

export function mapNotification(row: Record<string, unknown>): AppNotification {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    title: String(row.title),
    message: String(row.message),
    type: row.type as AppNotification["type"],
    link: String(row.link),
    is_read: Boolean(row.is_read),
    created_at: asIso(row.created_at),
  };
}
