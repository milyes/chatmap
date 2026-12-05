import { ModuleMetadata, PortalMetadata } from '../types';

export type ValidatedMetadata = PortalMetadata & Partial<ModuleMetadata>;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isLocalizedOrString(value: unknown): boolean {
  if (typeof value === 'string') return true;
  if (!isPlainObject(value)) return false;
  return (
    (value.fr === undefined || typeof value.fr === 'string') &&
    (value.en === undefined || typeof value.en === 'string') &&
    (value.code === undefined || typeof value.code === 'string')
  );
}

export function validateMetadata(data: unknown): ValidatedMetadata {
  if (!isPlainObject(data)) {
    throw new Error('METADATA.json doit contenir un objet JSON à la racine.');
  }

  const record = data;

  if (
    record.licenses_and_core !== undefined &&
    (!Array.isArray(record.licenses_and_core) ||
      !record.licenses_and_core.every((item) => typeof item === 'string'))
  ) {
    throw new Error('licenses_and_core doit être un tableau de chaînes.');
  }

  if (
    record.verification_url !== undefined &&
    typeof record.verification_url !== 'string'
  ) {
    throw new Error('verification_url doit être une chaîne de caractères.');
  }

  if (
    record.recipient_name !== undefined &&
    typeof record.recipient_name !== 'string'
  ) {
    throw new Error('recipient_name doit être une chaîne de caractères.');
  }

  if (
    record.event_program !== undefined &&
    typeof record.event_program !== 'string'
  ) {
    throw new Error('event_program doit être une chaîne de caractères.');
  }

  if (
    record.issuing_organization !== undefined &&
    typeof record.issuing_organization !== 'string'
  ) {
    throw new Error('issuing_organization doit être une chaîne de caractères.');
  }

  if (
    record.document_type !== undefined &&
    !isLocalizedOrString(record.document_type)
  ) {
    throw new Error(
      'document_type doit être une chaîne ou un objet { fr, en }.'
    );
  }

  if (record.status !== undefined && !isLocalizedOrString(record.status)) {
    throw new Error('status doit être une chaîne ou un objet { code, fr, en }.');
  }

  if (
    record.portal_description !== undefined &&
    !isLocalizedOrString(record.portal_description)
  ) {
    throw new Error(
      'portal_description doit être une chaîne ou un objet { fr, en }.'
    );
  }

  if (record.module !== undefined && !isPlainObject(record.module)) {
    throw new Error('module doit être un objet JSON valide.');
  }

  if (record.author !== undefined && !isPlainObject(record.author)) {
    throw new Error('author doit être un objet JSON valide.');
  }

  if (record.security !== undefined && !isPlainObject(record.security)) {
    throw new Error('security doit être un objet JSON valide.');
  }

  if (
    record.traceability !== undefined &&
    !isPlainObject(record.traceability)
  ) {
    throw new Error('traceability doit être un objet JSON valide.');
  }

  const hasPortalFields =
    record.recipient_name !== undefined ||
    record.event_program !== undefined ||
    record.verification_url !== undefined ||
    record.licenses_and_core !== undefined;
  const hasModuleFields =
    record.module !== undefined || record.author !== undefined;

  if (!hasPortalFields && !hasModuleFields) {
    throw new Error(
      'METADATA.json ne contient aucun champ de certificat ou de module reconnu.'
    );
  }

  return record as ValidatedMetadata;
}

export async function fetchValidatedMetadata(
  url = '/METADATA.json',
  signal?: AbortSignal
): Promise<ValidatedMetadata> {
  const response = await fetch(url, { cache: 'no-store', signal });
  if (!response.ok) {
    throw new Error(
      `Échec du chargement des métadonnées (${response.status} ${response.statusText})`
    );
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('text/html')) {
    throw new Error(
      "Réponse HTML reçue au lieu de JSON brut pour les métadonnées."
    );
  }

  const parsed: unknown = await response.json();
  return validateMetadata(parsed);
}
