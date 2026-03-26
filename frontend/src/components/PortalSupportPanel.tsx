import { AlertCircle, ArrowRight, MessageCircle, ShieldCheck } from 'lucide-react';
import { PortalConfig } from '../utils/portalConfig';

type PortalSupportPanelProps = {
  portalConfig: PortalConfig;
  audience: 'MORADOR' | 'ZELADOR';
};

function onlyDigits(value: string) {
  return value.replace(/\D/g, '');
}

function resolveWhatsappHref(value: string) {
  const trimmed = value.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return `https://wa.me/${onlyDigits(trimmed)}`;
}

export const PortalSupportPanel = ({ portalConfig, audience }: PortalSupportPanelProps) => {
  const showWhatsApp = portalConfig.whatsappChannels.length > 0;
  const showSupportBlocks =
    portalConfig.reportPhones.length > 0 || portalConfig.emergencyPhones.length > 0 || portalConfig.usefulLinks.length > 0;

  if (!showWhatsApp && !showSupportBlocks) {
    return null;
  }

  return (
    <section className="mt-8 rounded-3xl border border-slate-200 bg-slate-100/70 p-4 sm:p-5">
      <div className="mb-4">
        <h3 className="text-[11px] font-black text-slate-700 uppercase tracking-[0.2em] flex items-center gap-2">
          <ShieldCheck size={14} className="text-amber-600" /> Contatos e Serviços
        </h3>
        <p className="text-[11px] text-slate-500 mt-1">
          Informações públicas organizadas por condomínio para apoio ao {audience === 'MORADOR' ? 'morador' : 'zelador'}.
        </p>
      </div>

      {showWhatsApp && (
        <div className="mb-4">
          <h4 className="mb-3 text-xs font-black uppercase tracking-[0.18em] text-slate-500">Canais do Condomínio</h4>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {portalConfig.whatsappChannels.map((canal) => (
              <a
                key={canal.label}
                href={resolveWhatsappHref(canal.value)}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-start gap-3 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm transition-all hover:border-green-500"
              >
                <div className="bg-green-100 p-2 rounded-xl text-green-600 group-hover:bg-green-600 group-hover:text-white transition-colors">
                  <MessageCircle size={20} />
                </div>
                <div className="min-w-0 flex flex-col">
                  <span className="text-[9px] font-black text-slate-400 uppercase">WhatsApp</span>
                  <span className="break-words text-xs font-bold text-slate-700">{canal.label}</span>
                  {canal.subtitle && <span className="break-words text-[11px] text-slate-500">{canal.subtitle}</span>}
                </div>
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        <article className="rounded-3xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5">
          <h4 className="text-sm font-black text-slate-800 mb-3">Disk Denúncias</h4>
          <div className="space-y-2">
            {portalConfig.reportPhones.length === 0 && (
              <p className="text-xs text-slate-500">Nenhum contato público configurado.</p>
            )}
            {portalConfig.reportPhones.map((item) => (
              <a
                key={item.label}
                href={`tel:${onlyDigits(item.value)}`}
                className="flex items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 transition-all hover:bg-amber-100"
              >
                <div className="min-w-0">
                  <p className="break-words text-xs font-bold text-slate-700">{item.label}</p>
                  <p className="break-words text-[11px] text-slate-500">{item.subtitle || item.value}</p>
                </div>
                <AlertCircle size={16} className="text-amber-600" />
              </a>
            ))}
          </div>
        </article>

        <article className="rounded-3xl border border-red-200 bg-red-50 p-4 shadow-sm sm:p-5">
          <h4 className="text-sm font-black text-red-700 mb-3">Emergência</h4>
          <div className="space-y-2">
            {portalConfig.emergencyPhones.length === 0 && (
              <p className="rounded-xl bg-white px-3 py-3 text-[11px] text-slate-500">
                Nenhum contato de emergência configurado.
              </p>
            )}
            {portalConfig.emergencyPhones.map((item) => (
              <a
                key={item.label}
                href={`tel:${onlyDigits(item.value)}`}
                className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-white px-3 py-2 transition-all hover:bg-red-50"
              >
                <div className="min-w-0">
                  <p className="break-words text-xs font-bold text-slate-700">{item.label}</p>
                  <p className="break-words text-[11px] text-slate-500">{item.subtitle || item.value}</p>
                </div>
                <span className="rounded-lg border border-red-200 px-2 py-1 text-[10px] font-black uppercase text-red-600">
                  Ligar
                </span>
              </a>
            ))}
          </div>
        </article>

        <article className="rounded-3xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5">
          <h4 className="text-sm font-black text-slate-800 mb-2">Links Úteis</h4>
          <p className="text-[11px] text-slate-500 mb-3">
            Serviços públicos e links de apoio vinculados ao condomínio ativo.
          </p>
          <div className="space-y-2">
            {portalConfig.usefulLinks.length === 0 && (
              <p className="text-xs text-slate-500">Nenhum link útil configurado.</p>
            )}
            {portalConfig.usefulLinks.map((item) => (
              <a
                key={item.label}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2 transition-all hover:bg-blue-100"
              >
                <span className="min-w-0 break-words text-xs font-bold text-slate-700">
                  {item.label}
                  {item.subtitle ? ` · ${item.subtitle}` : ''}
                </span>
                <ArrowRight size={14} className="text-blue-600" />
              </a>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
};
