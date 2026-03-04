export type ChecklistCategoria = 'ZELADORIA' | 'LIMPEZA';

export type ChecklistTemplateItem = {
  diaSemana: number;
  categoria: ChecklistCategoria;
  titulo: string;
  descricao: string;
};

export const CHECKLIST_SEMANAL_TEMPLATE: ChecklistTemplateItem[] = [
  {
    diaSemana: 1,
    categoria: 'LIMPEZA',
    titulo: 'Varrição e organização da portaria',
    descricao: 'Verificar limpeza da entrada social e área de acesso dos moradores.',
  },
  {
    diaSemana: 1,
    categoria: 'ZELADORIA',
    titulo: 'Inspeção de iluminação das áreas comuns',
    descricao: 'Conferir pontos de luz em corredores, halls e garagem.',
  },
  {
    diaSemana: 2,
    categoria: 'LIMPEZA',
    titulo: 'Limpeza da academia e salão de festas',
    descricao: 'Reforçar higienização de pisos, maçanetas e superfícies de contato.',
  },
  {
    diaSemana: 2,
    categoria: 'ZELADORIA',
    titulo: 'Conferência do funcionamento dos elevadores',
    descricao: 'Registrar anomalias e comunicar manutenção quando necessário.',
  },
  {
    diaSemana: 3,
    categoria: 'LIMPEZA',
    titulo: 'Coleta e organização de resíduos nas áreas comuns',
    descricao: 'Garantir descarte correto e limpeza dos pontos de coleta.',
  },
  {
    diaSemana: 3,
    categoria: 'ZELADORIA',
    titulo: 'Vistoria de bombas e casa de máquinas',
    descricao: 'Checar ruídos, vazamentos aparentes e operação regular.',
  },
  {
    diaSemana: 4,
    categoria: 'LIMPEZA',
    titulo: 'Limpeza de corrimãos e vidros de circulação',
    descricao: 'Aplicar rotina de limpeza com foco em circulação intensa.',
  },
  {
    diaSemana: 4,
    categoria: 'ZELADORIA',
    titulo: 'Inspeção de áreas externas e jardinagem básica',
    descricao: 'Verificar conservação das áreas verdes e pontos de irrigação.',
  },
  {
    diaSemana: 5,
    categoria: 'LIMPEZA',
    titulo: 'Revisão final da limpeza semanal',
    descricao: 'Garantir padrão de limpeza nas áreas comuns antes do fim de semana.',
  },
  {
    diaSemana: 5,
    categoria: 'ZELADORIA',
    titulo: 'Checklist de segurança operacional',
    descricao: 'Validar portões, equipamentos e acessos de serviço.',
  },
  {
    diaSemana: 6,
    categoria: 'LIMPEZA',
    titulo: 'Ronda de limpeza em áreas de lazer',
    descricao: 'Reforçar limpeza da piscina, playground e espaços de convivência.',
  },
  {
    diaSemana: 6,
    categoria: 'ZELADORIA',
    titulo: 'Apoio a demandas operacionais de fim de semana',
    descricao: 'Priorizar ajustes rápidos em ocorrências reportadas.',
  },
];
