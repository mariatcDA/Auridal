import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    try {
        const supabaseAdmin = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
            { auth: { autoRefreshToken: false, persistSession: false } }
        );

        const { requestId } = await req.json();

        // 1. Get request details
        const { data: request, error: fetchError } = await supabaseAdmin
            .from('access_requests')
            .select('*')
            .eq('id', requestId)
            .single();

        if (fetchError || !request) throw new Error('Request not found');

        // 2. Generate random password
        const tempPass = Math.random().toString(36).slice(-8) + "!1A";

        // 3. Create user in Supabase Auth
        const { data: userData, error: createError } = await supabaseAdmin.auth.admin.createUser({
            email: request.email,
            password: tempPass,
            email_confirm: true,
            user_metadata: { full_name: request.full_name }
        });

        if (createError) throw createError;

        // 4. Create profile with SHA256 (simplified: we'll assume the app hashes it or we use a library)
        // For Deno, we use standard web crypto
        async function sha256(message: string) {
            const msgBuffer = new TextEncoder().encode(message);
            const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
            const hashArray = Array.from(new Uint8Array(hashBuffer));
            return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        }
        const hash = await sha256(tempPass);

        await supabaseAdmin.from('profiles').insert({
            id: userData.user.id,
            full_name: request.full_name,
            email: request.email,
            company_name: request.company_name,
            tax_id: request.tax_id,
            address: request.address,
            city: request.city,
            country: request.country,
            is_approved: true,
            password_hash: hash,
            must_change_password: true
        });

        // 5. Update request status
        await supabaseAdmin.from('access_requests').update({ status: 'approved' }).eq('id', requestId);

        // 6. Send Email using Resend
        const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
        if (RESEND_API_KEY) {
            // FOR TESTING: Resend limits recipients to the authorized email (mariamcff13@gmail.com) 
            // unless a domain is verified. We'll use the authorized email for now.
            const testToEmail = 'mariamcff13@gmail.com';
            console.log('Attempting to send approval email to: ' + request.email + ' (Redirected to ' + testToEmail + ' for testing)');

            const response = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + RESEND_API_KEY,
                },
                body: JSON.stringify({
                    from: 'AURIDAL <onboarding@resend.dev>',
                    to: [testToEmail],
                    subject: 'Acceso concedido a AURIDAL (Prueba)',
                    html: '<h1>¡Bienvenido a AURIDAL!</h1>' +
                        '<p>Tu solicitud de acceso ha sido aprobada. Aquí tienes tus credenciales temporales:</p>' +
                        '<p><strong>Email:</strong> ' + request.email + '</p>' +
                        '<p><strong>Contraseña Temporal:</strong> ' + tempPass + '</p>' +
                        '<br/>' +
                        '<p>Por seguridad, se te pedirá que cambies esta contraseña al iniciar sesión por primera vez.</p>' +
                        '<p><a href="https://auridal.vercel.app/login">Inicia sesión aquí</a></p>',
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                console.error('Resend API Error (Approve):', errorData);
            } else {
                console.log('Approval email sent successfully (redirected to test address).');
            }
        }

        return new Response(JSON.stringify({ success: true }), {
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
