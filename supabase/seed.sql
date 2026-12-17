-- =============================================================================
-- HUSAI – Asistente Digital Juvenil
-- Seed Data (Run after 001_initial_schema.sql)
-- Note: data_update_url is intentionally left NULL so the congregation admin
--       configures their real official link from the Admin Dashboard.
-- =============================================================================

INSERT INTO public.app_settings (
  id,
  platform_name,
  platform_subtitle,
  logo_url,
  welcome_title,
  welcome_message,
  registration_form_url,
  data_update_url,
  data_update_message,
  emergency_note
) VALUES (
  1,
  'HUSAI',
  'Asistente Digital Juvenil',
  NULL,
  '¡Bienvenido a HUSAI!',
  'Tu espacio digital de comunión, actividades, crecimiento espiritual y acompañamiento cercano.',
  NULL,
  NULL,
  '¡Queremos mantenernos conectados contigo! Necesitamos actualizar nuestra base de datos. Por favor, ingresa al siguiente enlace y completa tu información.',
  'Este espacio ofrece acompañamiento y orientación. Si tú u otra persona están en peligro inmediato, comunícate con los servicios oficiales de emergencia.'
)
ON CONFLICT (id) DO NOTHING;

-- Bible verses for the hero slider
INSERT INTO public.bible_verses (verse_text, reference, image_url, gradient_preset, is_active, display_order)
VALUES
  (
    'Ninguno tenga en poco tu juventud, sino sé ejemplo de los creyentes en palabra, conducta, amor, espíritu, fe y pureza.',
    '1 Timoteo 4:12',
    NULL,
    'midnight-purple',
    true,
    1
  ),
  (
    'Mira que te mando que te esfuerces y seas valiente; no temas ni desmayes, porque Jehová tu Dios estará contigo en dondequiera que vayas.',
    'Josué 1:9',
    NULL,
    'royal-indigo',
    true,
    2
  ),
  (
    'Lámpara es a mis pies tu palabra, y lumbrera a mi camino.',
    'Salmos 119:105',
    NULL,
    'velvet-gold',
    true,
    3
  ),
  (
    'Porque yo sé los pensamientos que tengo acerca de vosotros, dice Jehová, pensamientos de paz, y no de mal, para daros el fin que esperáis.',
    'Jeremías 29:11',
    NULL,
    'deep-cosmos',
    true,
    4
  );

-- Sample Activities & Integrations (relative to CURRENT_DATE so calendar is always alive)
INSERT INTO public.activities (
  title, description, activity_date, start_time, end_time, location,
  category, responsible_name, status, is_featured
) VALUES
  (
    'Noche de Adoración y Palabra',
    'Un tiempo especial de alabanza, oración y reflexión bíblica preparado por y para los jóvenes de la congregación. Invita a tus amigos.',
    CURRENT_DATE + 3,
    '19:00',
    '21:00',
    'Auditorio Principal',
    'Cultos juveniles',
    'Líder Daniel Morales',
    'publicada',
    true
  ),
  (
    'Integración Juvenil: Tarde de Juegos y Fogata',
    'Compartiremos dinámicas en equipo, música acústica, refrigerios y un espacio para conocer nuevos amigos en un ambiente sano y alegre.',
    CURRENT_DATE + 7,
    '16:00',
    '19:30',
    'Parque Central – Zona Campestre',
    'Integraciones',
    'Coordinadora Valeria Gómez',
    'publicada',
    false
  ),
  (
    'Jornada Misionera: Manos que Abrazan',
    'Visita comunitaria con entrega de kits solidarios, oración y actividades recreativas para niños del sector.',
    CURRENT_DATE + 12,
    '08:30',
    '13:00',
    'Punto de encuentro: Templo Central',
    'Actividades misioneras',
    'Mateo Herrera',
    'publicada',
    false
  ),
  (
    'Ensayo General de Alabanza Juvenil',
    'Preparación musical y técnica para el culto juvenil de fin de mes. Puntualidad para prueba de sonido.',
    CURRENT_DATE + 5,
    '18:00',
    '20:00',
    'Salón de Música',
    'Ensayos',
    'Sofía Ramírez',
    'publicada',
    false
  ),
  (
    'Campamento Juvenil: Raíces Profundas',
    'Tres días de retiro espiritual, talleres interactivos, fogatas y renovación de propósito. Inscripciones abiertas con liderazgo.',
    CURRENT_DATE + 24,
    '07:00',
    '18:00',
    'Finca El Refugio',
    'Campamentos',
    'Comité Juvenil Central',
    'publicada',
    false
  ),
  (
    'Integración: Café y Conversatorio de Propósito',
    'Un espacio cercano para conversar sobre decisiones, estudios, fe y amistad mientras disfrutamos una tarde de café.',
    CURRENT_DATE - 5,
    '17:00',
    '19:00',
    'Salón Juvenil 2',
    'Integraciones',
    'Valeria Gómez',
    'publicada',
    false
  );

-- 911 Support Contacts (Voluntary trusted church counselors)
INSERT INTO public.support_contacts_911 (
  first_name, last_name, role_title, category, short_description, welcome_message,
  phone, gender, priority, status, is_available, allow_whatsapp, allow_call, allow_sms, voluntary_consent_verified
) VALUES
  (
    'Andrés', 'Castillo',
    'Pastor de Jóvenes',
    'Consejería Pastoral',
    'Acompañamiento espiritual, orientación personal y escucha confidencial para jóvenes.',
    'Hola, soy Andrés. Gracias por confiar en este espacio; estoy aquí para escucharte sin juzgar y orar contigo.',
    '+573001112233',
    'hombre', 1, 'activo', true, true, true, true, true
  ),
  (
    'Camila', 'Mendoza',
    'Líder de Acompañamiento Juvenil',
    'Acompañamiento Cercano',
    'Orientación juvenil, escucha activa y apoyo en momentos de ansiedad o decisiones importantes.',
    '¡Hola! Soy Camila. Me alegra que hayas dado este paso. Puedes escribirme o llamarme con total tranquilidad.',
    '+573002223344',
    'mujer', 2, 'activo', true, true, true, true, true
  ),
  (
    'Samuel', 'Vargas',
    'Mentor Juvenil',
    'Mentoría y Oración',
    'Acompañamiento fraterno en retos académicos, familiares y vida cristiana diaria.',
    'Hola, soy Samuel. No tienes que cargar esto solo; escríbeme cuando te sientas listo para conversar.',
    '+573003334455',
    'hombre', 3, 'activo', true, true, true, true, true
  ),
  (
    'Laura', 'Paredes',
    'Consejera Juvenil',
    'Consejería y Orientación',
    'Escucha empática, apoyo emocional desde la fe y acompañamiento para jóvenes y adolescentes.',
    'Hola, soy Laura. Estoy disponible para escucharte con cariño y confidencialidad. Cuenta conmigo.',
    '+573004445566',
    'mujer', 4, 'activo', true, true, true, true, true
  ),
  (
    'David', 'Ríos',
    'Coordinador de Integraciones',
    'Liderazgo Juvenil',
    'Apoyo cercano, amistad cristiana y conexión con grupos pequeños de la congregación.',
    '¡Hola! Soy David. Aquí tienes un amigo dispuesto a escucharte y acompañarte hoy.',
    '+573005556677',
    'hombre', 5, 'activo', true, true, true, true, true
  ),
  (
    'Mariana', 'Silva',
    'Líder de Intercesión Juvenil',
    'Mentoría y Oración',
    'Oración, acompañamiento espiritual y escucha cercana en momentos difíciles.',
    'Hola, soy Mariana. Quiero que sepas que Dios te ama y no estás solo. Estoy aquí para escucharte.',
    '+573006667788',
    'mujer', 6, 'activo', true, true, true, true, true
  );
