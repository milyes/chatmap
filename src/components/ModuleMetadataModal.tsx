import React, { useCallback, useEffect, useState } from 'react';
import {
  X,
  ShieldCheck,
  Copy,
  Check,
  ExternalLink,
  FileJson,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import {
  fetchValidatedMetadata,
  ValidatedMetadata,
} from '../utils/metadata';

type MetadataSourceKey = 'portal' | 'module';

const SOURCE_OPTIONS: Record<
  MetadataSourceKey,
  { label: string; url: string; apiUrl: string }
> = {
  portal: {
    label: 'Certificat Portail',
    url: '/METADATA.json',
    apiUrl: '/api/metadata?source=portal',
  },
  module: {
    label: 'Noyau Module',
    url: '/assets/aistudio/METADATA_120fbe4b.json',
    apiUrl: '/api/metadata?source=module',
  },
};

function resolveLocalizedText(
  value?: string | { fr?: string; en?: string; code?: string }
): { primary: string; secondary?: string } {
  if (!value) return { primary: '—' };
  if (typeof value === 'string') return { primary: value };
  const primary = value.fr || value.en || value.code || '—';
  const secondary =
    value.fr && value.en && value.fr !== value.en ? value.en : undefined;
  return { primary, secondary };
}

interface ModuleMetadataModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ModuleMetadataModal: React.FC<ModuleMetadataModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [sourceKey, setSourceKey] = useState<MetadataSourceKey>('portal');
  const [metadata, setMetadata] = useState<ValidatedMetadata | null>(null);
  const [rawJson, setRawJson] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'json'>('overview');
  const [copied, setCopied] = useState<boolean>(false);
  const [reloadNonce, setReloadNonce] = useState<number>(0);

  const activeSource = SOURCE_OPTIONS[sourceKey];

  const handleRefresh = useCallback(() => {
    setReloadNonce((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    const controller = new AbortController();

    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const validated = await fetchValidatedMetadata(
          activeSource.url,
          controller.signal
        );
        if (cancelled) return;
        setMetadata(validated);
        setRawJson(JSON.stringify(validated, null, 2));
      } catch (err) {
        if (cancelled) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const message =
          err instanceof Error
            ? err.message
            : 'Impossible de charger ou valider les métadonnées.';
        setMetadata(null);
        setRawJson('');
        setError(message);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [isOpen, activeSource.url, reloadNonce]);

  if (!isOpen) return null;

  const handleCopyJson = async () => {
    if (!rawJson) return;
    try {
      await navigator.clipboard.writeText(rawJson);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const docType = resolveLocalizedText(metadata?.document_type);
  const statusInfo = resolveLocalizedText(metadata?.status);
  const portalDesc = resolveLocalizedText(metadata?.portal_description);

  const modalTitle = metadata?.module
    ? `${metadata.module.name} · ${metadata.module.version}`
    : metadata?.recipient_name
      ? `${metadata.recipient_name} · ${docType.primary}`
      : 'Vérification des métadonnées';

  const modalSubtitle = metadata?.module
    ? `${metadata.module.status} · ${metadata.module.release_date}`
    : metadata?.event_program || 'Validation structurée METADATA.json';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="module-metadata-title"
    >
      <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="module-metadata-title"
                className="text-base font-semibold text-slate-900 truncate"
              >
                {modalTitle}
              </h2>
              <p className="text-xs text-slate-500 truncate">{modalSubtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre de métadonnées"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Source & View Toolbar */}
        <div className="px-6 py-2.5 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            {/* Source Selector */}
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              {(Object.keys(SOURCE_OPTIONS) as MetadataSourceKey[]).map(
                (key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSourceKey(key)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition whitespace-nowrap shrink-0 ${
                      sourceKey === key
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {SOURCE_OPTIONS[key].label}
                  </button>
                )
              )}
            </div>

            {/* View Toggle */}
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition whitespace-nowrap shrink-0 ${
                  activeTab === 'overview'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Aperçu
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('json')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  activeTab === 'json'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileJson className="w-3.5 h-3.5" />
                <span>JSON brut</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isLoading}
              title="Revalider sans cache"
              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
              />
              <span>Revalider</span>
            </button>
            <button
              type="button"
              onClick={handleCopyJson}
              disabled={!rawJson}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Copié</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copier</span>
                </>
              )}
            </button>
            <a
              href={activeSource.url}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span>Fichier</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs">
          {isLoading && (
            <div className="space-y-3 animate-pulse">
              <div className="h-4 bg-slate-100 rounded w-1/3" />
              <div className="h-20 bg-slate-100 rounded" />
              <div className="h-20 bg-slate-100 rounded" />
            </div>
          )}

          {error && !isLoading && (
            <div className="border border-red-200 bg-red-50 rounded-xl p-4 flex items-start justify-between gap-4">
              <div className="flex items-start gap-2.5 text-red-800">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    Validation des métadonnées échouée
                  </p>
                  <p className="text-red-700 mt-1 font-mono">{error}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRefresh}
                className="px-3 py-1.5 bg-white border border-red-200 rounded-lg text-red-700 font-medium hover:bg-red-100/50 transition flex items-center gap-1.5 shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Réessayer</span>
              </button>
            </div>
          )}

          {metadata && !isLoading && activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Portal Certificate Schema Fields */}
              {(metadata.recipient_name ||
                metadata.event_program ||
                metadata.licenses_and_core) && (
                <section className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-slate-900">
                    01. Certificat &amp; Émission
                  </h3>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 border-t border-slate-100 pt-3">
                    <div>
                      <dt className="text-slate-500">Type de document</dt>
                      <dd className="font-medium text-slate-900 mt-0.5">
                        {docType.primary}
                        {docType.secondary ? ` / ${docType.secondary}` : ''}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Statut de vérification</dt>
                      <dd className="font-semibold text-emerald-700 mt-0.5">
                        {statusInfo.primary}
                        {statusInfo.secondary
                          ? ` (${statusInfo.secondary})`
                          : ''}
                      </dd>
                    </div>
                    {metadata.recipient_name && (
                      <div>
                        <dt className="text-slate-500">Titulaire</dt>
                        <dd className="font-medium text-slate-900 mt-0.5">
                          {metadata.recipient_name}
                        </dd>
                      </div>
                    )}
                    {metadata.issuing_organization && (
                      <div>
                        <dt className="text-slate-500">Émetteur</dt>
                        <dd className="font-medium text-slate-900 mt-0.5">
                          {metadata.issuing_organization}
                        </dd>
                      </div>
                    )}
                    {metadata.event_program && (
                      <div className="sm:col-span-2">
                        <dt className="text-slate-500">Événement / Programme</dt>
                        <dd className="font-medium text-slate-900 mt-0.5">
                          {metadata.event_program}
                        </dd>
                      </div>
                    )}
                    {metadata.licenses_and_core &&
                      metadata.licenses_and_core.length > 0 && (
                        <div className="sm:col-span-2">
                          <dt className="text-slate-500">Licences &amp; Noyau</dt>
                          <dd className="font-mono text-slate-900 mt-0.5">
                            {metadata.licenses_and_core.join(' · ')}
                          </dd>
                        </div>
                      )}
                    {metadata.verification_url && (
                      <div className="sm:col-span-2">
                        <dt className="text-slate-500">URL officielle de vérification</dt>
                        <dd className="mt-0.5">
                          <a
                            href={metadata.verification_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline font-mono inline-flex items-center gap-1 break-all"
                          >
                            <span>{metadata.verification_url}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        </dd>
                      </div>
                    )}
                    {metadata.portal_description && (
                      <div className="sm:col-span-2">
                        <dt className="text-slate-500">Description du portail</dt>
                        <dd className="text-slate-700 leading-relaxed mt-0.5 space-y-1">
                          <p>{portalDesc.primary}</p>
                          {portalDesc.secondary && (
                            <p className="text-slate-500">{portalDesc.secondary}</p>
                          )}
                        </dd>
                      </div>
                    )}
                  </dl>
                </section>
              )}

              {/* Module Release Schema Fields */}
              {metadata.module && (
                <section className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-slate-900">
                    01. Module Release
                  </h3>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 border-t border-slate-100 pt-3">
                    <div>
                      <dt className="text-slate-500">Module</dt>
                      <dd className="font-medium text-slate-900 mt-0.5">
                        {metadata.module.name} · {metadata.module.version}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Version &amp; Date</dt>
                      <dd className="font-mono tabular-nums text-slate-900 mt-0.5">
                        {metadata.module.release_tag} /{' '}
                        {metadata.module.release_date}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Namespace</dt>
                      <dd className="font-mono text-slate-900 mt-0.5">
                        {metadata.module.namespace}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Statut</dt>
                      <dd className="font-medium text-emerald-700 mt-0.5">
                        {metadata.module.status}
                      </dd>
                    </div>
                  </dl>
                </section>
              )}

              {metadata.author && (
                <section className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-slate-900">
                    02. Auteur &amp; Organisation
                  </h3>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 border-t border-slate-100 pt-3">
                    <div>
                      <dt className="text-slate-500">Nom complet</dt>
                      <dd className="font-medium text-slate-900 mt-0.5">
                        {metadata.author.full_name}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Organisation</dt>
                      <dd className="font-medium text-slate-900 mt-0.5">
                        {metadata.author.organization}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Contact</dt>
                      <dd className="mt-0.5">
                        <a
                          href={`mailto:${metadata.author.email}`}
                          className="text-blue-600 hover:underline font-mono"
                        >
                          {metadata.author.email}
                        </a>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">ORCID</dt>
                      <dd className="mt-0.5">
                        <a
                          href={`https://orcid.org/${metadata.author.orcid}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline font-mono tabular-nums inline-flex items-center gap-1"
                        >
                          <span>{metadata.author.orcid}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </dd>
                    </div>
                  </dl>
                </section>
              )}

              {metadata.security && (
                <section className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-slate-900">
                    03. Sécurité &amp; Souveraineté
                  </h3>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 border-t border-slate-100 pt-3">
                    <div>
                      <dt className="text-slate-500">Sceau &amp; Rectification</dt>
                      <dd className="font-medium text-slate-900 mt-0.5">
                        {metadata.security.seal_verified
                          ? 'Sceau vérifié'
                          : 'Non vérifié'}{' '}
                        ·{' '}
                        {metadata.security.rectification_applied
                          ? 'Rectification appliquée'
                          : 'Sans rectification'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Souveraineté &amp; Réseau</dt>
                      <dd className="font-mono text-slate-900 mt-0.5">
                        {metadata.security.sovereignty_level} /{' '}
                        {metadata.security.network_policy}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-slate-500">Sandbox</dt>
                      <dd className="font-mono text-slate-900 mt-0.5">
                        {metadata.security.sandbox}
                      </dd>
                    </div>
                  </dl>
                </section>
              )}

              {metadata.traceability && (
                <section className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-slate-900">
                    04. Traçabilité &amp; Conformité
                  </h3>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 border-t border-slate-100 pt-3">
                    <div>
                      <dt className="text-slate-500">Protocole &amp; Schéma</dt>
                      <dd className="font-mono text-slate-900 mt-0.5">
                        {metadata.traceability.protocol} ·{' '}
                        {metadata.traceability.event_schema}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Standard</dt>
                      <dd className="font-mono text-slate-900 mt-0.5">
                        {metadata.traceability.data_standard}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-slate-500">Empreinte SHA-256</dt>
                      <dd className="font-mono text-slate-800 mt-0.5 break-all">
                        {metadata.traceability.sha256_pack_zip}
                      </dd>
                    </div>
                  </dl>
                </section>
              )}
            </div>
          )}

          {metadata && !isLoading && activeTab === 'json' && (
            <div className="space-y-2">
              <div className="text-slate-500 flex items-center justify-between gap-2">
                <span>Source validée</span>
                <code className="font-mono text-slate-700 truncate">
                  {activeSource.url}
                </code>
              </div>
              <pre className="bg-slate-950 text-slate-100 p-4 rounded-xl overflow-x-auto font-mono text-[11px] leading-relaxed">
                {rawJson}
              </pre>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-[11px] text-slate-500 font-mono truncate">
              {activeSource.url}
            </span>
            <a
              href={activeSource.apiUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-blue-600 hover:underline font-mono shrink-0"
            >
              /api/metadata
            </a>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition whitespace-nowrap shrink-0"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
