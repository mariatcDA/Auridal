import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";
import { PDFDocument, StandardFonts, rgb } from "https://esm.sh/pdf-lib@1.17.1";

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const labels = {
    es: {
        subject: 'AURIDAL - Confirmación de pedido',
        title: 'Confirmación de pedido',
        date: 'Fecha',
        customer: 'Cliente',
        status: 'Estado',
        total: 'Total',
        detail: 'Detalle',
        meters: 'm'
    },
    pt: {
        subject: 'AURIDAL - Confirmação do pedido',
        title: 'Confirmação do pedido',
        date: 'Data',
        customer: 'Cliente',
        status: 'Estado',
        total: 'Total',
        detail: 'Detalhe',
        meters: 'm'
    },
    it: {
        subject: 'AURIDAL - Conferma ordine',
        title: 'Conferma ordine',
        date: 'Data',
        customer: 'Cliente',
        status: 'Stato',
        total: 'Totale',
        detail: 'Dettaglio',
        meters: 'm'
    },
    en: {
        subject: 'AURIDAL - Order confirmation',
        title: 'Order confirmation',
        date: 'Date',
        customer: 'Customer',
        status: 'Status',
        total: 'Total',
        detail: 'Order detail',
        meters: 'm'
    }
} as const;

function toBase64(bytes: Uint8Array) {
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
        const chunk = bytes.subarray(i, i + chunkSize);
        binary += String.fromCharCode(...chunk);
    }
    return btoa(binary);
}

async function buildPdf(order: any, profile: any, items: any[], language: 'es' | 'pt' | 'it' | 'en') {
    const copy = labels[language] ?? labels.es;
    const pdf = await PDFDocument.create();
    const page = pdf.addPage([595, 842]);
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdf.embedFont(StandardFonts.HelveticaBold);

    let y = 800;
    page.drawText(`AURIDAL - ${copy.title}`, { x: 50, y, size: 16, font: boldFont, color: rgb(0.1, 0.1, 0.1) });
    y -= 30;
    page.drawText(`ID: ${order.id}`, { x: 50, y, size: 10, font, color: rgb(0.2, 0.2, 0.2) });
    y -= 18;
    page.drawText(`${copy.date}: ${new Date(order.created_at).toLocaleString()}`, { x: 50, y, size: 10, font });
    y -= 18;
    page.drawText(`${copy.customer}: ${profile.full_name || profile.email || 'N/A'}`, { x: 50, y, size: 10, font });
    y -= 18;
    page.drawText(`${copy.status}: ${order.status}`, { x: 50, y, size: 10, font });
    y -= 18;
    page.drawText(`${copy.total}: ${Number(order.total_amount).toFixed(2)}€`, { x: 50, y, size: 10, font: boldFont });

    y -= 28;
    page.drawText(copy.detail, { x: 50, y, size: 12, font: boldFont });
    y -= 20;

    for (const item of items) {
        if (y < 60) break;
        const name = item.products?.name || 'Producto';
        const sku = item.products?.sku || '';
        const lineTotal = Number(item.meters) * Number(item.price_at_order);
        const line = `${name} ${sku ? `(${sku})` : ''} - ${item.meters}${copy.meters} x ${Number(item.price_at_order).toFixed(2)}€ = ${lineTotal.toFixed(2)}€`;
        page.drawText(line.slice(0, 100), { x: 50, y, size: 10, font });
        y -= 16;
    }

    return new Uint8Array(await pdf.save());
}

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    try {
        const authHeader = req.headers.get('Authorization');
        const token = authHeader?.replace('Bearer ', '');
        if (!token) throw new Error('Missing auth token');

        const supabaseAdmin = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
            { auth: { autoRefreshToken: false, persistSession: false } }
        );

        const { data: authData, error: authError } = await supabaseAdmin.auth.getUser(token);
        if (authError || !authData.user) throw new Error('Unauthorized');

        const { orderId, language } = await req.json();
        const lang = (language || 'es') as 'es' | 'pt' | 'it' | 'en';

        const { data: order, error: orderError } = await supabaseAdmin
            .from('orders')
            .select('*')
            .eq('id', orderId)
            .eq('user_id', authData.user.id)
            .single();

        if (orderError || !order) throw new Error('Order not found');

        const { data: profile } = await supabaseAdmin
            .from('profiles')
            .select('full_name, email')
            .eq('id', authData.user.id)
            .single();

        const { data: items, error: itemsError } = await supabaseAdmin
            .from('order_items')
            .select('id, meters, price_at_order, products(name, sku)')
            .eq('order_id', order.id);

        if (itemsError) throw itemsError;

        const pdfBytes = await buildPdf(order, profile || {}, items || [], lang);
        const pdfBase64 = toBase64(pdfBytes);

        const { data: admins } = await supabaseAdmin
            .from('profiles')
            .select('email')
            .eq('role', 'admin')
            .not('email', 'is', null);

        const adminEmails = (admins || []).map((admin: any) => admin.email).filter(Boolean);
        const userEmail = profile?.email || authData.user.email;
        const recipients = [...new Set([userEmail, ...adminEmails])].filter(Boolean);
        if (recipients.length === 0) throw new Error('No recipients available for order email');

        const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
        if (!RESEND_API_KEY) throw new Error('RESEND_API_KEY is not configured');

        const copy = labels[lang] ?? labels.es;
        const emailPayload = {
            from: 'AURIDAL <onboarding@resend.dev>',
            to: recipients,
            subject: copy.subject,
            html: `
                <h1>${copy.title}</h1>
                <p><strong>ID:</strong> ${order.id}</p>
                <p><strong>${copy.total}:</strong> ${Number(order.total_amount).toFixed(2)}€</p>
                <p>Adjuntamos el PDF con el detalle del pedido.</p>
            `,
            attachments: [
                {
                    filename: `order-${order.id.slice(0, 8)}.pdf`,
                    content: pdfBase64,
                }
            ]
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
            const errorData = await emailResponse.text();
            const sandboxRestriction = errorLooksLikeSandboxRestriction(errorData);
            const fallbackEmail = 'mariamcff13@gmail.com';

            if (!sandboxRestriction) {
                throw new Error(`Resend error: ${errorData}`);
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
                    subject: `[SANDBOX] ${copy.subject}`,
                    html: `${emailPayload.html}<p><strong>Nota sandbox:</strong> el envío real a ${recipients.join(', ')} fue bloqueado por Resend y redirigido a ${fallbackEmail}.</p>`,
                }),
            });

            if (!fallbackResponse.ok) {
                const fallbackErrorData = await fallbackResponse.text();
                throw new Error(`Resend sandbox fallback error: ${fallbackErrorData}`);
            }

            emailWarning = `Sandbox de Resend activo: el PDF se envió a ${fallbackEmail}. Para envío real a usuario/admins, verifica dominio en Resend y actualiza el remitente.`;
        }

        return new Response(JSON.stringify({ success: true, recipients, emailWarning }), {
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

function errorLooksLikeSandboxRestriction(errorRaw: string) {
    try {
        const parsed = JSON.parse(errorRaw);
        const message = String(parsed?.message || '').toLowerCase();
        return message.includes('testing emails') || message.includes('verify a domain');
    } catch {
        const normalized = errorRaw.toLowerCase();
        return normalized.includes('testing emails') || normalized.includes('verify a domain');
    }
}
