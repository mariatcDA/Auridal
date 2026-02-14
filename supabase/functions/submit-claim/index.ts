import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function looksLikeSandboxRestriction(errorRaw: string) {
    try {
        const parsed = JSON.parse(errorRaw);
        const message = String(parsed?.message || '').toLowerCase();
        return message.includes('testing emails') || message.includes('verify a domain');
    } catch {
        const normalized = String(errorRaw || '').toLowerCase();
        return normalized.includes('testing emails') || normalized.includes('verify a domain');
    }
}

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    try {
        const authHeader = req.headers.get('Authorization');
        let body: any = {};
        try {
            body = await req.json();
        } catch {
            body = {};
        }

        const headerToken = authHeader?.startsWith('Bearer ') ? authHeader.replace('Bearer ', '') : undefined;
        const token = headerToken || body?.accessToken;
        if (!token) throw new Error('Missing auth token');

        const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
        const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
        const resendKey = Deno.env.get('RESEND_API_KEY') ?? '';

        if (!supabaseUrl || !serviceRoleKey || !anonKey || !resendKey) {
            throw new Error('Missing environment configuration for claims');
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

        const complaint = String(body?.complaint || '').trim();
        const orderId = String(body?.orderId || '').trim();
        const productName = String(body?.productName || '').trim();
        const sku = String(body?.sku || '').trim();

        if (!complaint) throw new Error('Complaint message is required');
        if (!orderId) throw new Error('Order ID is required');

        const supabaseAdmin = createClient(
            supabaseUrl,
            serviceRoleKey,
            { auth: { autoRefreshToken: false, persistSession: false } }
        );

        const { data: profile } = await supabaseAdmin
            .from('profiles')
            .select('full_name, email, company_name')
            .eq('id', authData.user.id)
            .single();

        const { data: admins } = await supabaseAdmin
            .from('profiles')
            .select('email')
            .eq('role', 'admin')
            .not('email', 'is', null);

        const adminEmails = (admins || []).map((admin: any) => admin.email).filter(Boolean);
        if (adminEmails.length === 0) throw new Error('No admin recipients configured');

        const html = `
            <h1>Nueva reclamación de pedido</h1>
            <p><strong>Usuario:</strong> ${profile?.full_name || authData.user.email}</p>
            <p><strong>Email usuario:</strong> ${profile?.email || authData.user.email}</p>
            <p><strong>Empresa:</strong> ${profile?.company_name || '-'}</p>
            <p><strong>Pedido:</strong> ${orderId}</p>
            <p><strong>Producto:</strong> ${productName || '-'}</p>
            <p><strong>SKU:</strong> ${sku || '-'}</p>
            <hr/>
            <p><strong>Queja:</strong></p>
            <p>${complaint.replace(/\n/g, '<br/>')}</p>
        `;

        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${resendKey}`,
            },
            body: JSON.stringify({
                from: 'AURIDAL <onboarding@resend.dev>',
                to: adminEmails,
                subject: `Reclamación pedido ${orderId.slice(0, 8).toUpperCase()}`,
                html,
            }),
        });

        let emailWarning: string | null = null;
        if (!response.ok) {
            const errorDataRaw = await response.text();
            if (!looksLikeSandboxRestriction(errorDataRaw)) {
                throw new Error(`Resend error: ${errorDataRaw}`);
            }

            const fallbackEmail = 'mariamcff13@gmail.com';
            const fallbackResponse = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${resendKey}`,
                },
                body: JSON.stringify({
                    from: 'AURIDAL <onboarding@resend.dev>',
                    to: [fallbackEmail],
                    subject: `[SANDBOX] Reclamación pedido ${orderId.slice(0, 8).toUpperCase()}`,
                    html: `${html}<p><strong>Nota sandbox:</strong> se redirigió al correo de prueba ${fallbackEmail}.</p>`,
                }),
            });

            if (!fallbackResponse.ok) {
                const fallbackRaw = await fallbackResponse.text();
                throw new Error(`Resend sandbox fallback error: ${fallbackRaw}`);
            }

            emailWarning = `Sandbox de Resend activo: reclamación redirigida a ${fallbackEmail}.`;
        }

        return new Response(JSON.stringify({ success: true, emailWarning }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200,
        });
    } catch (error: any) {
        return new Response(JSON.stringify({ error: error.message }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 400,
        });
    }
});
