import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type ImportItem = {
  id: string;
  name: string;
  supplier_prices?: { madrid?: number | null; other?: number | null };
  max_meters?: number | null;
  min_meters?: number | null;
  jump?: number | null;
  description?: string | null;
  details?: {
    material?: string | null;
    dimensions?: {
      ancho?: number | null;
      largo?: number | null;
      rebajo?: number | null;
    };
    availability?: number | null;
  };
  images?: string[];
  cuidado?: string | null;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const body = await req.json();
    const products: ImportItem[] = Array.isArray(body) ? body : body?.products;

    if (!Array.isArray(products) || products.length === 0) {
      throw new Error("Body must be a non-empty array of products");
    }

    let inserted = 0;
    let updated = 0;
    const errors: Array<{ sku: string; error: string }> = [];

    for (const item of products) {
      const sku = String(item.id || "").trim();
      if (!sku) {
        errors.push({ sku: "(empty)", error: "Missing id/sku" });
        continue;
      }

      const madridPrice = item.supplier_prices?.madrid ?? null;
      const mapped = {
        sku,
        name: item.name || sku,
        description: item.description || null,
        category: "Moderno",
        height: item.details?.dimensions?.largo ?? null,
        width: item.details?.dimensions?.ancho ?? null,
        depth: item.details?.dimensions?.rebajo ?? null,
        max_meters: item.max_meters ?? null,
        min_meters: item.min_meters ?? null,
        m_steps: item.jump ?? null,
        stock_meters: item.details?.availability ?? null,
        price_per_meter: madridPrice,
        price_madrid: madridPrice,
        price_other: item.supplier_prices?.other ?? null,
        images: item.images ?? [],
        care_instructions: item.cuidado || null,
        width_mm: item.details?.dimensions?.ancho ?? null,
        length_mm: item.details?.dimensions?.largo ?? null,
        rebate_mm: item.details?.dimensions?.rebajo ?? null,
      };

      const { data: existing, error: findError } = await supabaseAdmin
        .from("products")
        .select("id")
        .eq("sku", sku)
        .maybeSingle();

      if (findError) {
        errors.push({ sku, error: findError.message });
        continue;
      }

      if (existing?.id) {
        const { error: updateError } = await supabaseAdmin
          .from("products")
          .update(mapped)
          .eq("id", existing.id);

        if (updateError) {
          errors.push({ sku, error: updateError.message });
          continue;
        }

        updated += 1;
      } else {
        const { error: insertError } = await supabaseAdmin
          .from("products")
          .insert(mapped);

        if (insertError) {
          errors.push({ sku, error: insertError.message });
          continue;
        }

        inserted += 1;
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        total: products.length,
        inserted,
        updated,
        failed: errors.length,
        errors,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }
});
