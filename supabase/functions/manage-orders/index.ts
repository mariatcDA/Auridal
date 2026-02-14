import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const validStatuses = ['pending', 'accepted', 'shipped', 'delivered', 'cancelled'];

function formatStatus(status: string) {
    switch (status) {
        case 'pending': return 'Pendiente';
        case 'accepted': return 'Aceptado';
        case 'shipped': return 'Enviado';
        case 'delivered': return 'Entregado';
        case 'cancelled': return 'Cancelado';
        default: return status;
    }
}

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    try {
        let body: any = {};
        try {
            body = await req.json();
        } catch {
            body = {};
        }

        const authHeader = req.headers.get('Authorization');
        const headerToken = authHeader?.startsWith('Bearer ') ? authHeader.replace('Bearer ', '') : undefined;
        const bodyToken = body?.accessToken;
        const token = headerToken || bodyToken;

        if (!token) throw new Error('Missing auth token');

        const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
        const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';

        if (!supabaseUrl || !serviceRoleKey || !anonKey) {
            throw new Error('Missing Supabase environment configuration');
        }

        const supabaseAuth = createClient(
            supabaseUrl,
            anonKey,
            {
                global: {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                },
                auth: { autoRefreshToken: false, persistSession: false }
            }
        );

        const { data: authData, error: authError } = await supabaseAuth.auth.getUser();
        if (authError || !authData.user) throw new Error('Unauthorized');

        const supabaseAdmin = createClient(
            supabaseUrl,
            serviceRoleKey,
            { auth: { autoRefreshToken: false, persistSession: false } }
        );

        const { data: requesterProfile } = await supabaseAdmin
            .from('profiles')
            .select('role')
            .eq('id', authData.user.id)
            .single();

        if (requesterProfile?.role !== 'admin') {
            return new Response(JSON.stringify({ error: 'Forbidden' }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 403,
            });
        }

        const action = body.action;
        if (!action) {
            throw new Error('Missing action');
        }

        if (action === 'list') {
            const { data: orders, error: ordersError } = await supabaseAdmin
                .from('orders')
                .select('id, user_id, total_amount, status, created_at')
                .order('created_at', { ascending: false });

            if (ordersError) throw ordersError;

            const userIds = [...new Set((orders || []).map((order: any) => order.user_id))];
            const orderIds = (orders || []).map((order: any) => order.id);

            const { data: profiles, error: profilesError } = userIds.length > 0
                ? await supabaseAdmin
                    .from('profiles')
                    .select('id, full_name, email, company_name')
                    .in('id', userIds)
                : { data: [] as any[], error: null as any };

            if (profilesError) throw profilesError;

            const { data: items, error: itemsError } = orderIds.length > 0
                ? await supabaseAdmin
                    .from('order_items')
                    .select('id, order_id, product_id, meters, price_at_order')
                    .in('order_id', orderIds)
                : { data: [] as any[], error: null as any };

            if (itemsError) throw itemsError;

            const productIds = [...new Set((items || []).map((item: any) => item.product_id))];
            const { data: products, error: productsError } = productIds.length > 0
                ? await supabaseAdmin
                    .from('products')
                    .select('id, name, sku')
                    .in('id', productIds)
                : { data: [] as any[], error: null as any };

            if (productsError) throw productsError;

            const profileMap = new Map((profiles || []).map((profile: any) => [profile.id, profile]));
            const productMap = new Map((products || []).map((product: any) => [product.id, product]));
            const groupedItems = new Map<string, any[]>();

            for (const item of items || []) {
                const enriched = { ...item, products: productMap.get(item.product_id) || null };
                const current = groupedItems.get(item.order_id) || [];
                current.push(enriched);
                groupedItems.set(item.order_id, current);
            }

            const merged = (orders || []).map((order: any) => ({
                ...order,
                profiles: profileMap.get(order.user_id) || null,
                order_items: groupedItems.get(order.id) || []
            }));

            return new Response(JSON.stringify({ success: true, orders: merged }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 200,
            });
        }

        if (action === 'update_status') {
            const orderId = body.orderId;
            const status = body.status;

            if (!validStatuses.includes(status)) {
                throw new Error('Invalid status');
            }

            const { data: updatedOrder, error: updateError } = await supabaseAdmin
                .from('orders')
                .update({ status })
                .eq('id', orderId)
                .select('*')
                .single();

            if (updateError || !updatedOrder) throw updateError || new Error('Order not found');

            const { data: profile } = await supabaseAdmin
                .from('profiles')
                .select('email, full_name')
                .eq('id', updatedOrder.user_id)
                .single();

            let userEmail = profile?.email;
            if (!userEmail) {
                const { data: authUserData, error: authUserError } = await supabaseAdmin.auth.admin.getUserById(updatedOrder.user_id);
                if (authUserError) throw authUserError;
                userEmail = authUserData.user?.email;
            }

            if (!userEmail) {
                throw new Error('No email found for order user');
            }

            const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
            if (!RESEND_API_KEY) {
                throw new Error('RESEND_API_KEY is not configured');
            }

            const emailPayload = {
                from: 'AURIDAL <onboarding@resend.dev>',
                to: [userEmail],
                subject: `Actualización de estado de pedido ${updatedOrder.id.slice(0, 8)}`,
                html: `
                    <h1>Actualización de pedido</h1>
                    <p>Hola ${profile?.full_name || 'cliente'},</p>
                    <p>El nuevo estado de tu pedido <strong>${updatedOrder.id}</strong> es: <strong>${formatStatus(status)}</strong>.</p>
                    <p>Total del pedido: ${Number(updatedOrder.total_amount).toFixed(2)}€</p>
                `,
            };

            const emailResponse = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${RESEND_API_KEY}`,
                },
                body: JSON.stringify(emailPayload),
            });

            let emailWarning: string | null = null;
            if (!emailResponse.ok) {
                const errorDataRaw = await emailResponse.text();
                const fallbackEmail = 'mariamcff13@gmail.com';
                const isSandboxRestriction = errorResponseLooksLikeSandboxRestriction(errorDataRaw);

                if (!isSandboxRestriction) {
                    throw new Error(`Resend error on status update: ${errorDataRaw}`);
                }

                const fallbackResponse = await fetch('https://api.resend.com/emails', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${RESEND_API_KEY}`,
                    },
                    body: JSON.stringify({
                        ...emailPayload,
                        to: [fallbackEmail],
                        subject: `[SANDBOX] ${emailPayload.subject}`,
                        html: `${emailPayload.html}<p><strong>Nota sandbox:</strong> El correo real al cliente (${userEmail}) fue bloqueado por Resend y se redirigió a ${fallbackEmail}.</p>`,
                    }),
                });

                if (!fallbackResponse.ok) {
                    const fallbackError = await fallbackResponse.text();
                    throw new Error(`Resend sandbox fallback failed: ${fallbackError}`);
                }

                emailWarning = `Sandbox de Resend activo: correo redirigido a ${fallbackEmail}. Para enviar al cliente real, verifica un dominio en Resend.`;
            }

            return new Response(JSON.stringify({ success: true, order: updatedOrder, emailWarning }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 200,
            });
        }

        throw new Error('Unsupported action');
    } catch (error: any) {
        return new Response(JSON.stringify({ error: error.message, detail: String(error) }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 400,
        });
    }
});

function errorResponseLooksLikeSandboxRestriction(errorRaw: string) {
    try {
        const parsed = JSON.parse(errorRaw);
        const message = String(parsed?.message || '').toLowerCase();
        return message.includes('testing emails') || message.includes('verify a domain');
    } catch {
        const normalized = errorRaw.toLowerCase();
        return normalized.includes('testing emails') || normalized.includes('verify a domain');
    }
}
