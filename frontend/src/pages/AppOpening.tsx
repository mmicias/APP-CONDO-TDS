import { ArrowRight, Building2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export const AppOpeningPage = () => {
  return (
    <div className="app-mobile-shell min-h-dvh overflow-hidden bg-[radial-gradient(circle_at_top,#294f95_0%,#163565_24%,#0c1f3b_54%,#071120_100%)] px-4 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto flex min-h-[calc(100dvh-2.5rem)] w-full max-w-5xl items-center justify-center">
        <div className="grid w-full gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <section className="relative overflow-hidden rounded-[32px] border border-white/10 bg-white/8 p-6 text-white shadow-[0_24px_80px_rgba(4,8,20,0.45)] backdrop-blur md:p-8">
            <div className="absolute -left-14 top-0 h-40 w-40 rounded-full bg-amber-300/20 blur-3xl" />
            <div className="absolute -right-12 bottom-0 h-36 w-36 rounded-full bg-sky-400/15 blur-3xl" />
            <div className="relative">
              <div className="mb-5 inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/8 px-4 py-2">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 via-amber-400 to-amber-600 text-slate-950 shadow-[0_12px_30px_rgba(245,158,11,0.35)]">
                  <Building2 size={22} />
                </span>
                <div>
                  <p className="text-[0.65rem] font-bold uppercase tracking-[0.28em] text-blue-100/70">Condo TDS</p>
                  <p className="text-sm font-semibold text-white">Terra do Sol Digital</p>
                </div>
              </div>

              <h1 className="max-w-xl text-3xl font-black leading-tight sm:text-4xl">
                Condo TDS
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-7 text-slate-200 sm:text-base">
                Entrada simples para usar o condomínio com rapidez e segurança.
              </p>
            </div>
          </section>

          <section className="rounded-[32px] border border-blue-100/80 bg-[#f8fbff]/95 p-6 shadow-2xl backdrop-blur md:p-8">
            <p className="text-[0.7rem] font-bold uppercase tracking-[0.28em] text-amber-700">Abertura do app</p>
            <h2 className="mt-3 text-2xl font-black text-slate-900 sm:text-[2rem]">Escolha como deseja entrar</h2>
            <p className="mt-3 text-sm leading-6 text-slate-500">Acesse com o perfil certo e siga direto para a sua rotina.</p>

            <div className="mt-8 space-y-3">
              <Link
                to="/morador/login"
                className="flex w-full items-center justify-between rounded-2xl bg-amber-400 px-5 py-4 text-sm font-bold text-slate-950 shadow-lg shadow-amber-200/60 transition-transform hover:-translate-y-0.5 hover:bg-amber-300"
              >
                <span>Entrar como morador</span>
                <ArrowRight size={18} />
              </Link>

              <Link
                to="/operacional/login"
                className="flex w-full items-center justify-between rounded-2xl border border-blue-200 bg-blue-50 px-5 py-4 text-sm font-bold text-blue-900 transition-colors hover:border-blue-300 hover:bg-blue-100"
              >
                <span>Acesso interno</span>
                <ArrowRight size={18} />
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              <Link
                to="/administrativo/login"
                className="rounded-full border border-blue-100 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-amber-300 hover:text-amber-800"
              >
                Administrativo
              </Link>
              <Link
                to="/plataforma/login"
                className="rounded-full border border-blue-100 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-amber-300 hover:text-amber-800"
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
