import { AlertCircle, ArrowRight, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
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
  const showBillingLink = audience === 'MORADOR' && portalConfig.billingLink;

  if (!showWhatsApp && !showSupportBlocks && !showBillingLink) {
    return null;
  }

  return (
    <section className="mt-8 rounded-3xl border border-slate-200 bg-slate-100/70 p-4 md:p-5">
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
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {portalConfig.whatsappChannels.map((canal) => (
              <a
                key={canal.label}
                href={resolveWhatsappHref(canal.value)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 bg-white p-3 rounded-2xl border border-slate-100 shadow-sm hover:border-green-500 transition-all group"
              >
                <div className="bg-green-100 p-2 rounded-xl text-green-600 group-hover:bg-green-600 group-hover:text-white transition-colors">
                  <MessageCircle size={20} />
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] font-black text-slate-400 uppercase">WhatsApp</span>
                  <span className="text-xs font-bold text-slate-700">{canal.label}</span>
                  {canal.subtitle && <span className="text-[11px] text-slate-500">{canal.subtitle}</span>}
                </div>
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        <article className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm">
          <h4 className="text-sm font-black text-slate-800 mb-3">Disk Denúncias</h4>
          <div className="space-y-2">
            {portalConfig.reportPhones.length === 0 && (
              <p className="text-xs text-slate-500">Nenhum contato público configurado.</p>
            )}
            {portalConfig.reportPhones.map((item) => (
              <a
                key={item.label}
                href={`tel:${onlyDigits(item.value)}`}
                className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 hover:bg-amber-100 transition-all"
              >
                <div>
                  <p className="text-xs font-bold text-slate-700">{item.label}</p>
                  <p className="text-[11px] text-slate-500">{item.subtitle || item.value}</p>
                </div>
                <AlertCircle size={16} className="text-amber-600" />
              </a>
            ))}
          </div>
        </article>

        <article className="bg-red-50 border border-red-200 rounded-3xl p-4 shadow-sm">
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
                className="flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-white px-3 py-2 hover:bg-red-50 transition-all"
              >
                <div>
                  <p className="text-xs font-bold text-slate-700">{item.label}</p>
                  <p className="text-[11px] text-slate-500">{item.subtitle || item.value}</p>
                </div>
                <span className="rounded-lg border border-red-200 px-2 py-1 text-[10px] font-black uppercase text-red-600">
                  Ligar
                </span>
              </a>
            ))}
          </div>
        </article>

        <article className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm">
          <h4 className="text-sm font-black text-slate-800 mb-2">Links Úteis</h4>
          <p className="text-[11px] text-slate-500 mb-3">
            Serviços públicos e links de apoio vinculados ao condomínio ativo.
          </p>
          <div className="space-y-2">
            {portalConfig.usefulLinks.length === 0 && !showBillingLink && (
              <p className="text-xs text-slate-500">Nenhum link útil configurado.</p>
            )}
            {portalConfig.usefulLinks.map((item) => (
              <a
                key={item.label}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2 hover:bg-blue-100 transition-all"
              >
                <span className="text-xs font-bold text-slate-700">
                  {item.label}
                  {item.subtitle ? ` · ${item.subtitle}` : ''}
                </span>
                <ArrowRight size={14} className="text-blue-600" />
              </a>
            ))}
            {showBillingLink && portalConfig.billingLink && (
              <a
                href={portalConfig.billingLink.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2 hover:bg-emerald-100 transition-all"
              >
                <span className="text-xs font-bold text-slate-700">{portalConfig.billingLink.label}</span>
                <Phone size={14} className="text-emerald-600" />
              </a>
            )}
          </div>
        </article>
      </div>
    </section>
  );
};
