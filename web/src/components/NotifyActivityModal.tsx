import React, { useEffect, useId, useRef, useState } from 'react';
import { BellRing, Check, Copy, Mail, Send, X } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../context/ToastContext';
import {
  fetchEmailSubscribers,
  sendActivityEmailNotification,
} from '../services/husaiService';
import type { Activity, UserProfile } from '../types';
import { formatDateLong, formatTimeShort } from '../utils/date';

interface NotifyActivityModalProps {
  activity: Activity | null;
  onClose: () => void;
}

export const NotifyActivityModal: React.FC<NotifyActivityModalProps> = ({ activity, onClose }) => {
  const { settings } = useAppData();
  const { showToast } = useToast();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const [subscribers, setSubscribers] = useState<UserProfile[]>([]);
  const [loadingSubs, setLoadingSubs] = useState(false);
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [edgeError, setEdgeError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (activity && !dialog.open) {
      dialog.showModal();
    } else if (!activity && dialog.open) {
      dialog.close();
    }
  }, [activity]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onDialogClose = () => {
      dialog.returnValue = '';
      if (activity) onClose();
    };
    dialog.addEventListener('close', onDialogClose);
    return () => dialog.removeEventListener('close', onDialogClose);
  }, [activity, onClose]);

  useEffect(() => {
    if (!activity) return;
    setEdgeError(null);
    setCopied(false);
    setLoadingSubs(true);
    fetchEmailSubscribers()
      .then(setSubscribers)
      .finally(() => setLoadingSubs(false));
  }, [activity]);

  if (!activity) {
    return <dialog ref={dialogRef} className="hidden" />;
  }

  const emails = subscribers.map((u) => u.email).filter(Boolean);
  const subject = `Próxima actividad en ${settings.platform_name}: ${activity.title}`;
  const body = [
    `¡Hola! Te invitamos a nuestra próxima actividad en ${settings.platform_name}:`,
    '',
    `📌 ${activity.title} (${activity.category})`,
    `📅 Fecha: ${formatDateLong(activity.activity_date)}`,
    `⏰ Horario: ${formatTimeShort(activity.start_time)} – ${formatTimeShort(activity.end_time)}`,
    `📍 Lugar: ${activity.location}`,
    `👤 Responsable: ${activity.responsible_name}`,
    '',
    activity.description || '',
    '',
    '¡Te esperamos!',
  ].join('\n');

  const mailtoUrl = `mailto:?bcc=${encodeURIComponent(emails.join(','))}&subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;

  const handleCopyEmails = async () => {
    if (emails.length === 0) return;
    try {
      await navigator.clipboard.writeText(emails.join(', '));
      setCopied(true);
      showToast(`${emails.length} correo(s) copiados al portapapeles.`);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      showToast('No se pudieron copiar los correos.', 'error');
    }
  };

  const handleSendAutomatic = async () => {
    setSending(true);
    setEdgeError(null);
    try {
      const res = await sendActivityEmailNotification(activity.id);
      showToast(`Notificación enviada a ${res.sentCount} joven(es) por correo.`);
      onClose();
    } catch (err) {
      setEdgeError(
        err instanceof Error
          ? err.message
          : 'No se pudo enviar automáticamente. Puedes usar el botón "Abrir en correo (CCO)".'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: sending ? 'none' : 'any' } as Record<string, string>)}
      className="m-auto w-[min(94vw,540px)] rounded-3xl border border-slate-200 bg-white p-0 text-midnight-900 shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-royal-100 text-royal-700">
            <BellRing className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 id={titleId} className="text-base font-extrabold text-midnight-900">
              Notificar actividad por correo
            </h1>
            <p className="text-xs text-slate-500 truncate max-w-[300px]">{activity.title}</p>
          </div>
        </div>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          aria-label="Cerrar ventana"
          className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-midnight-900"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="space-y-4 p-6">
        <div className="rounded-2xl bg-royal-50/70 p-4 border border-royal-100">
          <p className="text-sm font-bold text-midnight-900">
            {loadingSubs
              ? 'Buscando jóvenes registrados con Google...'
              : `${emails.length} joven${emails.length === 1 ? '' : 'es'} con alertas por correo activas`}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Los correos se envían en copia oculta (CCO) para proteger la privacidad de cada joven.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 space-y-1">
          <p className="font-bold text-midnight-900">{subject}</p>
          <p>
            {formatDateLong(activity.activity_date)} · {formatTimeShort(activity.start_time)} –{' '}
            {formatTimeShort(activity.end_time)}
          </p>
          <p>Lugar: {activity.location}</p>
        </div>

        {edgeError && (
          <div
            role="alert"
            className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900"
          >
            <p className="font-bold">Envío automático no configurado aún:</p>
            <p className="mt-1">{edgeError}</p>
            <p className="mt-1 text-amber-800">
              Mientras despliegas la Edge Function con Resend, puedes enviar el aviso ahora mismo
              con <strong>Abrir en correo (CCO)</strong> abajo.
            </p>
          </div>
        )}

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            disabled={sending || emails.length === 0}
            onClick={handleSendAutomatic}
            className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-royal-600 px-5 py-3 text-sm font-extrabold text-white shadow-glow transition hover:bg-royal-700 disabled:opacity-50"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {sending ? 'Enviando correos...' : 'Enviar automático (Supabase + Resend)'}
          </button>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <a
              href={emails.length > 0 ? mailtoUrl : undefined}
              aria-disabled={emails.length === 0}
              className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-midnight-900 transition hover:bg-slate-50 ${
                emails.length === 0 ? 'pointer-events-none opacity-50' : ''
              }`}
            >
              <Mail className="h-4 w-4 text-royal-600" aria-hidden="true" />
              Abrir en correo (CCO)
            </a>
            <button
              type="button"
              disabled={emails.length === 0}
              onClick={handleCopyEmails}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-midnight-900 transition hover:bg-slate-50 disabled:opacity-50"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  ¡Correos copiados!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  Copiar lista de correos
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
};
