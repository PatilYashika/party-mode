export type UserRole =
  | "student_organiser"
  | "committee_member"
  | "event_coordinator"
  | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  college: string;
  college_location: string;
  department: string;
  year_of_study: string;
  committee_name: string;
  role: UserRole;
  created_at: string;
}

export type EventStatus =
  | "draft"
  | "planning"
  | "quotations_requested"
  | "booked"
  | "completed";

export interface PartyEvent {
  id: string;
  user_id: string;
  event_name: string;
  event_category: string;
  event_date: string;
  meal_time: string;
  start_time: string;
  serving_time: string;
  college_name: string;
  venue: string;
  address: string;
  city: string;
  state: string;
  pin_code: string;
  map_location: string;
  attendee_count: number;
  min_attendees: number;
  max_attendees: number;
  vegetarian_count: number;
  jain_count: number;
  other_dietary: string;
  total_budget: number;
  budget_per_person: number;
  cuisines: string[];
  meal_types: string[];
  dietary_preferences: string[];
  custom_food_preferences: string;
  additional_requirements: string[];
  special_instructions: string;
  status: EventStatus;
  created_at: string;
  updated_at: string;
}

export interface VendorPackage {
  id: string;
  vendor_id: string;
  package_name: string;
  description: string;
  menu_items: string[];
  price_per_person: number;
  minimum_quantity: number;
  dietary_options: string[];
  meal_types: string[];
}

export interface Vendor {
  id: string;
  business_name: string;
  tagline: string;
  description: string;
  image_url: string;
  gallery_urls: string[];
  location: string;
  city: string;
  cuisines: string[];
  rating: number;
  review_count: number;
  price_per_plate_min: number;
  price_per_plate_max: number;
  minimum_order: number;
  maximum_capacity: number;
  advance_booking_days: number;
  preparation_time_hours: number;
  delivery_radius_km: number;
  delivery_distance_km: number;
  dietary_options: string[];
  has_vegetarian: boolean;
  has_jain: boolean;
  has_vegan: boolean;
  buffet_setup_available: boolean;
  serving_staff_available: boolean;
  disposable_cutlery_available: boolean;
  food_tasting_available: boolean;
  tasting_charge: number;
  availability_status: "available" | "limited" | "unverified";
  listing_type: "event_ready_partner" | "swiggy_discovery";
  event_ready_status: boolean;
  capacity_verified: boolean;
  dietary_confirmed: boolean;
  additional_services_available: boolean;
  verification_note: string;
  contact_person: string;
  contact_phone: string;
  is_demo: boolean;
  packages?: VendorPackage[];
}

export interface ShortlistItem {
  id: string;
  user_id: string;
  event_id: string;
  vendor_id: string;
  created_at: string;
  vendor?: Vendor;
  event?: PartyEvent;
}

export type QuotationStatus =
  | "draft"
  | "sent"
  | "received"
  | "under_review"
  | "accepted"
  | "rejected"
  | "expired";

export interface QuotationMenuItem {
  name: string;
  category: string;
  notes?: string;
}

export interface Quotation {
  id: string;
  event_id: string;
  vendor_id: string;
  user_id: string;
  event_name: string;
  vendor_name: string;
  event_date: string;
  delivery_time: string;
  venue: string;
  quantity: number;
  vegetarian_count: number;
  jain_count: number;
  budget_per_person: number;
  menu: QuotationMenuItem[];
  price_per_plate: number;
  food_subtotal: number;
  delivery_charges: number;
  additional_service_charges: number;
  taxes: number;
  total_amount: number;
  advance_payment: number;
  balance_payment: number;
  selected_services: string[];
  special_instructions: string;
  vendor_notes: string;
  validity_date: string;
  terms: string;
  status: QuotationStatus;
  is_simulated: boolean;
  created_at: string;
  updated_at: string;
}

export type TastingStatus =
  | "requested"
  | "awaiting_confirmation"
  | "confirmed"
  | "completed"
  | "cancelled";

export interface FoodTasting {
  id: string;
  event_id: string;
  vendor_id: string;
  user_id: string;
  vendor_name: string;
  event_name: string;
  sample_dishes: string[];
  preferred_date: string;
  preferred_time: string;
  sample_charge: number;
  status: TastingStatus;
  notes: string;
  is_simulated: boolean;
  created_at: string;
}

export interface EventServiceItem {
  id: string;
  vendor_id: string | null;
  partner_name: string;
  service_name: string;
  category: string;
  description: string;
  estimated_price: number;
  pricing_unit: string;
  availability: "available" | "on_request" | "limited";
  is_demo: boolean;
}

export type TrackingStageKey =
  | "booking_confirmed"
  | "vendor_preparing"
  | "preparation_completed"
  | "order_dispatched"
  | "delivery_partner_assigned"
  | "order_arriving"
  | "order_delivered";

export interface Booking {
  id: string;
  event_id: string;
  vendor_id: string;
  quotation_id: string;
  user_id: string;
  booking_reference: string;
  event_name: string;
  event_date: string;
  serving_time: string;
  venue: string;
  vendor_name: string;
  vendor_phone: string;
  confirmed_menu: QuotationMenuItem[];
  attendee_count: number;
  vegetarian_count: number;
  jain_count: number;
  selected_services: string[];
  price_per_plate: number;
  food_subtotal: number;
  delivery_charges: number;
  service_charges: number;
  taxes: number;
  total_amount: number;
  payment_method: "upi" | "card" | "netbanking" | "pay_on_terms";
  payment_status: "simulated_paid" | "pay_on_terms" | "pending";
  booking_status: TrackingStageKey;
  is_simulated: boolean;
  created_at: string;
}

export interface TrackingEntry {
  id: string;
  booking_id: string;
  stage: TrackingStageKey;
  status_label: string;
  description: string;
  timestamp: string;
  is_simulated: boolean;
}

export interface Review {
  id: string;
  booking_id: string;
  vendor_id: string;
  user_id: string;
  user_name: string;
  college: string;
  event_name: string;
  food_quality: number;
  taste: number;
  quantity: number;
  timeliness: number;
  pricing_transparency: number;
  vendor_coordination: number;
  overall_rating: number;
  tags: string[];
  feedback: string;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: "info" | "success" | "warning" | "ai";
  link: string;
  is_read: boolean;
  created_at: string;
}

export interface AIFoodPlanResult {
  summary: string;
  extracted: {
    eventName: string;
    attendees: number;
    budgetPerPerson: number;
    totalBudget: number;
    mealType: string;
    cuisines: string[];
    vegetarianCount: number;
    jainCount: number;
    missingDetails: string[];
  };
  suggestedMenu: {
    category: string;
    item: string;
    portionEstimate: string;
    notes?: string;
  }[];
  jainArrangement: string;
  costEstimate: {
    estimatedPerPlate: number;
    illustrativePackageTotal: number;
    estimatedRemainingBudget: number;
    withinBudget: boolean;
    disclaimer: string;
  };
  alternativeSuggestion?: string;
  recommendedVendors: {
    vendorId: string;
    businessName: string;
    packageName: string;
    pricePerPerson: number;
    estimatedTotal: number;
    reasons: {
      budgetMatch: string;
      menuMatch: string;
      dietaryConfirmation: string;
      capacityConfirmation: string;
      requiresVendorConfirmation: string;
    };
  }[];
  followUpQuestions: string[];
  engineMode: "llm" | "deterministic_demo";
}
