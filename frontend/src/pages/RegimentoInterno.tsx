import { ArrowLeft, ExternalLink, FileText } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getHomeRouteForRole } from '../utils/access';
import { useBackOrFallback } from '../utils/navigation';

const REGIMENTO_INTERNO_EMBED_PATH = '/regimento-interno-terra-do-sol.html';

export const RegimentoInterno = () => {
  const { user } = useAuth();
  const goBack = useBackOrFallback(getHomeRouteForRole(user?.role));

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 md:p-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={goBack}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-slate-700 transition hover:bg-slate-100"
              >
                <ArrowLeft size={18} />
              </button>
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">Documentos</p>
                <h1 className="mt-2 flex items-center gap-2 text-2xl font-black tracking-tight text-slate-800">
                  <FileText size={22} className="text-slate-600" />
                  Regimento Interno
                </h1>
                <p className="mt-2 max-w-2xl text-sm text-slate-500">
                  Consulta interna do regimento e das regras do condomínio, mantendo a navegação coerente no app.
                </p>
              </div>
            </div>

            <a
              href={REGIMENTO_INTERNO_EMBED_PATH}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-black text-slate-700 transition hover:bg-slate-100"
            >
              <ExternalLink size={16} />
              Abrir arquivo original
            </a>
          </div>
        </header>

        <section className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm">
          <iframe
            title="Regimento interno do condomínio"
            src={REGIMENTO_INTERNO_EMBED_PATH}
            className="h-[78vh] w-full border-0 bg-white"
          />
        </section>
      </div>
    </div>
  );
};
