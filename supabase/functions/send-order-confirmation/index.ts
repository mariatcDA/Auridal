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
        title: 'Factura',
        date: 'Fecha',
        customer: 'Cliente',
        address: 'Domicilio',
        city: 'Ciudad',
        taxId: 'NIF/CIF',
        invoiceNumber: 'Número',
        status: 'Estado',
        total: 'Total',
        detail: 'Detalle',
        meters: 'm',
        concept: 'Concepto',
        description: 'Descripción',
        units: 'Unidades',
        unitPrice: 'Precio Un.',
        subtotal: 'Subtotal',
        vat: '% IVA',
        discount: 'Descuento',
        taxableBase: 'Base Imponible',
        shipping: 'Portes',
        shippingVat: 'I.V.A. Portes',
        surcharge: 'Recargo equivalencia',
        totalInvoice: 'TOTAL FACTURA',
        bankAccount: 'Cuenta bancaria',
        emailLabel: 'Correo electrónico',
        phoneLabel: 'Teléfono contacto',
        fixedVatLabel: '21,00%'
    },
    pt: {
        subject: 'AURIDAL - Confirmação do pedido',
        title: 'Fatura',
        date: 'Data',
        customer: 'Cliente',
        address: 'Morada',
        city: 'Cidade',
        taxId: 'NIF/CIF',
        invoiceNumber: 'Número',
        status: 'Estado',
        total: 'Total',
        detail: 'Detalhe',
        meters: 'm',
        concept: 'Conceito',
        description: 'Descrição',
        units: 'Unidades',
        unitPrice: 'Preço Un.',
        subtotal: 'Subtotal',
        vat: '% IVA',
        discount: 'Desconto',
        taxableBase: 'Base Tributável',
        shipping: 'Portes',
        shippingVat: 'I.V.A. Portes',
        surcharge: 'Recargo equivalência',
        totalInvoice: 'TOTAL FATURA',
        bankAccount: 'Conta bancária',
        emailLabel: 'Correio eletrónico',
        phoneLabel: 'Telefone contacto',
        fixedVatLabel: '21,00%'
    },
    it: {
        subject: 'AURIDAL - Conferma ordine',
        title: 'Fattura',
        date: 'Data',
        customer: 'Cliente',
        address: 'Indirizzo',
        city: 'Città',
        taxId: 'NIF/CIF',
        invoiceNumber: 'Numero',
        status: 'Stato',
        total: 'Totale',
        detail: 'Dettaglio',
        meters: 'm',
        concept: 'Concetto',
        description: 'Descrizione',
        units: 'Unità',
        unitPrice: 'Prezzo Un.',
        subtotal: 'Subtotale',
        vat: '% IVA',
        discount: 'Sconto',
        taxableBase: 'Base imponibile',
        shipping: 'Spese spedizione',
        shippingVat: 'IVA Spedizione',
        surcharge: 'Supplemento',
        totalInvoice: 'TOTALE FATTURA',
        bankAccount: 'Conto bancario',
        emailLabel: 'Email',
        phoneLabel: 'Telefono contatto',
        fixedVatLabel: '21,00%'
    },
    en: {
        subject: 'AURIDAL - Order confirmation',
        title: 'Invoice',
        date: 'Date',
        customer: 'Customer',
        address: 'Address',
        city: 'City',
        taxId: 'Tax ID',
        invoiceNumber: 'Number',
        status: 'Status',
        total: 'Total',
        detail: 'Order detail',
        meters: 'm',
        concept: 'Concept',
        description: 'Description',
        units: 'Units',
        unitPrice: 'Unit Price',
        subtotal: 'Subtotal',
        vat: '% VAT',
        discount: 'Discount',
        taxableBase: 'Taxable Base',
        shipping: 'Shipping',
        shippingVat: 'Shipping VAT',
        surcharge: 'Surcharge',
        totalInvoice: 'TOTAL INVOICE',
        bankAccount: 'Bank account',
        emailLabel: 'Email',
        phoneLabel: 'Contact phone',
        fixedVatLabel: '21.00%'
    }
} as const;

const companyData = {
    name: 'AURIDAL, S.L.',
    address1: 'Avda. de Madrid, 25-Nave C8',
    address2: '28500 Arganda del Rey (MADRID)',
    taxId: 'B-84603646',
    iban: 'IBAN ES98 0182 7609 4602 0153 0236',
    email: 'marcosauridal@gmail.com',
    phone: '608.364.400 Giacinto'
};

const SHIPPING_AMOUNT = 16.45;
const VAT_RATE = 0.21;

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
    const boldFont = await pdf.embedFont(StandardFonts.HelveticaBold);

    const drawText = (text: string, x: number, y: number, size = 10) => {
        page.drawText(text, { x, y, size, font: boldFont, color: rgb(0, 0, 0) });
    };

    const drawRight = (text: string, rightX: number, y: number, size = 10) => {
        const width = boldFont.widthOfTextAtSize(text, size);
        drawText(text, rightX - width, y, size);
    };

    const formatMoney = (value: number) => {
        const normalized = Number(value || 0);
        return `${normalized.toFixed(2).replace('.', ',')} €`;
    };

    const invoiceNumber = order.id.slice(0, 8).toUpperCase();
    const createdDate = new Date(order.created_at);
    const formattedDate = `${String(createdDate.getDate()).padStart(2, '0')}/${String(createdDate.getMonth() + 1).padStart(2, '0')}/${createdDate.getFullYear()}`;

    drawText(copy.title, 30, 740, 34);

    drawRight(companyData.name, 582, 724, 10);
    drawRight(companyData.address1, 582, 709, 10);
    drawRight(companyData.address2, 582, 694, 10);
    drawRight(companyData.taxId, 582, 679, 10);

    drawText(`${copy.invoiceNumber}: ${invoiceNumber}`, 30, 693, 10);
    drawText(`${copy.date}: ${formattedDate}`, 30, 673, 10);

    drawText(`${copy.customer}: ${profile.full_name || profile.email || 'N/A'}`, 30, 643, 10);
    drawText(`${copy.address}: ${profile.address || '-'}`, 30, 628, 10);
    drawText(`${copy.city}: ${profile.city || '-'}`, 30, 613, 10);
    drawText(`${copy.taxId}: ${profile.tax_id || '-'}`, 30, 598, 10);

    const tableY = 565;
    drawText(copy.concept, 35, tableY, 8);
    drawText(copy.description, 113, tableY, 8);
    drawText(copy.units, 191, tableY, 8);
    drawText(copy.unitPrice, 269, tableY, 8);
    drawText(copy.subtotal, 347, tableY, 8);
    drawText(copy.vat, 425, tableY, 8);
    drawText(copy.total, 503, tableY, 8);

    let lineY = 545;
    let subtotal = 0;

    for (const item of items) {
        if (lineY < 360) break;

        const units = Number(item.meters || 0);
        const unitPrice = Number(item.price_at_order || 0);
        const lineSubtotal = units * unitPrice;
        const lineTotal = lineSubtotal * (1 + VAT_RATE);
        subtotal += lineSubtotal;

        const concept = String(item.products?.sku || '-').slice(0, 10);
        const description = String(item.products?.name || '-').slice(0, 18);

        drawText(concept, 35, lineY, 8);
        drawText(description, 113, lineY, 8);
        drawText(units.toFixed(2).replace('.', ','), 191, lineY, 8);
        drawText(unitPrice.toFixed(2).replace('.', ','), 269, lineY, 8);
        drawText(formatMoney(lineSubtotal), 347, lineY, 8);
        drawText(copy.fixedVatLabel, 425, lineY, 8);
        drawText(formatMoney(lineTotal), 503, lineY, 8);

        lineY -= 20;
    }

    const discount = 0;
    const taxableBase = subtotal - discount;
    const vatAmount = taxableBase * VAT_RATE;
    const shippingVat = SHIPPING_AMOUNT * VAT_RATE;
    const surcharge = 0;
    const totalInvoice = taxableBase + vatAmount + SHIPPING_AMOUNT + shippingVat + surcharge;

    const summaryX = 350;
    let summaryY = 425;

    drawText(copy.subtotal, summaryX, summaryY, 10);
    drawRight(formatMoney(subtotal), 540, summaryY, 10);
    summaryY -= 20;
    drawText(copy.discount, summaryX, summaryY, 10);
    drawRight(formatMoney(discount), 540, summaryY, 10);
    summaryY -= 20;
    drawText(copy.taxableBase, summaryX, summaryY, 10);
    drawRight(formatMoney(taxableBase), 540, summaryY, 10);
    summaryY -= 20;
    drawText(`I.V.A. ${copy.fixedVatLabel}`, summaryX, summaryY, 10);
    drawRight(formatMoney(vatAmount), 540, summaryY, 10);
    summaryY -= 20;
    drawText(copy.shipping, summaryX, summaryY, 10);
    drawRight(formatMoney(SHIPPING_AMOUNT), 540, summaryY, 10);
    summaryY -= 20;
    drawText(copy.shippingVat, summaryX, summaryY, 10);
    drawRight(formatMoney(shippingVat), 540, summaryY, 10);
    summaryY -= 20;
    drawText(copy.surcharge, summaryX, summaryY, 10);
    drawRight(formatMoney(surcharge), 540, summaryY, 10);
    summaryY -= 20;
    drawText(copy.totalInvoice, summaryX, summaryY, 10);
    drawRight(formatMoney(totalInvoice), 540, summaryY, 10);

    drawText(`${copy.bankAccount}:`, 30, 140, 10);
    drawText(`   ${companyData.iban}`, 30, 126, 10);
    drawText(`${copy.emailLabel}:`, 30, 110, 10);
    drawText(`   ${companyData.email}`, 30, 96, 10);
    drawText(`${copy.phoneLabel}:`, 30, 80, 10);
    drawText(`   ${companyData.phone}`, 30, 66, 10);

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
            .select('full_name, email, address, city, tax_id')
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
