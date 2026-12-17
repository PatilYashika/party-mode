import { dbAll } from "./db";
import { mapPackage, mapVendor } from "./mappers";
import type { AIFoodPlanResult, PartyEvent, Vendor, VendorPackage } from "./types";

function extractNumbers(prompt: string, event?: PartyEvent | null) {
  const lower = prompt.toLowerCase();

  // Attendees extraction
  let attendees = event?.attendee_count || 0;
  const attMatch =
    lower.match(/(\d+)\s*(?:students|attendees|people|guests|pax|members)/i) ||
    lower.match(/for\s*(\d+)/i);
  if (attMatch) {
    attendees = Math.max(10, Math.min(2000, parseInt(attMatch[1], 10)));
  }
  if (!attendees) attendees = 150;

  // Budget extraction
  let budgetPerPerson = event?.budget_per_person || 0;
  let totalBudget = event?.total_budget || 0;

  const ppMatch = lower.match(/(?:₹|rs\.?|inr)?\s*(\d{2,4})\s*(?:per\s*(?:person|plate|head|student)|\/plate|\/person|pp)/i);
  const totalMatch = lower.match(/(?:total\s*budget|budget\s*(?:is|of)?)\s*(?:₹|rs\.?|inr)?\s*([\d,]{4,7})/i);

  if (ppMatch) {
    budgetPerPerson = parseInt(ppMatch[1], 10);
  }
  if (totalMatch && !ppMatch) {
    totalBudget = parseInt(totalMatch[1].replace(/,/g, ""), 10);
  }

  if (budgetPerPerson > 0 && (!totalMatch || ppMatch)) {
    totalBudget = attendees * budgetPerPerson;
  } else if (totalBudget > 0 && budgetPerPerson === 0) {
    budgetPerPerson = Math.round(totalBudget / attendees);
  } else if (budgetPerPerson === 0 && totalBudget === 0) {
    budgetPerPerson = 120;
    totalBudget = attendees * 120;
  }

  // Jain count
  let jainCount = event?.jain_count || 0;
  const jainMatch = lower.match(/jain(?:\s+food|\s+meals?)?\s*(?:for)?\s*(\d+)/i) || lower.match(/(\d+)\s*jain/i);
  if (jainMatch) {
    jainCount = Math.min(attendees, parseInt(jainMatch[1], 10));
  } else if (lower.includes("jain") && jainCount === 0) {
    jainCount = Math.max(10, Math.round(attendees * 0.12));
  }

  // Veg count
  const isPureVeg =
    lower.includes("veg") ||
    lower.includes("vegetarian") ||
    (event?.dietary_preferences || []).some((d) => d.toLowerCase().includes("veg"));
  const vegetarianCount = isPureVeg ? attendees : event?.vegetarian_count || attendees;

  // Meal type
  let mealType = event?.meal_time || "Lunch";
  if (lower.includes("breakfast")) mealType = "Breakfast";
  else if (lower.includes("high tea") || lower.includes("high-tea")) mealType = "High tea";
  else if (lower.includes("snack")) mealType = "Evening snacks";
  else if (lower.includes("dinner")) mealType = "Dinner";
  else if (lower.includes("lunch")) mealType = "Lunch";

  // Cuisines
  const cuisineKeywords: Record<string, string> = {
    "north indian": "North Indian",
    "south indian": "South Indian",
    "maharashtrian": "Maharashtrian",
    "chinese": "Chinese",
    "indo-chinese": "Chinese",
    "continental": "Continental",
    "italian": "Italian",
    "street food": "Street food",
    "chaat": "Street food",
    "multi-cuisine": "Multi-cuisine",
  };
  const detectedCuisines = new Set<string>(event?.cuisines || []);
  for (const [kw, label] of Object.entries(cuisineKeywords)) {
    if (lower.includes(kw)) detectedCuisines.add(label);
  }
  if (detectedCuisines.size === 0) {
    if (mealType === "Breakfast") detectedCuisines.add("South Indian");
    else detectedCuisines.add("North Indian");
  }

  // Event name
  let eventName = event?.event_name || "College Campus Event";
  if (lower.includes("cultural")) eventName = event?.event_name || "College Cultural Festival";
  else if (lower.includes("hackathon")) eventName = event?.event_name || "Campus Hackathon";
  else if (lower.includes("tech")) eventName = event?.event_name || "Technical Festival";
  else if (lower.includes("workshop")) eventName = event?.event_name || "Department Workshop";
  else if (lower.includes("farewell")) eventName = event?.event_name || "Department Farewell";

  const missingDetails: string[] = [];
  if (!event?.venue && !lower.includes("hall") && !lower.includes("auditorium") && !lower.includes("campus")) {
    missingDetails.push("Exact campus venue & delivery gate");
  }
  if (!event?.event_date && !/\d{4}-\d{2}-\d{2}/.test(prompt)) {
    missingDetails.push("Confirmed event date and serving time");
  }
  if (!lower.includes("buffet") && !lower.includes("box") && !event?.additional_requirements?.length) {
    missingDetails.push("Service format preference (Buffet setup vs meal boxes)");
  }

  return {
    eventName,
    attendees,
    budgetPerPerson,
    totalBudget,
    mealType,
    cuisines: Array.from(detectedCuisines),
    vegetarianCount,
    jainCount,
    missingDetails,
  };
}

function buildSuggestedMenu(
  mealType: string,
  cuisines: string[],
  attendees: number,
  jainCount: number,
  budgetPerPerson: number
) {
  if (mealType === "Breakfast" || cuisines.includes("South Indian")) {
    return [
      { category: "Main", item: "Steamed Idli & Medu Vada", portionEstimate: `${attendees * 3} idlis + ${attendees} vadas (approx. 250g/plate)` },
      { category: "Accompaniment", item: "Hot Sambar & Coconut Chutney", portionEstimate: `${Math.round(attendees * 0.15)} litres sambar` },
      { category: "Sweet / Add-on", item: "Rava Kesari / Poha", portionEstimate: `${Math.round(attendees * 0.1)} kg` },
      { category: "Beverage", item: "Masala Chai / Filter Coffee Flasks", portionEstimate: `${Math.round(attendees * 0.12)} litres` },
      ...(jainCount > 0
        ? [{ category: "Jain Batch", item: `Dedicated No-Onion/No-Garlic Sambar & Idli (${jainCount} packs)`, portionEstimate: `${jainCount} sealed boxes` }]
        : []),
    ];
  }

  if (mealType === "Evening snacks" || mealType === "High tea" || cuisines.includes("Street food")) {
    return [
      { category: "Hot Snack", item: "Punjabi Samosa / Masala Pav Bhaji", portionEstimate: `${attendees * 2} pcs / ${attendees} plates` },
      { category: "Savory", item: "Khaman Dhokla / Veg Sandwich", portionEstimate: `${attendees * 2} pcs` },
      { category: "Beverage", item: "Masala Chai & Lemon Mint Cooler", portionEstimate: `${Math.round(attendees * 0.15)} litres` },
      ...(jainCount > 0
        ? [{ category: "Jain Batch", item: `Separate Jain Snack Packs (${jainCount} attendees)`, portionEstimate: `${jainCount} sealed boxes` }]
        : []),
    ];
  }

  if (cuisines.includes("Chinese")) {
    return [
      { category: "Rice / Noodles", item: "Veg Fried Rice & Hakka Noodles", portionEstimate: `${Math.round(attendees * 0.25)} kg combined` },
      { category: "Main Gravy", item: "Veg Manchurian in Mild Garlic Sauce", portionEstimate: `${Math.round(attendees * 0.14)} kg` },
      { category: "Starter", item: "Crispy Veg Spring Rolls", portionEstimate: `${attendees * 2} pcs` },
      ...(jainCount > 0
        ? [{ category: "Jain Batch", item: `No-Onion/Garlic Jain Manchurian & Rice (${jainCount} pax)`, portionEstimate: `${jainCount} separate trays` }]
        : []),
    ];
  }

  // Classic Cultural Festival Veg Lunch / Dinner
  const premium = budgetPerPerson >= 145;
  return [
    { category: "Rice", item: "Vegetable Pulao", portionEstimate: `${Math.round(attendees * 0.16)} kg (~160g per person)` },
    { category: "Main Curry", item: premium ? "Paneer Tikka Masala + Dal Tadka" : "Paneer Butter Masala", portionEstimate: `${Math.round(attendees * 0.14)} kg (~140g per person)` },
    { category: "Breads", item: "Tawa Roti (2 pcs per person)", portionEstimate: `${attendees * 2} rotis in thermal warmers` },
    { category: "Accompaniment", item: "Fresh Kachumber Salad & Boondi Raita", portionEstimate: `${Math.round(attendees * 0.08)} kg` },
    { category: "Dessert", item: "Hot Gulab Jamun (1 pc per person)", portionEstimate: `${attendees} pieces` },
    ...(jainCount > 0
      ? [{ category: "Dietary Special", item: `Separate Jain Meal Arrangement for ${jainCount} attendees (No Onion, No Garlic, No Root Veg)`, portionEstimate: `${jainCount} sealed portions` }]
      : []),
  ];
}

export async function generateAIFoodPlan(
  prompt: string,
  event?: PartyEvent | null
): Promise<AIFoodPlanResult> {
  const vendorRows = await dbAll(
    "SELECT * FROM vendors WHERE listing_type = 'event_ready_partner'"
  );
  const pkgRows = await dbAll("SELECT * FROM packages");

  const pkgByVendor = new Map<string, VendorPackage[]>();
  for (const r of pkgRows) {
    const p = mapPackage(r);
    const list = pkgByVendor.get(p.vendor_id) || [];
    list.push(p);
    pkgByVendor.set(p.vendor_id, list);
  }

  const vendors: Vendor[] = vendorRows.map((v) =>
    mapVendor(v, pkgByVendor.get(String(v.id)) || [])
  );

  const extracted = extractNumbers(prompt, event);
  const { attendees, budgetPerPerson, totalBudget, mealType, cuisines, jainCount } = extracted;

  // Optionally try real LLM API on server if GEMINI_API_KEY is configured
  // (Never exposed to client; deterministic demo fallback always succeeds)
  let engineMode: "llm" | "deterministic_demo" = "deterministic_demo";
  let llmSummary: string | null = null;

  if (process.env.GEMINI_API_KEY) {
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `You are Swiggy Party Mode AI Food Planner for Indian college events. Summarize a concise 2-sentence practical catering recommendation for: ${prompt}. Event stats: ${attendees} attendees, ₹${budgetPerPerson}/plate, total budget ₹${totalBudget}, ${jainCount} Jain meals, meal: ${mealType}. Note clearly that figures are estimates until confirmed by a vendor.`,
                  },
                ],
              },
            ],
          }),
          signal: AbortSignal.timeout(5000),
        }
      );
      if (resp.ok) {
        const data = (await resp.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[];
        };
        const txt = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (txt) {
          llmSummary = txt;
          engineMode = "llm";
        }
      }
    } catch {
      // Fallback gracefully to deterministic engine
    }
  }

  // Score and match Event-Ready Partners
  const scored = vendors
    .map((v) => {
      const pkgs = v.packages || [];
      const suitablePkg =
        pkgs.find((p) => p.price_per_person <= budgetPerPerson && (!jainCount || v.has_jain)) ||
        pkgs.slice().sort((a, b) => a.price_per_person - b.price_per_person)[0];

      const pricePerPerson = suitablePkg?.price_per_person ?? v.price_per_plate_min;
      const estimatedTotal = pricePerPerson * attendees;
      const capacityOk = v.maximum_capacity >= attendees && v.minimum_order <= attendees;
      const budgetOk = pricePerPerson <= budgetPerPerson;
      const jainOk = jainCount === 0 || v.has_jain;
      const cuisineMatch = v.cuisines.some((c) => cuisines.includes(c));

      let score = 0;
      if (capacityOk) score += 35;
      if (budgetOk) score += 30;
      if (jainOk) score += 20;
      if (cuisineMatch) score += 10;
      score += v.rating * 2;

      return {
        vendor: v,
        pkg: suitablePkg,
        pricePerPerson,
        estimatedTotal,
        capacityOk,
        budgetOk,
        jainOk,
        cuisineMatch,
        score,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const topMatch = scored[0];
  const illustrativeTotal = topMatch ? topMatch.estimatedTotal : attendees * Math.min(budgetPerPerson, 108);
  const estimatedPerPlate = topMatch ? topMatch.pricePerPerson : Math.min(budgetPerPerson, 108);
  const remaining = totalBudget - illustrativeTotal;
  const withinBudget = remaining >= 0;

  const suggestedMenu = buildSuggestedMenu(mealType, cuisines, attendees, jainCount, budgetPerPerson);

  const recommendedVendors = scored.map((item) => ({
    vendorId: item.vendor.id,
    businessName: item.vendor.business_name,
    packageName: item.pkg?.package_name || "Custom Bulk Package",
    pricePerPerson: item.pricePerPerson,
    estimatedTotal: item.estimatedTotal,
    reasons: {
      budgetMatch: item.budgetOk
        ? `Fits within your ₹${budgetPerPerson}/person ceiling (estimated ₹${item.pricePerPerson}/plate, leaving ₹${Math.max(0, totalBudget - item.estimatedTotal).toLocaleString("en-IN")} buffer for buffet/taxes).`
        : `Slightly above ₹${budgetPerPerson}/person by ₹${item.pricePerPerson - budgetPerPerson}/plate; can be trimmed by simplifying dessert or starter.`,
      menuMatch: item.cuisineMatch
        ? `Matches your ${cuisines.join(", ")} preference for ${mealType.toLowerCase()}.`
        : `Offers reliable multi-cuisine / campus crowd-pleaser items adaptable to ${mealType.toLowerCase()}.`,
      dietaryConfirmation:
        jainCount > 0
          ? item.vendor.has_jain
            ? `Demo record shows Jain preparation supported for ${jainCount} attendees (separate batch must still be confirmed on quotation).`
            : `Jain batch is not listed by default — requires explicit vendor confirmation.`
          : `Vegetarian options recorded in vendor profile.`,
      capacityConfirmation: item.capacityOk
        ? `Recorded demo capacity: ${item.vendor.minimum_order}–${item.vendor.maximum_capacity} plates, covering ${attendees} attendees.`
        : `Stated capacity (${item.vendor.minimum_order}–${item.vendor.maximum_capacity}) may need custom batching for ${attendees} attendees.`,
      requiresVendorConfirmation:
        "Exact event-date slot availability, final serving charges, and sealed Jain container counts require vendor quotation confirmation.",
    },
  }));

  const followUpQuestions: string[] = [];
  if (extracted.missingDetails.length > 0) {
    followUpQuestions.push(
      `Could you confirm: ${extracted.missingDetails.join("; ")}?`
    );
  }
  followUpQuestions.push(
    "Would you like to include Buffet Setup (chafing dishes) and Serving Staff in your quotation requests?"
  );
  if (jainCount > 0) {
    followUpQuestions.push(
      `Should the ${jainCount} Jain meals be served at a separate counter or in pre-labelled meal boxes?`
    );
  }

  return {
    summary:
      llmSummary ||
      `Prepared a structured ${mealType.toLowerCase()} plan for ${attendees} attendees (${extracted.eventName}) targeting ₹${budgetPerPerson}/person (₹${totalBudget.toLocaleString("en-IN")} total budget)${jainCount > 0 ? ` with a dedicated Jain arrangement for ${jainCount} students` : ""}. All prices and portion quantities below are illustrative estimates until confirmed by a vendor.`,
    extracted,
    suggestedMenu,
    jainArrangement:
      jainCount > 0
        ? `Dedicated no-onion, no-garlic, no-root-vegetable batch prepared separately for ${jainCount} attendees in clearly marked thermal containers.`
        : "Standard pure vegetarian preparation; add Jain count in your event details if needed.",
    costEstimate: {
      estimatedPerPlate,
      illustrativePackageTotal: illustrativeTotal,
      estimatedRemainingBudget: remaining,
      withinBudget,
      disclaimer:
        "Illustrative estimate only — final per-plate pricing, buffet charges, delivery, and taxes are confirmed via vendor quotation.",
    },
    alternativeSuggestion: withinBudget
      ? undefined
      : `Your target ₹${budgetPerPerson}/person is tight for a full thali. Consider switching to a 1-curry + pulao + gulab jamun combo (around ₹95–₹108/plate) or South Indian mini-meal trays to stay within ₹${totalBudget.toLocaleString("en-IN")}.`,
    recommendedVendors,
    followUpQuestions,
    engineMode,
  };
}
