import { ArrowRight, Building2, ShieldCheck, Smartphone, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

const openingHighlights = [
  'Avisos, ocorrências e serviços do condomínio',
  'Acesso rápido para morador, síndica e zelador',
  'Experiência pensada para uso no celular',
];

export const AppOpeningPage = () => {
  return (
    <div className="app-mobile-shell min-h-dvh overflow-hidden bg-[radial-gradient(circle_at_top,#1e4f9c_0%,#0f2f63_28%,#081225_70%,#040814_100%)] px-4 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto flex min-h-[calc(100dvh-2.5rem)] w-full max-w-5xl items-center justify-center">
        <div className="grid w-full gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <section className="relative overflow-hidden rounded-[32px] border border-white/10 bg-white/6 p-6 text-white shadow-[0_24px_80px_rgba(4,8,20,0.45)] backdrop-blur md:p-8">
            <div className="absolute -left-14 top-0 h-40 w-40 rounded-full bg-amber-300/20 blur-3xl" />
            <div className="absolute -right-12 bottom-0 h-36 w-36 rounded-full bg-sky-400/15 blur-3xl" />
            <div className="relative">
              <div className="mb-5 inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/8 px-4 py-2">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 via-amber-400 to-amber-600 text-slate-950 shadow-[0_12px_30px_rgba(245,158,11,0.35)]">
                  <Building2 size={22} />
                </span>
                <div>
                  <p className="text-[0.65rem] font-bold uppercase tracking-[0.28em] text-sky-100/70">Condo TDS</p>
                  <p className="text-sm font-semibold text-white">Terra do Sol Digital</p>
                </div>
              </div>

              <h1 className="max-w-xl text-3xl font-black leading-tight sm:text-4xl">
                Gestão do condomínio com cara de app, não de portal.
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-7 text-slate-200 sm:text-base">
                Uma entrada clara para moradores e um acesso separado para a operação interna, com foco em rapidez,
                clareza e uso diário no celular.
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-slate-950/30 p-4">
                  <Smartphone className="mb-3 text-amber-300" size={18} />
                  <p className="text-sm font-semibold">Fluxo mobile</p>
                  <p className="mt-1 text-xs text-slate-300">Entrada simplificada para o uso principal do app.</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-slate-950/30 p-4">
                  <ShieldCheck className="mb-3 text-sky-200" size={18} />
                  <p className="text-sm font-semibold">Acesso seguro</p>
                  <p className="mt-1 text-xs text-slate-300">Sessão moderna e módulos separados por perfil.</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-slate-950/30 p-4">
                  <Sparkles className="mb-3 text-amber-300" size={18} />
                  <p className="text-sm font-semibold">Rotina diária</p>
                  <p className="mt-1 text-xs text-slate-300">Avisos, ocorrências, contatos e serviços no mesmo app.</p>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-[32px] border border-slate-200/60 bg-white/95 p-6 shadow-2xl backdrop-blur md:p-8">
            <p className="text-[0.7rem] font-bold uppercase tracking-[0.28em] text-blue-700">Abertura do app</p>
            <h2 className="mt-3 text-2xl font-black text-slate-900 sm:text-[2rem]">Escolha como deseja entrar</h2>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              O fluxo principal do aplicativo começa pelo acesso do morador. Os módulos internos ficam separados para
              não misturar uso residencial com operação.
            </p>

            <div className="mt-6 space-y-3">
              {openingHighlights.map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm font-medium text-slate-700"
                >
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <div className="mt-8 space-y-3">
              <Link
                to="/morador/login"
                className="flex w-full items-center justify-between rounded-2xl bg-blue-700 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-blue-200/60 transition-transform hover:-translate-y-0.5 hover:bg-blue-800"
              >
                <span>Entrar como morador</span>
                <ArrowRight size={18} />
              </Link>

              <Link
                to="/operacional/login"
                className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 text-sm font-bold text-slate-700 transition-colors hover:border-blue-300 hover:text-blue-800"
              >
                <span>Acesso interno</span>
                <ArrowRight size={18} />
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              <Link
                to="/administrativo/login"
                className="rounded-full border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-blue-300 hover:text-blue-800"
              >
                Administrativo
              </Link>
              <Link
                to="/plataforma/login"
                className="rounded-full border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-blue-300 hover:text-blue-800"
              >
                Plataforma
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default AppOpeningPage;
