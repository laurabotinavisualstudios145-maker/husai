import type { YouthMember } from '../types';

export const DATA_PROTECTION_VERSION = 'v1.0';

export const DATA_PROTECTION_SUMMARY =
  'Autorizo de manera libre, previa, expresa e informada el tratamiento de mis datos personales por parte del liderazgo juvenil de la congregación a través de SIBA, exclusivamente para fines de acompañamiento pastoral, comunicación de actividades juveniles, organización por sectores/barrios y actualización de la base de datos de la iglesia.';

export const DATA_PROTECTION_FULL_TEXT = `AUTORIZACIÓN PARA EL TRATAMIENTO DE DATOS PERSONALES (VERSIÓN ${DATA_PROTECTION_VERSION})

En cumplimiento de la normativa vigente sobre Protección de Datos Personales (Ley 1581 de 2012 y disposiciones concordantes de Habeas Data), declaro de manera libre, previa, expresa, voluntaria e informada que autorizo al liderazgo juvenil de la congregación (plataforma SIBA – Asistente Digital Juvenil) para recolectar, almacenar, actualizar y utilizar los datos personales suministrados en este formulario, bajo las siguientes condiciones:

1. FINALIDAD DEL TRATAMIENTO
Los datos registrados (nombre completo, fecha de nacimiento, edad calculada, teléfonos de contacto, dirección, barrio, estado de bautismo y promesado) serán utilizados únicamente para:
• Mantener actualizada la base de datos interna de jóvenes de la congregación.
• Informar oportunamente sobre actividades, cultos juveniles, integraciones, campamentos y reuniones.
• Organizar el acompañamiento cercano, visitas pastorales, grupos por barrios/sectores y logística de transporte cuando se requiera.
• Contactar al joven o a su número de contacto alternativo ante novedades o emergencias relacionadas con actividades juveniles.

2. CONFIDENCIALIDAD Y SEGURIDAD
• La información es de acceso restringido únicamente a los administradores autorizados de la congregación.
• SIBA NO vende, alquila ni comparte datos personales con terceros ajenos a la congregación.

3. MENORES DE EDAD
En caso de que el joven sea menor de 18 años, se declara que el diligenciamiento de estos datos cuenta con el conocimiento y autorización de sus padres o acudiente legal, velando siempre por el interés superior del menor.

4. DERECHOS DEL TITULAR
Como titular de los datos personales tienes derecho en cualquier momento a conocer, actualizar, rectificar o solicitar la supresión de tu información, así como revocar esta autorización comunicándote con el liderazgo juvenil de la congregación.`;

/**
 * Calculates exact current age from a YYYY-MM-DD birth date.
 */
export function calculateAge(birthDateISO: string | null | undefined): number | null {
  if (!birthDateISO || !/^\d{4}-\d{2}-\d{2}$/.test(birthDateISO)) return null;
  const [y, m, d] = birthDateISO.split('-').map(Number);
  const today = new Date();
  const birth = new Date(y, m - 1, d);
  if (Number.isNaN(birth.getTime()) || birth > today) return null;

  let age = today.getFullYear() - y;
  const monthDiff = today.getMonth() - (m - 1);
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < d)) {
    age -= 1;
  }
  return age >= 0 && age <= 120 ? age : null;
}

/**
 * Normalizes strings for accent-insensitive, case-insensitive grouping.
 * Example: "  San  José " -> "san jose"
 */
export function normalizeTextKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalizes Colombian/Latin American street addresses so slight spelling variants match:
 * "Cll 45 # 12 - 30" === "Calle 45 No. 12-30"
 */
export function normalizeAddressKey(address: string): string {
  const base = address
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[#°º]/g, ' ')
    .replace(/\b(no\.?|num\.?|nro\.?)\b/g, ' ')
    .replace(/\b(cll\.?|cl\.?)\b/g, 'calle')
    .replace(/\b(carr\.?|cra\.?|cr\.?|kr\.?|kra\.?)\b/g, 'carrera')
    .replace(/\b(av\.?|avda\.?)\b/g, 'avenida')
    .replace(/\b(dg\.?|diag\.?)\b/g, 'diagonal')
    .replace(/\b(tv\.?|transv\.?|trv\.?)\b/g, 'transversal')
    .replace(/\b(mz\.?)\b/g, 'manzana')
    .replace(/\b(cs\.?)\b/g, 'casa')
    .replace(/\b(apto\.?|apt\.?)\b/g, 'apartamento')
    .replace(/(\d+)\s+bis\b/g, '$1bis')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!base || base === 'no especifica' || base === 'sin direccion' || base === 'xx') {
    return '';
  }
  return base;
}

/**
 * Extracts primary road corridor (e.g., "calle 45" or "carrera 12") to identify
 * youth living along the same street/block within the same neighborhood.
 */
export function extractStreetCorridor(address: string): string | null {
  const norm = normalizeAddressKey(address);
  const match = norm.match(/\b(calle|carrera|avenida|diagonal|transversal|manzana)\s+\d+[a-z]?/);
  return match ? match[0] : null;
}

export interface NeighborhoodGroup {
  key: string;
  label: string;
  members: YouthMember[];
  avgAge: number | null;
}

export function groupYouthByNeighborhood(members: YouthMember[]): NeighborhoodGroup[] {
  const map = new Map<string, NeighborhoodGroup>();
  for (const m of members) {
    const key = normalizeTextKey(m.neighborhood) || 'sin-barrio';
    const existing = map.get(key);
    if (existing) {
      existing.members.push(m);
    } else {
      map.set(key, {
        key,
        label: m.neighborhood.trim() || 'Sin barrio',
        members: [m],
        avgAge: null,
      });
    }
  }

  return Array.from(map.values())
    .map((group) => {
      const ages = group.members
        .map((m) => calculateAge(m.birth_date))
        .filter((a): a is number => a !== null);
      const avgAge = ages.length > 0 ? Math.round(ages.reduce((s, a) => s + a, 0) / ages.length) : null;
      return { ...group, avgAge };
    })
    .sort((a, b) => b.members.length - a.members.length || a.label.localeCompare(b.label));
}

export interface AddressMatchGroup {
  key: string;
  matchType: 'exacta' | 'misma_via';
  displayLabel: string;
  neighborhoodLabel: string;
  members: YouthMember[];
}

/**
 * Detects:
 * 1. Exact matching addresses (same normalized address — e.g. same household/building).
 * 2. Same street corridor within the same neighborhood (e.g. same Calle/Carrera in the same barrio).
 */
export function findMatchingAddressGroups(members: YouthMember[]): AddressMatchGroup[] {
  const exactMap = new Map<string, YouthMember[]>();
  for (const m of members) {
    const addrKey = normalizeAddressKey(m.address);
    if (!addrKey) continue;
    const list = exactMap.get(addrKey) ?? [];
    list.push(m);
    exactMap.set(addrKey, list);
  }

  const results: AddressMatchGroup[] = [];
  const exactMatchedMemberIds = new Set<string>();

  for (const [key, list] of exactMap.entries()) {
    if (list.length >= 2) {
      list.forEach((m) => exactMatchedMemberIds.add(m.id));
      results.push({
        key: `exact:${key}`,
        matchType: 'exacta',
        displayLabel: list[0].address,
        neighborhoodLabel: list[0].neighborhood,
        members: list,
      });
    }
  }

  // Corridor matches within same neighborhood (excluding groups where all members were already grouped identically)
  const corridorMap = new Map<string, { corridor: string; neighborhood: string; members: YouthMember[] }>();
  for (const m of members) {
    const corridor = extractStreetCorridor(m.address);
    const barrioKey = normalizeTextKey(m.neighborhood);
    if (!corridor || !barrioKey) continue;
    const composite = `${barrioKey}::${corridor}`;
    const existing = corridorMap.get(composite);
    if (existing) {
      existing.members.push(m);
    } else {
      corridorMap.set(composite, {
        corridor,
        neighborhood: m.neighborhood.trim(),
        members: [m],
      });
    }
  }

  for (const [composite, info] of corridorMap.entries()) {
    if (info.members.length < 2) continue;
    // Only add as "misma_via" if there are at least 2 distinct exact addresses on that street
    const distinctExact = new Set(info.members.map((m) => normalizeAddressKey(m.address)));
    if (distinctExact.size >= 2) {
      results.push({
        key: `corridor:${composite}`,
        matchType: 'misma_via',
        displayLabel: info.corridor.replace(/\b\w/g, (c) => c.toUpperCase()),
        neighborhoodLabel: info.neighborhood,
        members: info.members,
      });
    }
  }

  return results.sort((a, b) => {
    if (a.matchType !== b.matchType) return a.matchType === 'exacta' ? -1 : 1;
    return b.members.length - a.members.length;
  });
}

export function exportYouthMembersToCsv(members: YouthMember[]): string {
  const headers = [
    'Nombre completo',
    'Fecha de nacimiento',
    'Edad',
    'Teléfono',
    'Teléfono alternativo',
    'Dirección',
    'Barrio',
    'Bautizado',
    'Promesado',
    'Correo',
    'Autorización datos',
    'Fecha autorización',
  ];

  const escapeCell = (val: string | number | null | undefined) => {
    const str = String(val ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = members.map((m) => [
    m.full_name,
    m.birth_date ?? 'Sin fecha',
    calculateAge(m.birth_date) ?? '',
    m.phone,
    m.alt_phone ?? '',
    m.address,
    m.neighborhood,
    m.is_baptized ? 'Sí' : 'No',
    m.is_promised ? 'Sí' : 'No',
    m.email ?? '',
    m.data_protection_accepted ? `Aceptada (${m.data_protection_version})` : 'No',
    m.data_protection_accepted_at,
  ]);

  return [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join(
    '\r\n'
  );
}
