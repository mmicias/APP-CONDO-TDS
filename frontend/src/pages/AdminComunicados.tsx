import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Megaphone, Trash2, Plus, X, ArrowLeft, Edit2 } from 'lucide-react';
import { useBackOrFallback } from '../utils/navigation';
import {
  ALLOWED_MESSAGES,
  FIELD_LIMITS,
  getSanitizationMessage,
  normalizeForInput,
  sanitizeText,
} from '../utils/formRules';

interface Comunicado {
  id: string;
  titulo: string;
  conteudo: string;
  tipo: string;
  status?: 'ATIVO' | 'FECHADO';
  removeAfterAt?: string | null;
  createdAt: string;
}

export const AdminComunicados = () => {
  const navigate = useNavigate();
  const goBack = useBackOrFallback('/admin/dashboard', { preferFallback: true });
  const [comunicados, setComunicados] = useState<Comunicado[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ 
    titulo: '', 
    conteudo: '', 
    tipo: 'INFORMATIVO' // Inicializado em maiúsculo para bater com o Enum
  });
  const [fieldErrors, setFieldErrors] = useState<{ titulo?: string; conteudo?: string }>({});

  const updateField = (field: 'titulo' | 'conteudo', rawValue: string, maxLength: number) => {
    const nextValue = normalizeForInput(rawValue, sanitizeText, maxLength);
    setFormData((current) => ({ ...current, [field]: nextValue }));
    setFieldErrors((current) => ({
      ...current,
      [field]: getSanitizationMessage(rawValue, nextValue, ALLOWED_MESSAGES.texto, maxLength),
    }));
  };

  const loadComunicados = async () => {
    try {
      const res = await api.get('/comunicados?includeHidden=true');
      setComunicados(res.data);
    } catch (err) {
      console.error("Erro ao carregar avisos", err);
    }
  };

  useEffect(() => { loadComunicados(); }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fieldErrors.titulo || fieldErrors.conteudo) {
      alert('Revise os campos destacados antes de continuar.');
      return;
    }
    try {
      // O Payload deve usar os campos exatos do Schema: titulo, conteudo, tipo
      const payload = {
        titulo: formData.titulo.trim(),
        conteudo: formData.conteudo.trim(),
        tipo: formData.tipo.toUpperCase() // Garante compatibilidade com o Enum
      };

      if (editingId) {
        await api.patch(`/comunicados/${editingId}`, payload);
        alert("Comunicado atualizado!");
      } else {
        await api.post('/comunicados', payload);
        alert("Comunicado publicado!");
      }
      
      closeModal();
      loadComunicados();
    } catch (err: any) {
      alert("Erro 500: Verifique se o Backend está aceitando o ENUM em maiúsculas.");
    }
  };

  const handleEdit = (comunicado: Comunicado) => {
    setEditingId(comunicado.id);
    setFormData({
      titulo: comunicado.titulo,
      conteudo: comunicado.conteudo,
      tipo: comunicado.tipo.toUpperCase()
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setFormData({ titulo: '', conteudo: '', tipo: 'INFORMATIVO' });
    setFieldErrors({});
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <button 
          onClick={goBack}
          className="mb-6 flex items-center gap-2 text-slate-600 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft size={20} /> Voltar ao Dashboard
        </button>

        <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center mb-8">
          <h2 className="text-2xl font-bold flex items-center gap-2 text-slate-800">
            <Megaphone className="text-blue-600" /> Gestão do Mural
          </h2>
          <button
            onClick={() => setShowModal(true)}
            className="bg-blue-600 text-white px-5 py-2.5 rounded-xl flex items-center justify-center gap-2 hover:bg-blue-700 shadow-lg"
          >
            <Plus size={20} /> Novo Comunicado
          </button>
        </div>

        <div className="grid gap-4">
          {comunicados.map(c => (
            <div key={c.id} className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
              <div>
                <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-md mb-2 inline-block ${
                  c.tipo === 'URGENTE' ? 'bg-red-100 text-red-600' : 
                  c.tipo === 'MANUTENCAO' ? 'bg-amber-100 text-amber-700' : 
                  'bg-blue-100 text-blue-600'
                }`}>
                  {c.tipo}
                </span>
                <h3 className="font-bold text-slate-800 text-lg">{c.titulo}</h3>
                <p className="text-slate-500 text-sm">{c.conteudo}</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Status: <strong>{c.status || 'ATIVO'}</strong>
                  {c.removeAfterAt && (
                    <> | Remoção do mural: {new Date(c.removeAfterAt).toLocaleString('pt-BR')}</>
                  )}
                </p>
              </div>
              <div className="flex gap-2 self-end sm:self-auto">
                <button onClick={() => handleEdit(c)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"><Edit2 size={18} /></button>
                <button onClick={() => api.delete(`/comunicados/${c.id}`).then(loadComunicados)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 size={18} /></button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-4 sm:p-6 w-full max-w-lg shadow-2xl">
            <h3 className="text-xl font-bold mb-6">{editingId ? 'Editar Aviso' : 'Novo Aviso'}</h3>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">Título</label>
                <input
                  required
                  type="text"
                  maxLength={FIELD_LIMITS.titulo}
                  placeholder="Título"
                  className="w-full p-4 bg-slate-50 rounded-2xl border"
                  value={formData.titulo}
                  onChange={e => updateField('titulo', e.target.value, FIELD_LIMITS.titulo)}
                />
                {fieldErrors.titulo && <p className="mt-1 text-xs text-red-600">{fieldErrors.titulo}</p>}
              </div>
              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">Tipo</label>
                <select className="w-full p-4 bg-slate-50 rounded-2xl border" value={formData.tipo} onChange={e => setFormData({...formData, tipo: e.target.value})}>
                <option value="INFORMATIVO">Informativo</option>
                <option value="MANUTENCAO">Manutenção</option>
                <option value="URGENTE">Urgente</option>
              </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">Conteúdo</label>
                <textarea
                  required
                  maxLength={FIELD_LIMITS.descricaoLonga}
                  placeholder="Conteúdo"
                  className="w-full p-4 bg-slate-50 rounded-2xl border h-32"
                  value={formData.conteudo}
                  onChange={e => updateField('conteudo', e.target.value, FIELD_LIMITS.descricaoLonga)}
                />
                {fieldErrors.conteudo && <p className="mt-1 text-xs text-red-600">{fieldErrors.conteudo}</p>}
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={closeModal} className="flex-1 p-4 bg-slate-100 rounded-2xl">Cancelar</button>
                <button type="submit" className="flex-1 p-4 bg-blue-600 text-white rounded-2xl">Publicar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
