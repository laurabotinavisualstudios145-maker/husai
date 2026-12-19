// Supabase Edge Function: send-activity-notification
// Deploy with: supabase functions deploy send-activity-notification
// Set secrets:
//   supabase secrets set RESEND_API_KEY=re_xxxxxxxxx
//   supabase secrets set SIBA_FROM_EMAIL="SIBA Jóvenes <notificaciones@tudominio.com>"
//   supabase secrets set SIBA_APP_URL="https://tu-dominio-siba.com"

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    const fromEmail = Deno.env.get('SIBA_FROM_EMAIL') || 'SIBA Jóvenes <onboarding@resend.dev>';
    const appUrl = Deno.env.get('SIBA_APP_URL') || 'http://localhost:5173';

    if (!resendApiKey) {
      return new Response(
        JSON.stringify({
          error:
            'Falta configurar el secreto RESEND_API_KEY en Supabase Edge Functions para envíos automáticos.',
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const authHeader = req.headers.get('Authorization') || '';
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // Verify caller JWT and ensure role === 'admin'
    const token = authHeader.replace(/^Bearer\s+/i, '');
    const {
      data: { user },
      error: authErr,
    } = await adminClient.auth.getUser(token);

    if (authErr || !user) {
      return new Response(JSON.stringify({ error: 'No autenticado.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: callerProfile } = await adminClient
      .from('profiles')
      .select('role, is_active')
      .eq('id', user.id)
      .single();

    if (!callerProfile || callerProfile.role !== 'admin' || !callerProfile.is_active) {
      return new Response(JSON.stringify({ error: 'Solo los administradores pueden enviar notificaciones.' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { activityId } = (await req.json()) as { activityId?: string };
    if (!activityId) {
      return new Response(JSON.stringify({ error: 'Debes indicar activityId.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Fetch activity and subscribed youth emails from BOTH profiles and youth_members
    const [actRes, recipientsRes, youthRes] = await Promise.all([
      adminClient.from('activities').select('*').eq('id', activityId).single(),
      adminClient
        .from('profiles')
        .select('email, full_name')
        .eq('is_active', true)
        .eq('email_notifications', true),
      adminClient
        .from('youth_members')
        .select('email, full_name')
        .eq('data_protection_accepted', true)
        .not('email', 'is', null),
    ]);

    if (actRes.error || !actRes.data) {
      return new Response(JSON.stringify({ error: 'Actividad no encontrada.' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const activity = actRes.data;
    const uniqueEmails = new Set<string>();
    for (const r of recipientsRes.data ?? []) {
      if (r.email) uniqueEmails.add(String(r.email).trim().toLowerCase());
    }
    for (const y of youthRes.data ?? []) {
      if (y.email) uniqueEmails.add(String(y.email).trim().toLowerCase());
    }
    const emails = Array.from(uniqueEmails);

    if (emails.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No hay jóvenes suscritos con notificaciones por correo activas.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const subject = `📅 Próxima actividad en SIBA: ${activity.title}`;
    const html = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #0D1330; color: #FFFFFF; border-radius: 20px; overflow: hidden;">
        <div style="padding: 28px 28px 20px; background: linear-gradient(135deg, #4C1D95, #0D1330);">
          <span style="display:inline-block; background:#FBBF24; color:#070B1E; font-weight:800; font-size:11px; padding:4px 12px; border-radius:99px; text-transform:uppercase;">
            ${activity.category}
          </span>
          <h1 style="margin: 14px 0 6px; font-size: 24px; line-height: 1.25;">${activity.title}</h1>
          <p style="margin: 0; color: #CBD5E1; font-size: 14px;">SIBA – Asistente Digital Juvenil</p>
        </div>
        <div style="padding: 24px 28px; background: #FFFFFF; color: #0D1330;">
          <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6; color: #334155;">
            ${activity.description || 'Te invitamos a participar en nuestra próxima actividad juvenil.'}
          </p>
          <div style="background: #F5F3FF; border: 1px solid #DDD6FE; border-radius: 14px; padding: 14px 16px; font-size: 14px; line-height: 1.7;">
            <strong>📅 Fecha:</strong> ${activity.activity_date}<br/>
            <strong>⏰ Horario:</strong> ${String(activity.start_time).slice(0, 5)} – ${String(activity.end_time).slice(0, 5)}<br/>
            <strong>📍 Lugar:</strong> ${activity.location}<br/>
            <strong>👤 Responsable:</strong> ${activity.responsible_name}
          </div>
          <div style="margin-top: 22px; text-align: center;">
            <a href="${appUrl}/calendario" style="display:inline-block; background:#6D28D9; color:#FFFFFF; text-decoration:none; font-weight:700; padding:12px 24px; border-radius:12px; font-size:14px;">
              Ver en el calendario de SIBA
            </a>
          </div>
        </div>
      </div>
    `;

    // Send via Resend using BCC so youth emails remain private from each other
    const resendResp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [fromEmail],
        bcc: emails,
        subject,
        html,
      }),
    });

    if (!resendResp.ok) {
      const errBody = await resendResp.text();
      return new Response(JSON.stringify({ error: `Error de Resend: ${errBody}` }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    await adminClient.from('activity_notifications_log').insert({
      activity_id: activity.id,
      sent_by: user.id,
      recipient_count: emails.length,
      subject,
      channel: 'email_resend',
    });

    return new Response(
      JSON.stringify({ ok: true, sentCount: emails.length, subject }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Error interno' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
