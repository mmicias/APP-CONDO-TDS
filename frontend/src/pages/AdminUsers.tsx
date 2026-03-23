import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { UserPlus, Trash2, ShieldCheck, X, Edit2, ArrowLeft, Users, Wrench } from 'lucide-react';
import { useBackOrFallback } from '../utils/navigation';
import { useAuth } from '../context/AuthContext';
import { listarCondominiosPublicos } from '../services/condominios';
import {
  ALLOWED_MESSAGES,
  FIELD_LIMITS,
  getSanitizationMessage,
  normalizeForInput,
  sanitizeApartment,
  sanitizeBlock,
  sanitizeCpf,
  sanitizeEmail,
  sanitizeMatricula,
  sanitizeName,
  sanitizeText,
} from '../utils/formRules';

type UserRole = 'MORADOR' | 'ZELADOR' | 'ADMIN';
type ApiUserRole = 'MORADOR' | 'ZELADOR' | 'ADMIN';

interface AdminUser {
  id: string;
  nome: string;
  email: string;
  cpf: string;
  apto: string;
  bloco: string;
  role: ApiUserRole;
}

interface UserFormData {
  nome: string;
  email: string;
  cpf: string;
  password: string;
  apto: string;
  bloco: string;
  condominio: string;
  empresa: string;
  matricula: string;
  role: UserRole;
}

const ROLE_CONFIG: Record<UserRole, { label: string; singular: string; emptyLabel: string }> = {
  MORADOR: { label: 'Moradores', singular: 'Morador', emptyLabel: 'Nenhum morador cadastrado.' },
  ZELADOR: { label: 'Zeladores', singular: 'Zelador', emptyLabel: 'Nenhum zelador cadastrado.' },
  ADMIN: { label: 'Admins', singular: 'Admin', emptyLabel: 'Nenhum admin cadastrado.' },
};

const ZELADOR_EMAIL_DOMAIN = 'zelador.local';

const normalizeMatricula = (value: string) => value.trim().toUpperCase();
const normalizeCpf = (value: string) => value.replace(/\D/g, '');
const normalizeEmail = (value: string) => value.trim().toLowerCase();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const cpfPattern = /^\d{11}$/;
const matriculaPattern = /^[A-Z0-9._-]{3,40}$/;

const sanitizeMatriculaForEmail = (value: string) =>
  normalizeMatricula(value)
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '');

const buildZeladorEmail = (matricula: string) => {
  const localPart = sanitizeMatriculaForEmail(matricula) || `zelador-${Date.now()}`;
  return `${localPart}@${ZELADOR_EMAIL_DOMAIN}`;
};

const buildEmptyForm = (role: UserRole, condominio = ''): UserFormData => ({
  nome: '',
  email: '',
  cpf: '',
  password: '',
  apto: '',
  bloco: '',
  condominio,
  empresa: '',
  matricula: '',
  role,
});

export const AdminUsers = () => {
  const navigate = useNavigate();
  const goBack = useBackOrFallback('/admin/dashboard', { preferFallback: true });
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [activeRole, setActiveRole] = useState<UserRole>('MORADOR');
  const [tenantName, setTenantName] = useState('');
  const [formData, setFormData] = useState<UserFormData>(buildEmptyForm('MORADOR'));
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof UserFormData, string>>>({});
  const perfilParam = searchParams.get('perfil');
  const novoParam = searchParams.get('novo');

  const loadUsers = async () => {
    try {
      const res = await api.get('/users');
      setUsers(res.data);
    } catch (err) { console.error("Erro ao carregar", err); }
  };

  useEffect(() => { loadUsers(); }, []);

  useEffect(() => {
    const loadTenantName = async () => {
      try {
        if (!user?.tenantId) return;
        const condominios = await listarCondominiosPublicos();
        const currentTenant = condominios.find((item) => item.id === user.tenantId);
        setTenantName(currentTenant?.nome || '');
      } catch (error) {
        console.error('Erro ao carregar condomínio atual:', error);
      }
    };

    void loadTenantName();
  }, [user?.tenantId]);

  useEffect(() => {
    if (perfilParam === 'MORADOR' || perfilParam === 'ZELADOR' || perfilParam === 'ADMIN') {
      if (perfilParam !== activeRole) {
        setActiveRole(perfilParam);
      }
      return;
    }

    setSearchParams({ perfil: 'MORADOR' }, { replace: true });
  }, [perfilParam, activeRole, setSearchParams]);

  useEffect(() => {
    if (novoParam !== '1') return;

    if (perfilParam !== 'MORADOR' && perfilParam !== 'ZELADOR' && perfilParam !== 'ADMIN') return;
    if (activeRole !== perfilParam) return;

    setEditingId(null);
    setFormData(buildEmptyForm(perfilParam, tenantName));
    setShowModal(true);
    setSearchParams({ perfil: perfilParam }, { replace: true });
  }, [novoParam, perfilParam, activeRole, setSearchParams, tenantName]);

  const usersByRole = useMemo(
    () => ({
      MORADOR: users.filter((u) => u.role === 'MORADOR'),
      ZELADOR: users.filter((u) => u.role === 'ZELADOR'),
      ADMIN: users.filter((u) => u.role === 'ADMIN'),
    }),
    [users],
  );

  const currentUsers = usersByRole[activeRole];

  const openNewModal = () => {
    setEditingId(null);
    setFormData(buildEmptyForm(activeRole, tenantName));
    setFieldErrors({});
    setShowModal(true);
  };

  const changeTab = (role: UserRole) => {
    setActiveRole(role);
    setSearchParams({ perfil: role });
    if (!editingId) {
      setFormData(buildEmptyForm(role, tenantName));
    }
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (Object.values(fieldErrors).some(Boolean)) {
      alert('Revise os campos destacados antes de continuar.');
      return;
    }
    try {
      const isZeladorForm = formData.role === 'ZELADOR';
      const normalizedNome = formData.nome.trim();
      const normalizedPassword = formData.password;
      if (!normalizedNome) {
        alert('Informe o nome completo.');
        return;
      }

      if (!editingId && normalizedPassword.length < 8) {
        alert('A senha deve ter no mínimo 8 caracteres.');
        return;
      }

      if (editingId && normalizedPassword.length > 0 && normalizedPassword.length < 8) {
        alert('A nova senha deve ter no mínimo 8 caracteres.');
        return;
      }

      const payload: Record<string, any> = isZeladorForm
        ? {
            nome: normalizedNome,
            email: buildZeladorEmail(formData.matricula),
            cpf: normalizeMatricula(formData.matricula),
            apto: formData.condominio.trim(),
            bloco: formData.empresa.trim(),
            password: normalizedPassword,
            role: 'ZELADOR',
          }
        : {
            nome: normalizedNome,
            email: normalizeEmail(formData.email),
            cpf: normalizeCpf(formData.cpf),
            apto: formData.apto.trim(),
            bloco: formData.bloco.trim(),
            password: normalizedPassword,
            role: formData.role,
          };

      if (isZeladorForm) {
        if (!formData.condominio.trim()) {
          alert('Informe o condomínio para o cadastro do zelador.');
          return;
        }
        if (!formData.empresa.trim()) {
          alert('Informe a empresa para o cadastro do zelador.');
          return;
        }
        if (!matriculaPattern.test(payload.cpf)) {
          alert('Matrícula inválida. Use 3 a 40 caracteres (A-Z, 0-9, ponto, hífen ou underscore).');
          return;
        }
      } else {
        if (!emailPattern.test(payload.email)) {
          alert('E-mail inválido.');
          return;
        }
        if (!cpfPattern.test(payload.cpf)) {
          alert('CPF inválido. Informe 11 dígitos.');
          return;
        }
        if (!payload.apto) {
          alert(formData.role === 'ADMIN' ? 'Informe a unidade/setor.' : 'Informe o apartamento.');
          return;
        }
        if (!payload.bloco) {
          alert(formData.role === 'ADMIN' ? 'Informe o bloco/torre.' : 'Informe o bloco.');
          return;
        }
      }

      if (editingId && !String(payload.password || '').trim()) {
        delete payload.password;
      }

      if (editingId) {
        await api.patch(`/users/${editingId}`, payload);
        alert("Usuário atualizado!");
      } else {
        await api.post('/users', payload);
        alert(`${ROLE_CONFIG[activeRole].singular} criado com sucesso!`);
      }
      closeModal();
      setFormData(buildEmptyForm(activeRole));
      loadUsers();
    } catch (err: any) {
      const backendMessage = err?.response?.data?.message;
      const message = Array.isArray(backendMessage) ? backendMessage[0] : backendMessage;
      alert(message || 'Erro na operação');
    }
  };

  const handleEdit = (user: AdminUser) => {
    setEditingId(user.id);
    const userRole = user.role as UserRole;
    setActiveRole(userRole);
    setSearchParams({ perfil: userRole });
    setFormData({
      nome: user.nome,
      email: user.email,
      cpf: user.cpf,
      password: '',
      apto: user.apto,
      bloco: user.bloco,
      condominio: user.apto || tenantName,
      empresa: user.bloco || '',
      matricula: user.cpf || '',
      role: userRole,
    });
    setFieldErrors({});
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    const roleLabel = ROLE_CONFIG[activeRole].singular.toLowerCase();
    if (window.confirm(`Eliminar este ${roleLabel}?`)) {
      try {
        await api.delete(`/users/${id}`);
        loadUsers();
      } catch (err: any) {
        alert(err?.response?.data?.message || 'Erro ao eliminar usuário.');
      }
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setFormData(buildEmptyForm(activeRole, tenantName));
    setFieldErrors({});
  };

  const updateField = (
    field: keyof UserFormData,
    rawValue: string,
    sanitizer: (value: string) => string,
    maxLength: number,
    allowedMessage: string,
  ) => {
    const nextValue = normalizeForInput(rawValue, sanitizer, maxLength);
    setFormData((current) => ({ ...current, [field]: nextValue }));
    setFieldErrors((current) => ({
      ...current,
      [field]: getSanitizationMessage(rawValue, nextValue, allowedMessage, maxLength),
    }));
  };

  const isZeladorForm = formData.role === 'ZELADOR';

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <button
          onClick={goBack}
          className="mb-4 sm:mb-6 flex items-center gap-2 text-slate-600 hover:text-blue-600 transition-colors font-medium"
        >
          <ArrowLeft size={20} /> Voltar ao Dashboard
        </button>

        <div className="bg-white rounded-2xl shadow-sm p-4 sm:p-6 border border-slate-100">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-800 flex items-center gap-2">
                <ShieldCheck className="text-blue-600" /> Gestão de Usuários da Administração
              </h2>
              {tenantName && (
                <p className="mt-1 text-xs font-semibold text-slate-500">
                  Condomínio ativo: {tenantName}
                </p>
              )}
            </div>
            <button
              onClick={openNewModal}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-all"
            >
              <UserPlus size={18} /> Novo {ROLE_CONFIG[activeRole].singular}
            </button>
          </div>

          <div className="mb-5 grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => changeTab('MORADOR')}
              className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-bold border transition-all ${
                activeRole === 'MORADOR'
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
              }`}
            >
              <Users size={16} />
              Moradores ({usersByRole.MORADOR.length})
            </button>
            <button
              type="button"
              onClick={() => changeTab('ZELADOR')}
              className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-bold border transition-all ${
                activeRole === 'ZELADOR'
                  ? 'bg-violet-600 text-white border-violet-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-violet-300'
              }`}
            >
              <Wrench size={16} />
              Zeladores ({usersByRole.ZELADOR.length})
            </button>
            <button
              type="button"
              onClick={() => changeTab('ADMIN')}
              className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-bold border transition-all ${
                activeRole === 'ADMIN'
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-rose-300'
              }`}
            >
              <ShieldCheck size={16} />
              Admins ({usersByRole.ADMIN.length})
            </button>
          </div>

          {currentUsers.length === 0 ? (
            <div className="text-center rounded-2xl border border-dashed border-slate-200 p-8 text-slate-500 text-sm">
              {ROLE_CONFIG[activeRole].emptyLabel}
            </div>
          ) : (
            <>
              <div className="space-y-3 md:hidden">
                {currentUsers.map((user) => (
                  <article key={user.id} className="rounded-xl border border-slate-100 p-4 shadow-sm bg-white">
                    <p className="font-bold text-slate-800">{user.nome}</p>
                    {activeRole === 'ZELADOR' ? (
                      <>
                        <p className="text-xs text-slate-500">Matrícula: {user.cpf}</p>
                        <p className="text-xs text-slate-600 mt-1">Condomínio/Empresa: {user.apto} - {user.bloco}</p>
                      </>
                    ) : (
                      <>
                        <p className="text-xs text-slate-500">{user.email}</p>
                        <p className="text-xs text-slate-600 mt-1">Apto/Bloco: {user.apto} - {user.bloco}</p>
                      </>
                    )}
                    <div className="mt-3 flex justify-end gap-2">
                      <button onClick={() => handleEdit(user)} className="text-blue-600 hover:bg-blue-50 p-2 rounded-lg">
                        <Edit2 size={18} />
                      </button>
                      <button onClick={() => handleDelete(user.id)} className="text-red-600 hover:bg-red-50 p-2 rounded-lg">
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50 border-b">
                      <th className="p-4 font-semibold text-slate-600">Nome</th>
                      <th className="p-4 font-semibold text-slate-600">
                        {activeRole === 'ZELADOR' ? 'Matrícula' : 'E-mail'}
                      </th>
                      <th className="p-4 font-semibold text-slate-600">
                        {activeRole === 'ZELADOR' ? 'Condomínio/Empresa' : 'Apto/Bloco'}
                      </th>
                      <th className="p-4 font-semibold text-slate-600 text-center">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentUsers.map((user) => (
                      <tr key={user.id} className="border-b hover:bg-slate-50 transition-colors">
                        <td className="p-4 font-medium">{user.nome}</td>
                        <td className="p-4 text-slate-600">{activeRole === 'ZELADOR' ? user.cpf : user.email}</td>
                        <td className="p-4">{`${user.apto} - ${user.bloco}`}</td>
                        <td className="p-4">
                          <div className="flex justify-center gap-3">
                            <button onClick={() => handleEdit(user)} className="text-blue-600 hover:bg-blue-50 p-2 rounded-lg">
                              <Edit2 size={18} />
                            </button>
                            <button onClick={() => handleDelete(user.id)} className="text-red-600 hover:bg-red-50 p-2 rounded-lg">
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="p-4 sm:p-6 border-b flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-lg text-slate-800">
                {editingId ? `Editar ${ROLE_CONFIG[formData.role].singular}` : `Novo ${ROLE_CONFIG[activeRole].singular}`}
              </h3>
              <button onClick={closeModal} className="text-slate-400 hover:text-slate-600"><X /></button>
            </div>
            <form onSubmit={handleSaveUser} className="p-4 sm:p-6 space-y-4">
              {isZeladorForm ? (
                <>
                  <div>
                    <label className="block text-slate-700 text-sm font-bold mb-1">Condomínio vinculado</label>
                    <input
                      readOnly
                      className="w-full p-3 border rounded-xl bg-slate-50 text-slate-600"
                      value={formData.condominio}
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      O cadastro do zelador fica preso ao condomínio do síndico logado.
                    </p>
                  </div>

                  <div>
                    <label className="block text-slate-700 text-sm font-bold mb-1">Nome completo</label>
                    <input
                      required
                      maxLength={FIELD_LIMITS.nome}
                      placeholder="Nome Completo"
                      className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                      value={formData.nome}
                      onChange={e => updateField('nome', e.target.value, sanitizeName, FIELD_LIMITS.nome, ALLOWED_MESSAGES.nome)}
                    />
                    {fieldErrors.nome && <p className="mt-1 text-xs text-red-600">{fieldErrors.nome}</p>}
                  </div>

                  <div>
                    <label className="block text-slate-700 text-sm font-bold mb-1">Empresa</label>
                    <input
                      required
                      maxLength={FIELD_LIMITS.empresa}
                      placeholder="Empresa terceirizada ou equipe interna"
                      className="w-full p-3 border rounded-xl"
                      value={formData.empresa}
                      onChange={e => updateField('empresa', e.target.value, sanitizeText, FIELD_LIMITS.empresa, ALLOWED_MESSAGES.texto)}
                    />
                    {fieldErrors.empresa && <p className="mt-1 text-xs text-red-600">{fieldErrors.empresa}</p>}
                  </div>

                  <div>
                    <label className="block text-slate-700 text-sm font-bold mb-1">Matrícula</label>
                    <input
                      required
                      maxLength={FIELD_LIMITS.matricula}
                      placeholder="Ex: ZELADOR-001"
                      className="w-full p-3 border rounded-xl"
                      value={formData.matricula}
                      onChange={e => updateField('matricula', e.target.value, sanitizeMatricula, FIELD_LIMITS.matricula, ALLOWED_MESSAGES.matricula)}
                    />
                    {fieldErrors.matricula && <p className="mt-1 text-xs text-red-600">{fieldErrors.matricula}</p>}
                    <p className="mt-1 text-[11px] text-slate-500">
                      A matrícula é usada no login do usuário Zelador.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-slate-700 text-sm font-bold mb-1">Nome completo</label>
                    <input
                      required
                      maxLength={FIELD_LIMITS.nome}
                      placeholder="Nome Completo"
                      className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                      value={formData.nome}
                      onChange={e => updateField('nome', e.target.value, sanitizeName, FIELD_LIMITS.nome, ALLOWED_MESSAGES.nome)}
                    />
                    {fieldErrors.nome && <p className="mt-1 text-xs text-red-600">{fieldErrors.nome}</p>}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 text-sm font-bold mb-1">
                        {formData.role === 'ADMIN' ? 'Unidade/Setor' : 'Apartamento'}
                      </label>
                      <input
                        required
                        maxLength={FIELD_LIMITS.apto}
                        placeholder={formData.role === 'ADMIN' ? 'Ex: Sala administrativa' : 'Apto'}
                        className="w-full p-3 border rounded-xl"
                        value={formData.apto}
                        onChange={e => updateField('apto', e.target.value, sanitizeApartment, FIELD_LIMITS.apto, ALLOWED_MESSAGES.apto)}
                      />
                      {fieldErrors.apto && <p className="mt-1 text-xs text-red-600">{fieldErrors.apto}</p>}
                    </div>
                    <div>
                      <label className="block text-slate-700 text-sm font-bold mb-1">
                        {formData.role === 'ADMIN' ? 'Bloco/Torre' : 'Bloco'}
                      </label>
                      <input
                        required
                        maxLength={FIELD_LIMITS.bloco}
                        placeholder={formData.role === 'ADMIN' ? 'Ex: Torre A' : 'Bloco'}
                        className="w-full p-3 border rounded-xl"
                        value={formData.bloco}
                        onChange={e => updateField('bloco', e.target.value, sanitizeBlock, FIELD_LIMITS.bloco, ALLOWED_MESSAGES.bloco)}
                      />
                      {fieldErrors.bloco && <p className="mt-1 text-xs text-red-600">{fieldErrors.bloco}</p>}
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 text-sm font-bold mb-1">E-mail</label>
                    <input
                      required
                      type="email"
                      maxLength={FIELD_LIMITS.email}
                      placeholder="E-mail"
                      className="w-full p-3 border rounded-xl"
                      value={formData.email}
                      onChange={e => updateField('email', e.target.value, sanitizeEmail, FIELD_LIMITS.email, ALLOWED_MESSAGES.email)}
                    />
                    {fieldErrors.email && <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>}
                  </div>

                  <div>
                    <label className="block text-slate-700 text-sm font-bold mb-1">CPF</label>
                    <input
                      required
                      type="tel"
                      inputMode="numeric"
                      maxLength={FIELD_LIMITS.cpfMasked}
                      placeholder="000.000.000-00"
                      className="w-full p-3 border rounded-xl"
                      value={formData.cpf}
                      onChange={e => updateField('cpf', e.target.value, sanitizeCpf, FIELD_LIMITS.cpfMasked, ALLOWED_MESSAGES.cpf)}
                    />
                    {fieldErrors.cpf && <p className="mt-1 text-xs text-red-600">{fieldErrors.cpf}</p>}
                  </div>
                </>
              )}

              <div>
                <label className="block text-slate-700 text-sm font-bold mb-1">
                  {editingId ? 'Nova senha (opcional)' : 'Senha'}
                </label>
                <input
                  type="password"
                  maxLength={FIELD_LIMITS.senha}
                  placeholder={editingId ? 'Nova senha (opcional)' : 'Senha'}
                  className="w-full p-3 border rounded-xl"
                  onChange={e => setFormData({ ...formData, password: e.target.value.slice(0, FIELD_LIMITS.senha) })}
                  required={!editingId}
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                <p className="text-[11px] text-slate-500 uppercase font-black tracking-wide">Perfil de acesso</p>
                <p className="text-sm font-bold text-slate-700">{ROLE_CONFIG[formData.role].singular}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {formData.role === 'ZELADOR'
                    ? 'Login por matrícula.'
                    : 'Login por e-mail e senha.'}
                </p>
              </div>

              <button type="submit" className="w-full bg-blue-600 text-white p-3 rounded-xl font-bold hover:bg-blue-700 transition-all">
                {editingId ? 'Salvar Alterações' : `Cadastrar ${ROLE_CONFIG[activeRole].singular}`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
