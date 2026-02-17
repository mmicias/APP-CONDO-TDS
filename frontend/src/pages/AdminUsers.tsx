import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom'; // Importe o hook de navegação
import api from '../services/api';
import { UserPlus, Trash2, ShieldCheck, X, Edit2, ArrowLeft } from 'lucide-react';

export const AdminUsers = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ 
    nome: '', email: '', cpf: '', password: '', apto: '', bloco: '', role: 'MORADOR' 
  });

  const loadUsers = async () => {
    try {
      const res = await api.get('/users');
      setUsers(res.data);
    } catch (err) { console.error("Erro ao carregar", err); }
  };

  useEffect(() => { loadUsers(); }, []);

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.patch(`/users/${editingId}`, formData);
        alert("Morador atualizado!");
      } else {
        await api.post('/users', formData);
        alert("Morador criado!");
      }
      closeModal();
      setFormData({ nome: '', email: '', cpf: '', password: '', apto: '', bloco: '', role: 'MORADOR' });
      loadUsers();
    } catch (err: any) { alert(err.response?.data?.message || "Erro na operação"); }
  };

  const handleEdit = (user: any) => {
    setEditingId(user.id);
    setFormData({ ...user, password: '' });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Eliminar este morador?")) {
      await api.delete(`/users/${id}`);
      loadUsers();
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setFormData({ nome: '', email: '', cpf: '', password: '', apto: '', bloco: '', role: 'MORADOR' });
  };

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      <div className="max-w-6xl mx-auto">
        {/* Botão de Voltar ao Dashboard */}
        <button 
          onClick={() => navigate('/dashboard')} // Ajuste a rota conforme seu projeto
          className="mb-6 flex items-center gap-2 text-slate-600 hover:text-blue-600 transition-colors font-medium"
        >
          <ArrowLeft size={20} /> Voltar ao Dashboard
        </button>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <ShieldCheck className="text-blue-600" /> Gestão de Moradores
            </h2>
            <button 
              onClick={() => setShowModal(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-all"
            >
              <UserPlus size={18} /> Novo Morador
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 border-b">
                  <th className="p-4 font-semibold text-slate-600">Nome</th>
                  <th className="p-4 font-semibold text-slate-600">Apto/Bloco</th>
                  <th className="p-4 font-semibold text-slate-600 text-center">Ações</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user: any) => (
                  <tr key={user.id} className="border-b hover:bg-slate-50 transition-colors">
                    <td className="p-4 font-medium">{user.nome}</td>
                    <td className="p-4">{`${user.apto} - ${user.bloco}`}</td>
                    <td className="p-4 text-center flex justify-center gap-4">
                      <button onClick={() => handleEdit(user)} className="text-blue-600 hover:bg-blue-50 p-2 rounded-lg">
                        <Edit2 size={18} />
                      </button>
                      <button onClick={() => handleDelete(user.id)} className="text-red-600 hover:bg-red-50 p-2 rounded-lg">
                        <Trash2 size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal - Reutiliza o formulário para Criar/Editar */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-lg text-slate-800">{editingId ? 'Editar Morador' : 'Novo Morador'}</h3>
              <button onClick={closeModal} className="text-slate-400 hover:text-slate-600"><X /></button>
            </div>
            <form onSubmit={handleSaveUser} className="p-6 space-y-4">
              <input required placeholder="Nome Completo" className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500" 
                value={formData.nome} onChange={e => setFormData({...formData, nome: e.target.value})} />
              
              <div className="grid grid-cols-2 gap-4">
                <input required placeholder="Apto" className="w-full p-3 border rounded-xl" value={formData.apto} onChange={e => setFormData({...formData, apto: e.target.value})} />
                <input required placeholder="Bloco" className="w-full p-3 border rounded-xl" value={formData.bloco} onChange={e => setFormData({...formData, bloco: e.target.value})} />
              </div>

              <input required type="email" placeholder="E-mail" className="w-full p-3 border rounded-xl" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
              
              <input 
                type="password" 
                placeholder={editingId ? "Nova senha (opcional)" : "Senha"} 
                className="w-full p-3 border rounded-xl" 
                onChange={e => setFormData({...formData, password: e.target.value})} 
                required={!editingId}
              />

              <div>
                <label className="block text-slate-700 text-sm font-bold mb-1">CPF</label>
                <input required placeholder="000.000.000-00" className="w-full p-3 border rounded-xl" value={formData.cpf} onChange={e => setFormData({...formData, cpf: e.target.value})} />
              </div>

              <button type="submit" className="w-full bg-blue-600 text-white p-3 rounded-xl font-bold hover:bg-blue-700 transition-all">
                {editingId ? 'Salvar Alterações' : 'Cadastrar Morador'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};