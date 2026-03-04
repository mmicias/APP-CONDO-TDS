import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { UserPlus, Trash2, ShieldCheck, X, Edit2, ArrowLeft, Users, Wrench } from 'lucide-react';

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

const CONDOMINIO_OPTIONS = ['Terra Do Sol', 'Recanto Do Sol', 'Seleto'] as const;
const ZELADOR_EMAIL_DOMAIN = 'zelador.local';

const normalizeMatricula = (value: string) => value.trim().toUpperCase();

const sanitizeMatriculaForEmail = (value: string) =>
  normalizeMatricula(value)
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '');

const buildZeladorEmail = (matricula: string) => {
  const localPart = sanitizeMatriculaForEmail(matricula) || `zelador-${Date.now()}`;
  return `${localPart}@${ZELADOR_EMAIL_DOMAIN}`;
};

const buildEmptyForm = (role: UserRole): UserFormData => ({
  nome: '',
  email: '',
  cpf: '',
  password: '',
  apto: '',
  bloco: '',
  condominio: CONDOMINIO_OPTIONS[0],
  empresa: '',
  matricula: '',
  role,
});

export const AdminUsers = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [activeRole, setActiveRole] = useState<UserRole>('MORADOR');
  const [formData, setFormData] = useState<UserFormData>(buildEmptyForm('MORADOR'));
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
    setFormData(buildEmptyForm(perfilParam));
    setShowModal(true);
    setSearchParams({ perfil: perfilParam }, { replace: true });
  }, [novoParam, perfilParam, activeRole, setSearchParams]);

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
    setFormData(buildEmptyForm(activeRole));
    setShowModal(true);
  };

  const changeTab = (role: UserRole) => {
    setActiveRole(role);
    setSearchParams({ perfil: role });
    if (!editingId) {
      setFormData(buildEmptyForm(role));
    }
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const isZeladorForm = formData.role === 'ZELADOR';
      const payload: Record<string, any> = isZeladorForm
        ? {
            nome: formData.nome.trim(),
            email: buildZeladorEmail(formData.matricula),
            cpf: normalizeMatricula(formData.matricula),
            apto: formData.condominio,
            bloco: formData.empresa.trim(),
            password: formData.password,
            role: 'ZELADOR',
          }
        : {
            nome: formData.nome.trim(),
            email: formData.email.trim(),
            cpf: formData.cpf.trim(),
            apto: formData.apto.trim(),
            bloco: formData.bloco.trim(),
            password: formData.password,
            role: formData.role,
          };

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
    } catch (err: any) { alert(err.response?.data?.message || "Erro na operação"); }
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
      condominio: user.apto || CONDOMINIO_OPTIONS[0],
      empresa: user.bloco || '',
      matricula: user.cpf || '',
      role: userRole,
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    const roleLabel = ROLE_CONFIG[activeRole].singular.toLowerCase();
    if (window.confirm(`Eliminar este ${roleLabel}?`)) {
      await api.delete(`/users/${id}`);
      loadUsers();
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setFormData(buildEmptyForm(activeRole));
  };

  const isZeladorForm = formData.role === 'ZELADOR';

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <button
          onClick={() => navigate('/admin/dashboard')}
          className="mb-4 sm:mb-6 flex items-center gap-2 text-slate-600 hover:text-blue-600 transition-colors font-medium"
        >
          <ArrowLeft size={20} /> Voltar ao Dashboard
        </button>

        <div className="bg-white rounded-2xl shadow-sm p-4 sm:p-6 border border-slate-100">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
            <h2 className="text-lg sm:text-xl font-bold text-slate-800 flex items-center gap-2">
              <ShieldCheck className="text-blue-600" /> Gestão de Usuários da Administração
            </h2>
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
                    <label className="block text-slate-700 text-sm font-bold mb-1">Condomínio</label>
                    <select
                      required
                      className="w-full p-3 border rounded-xl bg-white"
                      value={formData.condominio}
                      onChange={e => setFormData({ ...formData, condominio: e.target.value })}
                    >
                      {CONDOMINIO_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>

                  <input
                    required
                    placeholder="Nome Completo"
                    className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.nome}
                    onChange={e => setFormData({ ...formData, nome: e.target.value })}
                  />

                  <input
                    required
                    placeholder="Empresa"
                    className="w-full p-3 border rounded-xl"
                    value={formData.empresa}
                    onChange={e => setFormData({ ...formData, empresa: e.target.value })}
                  />

                  <div>
                    <label className="block text-slate-700 text-sm font-bold mb-1">Matrícula</label>
                    <input
                      required
                      placeholder="Ex: ZELADOR-001"
                      className="w-full p-3 border rounded-xl"
                      value={formData.matricula}
                      onChange={e => setFormData({ ...formData, matricula: e.target.value.toUpperCase() })}
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      A matrícula é usada no login do usuário Zelador.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <input
                    required
                    placeholder="Nome Completo"
                    className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.nome}
                    onChange={e => setFormData({ ...formData, nome: e.target.value })}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      required
                      placeholder="Apto"
                      className="w-full p-3 border rounded-xl"
                      value={formData.apto}
                      onChange={e => setFormData({ ...formData, apto: e.target.value })}
                    />
                    <input
                      required
                      placeholder="Bloco"
                      className="w-full p-3 border rounded-xl"
                      value={formData.bloco}
                      onChange={e => setFormData({ ...formData, bloco: e.target.value })}
                    />
                  </div>

                  <input
                    required
                    type="email"
                    placeholder="E-mail"
                    className="w-full p-3 border rounded-xl"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                  />

                  <div>
                    <label className="block text-slate-700 text-sm font-bold mb-1">CPF</label>
                    <input
                      required
                      placeholder="000.000.000-00"
                      className="w-full p-3 border rounded-xl"
                      value={formData.cpf}
                      onChange={e => setFormData({ ...formData, cpf: e.target.value })}
                    />
                  </div>
                </>
              )}

              <input
                type="password"
                placeholder={editingId ? "Nova senha (opcional)" : "Senha"}
                className="w-full p-3 border rounded-xl"
                onChange={e => setFormData({ ...formData, password: e.target.value })}
                required={!editingId}
              />

              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                <p className="text-[11px] text-slate-500 uppercase font-black tracking-wide">Perfil de acesso</p>
                <p className="text-sm font-bold text-slate-700">{ROLE_CONFIG[formData.role].singular}</p>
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
