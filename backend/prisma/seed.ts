import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();
const DEMO_SOURCE = 'SEED_DEMO';

type DemoTenant = {
  id: string;
  slug: string;
  nome: string;
  dominio: string | null;
};

type DemoUserInput = {
  tenantId: string;
  email: string;
  nome: string;
  cpf: string;
  role: 'ADMIN' | 'MORADOR' | 'SINDICO_PROFISSIONAL' | 'SUPER_ADMIN' | 'ZELADOR';
  apto: string;
  bloco: string;
  passwordHash: string;
  phoneE164?: string;
};

function envFlag(value: string | undefined, defaultValue: boolean): boolean {
  if (typeof value === 'undefined') return defaultValue;
  return value.trim().toLowerCase() !== 'false';
}

function envString(value: string | undefined, fallback: string): string {
  const normalized = (value || '').trim();
  return normalized || fallback;
}

function addDays(baseDate: Date, days: number): Date {
  const next = new Date(baseDate);
  next.setDate(next.getDate() + days);
  return next;
}

function atTime(baseDate: Date, hours: number, minutes = 0): Date {
  const next = new Date(baseDate);
  next.setHours(hours, minutes, 0, 0);
  return next;
}

function startOfWeekMonday(baseDate: Date): Date {
  const next = new Date(baseDate);
  next.setHours(0, 0, 0, 0);
  const day = next.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  next.setDate(next.getDate() + diff);
  return next;
}

async function upsertUser(data: DemoUserInput) {
  return prisma.user.upsert({
    where: {
      tenantId_email: {
        tenantId: data.tenantId,
        email: data.email,
      },
    },
    update: {
      tenantId: data.tenantId,
      nome: data.nome,
      password: data.passwordHash,
      cpf: data.cpf,
      role: data.role,
      apto: data.apto,
      bloco: data.bloco,
      phoneE164: data.phoneE164 || null,
      phoneVerifiedAt: data.phoneE164 ? new Date() : null,
    },
    create: {
      tenantId: data.tenantId,
      email: data.email,
      nome: data.nome,
      password: data.passwordHash,
      cpf: data.cpf,
      role: data.role,
      apto: data.apto,
      bloco: data.bloco,
      phoneE164: data.phoneE164 || null,
      phoneVerifiedAt: data.phoneE164 ? new Date() : null,
    },
  });
}

async function upsertTelefoneUtil(data: {
  tenantId: string;
  categoria: string;
  nome: string;
  profissao: string;
  contato: string;
}) {
  const existing = await prisma.telefoneUtil.findFirst({
    where: {
      tenantId: data.tenantId,
      categoria: data.categoria,
      nome: data.nome,
    },
    select: { id: true },
  });

  if (existing) {
    return prisma.telefoneUtil.update({
      where: { id: existing.id },
      data: {
        profissao: data.profissao,
        contato: data.contato,
      },
    });
  }

  return prisma.telefoneUtil.create({ data });
}

async function upsertComunicado(data: {
  tenantId: string;
  titulo: string;
  conteudo: string;
  tipo: 'URGENTE' | 'INFORMATIVO' | 'MANUTENCAO';
  prioridade?: string;
  status?: 'ATIVO' | 'FECHADO';
  removeAfterAt?: Date | null;
}) {
  const existing = await prisma.comunicado.findFirst({
    where: {
      tenantId: data.tenantId,
      titulo: data.titulo,
    },
    select: { id: true },
  });

  const payload = {
    conteudo: data.conteudo,
    tipo: data.tipo,
    prioridade: data.prioridade || 'NORMAL',
    status: data.status || 'ATIVO',
    removeAfterAt: data.removeAfterAt ?? null,
    sourceModule: DEMO_SOURCE,
    sourceRefId: data.titulo,
  };

  if (existing) {
    return prisma.comunicado.update({
      where: { id: existing.id },
      data: payload,
    });
  }

  return prisma.comunicado.create({
    data: {
      tenantId: data.tenantId,
      titulo: data.titulo,
      ...payload,
    },
  });
}

async function upsertAnuncio(data: {
  tenantId: string;
  adminId: string;
  titulo: string;
  descricao: string;
  categoria: string;
  whatsapp?: string;
  imagemUrl?: string;
}) {
  const existing = await prisma.anuncio.findFirst({
    where: {
      tenantId: data.tenantId,
      titulo: data.titulo,
    },
    select: { id: true },
  });

  const payload = {
    descricao: data.descricao,
    categoria: data.categoria,
    whatsapp: data.whatsapp || null,
    imagemUrl: data.imagemUrl || null,
    adminId: data.adminId,
    status: 'ATIVO',
  };

  if (existing) {
    return prisma.anuncio.update({
      where: { id: existing.id },
      data: payload,
    });
  }

  return prisma.anuncio.create({
    data: {
      tenantId: data.tenantId,
      titulo: data.titulo,
      ...payload,
    },
  });
}

async function upsertOcorrencia(data: {
  tenantId: string;
  moradorId: string;
  titulo: string;
  descricao: string;
  local: string;
  status: string;
  observacaoAtendimento?: string | null;
  atendidoPorId?: string | null;
  atendidoPorNome?: string | null;
  atendidoEm?: Date | null;
}) {
  const existing = await prisma.ocorrencia.findFirst({
    where: {
      tenantId: data.tenantId,
      titulo: data.titulo,
    },
    select: { id: true },
  });

  const payload = {
    descricao: data.descricao,
    local: data.local,
    status: data.status,
    fotoURL: '',
    moradorId: data.moradorId,
    observacaoAtendimento: data.observacaoAtendimento || null,
    atendidoPorId: data.atendidoPorId || null,
    atendidoPorNome: data.atendidoPorNome || null,
    atendidoEm: data.atendidoEm || null,
  };

  if (existing) {
    return prisma.ocorrencia.update({
      where: { id: existing.id },
      data: payload,
    });
  }

  return prisma.ocorrencia.create({
    data: {
      tenantId: data.tenantId,
      titulo: data.titulo,
      ...payload,
    },
  });
}

async function upsertOuvidoria(data: {
  tenantId: string;
  moradorId: string;
  assunto: string;
  mensagem: string;
  tipo: string;
  status: string;
  respostaAdmin?: string | null;
}) {
  const existing = await prisma.ouvidoria.findFirst({
    where: {
      tenantId: data.tenantId,
      assunto: data.assunto,
    },
    select: { id: true },
  });

  const payload = {
    mensagem: data.mensagem,
    tipo: data.tipo,
    status: data.status,
    respostaAdmin: data.respostaAdmin || null,
    moradorId: data.moradorId,
  };

  if (existing) {
    return prisma.ouvidoria.update({
      where: { id: existing.id },
      data: payload,
    });
  }

  return prisma.ouvidoria.create({
    data: {
      tenantId: data.tenantId,
      assunto: data.assunto,
      ...payload,
    },
  });
}

async function upsertMoradorAviso(data: {
  tenantId: string;
  moradorId: string;
  titulo: string;
  descricao: string;
  detalhes?: string | null;
  tipo: 'OBRA' | 'VAZAMENTO' | 'INFORME' | 'OUTROS';
  status: 'INICIADO' | 'EM_ANDAMENTO' | 'CONCLUIDO';
}) {
  const existing = await prisma.moradorAviso.findFirst({
    where: {
      tenantId: data.tenantId,
      titulo: data.titulo,
    },
    select: { id: true },
  });

  const payload = {
    descricao: data.descricao,
    detalhes: data.detalhes || null,
    tipo: data.tipo,
    status: data.status,
    moradorId: data.moradorId,
  };

  if (existing) {
    return prisma.moradorAviso.update({
      where: { id: existing.id },
      data: payload,
    });
  }

  return prisma.moradorAviso.create({
    data: {
      tenantId: data.tenantId,
      titulo: data.titulo,
      ...payload,
    },
  });
}

async function upsertMoradorMuralPost(data: {
  tenantId: string;
  moradorId: string;
  titulo: string;
  descricao: string;
  categoria: 'ACHADOS_PERDIDOS' | 'DOACAO' | 'COMUNIDADE' | 'OUTROS';
  status?: 'ATIVO' | 'ENCERRADO';
  localReferencia?: string | null;
  contato?: string | null;
  imagemUrl?: string | null;
}) {
  const existing = await prisma.moradorMuralPost.findFirst({
    where: {
      tenantId: data.tenantId,
      titulo: data.titulo,
    },
    select: { id: true },
  });

  const payload = {
    descricao: data.descricao,
    categoria: data.categoria,
    status: data.status || 'ATIVO',
    localReferencia: data.localReferencia || null,
    contato: data.contato || null,
    imagemUrl: data.imagemUrl || null,
    moradorId: data.moradorId,
  };

  if (existing) {
    return prisma.moradorMuralPost.update({
      where: { id: existing.id },
      data: payload,
    });
  }

  return prisma.moradorMuralPost.create({
    data: {
      tenantId: data.tenantId,
      titulo: data.titulo,
      ...payload,
    },
  });
}

async function upsertWhatsappSolicitacao(data: {
  tenantId: string;
  moradorId: string;
  telefoneContato: string;
  observacaoMorador?: string | null;
  status: 'PENDENTE' | 'APROVADA' | 'REJEITADA';
  observacaoAdmin?: string | null;
  respondidoPorId?: string | null;
  respondidoEm?: Date | null;
}) {
  const existing = await prisma.whatsappGrupoSolicitacao.findFirst({
    where: {
      tenantId: data.tenantId,
      moradorId: data.moradorId,
      telefoneContato: data.telefoneContato,
    },
    select: { id: true },
  });

  const payload = {
    observacaoMorador: data.observacaoMorador || null,
    status: data.status,
    observacaoAdmin: data.observacaoAdmin || null,
    respondidoPorId: data.respondidoPorId || null,
    respondidoEm: data.respondidoEm || null,
  };

  if (existing) {
    return prisma.whatsappGrupoSolicitacao.update({
      where: { id: existing.id },
      data: payload,
    });
  }

  return prisma.whatsappGrupoSolicitacao.create({
    data: {
      tenantId: data.tenantId,
      moradorId: data.moradorId,
      telefoneContato: data.telefoneContato,
      ...payload,
    },
  });
}

async function upsertServicoAgendado(data: {
  tenantId: string;
  criadoPorId: string;
  comunicadoId: string;
  tipo: 'MANUTENCAO' | 'LIMPEZA' | 'DETETIZACAO' | 'JARDINAGEM' | 'ABASTECIMENTO';
  descricao?: string | null;
  areas: string[];
  fornecedorNome?: string | null;
  agendadoPara: Date;
  status?: 'AGENDADO' | 'FECHADO';
}) {
  const existing = await prisma.servicoAgendado.findFirst({
    where: {
      tenantId: data.tenantId,
      tipo: data.tipo,
      fornecedorNome: data.fornecedorNome || null,
    },
    select: { id: true },
  });

  const payload = {
    descricao: data.descricao || null,
    areas: data.areas,
    fornecedorNome: data.fornecedorNome || null,
    agendadoPara: data.agendadoPara,
    status: data.status || 'AGENDADO',
    criadoPorId: data.criadoPorId,
    comunicadoId: data.comunicadoId,
    observacaoFechamento: null,
    fechadoEm: null,
    fechadoPorId: null,
  };

  if (existing) {
    return prisma.servicoAgendado.update({
      where: { id: existing.id },
      data: payload,
    });
  }

  return prisma.servicoAgendado.create({
    data: {
      tenantId: data.tenantId,
      tipo: data.tipo,
      ...payload,
    },
  });
}

async function upsertZeladoriaTarefa(data: {
  tenantId: string;
  titulo: string;
  descricao: string;
  local: string;
  tipo?: string;
  prioridade?: string;
  status: string;
  funcionarioId?: string | null;
  observacaoFinal?: string | null;
  startedAt?: Date | null;
  finishedAt?: Date | null;
}) {
  const existing = await prisma.zeladoriaTarefa.findFirst({
    where: {
      tenantId: data.tenantId,
      titulo: data.titulo,
    },
    select: { id: true },
  });

  const payload = {
    descricao: data.descricao,
    local: data.local,
    tipo: data.tipo || 'GERAL',
    prioridade: data.prioridade || 'MEDIA',
    status: data.status,
    funcionarioId: data.funcionarioId || null,
    observacaoFinal: data.observacaoFinal || null,
    startedAt: data.startedAt || null,
    finishedAt: data.finishedAt || null,
  };

  if (existing) {
    return prisma.zeladoriaTarefa.update({
      where: { id: existing.id },
      data: payload,
    });
  }

  return prisma.zeladoriaTarefa.create({
    data: {
      tenantId: data.tenantId,
      titulo: data.titulo,
      anexosAntes: [],
      anexosDepois: [],
      ...payload,
    },
  });
}

async function upsertChecklistItem(data: {
  tenantId: string;
  rotinaId?: string | null;
  weekStartAt: Date;
  diaSemana: number;
  categoria: string;
  titulo: string;
  descricao?: string | null;
  concluida: boolean;
  concluidaAt?: Date | null;
  concluidaPorId?: string | null;
}) {
  return prisma.zeladoriaChecklistItem.upsert({
    where: {
      tenantId_weekStartAt_diaSemana_categoria_titulo: {
        tenantId: data.tenantId,
        weekStartAt: data.weekStartAt,
        diaSemana: data.diaSemana,
        categoria: data.categoria,
        titulo: data.titulo,
      },
    },
    update: {
      descricao: data.descricao || null,
      rotinaId: data.rotinaId || null,
      concluida: data.concluida,
      concluidaAt: data.concluidaAt || null,
      concluidaPorId: data.concluidaPorId || null,
    },
    create: {
      tenantId: data.tenantId,
      weekStartAt: data.weekStartAt,
      diaSemana: data.diaSemana,
      categoria: data.categoria,
      titulo: data.titulo,
      descricao: data.descricao || null,
      rotinaId: data.rotinaId || null,
      concluida: data.concluida,
      concluidaAt: data.concluidaAt || null,
      concluidaPorId: data.concluidaPorId || null,
      anexosAntes: [],
      anexosDepois: [],
    },
  });
}

async function seedTenantDemoData(params: {
  tenant: DemoTenant;
  admin: { id: string; nome: string };
  morador: { id: string; nome: string };
  segundoMorador?: { id: string; nome: string };
  zelador: { id: string; nome: string };
  nextReservaDate: Date;
}) {
  const { tenant, admin, morador, segundoMorador, zelador, nextReservaDate } = params;
  const now = new Date();
  const weekStartAt = startOfWeekMonday(now);

  await upsertTelefoneUtil({
    tenantId: tenant.id,
    categoria: 'CONTATO_WHATSAPP',
    nome: 'Administração',
    profissao: 'Atendimento',
    contato: '5511999990000',
  });
  await upsertTelefoneUtil({
    tenantId: tenant.id,
    categoria: 'EMERGENCIA',
    nome: 'Polícia Militar',
    profissao: 'Emergência',
    contato: '190',
  });
  await upsertTelefoneUtil({
    tenantId: tenant.id,
    categoria: 'DISQUE_DENUNCIA',
    nome: 'Disque Denúncia',
    profissao: 'Segurança',
    contato: '181',
  });
  await upsertTelefoneUtil({
    tenantId: tenant.id,
    categoria: 'BOLETO',
    nome: '2ª Via de Boleto',
    profissao: 'Financeiro',
    contato: 'https://cliente.techuser.com.br/boleto',
  });
  await upsertTelefoneUtil({
    tenantId: tenant.id,
    categoria: 'LINK_UTIL',
    nome: 'Prefeitura',
    profissao: 'Serviços públicos',
    contato: 'https://www.suzano.sp.gov.br/',
  });

  const comunicadoManutencao = await upsertComunicado({
    tenantId: tenant.id,
    titulo: "Manutenção preventiva da caixa d'água",
    conteudo:
      "A equipe de manutenção fará a inspeção preventiva da caixa d'água na terça-feira, das 9h às 12h. O abastecimento pode oscilar nesse período.",
    tipo: 'MANUTENCAO',
    prioridade: 'ALTA',
  });

  await upsertComunicado({
    tenantId: tenant.id,
    titulo: 'Rodada de vistoria nas áreas comuns',
    conteudo:
      'Nesta semana teremos vistoria de rotina na academia, playground e salão de festas. O objetivo é preparar o condomínio para a apresentação da solução.',
    tipo: 'INFORMATIVO',
  });

  await upsertAnuncio({
    tenantId: tenant.id,
    adminId: admin.id,
    titulo: 'Lavagem ecológica delivery',
    descricao:
      'Parceiro homologado do condomínio para lavagem a seco na garagem, com atendimento agendado para moradores.',
    categoria: 'SERVIÇOS',
    whatsapp: '5511999988888',
  });

  await upsertOcorrencia({
    tenantId: tenant.id,
    moradorId: morador.id,
    titulo: 'Lâmpada apagada na garagem do bloco A',
    descricao: 'A luminária próxima à vaga 18 está apagada desde ontem à noite.',
    local: 'Garagem bloco A',
    status: 'ABERTO',
  });

  if (segundoMorador) {
    await upsertOcorrencia({
      tenantId: tenant.id,
      moradorId: segundoMorador.id,
      titulo: 'Portão social com fechamento lento',
      descricao: 'O portão social está demorando para concluir o fechamento automático.',
      local: 'Portaria principal',
      status: 'RESOLVIDO',
      observacaoAtendimento: 'Mola hidráulica regulada e testada com sucesso.',
      atendidoPorId: admin.id,
      atendidoPorNome: admin.nome,
      atendidoEm: addDays(now, -1),
    });
  }

  await upsertOuvidoria({
    tenantId: tenant.id,
    moradorId: morador.id,
    assunto: 'Sugestão para reforço da coleta seletiva',
    mensagem:
      'Seria interessante sinalizar melhor os coletores e criar lembretes semanais para aumentar a adesão dos moradores.',
    tipo: 'SUGESTAO',
    status: 'PENDENTE',
  });

  if (segundoMorador) {
    await upsertOuvidoria({
      tenantId: tenant.id,
      moradorId: segundoMorador.id,
      assunto: 'Elogio ao atendimento da portaria',
      mensagem: 'A equipe da portaria foi muito ágil no atendimento de uma entrega fora do horário.',
      tipo: 'ELOGIO',
      status: 'RESPONDIDO',
      respostaAdmin: 'Obrigado pelo retorno. Vamos compartilhar o elogio com a equipe.',
    });
  }

  await upsertMoradorAviso({
    tenantId: tenant.id,
    moradorId: morador.id,
    titulo: 'Aviso de obra na unidade 102',
    descricao: 'Pequena reforma interna com circulação de prestador entre 10h e 16h.',
    detalhes: 'A reforma está dentro do período autorizado e sem impacto estrutural.',
    tipo: 'OBRA',
    status: 'EM_ANDAMENTO',
  });

  await upsertMoradorMuralPost({
    tenantId: tenant.id,
    moradorId: morador.id,
    titulo: 'Molho de chaves encontrado na torre B',
    descricao: 'Encontrei um molho de chaves próximo ao elevador da torre B no início da manhã. Se for seu, posso entregar na portaria.',
    categoria: 'ACHADOS_PERDIDOS',
    localReferencia: 'Elevador da torre B',
    contato: 'Marina - apartamento 102',
  });

  await upsertMoradorMuralPost({
    tenantId: tenant.id,
    moradorId: morador.id,
    titulo: 'Doação de cadeirinha infantil',
    descricao: 'Tenho uma cadeirinha infantil em bom estado para doação. Pode ser útil para outra família do condomínio.',
    categoria: 'DOACAO',
    localReferencia: 'Bloco A',
    contato: 'Falar pelo WhatsApp do condomínio',
  });

  if (segundoMorador) {
    await upsertMoradorMuralPost({
      tenantId: tenant.id,
      moradorId: segundoMorador.id,
      titulo: 'Recado sobre carona para feira de sábado',
      descricao: 'Estou organizando uma carona solidária para a feira livre de sábado pela manhã. Quem tiver interesse pode responder aqui pelo contato informado.',
      categoria: 'COMUNIDADE',
      status: 'ATIVO',
      localReferencia: 'Portaria principal',
      contato: 'Paula - unidade 204',
    });
  }

  if (segundoMorador) {
    await upsertWhatsappSolicitacao({
      tenantId: tenant.id,
      moradorId: segundoMorador.id,
      telefoneContato: '+5511999000002',
      observacaoMorador: 'Gostaria de participar do grupo de comunicados rápidos do condomínio.',
      status: 'PENDENTE',
    });
  }

  await upsertServicoAgendado({
    tenantId: tenant.id,
    criadoPorId: admin.id,
    comunicadoId: comunicadoManutencao.id,
    tipo: 'MANUTENCAO',
    descricao: 'Inspeção preventiva do reservatório superior.',
    areas: ['Reservatório', 'Casa de bombas'],
    fornecedorNome: 'HidroSafe Engenharia',
    agendadoPara: atTime(addDays(now, 2), 9, 0),
  });

  await prisma.lazerStatusPiscina.upsert({
    where: { tenantId: tenant.id },
    update: {
      status: 'LIVRE',
      observacao: 'Piscina liberada. Próxima limpeza programada para quinta-feira às 7h.',
      updatedById: admin.id,
    },
    create: {
      tenantId: tenant.id,
      status: 'LIVRE',
      observacao: 'Piscina liberada. Próxima limpeza programada para quinta-feira às 7h.',
      updatedById: admin.id,
    },
  });

  const churrasqueira = await prisma.areaComumLazer.upsert({
    where: {
      tenantId_slug: {
        tenantId: tenant.id,
        slug: 'churrasqueira',
      },
    },
    update: {
      nome: 'Churrasqueira',
      tipo: 'RESERVAVEL',
      descricao: 'Espaço gourmet para encontros entre moradores e convidados.',
      localizacao: 'Área de lazer do condomínio',
      horarioFuncionamento: '10h às 22h',
      capacidadeMaxima: 20,
      orientacoesUso:
        'Uso mediante reserva confirmada, respeito ao horário de encerramento e responsabilidade pela limpeza da área após o uso.',
      permiteReserva: true,
      ativo: true,
      ordemExibicao: 10,
    },
    create: {
      tenantId: tenant.id,
      slug: 'churrasqueira',
      nome: 'Churrasqueira',
      tipo: 'RESERVAVEL',
      descricao: 'Espaço gourmet para encontros entre moradores e convidados.',
      localizacao: 'Área de lazer do condomínio',
      horarioFuncionamento: '10h às 22h',
      capacidadeMaxima: 20,
      orientacoesUso:
        'Uso mediante reserva confirmada, respeito ao horário de encerramento e responsabilidade pela limpeza da área após o uso.',
      permiteReserva: true,
      ativo: true,
      ordemExibicao: 10,
    },
  });

  await prisma.areaComumLazer.upsert({
    where: {
      tenantId_slug: {
        tenantId: tenant.id,
        slug: 'salao-festas',
      },
    },
    update: {
      nome: 'Salão de festas',
      tipo: 'RESERVAVEL',
      descricao: 'Espaço para eventos familiares e confraternizações dos moradores.',
      localizacao: 'Área social do condomínio',
      horarioFuncionamento: '09h às 22h',
      capacidadeMaxima: 40,
      orientacoesUso:
        'Uso mediante reserva confirmada. Limite de uma unidade por data, responsabilidade pela organização do evento e entrega do espaço conforme o regimento interno.',
      permiteReserva: true,
      ativo: true,
      ordemExibicao: 20,
    },
    create: {
      tenantId: tenant.id,
      slug: 'salao-festas',
      nome: 'Salão de festas',
      tipo: 'RESERVAVEL',
      descricao: 'Espaço para eventos familiares e confraternizações dos moradores.',
      localizacao: 'Área social do condomínio',
      horarioFuncionamento: '09h às 22h',
      capacidadeMaxima: 40,
      orientacoesUso:
        'Uso mediante reserva confirmada. Limite de uma unidade por data, responsabilidade pela organização do evento e entrega do espaço conforme o regimento interno.',
      permiteReserva: true,
      ativo: true,
      ordemExibicao: 20,
    },
  });

  await prisma.areaComumLazer.upsert({
    where: {
      tenantId_slug: {
        tenantId: tenant.id,
        slug: 'piscina',
      },
    },
    update: {
      nome: 'Piscina',
      tipo: 'PISCINA',
      descricao: 'Área de lazer aquática com controle de status e capacidade.',
      localizacao: 'Área de lazer central',
      horarioFuncionamento: '08h às 18h',
      capacidadeMaxima: 25,
      orientacoesUso:
        'Uso sujeito ao status atualizado no sistema. Crianças devem estar acompanhadas por um responsável. Em limpeza ou manutenção, a piscina permanece interditada até nova liberação.',
      permiteReserva: false,
      ativo: true,
      ordemExibicao: 30,
    },
    create: {
      tenantId: tenant.id,
      slug: 'piscina',
      nome: 'Piscina',
      tipo: 'PISCINA',
      descricao: 'Área de lazer aquática com controle de status e capacidade.',
      localizacao: 'Área de lazer central',
      horarioFuncionamento: '08h às 18h',
      capacidadeMaxima: 25,
      orientacoesUso:
        'Uso sujeito ao status atualizado no sistema. Crianças devem estar acompanhadas por um responsável. Em limpeza ou manutenção, a piscina permanece interditada até nova liberação.',
      permiteReserva: false,
      ativo: true,
      ordemExibicao: 30,
    },
  });

  const existingReserva = await prisma.reservaEspacoLazer.findFirst({
    where: {
      tenantId: tenant.id,
      moradorId: morador.id,
      areaComumId: churrasqueira.id,
      inicioAt: atTime(nextReservaDate, 13, 0),
    },
    select: { id: true },
  });

  if (existingReserva) {
    await prisma.reservaEspacoLazer.update({
      where: { id: existingReserva.id },
      data: {
        titulo: 'Churrasco em família',
        observacao: 'Reserva de demonstração para a área de lazer.',
        fimAt: atTime(nextReservaDate, 17, 0),
        status: 'AGENDADA',
        canceladoAt: null,
      },
    });
  } else {
    await prisma.reservaEspacoLazer.create({
      data: {
        tenantId: tenant.id,
        moradorId: morador.id,
        areaComumId: churrasqueira.id,
        titulo: 'Churrasco em família',
        observacao: 'Reserva de demonstração para a área de lazer.',
        inicioAt: atTime(nextReservaDate, 13, 0),
        fimAt: atTime(nextReservaDate, 17, 0),
        status: 'AGENDADA',
      },
    });
  }

  const detergente = await prisma.estoqueItem.upsert({
    where: {
      tenantId_nome: {
        tenantId: tenant.id,
        nome: 'Detergente neutro 5L',
      },
    },
    update: {
      descricao: 'Uso diário na limpeza das áreas comuns.',
      categoria: 'Limpeza',
      unidade: 'UN',
      saldoAtual: 14,
      estoqueMinimo: 6,
      ativo: true,
    },
    create: {
      tenantId: tenant.id,
      nome: 'Detergente neutro 5L',
      descricao: 'Uso diário na limpeza das áreas comuns.',
      categoria: 'Limpeza',
      unidade: 'UN',
      saldoAtual: 14,
      estoqueMinimo: 6,
      ativo: true,
    },
  });

  await prisma.estoqueItem.upsert({
    where: {
      tenantId_nome: {
        tenantId: tenant.id,
        nome: 'Saco de lixo reforçado 100L',
      },
    },
    update: {
      descricao: 'Reposição da coleta interna do condomínio.',
      categoria: 'Consumo',
      unidade: 'PC',
      saldoAtual: 4,
      estoqueMinimo: 8,
      ativo: true,
    },
    create: {
      tenantId: tenant.id,
      nome: 'Saco de lixo reforçado 100L',
      descricao: 'Reposição da coleta interna do condomínio.',
      categoria: 'Consumo',
      unidade: 'PC',
      saldoAtual: 4,
      estoqueMinimo: 8,
      ativo: true,
    },
  });

  const existingMovimento = await prisma.estoqueMovimento.findFirst({
    where: {
      tenantId: tenant.id,
      itemId: detergente.id,
      origem: DEMO_SOURCE,
    },
    select: { id: true },
  });

  if (existingMovimento) {
    await prisma.estoqueMovimento.update({
      where: { id: existingMovimento.id },
      data: {
        tipo: 'ENTRADA',
        quantidade: 20,
        saldoAnterior: 0,
        saldoPosterior: 20,
        motivo: 'Carga inicial para demonstração',
        actorId: admin.id,
        actorNome: admin.nome,
      },
    });
  } else {
    await prisma.estoqueMovimento.create({
      data: {
        tenantId: tenant.id,
        itemId: detergente.id,
        tipo: 'ENTRADA',
        quantidade: 20,
        saldoAnterior: 0,
        saldoPosterior: 20,
        motivo: 'Carga inicial para demonstração',
        origem: DEMO_SOURCE,
        origemRefId: detergente.id,
        actorId: admin.id,
        actorNome: admin.nome,
      },
    });
  }

  const existingSolicitacao = await prisma.estoqueSolicitacao.findFirst({
    where: {
      tenantId: tenant.id,
      itemId: detergente.id,
      solicitadoPorId: zelador.id,
      justificativa: 'Reposição para carrinho de limpeza do bloco A.',
    },
    select: { id: true },
  });

  if (existingSolicitacao) {
    await prisma.estoqueSolicitacao.update({
      where: { id: existingSolicitacao.id },
      data: {
        quantidadeSolicitada: 6,
        prioridade: 'MEDIA',
        status: 'PENDENTE',
        respostaAdmin: null,
        respondidoPorId: null,
        respondidoPorNome: null,
        respondidoEm: null,
        solicitadoPorNome: zelador.nome,
      },
    });
  } else {
    await prisma.estoqueSolicitacao.create({
      data: {
        tenantId: tenant.id,
        itemId: detergente.id,
        quantidadeSolicitada: 6,
        prioridade: 'MEDIA',
        justificativa: 'Reposição para carrinho de limpeza do bloco A.',
        status: 'PENDENTE',
        solicitadoPorId: zelador.id,
        solicitadoPorNome: zelador.nome,
      },
    });
  }

  await prisma.cameraCondominio.upsert({
    where: {
      tenantId_nome: {
        tenantId: tenant.id,
        nome: 'Portaria Principal',
      },
    },
    update: {
      descricao: 'Câmera de demonstração da entrada principal.',
      grupoAcesso: 'PRINCIPAL',
      status: 'ATIVA',
      integracaoTipo: 'INTELBRAS',
      streamProtocolo: 'HLS',
      dvrNome: 'DVR Portaria',
      canalDvr: 1,
      localInstalacao: 'Entrada social',
      permiteMorador: true,
      ativo: true,
    },
    create: {
      tenantId: tenant.id,
      nome: 'Portaria Principal',
      descricao: 'Câmera de demonstração da entrada principal.',
      grupoAcesso: 'PRINCIPAL',
      status: 'ATIVA',
      integracaoTipo: 'INTELBRAS',
      streamProtocolo: 'HLS',
      dvrNome: 'DVR Portaria',
      canalDvr: 1,
      localInstalacao: 'Entrada social',
      permiteMorador: true,
      ativo: true,
    },
  });

  await prisma.zeladoriaRotina.upsert({
    where: {
      tenantId_diaSemana_categoria_titulo: {
        tenantId: tenant.id,
        diaSemana: 1,
        categoria: 'ABERTURA',
        titulo: 'Inspecionar portaria e hall de entrada',
      },
    },
    update: {
      descricao: 'Checagem de limpeza, iluminação e comunicação visual.',
      ativa: true,
    },
    create: {
      tenantId: tenant.id,
      diaSemana: 1,
      categoria: 'ABERTURA',
      titulo: 'Inspecionar portaria e hall de entrada',
      descricao: 'Checagem de limpeza, iluminação e comunicação visual.',
      ativa: true,
    },
  });

  const rotinaAreasMolhadas = await prisma.zeladoriaRotina.upsert({
    where: {
      tenantId_diaSemana_categoria_titulo: {
        tenantId: tenant.id,
        diaSemana: 3,
        categoria: 'LIMPEZA',
        titulo: 'Verificar áreas molhadas e piscina',
      },
    },
    update: {
      descricao: 'Checar sinalização, casa de máquinas e condições gerais da piscina.',
      ativa: true,
    },
    create: {
      tenantId: tenant.id,
      diaSemana: 3,
      categoria: 'LIMPEZA',
      titulo: 'Verificar áreas molhadas e piscina',
      descricao: 'Checar sinalização, casa de máquinas e condições gerais da piscina.',
      ativa: true,
    },
  });

  await upsertChecklistItem({
    tenantId: tenant.id,
    rotinaId: rotinaAreasMolhadas.id,
    weekStartAt,
    diaSemana: 3,
    categoria: 'LIMPEZA',
    titulo: 'Verificar áreas molhadas e piscina',
    descricao: 'Checklist gerado para a semana da demonstração.',
    concluida: true,
    concluidaAt: addDays(weekStartAt, 2),
    concluidaPorId: zelador.id,
  });

  await upsertChecklistItem({
    tenantId: tenant.id,
    weekStartAt,
    diaSemana: 5,
    categoria: 'ENCERRAMENTO',
    titulo: 'Revisar lixeiras e circulação',
    descricao: 'Checklist aberto para o fechamento da semana.',
    concluida: false,
  });

  await upsertZeladoriaTarefa({
    tenantId: tenant.id,
    titulo: 'Inspecionar iluminação do bloco A',
    descricao: 'Validar pontos apagados no corredor e garagem do bloco A.',
    local: 'Bloco A',
    prioridade: 'ALTA',
    status: 'FINALIZADA',
    funcionarioId: zelador.id,
    observacaoFinal: 'Lâmpadas substituídas e circuito validado.',
    startedAt: addDays(now, -1),
    finishedAt: addDays(now, -1),
  });

  await upsertZeladoriaTarefa({
    tenantId: tenant.id,
    titulo: 'Preparar salão para reunião do conselho',
    descricao: 'Organizar cadeiras, projetor e climatização.',
    local: 'Salão de festas',
    prioridade: 'MEDIA',
    status: 'CRIADA',
  });
}

async function main() {
  const nodeEnv = process.env.NODE_ENV ?? 'development';

  const tenant: DemoTenant = {
    id: envString(process.env.SEED_TENANT_ID ?? process.env.TENANT_DEFAULT_ID, 'tenant-default'),
    slug: envString(process.env.SEED_TENANT_SLUG, 'terra-do-sol'),
    nome: envString(process.env.SEED_TENANT_NOME, 'Condomínio Terra do Sol'),
    dominio: envString(process.env.SEED_TENANT_DOMINIO, 'terra-do-sol.techuser.com.br'),
  };

  const secondTenantEnabled = envFlag(process.env.SEED_DEMO_SECOND_TENANT_ENABLED, nodeEnv !== 'production');
  const secondTenant: DemoTenant = {
    id: envString(process.env.SEED_SECOND_TENANT_ID, 'tenant-vila-das-palmeiras'),
    slug: envString(process.env.SEED_SECOND_TENANT_SLUG, 'vila-das-palmeiras'),
    nome: envString(process.env.SEED_SECOND_TENANT_NOME, 'Condomínio Vila das Palmeiras'),
    dominio: envString(process.env.SEED_SECOND_TENANT_DOMINIO, 'vila-das-palmeiras.techuser.com.br'),
  };

  const superAdminTenantId = envString(process.env.SEED_SUPER_ADMIN_TENANT_ID, 'platform');
  const superAdminEnabled = envFlag(
    process.env.SEED_SUPER_ADMIN_ENABLED,
    nodeEnv !== 'production',
  );
  const profissionalEnabled = envFlag(
    process.env.SEED_PROFISSIONAL_ENABLED,
    nodeEnv !== 'production',
  );
  const demoDataEnabled = envFlag(
    process.env.SEED_DEMO_DATA_ENABLED,
    nodeEnv !== 'production',
  );

  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? (nodeEnv === 'production' ? undefined : 'admin123');
  const superAdminPassword =
    process.env.SEED_SUPER_ADMIN_PASSWORD ?? (nodeEnv === 'production' ? undefined : 'Plataforma@123');
  const profissionalPassword =
    process.env.SEED_PROFISSIONAL_PASSWORD ?? (nodeEnv === 'production' ? undefined : 'Sindica@123');
  const moradorPassword =
    process.env.SEED_DEMO_MORADOR_PASSWORD ?? (nodeEnv === 'production' ? undefined : 'Morador@123');
  const zeladorPassword =
    process.env.SEED_DEMO_ZELADOR_PASSWORD ?? (nodeEnv === 'production' ? undefined : 'Zelador@123');
  const adminSecondPassword =
    process.env.SEED_DEMO_ADMIN2_PASSWORD ?? adminPassword;

  if (!adminPassword) {
    throw new Error('SEED_ADMIN_PASSWORD é obrigatório quando NODE_ENV=production.');
  }

  if (demoDataEnabled && (!moradorPassword || !zeladorPassword)) {
    throw new Error(
      'SEED_DEMO_MORADOR_PASSWORD e SEED_DEMO_ZELADOR_PASSWORD são obrigatórios quando SEED_DEMO_DATA_ENABLED=true em produção.',
    );
  }

  const [
    adminPasswordHash,
    superAdminPasswordHash,
    profissionalPasswordHash,
    moradorPasswordHash,
    zeladorPasswordHash,
    adminSecondPasswordHash,
  ] = await Promise.all([
    bcrypt.hash(adminPassword, 10),
    bcrypt.hash(superAdminPassword || 'Plataforma@123', 10),
    bcrypt.hash(profissionalPassword || 'Sindica@123', 10),
    bcrypt.hash(moradorPassword || 'Morador@123', 10),
    bcrypt.hash(zeladorPassword || 'Zelador@123', 10),
    bcrypt.hash(adminSecondPassword || adminPassword, 10),
  ]);

  await prisma.condominio.upsert({
    where: { id: tenant.id },
    update: {
      slug: tenant.slug,
      nome: tenant.nome,
      dominio: tenant.dominio,
      ativo: true,
    },
    create: {
      id: tenant.id,
      slug: tenant.slug,
      nome: tenant.nome,
      dominio: tenant.dominio,
      ativo: true,
    },
  });

  if (secondTenantEnabled) {
    await prisma.condominio.upsert({
      where: { id: secondTenant.id },
      update: {
        slug: secondTenant.slug,
        nome: secondTenant.nome,
        dominio: secondTenant.dominio,
        ativo: true,
      },
      create: {
        id: secondTenant.id,
        slug: secondTenant.slug,
        nome: secondTenant.nome,
        dominio: secondTenant.dominio,
        ativo: true,
      },
    });
  }

  const admin = await upsertUser({
    tenantId: tenant.id,
    email: process.env.SEED_ADMIN_EMAIL ?? 'admin@condo.com',
    nome: process.env.SEED_ADMIN_NOME ?? 'Administrador Geral',
    cpf: process.env.SEED_ADMIN_CPF ?? '000.000.000-00',
    role: 'ADMIN',
    apto: process.env.SEED_ADMIN_APTO ?? '00',
    bloco: process.env.SEED_ADMIN_BLOCO ?? 'Adm',
    passwordHash: adminPasswordHash,
    phoneE164: process.env.SEED_ADMIN_PHONE_E164 ?? '+5511999000100',
  });

  console.log('Usuário Admin criado/atualizado:', admin.email, 'tenant:', admin.tenantId);

  let superAdminEmail = process.env.SEED_SUPER_ADMIN_EMAIL ?? 'plataforma@condo.com';
  if (superAdminEnabled) {
    const superAdmin = await upsertUser({
      tenantId: superAdminTenantId,
      email: superAdminEmail,
      nome: process.env.SEED_SUPER_ADMIN_NOME ?? 'Administrador da Plataforma',
      cpf: process.env.SEED_SUPER_ADMIN_CPF ?? '99999999999',
      role: 'SUPER_ADMIN',
      apto: process.env.SEED_SUPER_ADMIN_APTO ?? '00',
      bloco: process.env.SEED_SUPER_ADMIN_BLOCO ?? 'Plataforma',
      passwordHash: superAdminPasswordHash,
      phoneE164: process.env.SEED_SUPER_ADMIN_PHONE_E164 ?? '+5511999000199',
    });

    console.log('Usuário Super Admin criado/atualizado:', superAdmin.email, 'tenant:', superAdmin.tenantId);
  }

  let profissional:
    | {
        id: string;
        email: string;
      }
    | undefined;

  if (profissionalEnabled) {
    const profissionalUser = await upsertUser({
      tenantId: 'platform',
      email: process.env.SEED_PROFISSIONAL_EMAIL ?? 'sindica@condo.com',
      nome: process.env.SEED_PROFISSIONAL_NOME ?? 'Síndica Profissional',
      cpf: process.env.SEED_PROFISSIONAL_CPF ?? '88888888888',
      role: 'SINDICO_PROFISSIONAL',
      apto: 'Carteira',
      bloco: 'Síndica Profissional',
      passwordHash: profissionalPasswordHash,
      phoneE164: process.env.SEED_PROFISSIONAL_PHONE_E164 ?? '+5511999000200',
    });

    profissional = {
      id: profissionalUser.id,
      email: profissionalUser.email,
    };

    await prisma.userCondominioAcesso.upsert({
      where: {
        userId_tenantId: {
          userId: profissionalUser.id,
          tenantId: tenant.id,
        },
      },
      update: {},
      create: {
        userId: profissionalUser.id,
        tenantId: tenant.id,
      },
    });

    if (secondTenantEnabled) {
      await prisma.userCondominioAcesso.upsert({
        where: {
          userId_tenantId: {
            userId: profissionalUser.id,
            tenantId: secondTenant.id,
          },
        },
        update: {},
        create: {
          userId: profissionalUser.id,
          tenantId: secondTenant.id,
        },
      });
    }

    console.log('Usuário Síndica Profissional criado/atualizado:', profissionalUser.email);
  }

  if (!demoDataEnabled) {
    console.log('Seed de demo desabilitada. Mantidos apenas usuários base e condomínio principal.');
    return;
  }

  const moradora = await upsertUser({
    tenantId: tenant.id,
    email: process.env.SEED_DEMO_MORADOR_EMAIL ?? 'marina.moradora@condo.com',
    nome: process.env.SEED_DEMO_MORADOR_NOME ?? 'Marina Lopes',
    cpf: process.env.SEED_DEMO_MORADOR_CPF ?? '123.456.789-10',
    role: 'MORADOR',
    apto: '101',
    bloco: 'Bloco A',
    passwordHash: moradorPasswordHash,
    phoneE164: process.env.SEED_DEMO_MORADOR_PHONE_E164 ?? '+5511999000001',
  });

  const segundoMorador = await upsertUser({
    tenantId: tenant.id,
    email: process.env.SEED_DEMO_MORADOR2_EMAIL ?? 'carlos.morador@condo.com',
    nome: process.env.SEED_DEMO_MORADOR2_NOME ?? 'Carlos Eduardo',
    cpf: process.env.SEED_DEMO_MORADOR2_CPF ?? '234.567.890-11',
    role: 'MORADOR',
    apto: '202',
    bloco: 'Bloco B',
    passwordHash: moradorPasswordHash,
    phoneE164: process.env.SEED_DEMO_MORADOR2_PHONE_E164 ?? '+5511999000002',
  });

  const zelador = await upsertUser({
    tenantId: tenant.id,
    email: process.env.SEED_DEMO_ZELADOR_EMAIL ?? 'zelador-001@zelador.local',
    nome: process.env.SEED_DEMO_ZELADOR_NOME ?? 'João Ferreira',
    cpf: process.env.SEED_DEMO_ZELADOR_MATRICULA ?? 'ZELADOR-001',
    role: 'ZELADOR',
    apto: tenant.nome,
    bloco: 'Equipe Interna',
    passwordHash: zeladorPasswordHash,
  });

  console.log('Usuário Moradora criado/atualizado:', moradora.email);
  console.log('Usuário Segundo Morador criado/atualizado:', segundoMorador.email);
  console.log('Usuário Zelador criado/atualizado:', zelador.email, 'matrícula:', zelador.cpf);

  const nextReservaDate = addDays(new Date(), 5);
  await seedTenantDemoData({
    tenant,
    admin: { id: admin.id, nome: admin.nome },
    morador: { id: moradora.id, nome: moradora.nome },
    segundoMorador: { id: segundoMorador.id, nome: segundoMorador.nome },
    zelador: { id: zelador.id, nome: zelador.nome },
    nextReservaDate,
  });

  if (secondTenantEnabled) {
    const adminSecond = await upsertUser({
      tenantId: secondTenant.id,
      email: process.env.SEED_DEMO_ADMIN2_EMAIL ?? 'admin.vila@condo.com',
      nome: process.env.SEED_DEMO_ADMIN2_NOME ?? 'Fernanda Costa',
      cpf: process.env.SEED_DEMO_ADMIN2_CPF ?? '345.678.901-22',
      role: 'ADMIN',
      apto: '00',
      bloco: 'Adm',
      passwordHash: adminSecondPasswordHash,
      phoneE164: process.env.SEED_DEMO_ADMIN2_PHONE_E164 ?? '+5511999000102',
    });

    const moradorSecondTenant = await upsertUser({
      tenantId: secondTenant.id,
      email: process.env.SEED_DEMO_MORADOR3_EMAIL ?? 'beatriz.moradora@condo.com',
      nome: process.env.SEED_DEMO_MORADOR3_NOME ?? 'Beatriz Martins',
      cpf: process.env.SEED_DEMO_MORADOR3_CPF ?? '456.789.012-33',
      role: 'MORADOR',
      apto: '304',
      bloco: 'Torre 2',
      passwordHash: moradorPasswordHash,
      phoneE164: process.env.SEED_DEMO_MORADOR3_PHONE_E164 ?? '+5511999000003',
    });

    const zeladorSecond = await upsertUser({
      tenantId: secondTenant.id,
      email: process.env.SEED_DEMO_ZELADOR2_EMAIL ?? 'zelador-002@zelador.local',
      nome: process.env.SEED_DEMO_ZELADOR2_NOME ?? 'Rafael Santos',
      cpf: process.env.SEED_DEMO_ZELADOR2_MATRICULA ?? 'ZELADOR-002',
      role: 'ZELADOR',
      apto: secondTenant.nome,
      bloco: 'Equipe Interna',
      passwordHash: zeladorPasswordHash,
    });

    console.log('Usuário Admin secundário criado/atualizado:', adminSecond.email);
    console.log('Usuário Moradora secundária criado/atualizado:', moradorSecondTenant.email);
    console.log('Usuário Zelador secundário criado/atualizado:', zeladorSecond.email, 'matrícula:', zeladorSecond.cpf);

    await seedTenantDemoData({
      tenant: secondTenant,
      admin: { id: adminSecond.id, nome: adminSecond.nome },
      morador: { id: moradorSecondTenant.id, nome: moradorSecondTenant.nome },
      zelador: { id: zeladorSecond.id, nome: zeladorSecond.nome },
      nextReservaDate: addDays(new Date(), 8),
    });
  }

  console.log('');
  console.log('Credenciais padrão para demo:');
  console.log(`- Admin local (${tenant.nome}): ${admin.email} / ${adminPassword}`);
  console.log(`- Morador (${tenant.nome}): ${moradora.email} / ${moradorPassword}`);
  console.log(`- Zelador (${tenant.nome}): ${zelador.cpf} / ${zeladorPassword}`);
  if (profissional) {
    console.log(`- Síndica profissional: ${profissional.email} / ${profissionalPassword}`);
  }
  if (superAdminEnabled) {
    console.log(`- Plataforma: ${superAdminEmail} / ${superAdminPassword}`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
