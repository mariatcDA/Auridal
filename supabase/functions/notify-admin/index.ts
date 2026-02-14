import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    try {
        const { requestData } = await req.json();
        const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');

        if (!RESEND_API_KEY) {
            console.error('ERROR: RESEND_API_KEY is not set in Supabase Secrets.');
            throw new Error('RESEND_API_KEY is not set');
        }

        const fullName = requestData.full_name || requestData.fullName || 'Usuario';

        console.log(`Attempting to send email for: ${fullName} (${requestData.email})`);

        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${RESEND_API_KEY}`,
            },
            body: JSON.stringify({
                from: 'AURIDAL <onboarding@resend.dev>',
                to: ['mariamcff13@gmail.com'],
                subject: 'Nueva solicitud de acceso - AURIDAL',
                html: `
          <h1>Nueva solicitud de acceso</h1>
          <p><strong>Nombre:</strong> ${fullName}</p>
          <p><strong>Email:</strong> ${requestData.email}</p>
          <hr/>
          <p>Revisa la solicitud en el <a href="https://auridal.vercel.app/admin">Panel de Administración</a>.</p>
        `,
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            console.error('Resend API Error:', errorData);
            throw new Error(`Resend error: ${JSON.stringify(errorData)}`);
        }

        console.log('Email sent successfully to admin.');

        return new Response(JSON.stringify({ success: true, message: 'Admin notified' }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200,
        });
    } catch (error: any) {
        console.error('Edge Function Exception:', error.message);
        return new Response(JSON.stringify({ error: error.message }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 400,
        });
    }
});
