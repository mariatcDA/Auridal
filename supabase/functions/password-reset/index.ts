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

        const { email } = await req.json();

        // 1. Find user
        const { data: profile, error: fetchError } = await supabaseAdmin
            .from('profiles')
            .select('id, email')
            .eq('email', email)
            .single();

        if (fetchError || !profile) throw new Error('User not found');

        // 2. Generate random password
        const tempPass = Math.random().toString(36).slice(-8) + "!1A";

        // 3. Update auth.users password and email to stay in sync
        const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
            profile.id,
            {
                password: tempPass,
                email: profile.email,
                email_confirm: true
            }
        );

        if (updateError) throw updateError;

        // 4. Update profile hash and flag
        async function sha256(message: string) {
            const msgBuffer = new TextEncoder().encode(message);
            const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
            const hashArray = Array.from(new Uint8Array(hashBuffer));
            return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        }
        const hash = await sha256(tempPass);

        await supabaseAdmin.from('profiles').update({
            password_hash: hash,
            must_change_password: true
        }).eq('id', profile.id);

        // 5. Send Email using Resend
        const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
        if (RESEND_API_KEY) {
            // FOR TESTING: Resend limits recipients to the authorized email (mariamcff13@gmail.com)
            const testToEmail = 'mariamcff13@gmail.com';
            console.log('Attempting to send reset email to: ' + email + ' (Redirected to ' + testToEmail + ' for testing)');

            const response = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + RESEND_API_KEY,
                },
                body: JSON.stringify({
                    from: 'AURIDAL <onboarding@resend.dev>',
                    to: [testToEmail],
                    subject: 'Nueva contraseña para AURIDAL (Prueba)',
                    html: '<h1>Restablecimiento de Contraseña</h1>' +
                        '<p>Se han generado nuevas credenciales para tu cuenta:</p>' +
                        '<p><strong>Email:</strong> ' + email + '</p>' +
                        '<p><strong>Nueva Contraseña Temporal:</strong> ' + tempPass + '</p>' +
                        '<br/>' +
                        '<p>Por seguridad, se te pedirá que cambies esta contraseña al iniciar sesión.</p>' +
                        '<p><a href="https://auridal.vercel.app/login">Inicia sesión aquí</a></p>',
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                console.error('Resend API Error (Reset):', errorData);
            } else {
                console.log('Reset email sent successfully (redirected to test address).');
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
