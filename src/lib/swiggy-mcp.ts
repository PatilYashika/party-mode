import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import {
  SWIGGY_FOOD_MCP_URL,
  getSwiggyOAuthConnectionInfo,
  getValidSwiggyAccessToken,
  refreshSwiggyAccessToken,
} from "./swiggy-oauth";

export interface SwiggyMCPToolInfo {
  name: string;
  description?: string;
  readOnlyHint?: boolean;
}

export interface SwiggyMCPDiscoveryItem {
  mcp_id: string;
  name: string;
  area: string;
  cuisines: string[];
  rating: number;
  avg_cost_for_one: number;
  cost_for_two?: string;
  delivery_time_mins: number;
  distance_km?: number;
  availability_status?: string;
  is_veg_only: boolean;
  image_url?: string;
  sample_menu_items: {
    id?: string;
    name: string;
    price: number;
    is_veg: boolean;
    category: string;
    in_stock?: boolean;
  }[];
  source_mode: "swiggy_mcp_live" | "swiggy_mcp_mock_adapter";
  source_label: string;
  bulk_catering_note: string;
}

export interface SwiggyMCPMenuCategory {
  title: string;
  items: {
    id: string;
    name: string;
    price: number | null;
    is_veg: boolean;
    in_stock: boolean;
    description?: string;
    has_variants?: boolean;
    has_addons?: boolean;
  }[];
}

export interface SwiggyMCPMenuResponse {
  restaurant_id: string;
  restaurant_name: string;
  area?: string;
  is_open?: boolean;
  categories: SwiggyMCPMenuCategory[];
  page: number;
  has_more: boolean;
  source_mode: "swiggy_mcp_live" | "swiggy_mcp_mock_adapter";
  source_label: string;
}

export interface SwiggyMCPLiveCartResponse {
  address_id: string | null;
  restaurant_name: string | null;
  items: {
    menu_item_id: string;
    name: string;
    quantity: number;
    final_price: number;
    is_veg?: boolean;
  }[];
  pricing: {
    item_total: number;
    delivery_charge: number;
    taxes_and_charges: number;
    to_pay: number;
  } | null;
  source_mode: "swiggy_mcp_live";
  read_only_notice: string;
}

export interface SwiggyMCPCartPreview {
  restaurant_id: string;
  restaurant_name: string;
  items: { name: string; qty: number; unit_price: number; line_total: number }[];
  subtotal: number;
  delivery_fee_estimate: number;
  total_estimate: number;
  source_mode: "swiggy_mcp_live" | "swiggy_mcp_mock_adapter";
  limitation_notice: string;
}

const READ_ONLY_FOOD_TOOLS = new Set([
  "get_addresses",
  "search_restaurants",
  "get_restaurant_menu",
  "search_menu",
  "get_food_cart",
  "fetch_food_coupons",
  "get_payment_options",
  "get_food_orders",
  "get_food_order_details",
  "get_food_delivery_status",
  "track_food_order",
]);

const MOCK_SWIGGY_MCP_RESTAURANTS: SwiggyMCPDiscoveryItem[] = [
  {
    mcp_id: "mcp-swiggy-vileparle-01",
    name: "Dakshinayan Express (Swiggy Mock)",
    area: "Juhu / Vile Parle West, Mumbai",
    cuisines: ["South Indian", "Pure Veg"],
    rating: 4.6,
    avg_cost_for_one: 170,
    delivery_time_mins: 24,
    availability_status: "MOCK_DEMO",
    is_veg_only: true,
    sample_menu_items: [
      { name: "Butter Masala Dosa", price: 120, is_veg: true, category: "Dosa" },
      { name: "Idli Vada Sambar Combo", price: 95, is_veg: true, category: "Tiffin" },
      { name: "Filter Coffee Flask (5 cups)", price: 210, is_veg: true, category: "Beverages" },
    ],
    source_mode: "swiggy_mcp_mock_adapter",
    source_label: "Mock MCP Adapter (Swiggy OAuth Not Connected)",
    bulk_catering_note:
      "Mock fallback listing: connect Swiggy OAuth 2.1 above for live restaurant discovery. Does NOT include bulk catering capacity.",
  },
  {
    mcp_id: "mcp-swiggy-andheri-02",
    name: "Urban Tadka Bowl House (Swiggy Mock)",
    area: "Andheri West, Mumbai",
    cuisines: ["North Indian", "Mughlai"],
    rating: 4.4,
    avg_cost_for_one: 210,
    delivery_time_mins: 29,
    availability_status: "MOCK_DEMO",
    is_veg_only: false,
    sample_menu_items: [
      { name: "Paneer Makhani Rice Bowl", price: 185, is_veg: true, category: "Bowls" },
      { name: "Dal Tadka & Jeera Rice Box", price: 155, is_veg: true, category: "Meal Box" },
      { name: "Gulab Jamun (2 pcs)", price: 65, is_veg: true, category: "Dessert" },
    ],
    source_mode: "swiggy_mcp_mock_adapter",
    source_label: "Mock MCP Adapter (Swiggy OAuth Not Connected)",
    bulk_catering_note:
      "Mock fallback listing: standard small-order format only; not an Event-Ready Bulk Partner.",
  },
  {
    mcp_id: "mcp-swiggy-jvpd-03",
    name: "Shiv Sagar Veg Kitchen (Swiggy Mock)",
    area: "JVPD Scheme, Vile Parle West, Mumbai",
    cuisines: ["North Indian", "Street food", "Chinese"],
    rating: 4.5,
    avg_cost_for_one: 175,
    delivery_time_mins: 21,
    availability_status: "MOCK_DEMO",
    is_veg_only: true,
    sample_menu_items: [
      { name: "Mumbai Pav Bhaji Pack", price: 135, is_veg: true, category: "Fast Food" },
      { name: "Jain Veg Pulao & Raita", price: 160, is_veg: true, category: "Rice" },
      { name: "Veg Hakka Noodles", price: 145, is_veg: true, category: "Chinese" },
    ],
    source_mode: "swiggy_mcp_mock_adapter",
    source_label: "Mock MCP Adapter (Swiggy OAuth Not Connected)",
    bulk_catering_note:
      "Mock fallback listing: connect Swiggy OAuth 2.1 for live Swiggy menus; bulk catering uses Party Mode Quotations.",
  },
];

function isAuthError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("401") ||
    msg.includes("-32001") ||
    msg.toLowerCase().includes("unauthorized") ||
    msg.toLowerCase().includes("invalid_token")
  );
}

/**
 * Unwraps Swiggy MCP CallToolResult following Swiggy's read-tool-results contract:
 * prefers structuredContent; falls back to parsing JSON envelope in content[0].text.
 */
function extractStructured<T = Record<string, unknown>>(result: unknown): T {
  const res = result as {
    isError?: boolean;
    structuredContent?: Record<string, unknown>;
    content?: { type?: string; text?: string }[];
  };

  if (res?.structuredContent && typeof res.structuredContent === "object") {
    const sc = res.structuredContent as Record<string, unknown>;
    if (res.isError) {
      throw new Error(String(sc.message || sc.error || "Swiggy MCP tool returned an error."));
    }
    if ("data" in sc && sc.data && typeof sc.data === "object") {
      return sc.data as T;
    }
    return sc as T;
  }

  const text = res?.content?.[0]?.text;
  if (typeof text === "string") {
    try {
      const parsed = JSON.parse(text) as Record<string, unknown>;
      if (res.isError || parsed.success === false) {
        throw new Error(String(parsed.message || "Swiggy MCP tool error."));
      }
      return ("data" in parsed ? parsed.data : parsed) as T;
    } catch (e) {
      if (res?.isError) throw new Error(text);
      if (e instanceof SyntaxError) return { text } as unknown as T;
      throw e;
    }
  }

  if (res?.isError) {
    throw new Error("Swiggy MCP tool call failed.");
  }
  return {} as T;
}

/**
 * Opens an official @modelcontextprotocol/sdk Streamable HTTP session to https://mcp.swiggy.com/food
 * with OAuth 2.1 Bearer token and automatic single-retry refresh on 401 / -32001.
 */
async function withSwiggyMCPClient<T>(
  userId: string,
  fn: (client: Client) => Promise<T>
): Promise<T> {
  const runWithToken = async (token: string) => {
    const transport = new StreamableHTTPClientTransport(new URL(SWIGGY_FOOD_MCP_URL), {
      requestInit: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    });
    const client = new Client({
      name: "swiggy-party-mode",
      version: "1.0.0",
    });

    try {
      await client.connect(transport);
      return await fn(client);
    } finally {
      await transport.close().catch(() => {});
    }
  };

  const initialToken = await getValidSwiggyAccessToken(userId);
  if (!initialToken) {
    throw new Error("SWIGGY_OAUTH_REQUIRED");
  }

  try {
    return await runWithToken(initialToken);
  } catch (err) {
    if (isAuthError(err)) {
      const refreshed = await refreshSwiggyAccessToken(userId);
      if (refreshed) {
        return await runWithToken(refreshed);
      }
    }
    throw err;
  }
}

export async function getSwiggyMCPStatus(userId?: string | null) {
  const oauth = await getSwiggyOAuthConnectionInfo(userId);
  return {
    connected: oauth.connected,
    mode: oauth.connected ? ("swiggy_mcp_live" as const) : ("swiggy_mcp_mock_adapter" as const),
    endpoint: SWIGGY_FOOD_MCP_URL,
    authProtocol: "OAuth 2.1 with PKCE (S256) + Dynamic Client Registration",
    oauth,
    supportedCapabilities: [
      "Dynamic tool discovery via tools/list",
      "Saved address lookup via get_addresses",
      "Live restaurant discovery via search_restaurants",
      "Live paginated menu lookup via get_restaurant_menu",
      "Read-only cart inspection via get_food_cart (when connected)",
    ],
    writeToolsDisabledForSafety: [
      "update_food_cart, flush_food_cart, apply_food_coupon, place_food_order, confirm_order",
    ],
    unsupportedForBulkEvents: [
      "Bulk catering capacity verification (100–500+ plates)",
      "Event-date advance slot booking",
      "Customised bulk quotations & tasting workflows",
      "Buffet setup, chafing dishes & serving staff",
    ],
  };
}

export async function listSwiggyMCPTools(userId: string): Promise<SwiggyMCPToolInfo[]> {
  return withSwiggyMCPClient(userId, async (client) => {
    const res = await client.listTools();
    return (res.tools || []).map((t) => ({
      name: t.name,
      description: t.description,
      readOnlyHint: READ_ONLY_FOOD_TOOLS.has(t.name),
    }));
  });
}

export async function discoverSwiggyMCP(params: {
  userId?: string | null;
  query: string;
  lat?: number;
  lng?: number;
}): Promise<{
  mode: "swiggy_mcp_live" | "swiggy_mcp_mock_adapter";
  items: SwiggyMCPDiscoveryItem[];
  tools: SwiggyMCPToolInfo[];
  addressIdUsed?: string | null;
  notice: string;
  liveError?: string;
}> {
  const query = params.query.trim();
  const lat = params.lat ?? 19.1075; // Default NMIMS MPSTME Mumbai
  const lng = params.lng ?? 72.8373;

  if (params.userId) {
    const oauth = await getSwiggyOAuthConnectionInfo(params.userId);
    if (oauth.connected) {
      try {
        return await withSwiggyMCPClient(params.userId, async (client) => {
          const toolRes = await client.listTools();
          const tools: SwiggyMCPToolInfo[] = (toolRes.tools || []).map((t) => ({
            name: t.name,
            description: t.description,
            readOnlyHint: READ_ONLY_FOOD_TOOLS.has(t.name),
          }));

          const hasSearch = tools.some((t) => t.name === "search_restaurants");
          if (!hasSearch) {
            throw new Error("search_restaurants tool is not available in tools/list for this account.");
          }

          let addressId: string | null = null;
          if (tools.some((t) => t.name === "get_addresses")) {
            try {
              const addrCall = await client.callTool({
                name: "get_addresses",
                arguments: { page: 1 },
              });
              const addrData = extractStructured<{
                addresses?: { id: string }[];
                resolution?: { defaultAddressId?: string };
              }>(addrCall);
              addressId =
                addrData.resolution?.defaultAddressId || addrData.addresses?.[0]?.id || null;
            } catch {
              // Fall back to explicit lat/lng coordinates
            }
          }

          // search_restaurants supports either latitude/longitude or addressId
          const searchArgs: Record<string, unknown> = {
            query: query || "popular",
            latitude: lat,
            longitude: lng,
          };
          if (addressId && params.lat === undefined) {
            delete searchArgs.latitude;
            delete searchArgs.longitude;
            searchArgs.addressId = addressId;
          }

          const srCall = await client.callTool({
            name: "search_restaurants",
            arguments: searchArgs,
          });
          const srData = extractStructured<{
            restaurants?: {
              id?: string;
              name: string;
              cuisines?: string[];
              avgRating?: number;
              costForTwo?: string;
              areaName?: string;
              distanceKm?: number;
              deliveryTimeMinutes?: number;
              veg?: boolean;
              imageUrl?: string;
              availabilityStatus?: string;
            }[];
          }>(srCall);

          const liveItems: SwiggyMCPDiscoveryItem[] = (srData.restaurants || [])
            .filter((r) => Boolean(r.id))
            .map((r) => {
              const costNumMatch = r.costForTwo?.match(/\d+/);
              const approxOne = costNumMatch ? Math.round(parseInt(costNumMatch[0], 10) / 2) : 200;
              return {
                mcp_id: String(r.id),
                name: r.name,
                area: r.areaName || "Mumbai",
                cuisines: r.cuisines || [],
                rating: Number(r.avgRating || 0),
                avg_cost_for_one: approxOne,
                cost_for_two: r.costForTwo,
                delivery_time_mins: Number(r.deliveryTimeMinutes || 30),
                distance_km: r.distanceKm,
                availability_status: r.availabilityStatus || "UNKNOWN",
                is_veg_only: Boolean(r.veg),
                image_url: r.imageUrl,
                sample_menu_items: [],
                source_mode: "swiggy_mcp_live",
                source_label: "Live Swiggy MCP (OAuth 2.1)",
                bulk_catering_note:
                  "Live Swiggy restaurant result: standard delivery availability only. Bulk catering capacity (20–500 pax) and buffet setup require Party Mode Event-Ready Partners.",
              };
            });

          return {
            mode: "swiggy_mcp_live",
            items: liveItems,
            tools,
            addressIdUsed: addressId,
            notice:
              liveItems.length > 0
                ? `Connected to live Swiggy Food MCP (${tools.length} tools discovered via tools/list). Click "View Live Menu" on any restaurant to fetch live menu categories.`
                : `Connected to live Swiggy Food MCP, and search_restaurants returned 0 restaurants for "${query || "popular"}".`,
          };
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Live Swiggy MCP call failed.";
        const fallback = filterMockRestaurants(query);
        return {
          mode: "swiggy_mcp_mock_adapter",
          items: fallback,
          tools: [],
          liveError: message,
          notice: `Live Swiggy MCP error (${message}). Showing clearly labelled Mock MCP Adapter fallback results.`,
        };
      }
    }
  }

  return {
    mode: "swiggy_mcp_mock_adapter",
    items: filterMockRestaurants(query),
    tools: [],
    notice:
      "Connect your Swiggy account via OAuth 2.1 PKCE above for live Swiggy MCP discovery & menus. Currently showing Mock MCP Adapter fallback results.",
  };
}

function filterMockRestaurants(query: string): SwiggyMCPDiscoveryItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return MOCK_SWIGGY_MCP_RESTAURANTS;
  return MOCK_SWIGGY_MCP_RESTAURANTS.filter(
    (r) =>
      r.name.toLowerCase().includes(q) ||
      r.area.toLowerCase().includes(q) ||
      r.cuisines.some((c) => c.toLowerCase().includes(q)) ||
      r.sample_menu_items.some((m) => m.name.toLowerCase().includes(q))
  );
}

export async function getSwiggyMCPMenu(params: {
  userId?: string | null;
  restaurantId: string;
  lat?: number;
  lng?: number;
  page?: number;
}): Promise<SwiggyMCPMenuResponse> {
  const mockMatch = MOCK_SWIGGY_MCP_RESTAURANTS.find((r) => r.mcp_id === params.restaurantId);
  if (mockMatch) {
    return {
      restaurant_id: mockMatch.mcp_id,
      restaurant_name: mockMatch.name,
      area: mockMatch.area,
      is_open: true,
      categories: [
        {
          title: "Sample Mock Menu",
          items: mockMatch.sample_menu_items.map((m, idx) => ({
            id: `${mockMatch.mcp_id}-item-${idx}`,
            name: m.name,
            price: m.price,
            is_veg: m.is_veg,
            in_stock: true,
          })),
        },
      ],
      page: 1,
      has_more: false,
      source_mode: "swiggy_mcp_mock_adapter",
      source_label: "Mock MCP Adapter Menu (Not Live Swiggy Data)",
    };
  }

  if (!params.userId) {
    throw new Error("Please connect Swiggy OAuth 2.1 to retrieve live restaurant menus.");
  }

  const lat = params.lat ?? 19.1075;
  const lng = params.lng ?? 72.8373;
  const page = params.page ?? 1;

  return withSwiggyMCPClient(params.userId, async (client) => {
    const toolRes = await client.listTools();
    const hasMenuTool = (toolRes.tools || []).some((t) => t.name === "get_restaurant_menu");
    if (!hasMenuTool) {
      throw new Error("get_restaurant_menu is not available for this Swiggy MCP session.");
    }

    const menuCall = await client.callTool({
      name: "get_restaurant_menu",
      arguments: {
        restaurantId: params.restaurantId,
        latitude: lat,
        longitude: lng,
        page,
      },
    });

    const data = extractStructured<{
      restaurant?: { id?: string; name?: string; areaName?: string; isOpen?: boolean };
      categories?: {
        title: string;
        items?: {
          id: string;
          name: string;
          price?: number;
          inStock?: number | boolean;
          isVeg?: boolean;
          description?: string;
          hasVariants?: boolean;
          hasAddons?: boolean;
        }[];
        subcategories?: {
          title: string;
          items?: {
            id: string;
            name: string;
            price?: number;
            inStock?: number | boolean;
            isVeg?: boolean;
            description?: string;
            hasVariants?: boolean;
            hasAddons?: boolean;
          }[];
        }[];
      }[];
      page?: number;
      hasMore?: boolean;
    }>(menuCall);

    const categories: SwiggyMCPMenuCategory[] = [];
    for (const cat of data.categories || []) {
      if (Array.isArray(cat.items) && cat.items.length > 0) {
        categories.push({
          title: cat.title,
          items: cat.items.map((item) => ({
            id: String(item.id),
            name: item.name,
            price: typeof item.price === "number" ? item.price : null,
            is_veg: Boolean(item.isVeg),
            in_stock: item.inStock !== 0 && item.inStock !== false,
            description: item.description,
            has_variants: item.hasVariants,
            has_addons: item.hasAddons,
          })),
        });
      }
      for (const sub of cat.subcategories || []) {
        if (Array.isArray(sub.items) && sub.items.length > 0) {
          categories.push({
            title: `${cat.title} · ${sub.title}`,
            items: sub.items.map((item) => ({
              id: String(item.id),
              name: item.name,
              price: typeof item.price === "number" ? item.price : null,
              is_veg: Boolean(item.isVeg),
              in_stock: item.inStock !== 0 && item.inStock !== false,
              description: item.description,
              has_variants: item.hasVariants,
              has_addons: item.hasAddons,
            })),
          });
        }
      }
    }

    return {
      restaurant_id: data.restaurant?.id || params.restaurantId,
      restaurant_name: data.restaurant?.name || "Swiggy Restaurant",
      area: data.restaurant?.areaName,
      is_open: data.restaurant?.isOpen,
      categories,
      page: Number(data.page || page),
      has_more: Boolean(data.hasMore),
      source_mode: "swiggy_mcp_live",
      source_label: "Live Swiggy MCP Menu (get_restaurant_menu)",
    };
  });
}

/**
 * Read-only live cart inspection using Swiggy's get_food_cart tool.
 * Never modifies the cart or places any order.
 */
export async function getLiveSwiggyFoodCart(
  userId: string,
  explicitAddressId?: string
): Promise<SwiggyMCPLiveCartResponse> {
  return withSwiggyMCPClient(userId, async (client) => {
    const toolRes = await client.listTools();
    const names = new Set((toolRes.tools || []).map((t) => t.name));
    if (!names.has("get_food_cart")) {
      throw new Error("get_food_cart is not available in tools/list for this account.");
    }

    let addressId = explicitAddressId || "";
    if (!addressId && names.has("get_addresses")) {
      const addrCall = await client.callTool({ name: "get_addresses", arguments: { page: 1 } });
      const addrData = extractStructured<{
        addresses?: { id: string }[];
        resolution?: { defaultAddressId?: string };
      }>(addrCall);
      addressId = addrData.resolution?.defaultAddressId || addrData.addresses?.[0]?.id || "";
    }

    if (!addressId) {
      return {
        address_id: null,
        restaurant_name: null,
        items: [],
        pricing: null,
        source_mode: "swiggy_mcp_live",
        read_only_notice:
          "Read-only get_food_cart requires a saved Swiggy delivery addressId; no saved address was returned by get_addresses.",
      };
    }

    const cartCall = await client.callTool({
      name: "get_food_cart",
      arguments: { addressId },
    });
    const payload = extractStructured<{
      data?: {
        restaurant?: { name?: string } | null;
        items?: {
          menu_item_id: string;
          name: string;
          quantity: number;
          final_price: number;
          is_veg?: boolean | string | number;
        }[];
        pricing?: {
          item_total: number;
          delivery_charge: number;
          taxes_and_charges: number;
          to_pay: number;
        };
      };
      restaurant?: { name?: string } | null;
      items?: {
        menu_item_id: string;
        name: string;
        quantity: number;
        final_price: number;
        is_veg?: boolean | string | number;
      }[];
      pricing?: {
        item_total: number;
        delivery_charge: number;
        taxes_and_charges: number;
        to_pay: number;
      };
      addressId?: string;
    }>(cartCall);

    const inner = payload.data || payload;
    return {
      address_id: payload.addressId || addressId,
      restaurant_name: inner.restaurant?.name || null,
      items: (inner.items || []).map((i) => ({
        menu_item_id: String(i.menu_item_id),
        name: i.name,
        quantity: Number(i.quantity || 1),
        final_price: Number(i.final_price || 0),
        is_veg: Boolean(i.is_veg),
      })),
      pricing: inner.pricing || null,
      source_mode: "swiggy_mcp_live",
      read_only_notice:
        "Read-only inspection via live Swiggy get_food_cart. Mutating cart & order tools are disabled in Party Mode for safety.",
    };
  });
}

export async function previewSwiggyMCPCart(
  restaurantId: string,
  items: { name: string; qty: number; unit_price: number }[]
): Promise<SwiggyMCPCartPreview | null> {
  const restaurant = MOCK_SWIGGY_MCP_RESTAURANTS.find((r) => r.mcp_id === restaurantId);
  if (!restaurant) return null;

  const lineItems = items.map((i) => ({
    name: i.name,
    qty: i.qty,
    unit_price: i.unit_price,
    line_total: i.qty * i.unit_price,
  }));
  const subtotal = lineItems.reduce((sum, i) => sum + i.line_total, 0);
  const deliveryFee = subtotal > 0 ? 45 : 0;

  return {
    restaurant_id: restaurant.mcp_id,
    restaurant_name: restaurant.name,
    items: lineItems,
    subtotal,
    delivery_fee_estimate: deliveryFee,
    total_estimate: subtotal + deliveryFee,
    source_mode: "swiggy_mcp_mock_adapter",
    limitation_notice:
      "Simulated Mock MCP small-batch cart preview only. For bulk event catering, use Party Mode Quotations & Bulk Booking.",
  };
}
