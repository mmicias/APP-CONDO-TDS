import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api'; // Certifique-se de que o caminho está correto
import { ArrowLeft, ImageIcon, Send, X } from 'lucide-react';
import { useBackOrFallback } from '../utils/navigation';

export const AdminAnuncios = () => {
  const [whatsapp, setWhatsapp] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const goBack = useBackOrFallback('/admin/dashboard', { preferFallback: true });

  // Gera o preview da imagem
  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handlePublicar = async () => {
    if (!file || !whatsapp) {
      alert("Por favor, selecione uma imagem e insira o WhatsApp.");
      return;
    }

    try {
      setLoading(true);
      
      // O backend espera um FormData para lidar com o Multer
      const formData = new FormData();
      formData.append('file', file);
      formData.append('whatsapp', whatsapp);

      await api.post('/anuncios', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      alert("Anúncio publicado com sucesso!");
      navigate('/anuncios'); // Redireciona para o mural
    } catch (error) {
      console.error("Erro ao publicar anúncio:", error);
      alert("Falha ao publicar. Verifique se o servidor está rodando na porta 3001.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <button
          onClick={goBack}
          className="mb-6 flex items-center gap-2 text-slate-600 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft size={20} /> Voltar ao Dashboard
        </button>

        <div className="bg-white rounded-[2.5rem] shadow-xl border border-slate-100 p-5 sm:p-8">
          <h2 className="text-xl sm:text-2xl font-black text-slate-800 mb-6 flex items-center gap-2">
            <ImageIcon className="text-blue-600" /> Novo Anúncio
          </h2>
          
          <div className="flex flex-col gap-6">
            <div className="relative border-2 border-dashed border-slate-200 rounded-3xl p-4 transition-all hover:border-blue-400">
              <input 
                type="file" 
                accept="image/*"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              {preview ? (
                <div className="relative">
                  <img src={preview} alt="Preview" className="w-full h-48 object-cover rounded-2xl" />
                  <button 
                    onClick={() => setFile(null)}
                    className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full shadow-lg"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <div className="text-center py-10">
                  <ImageIcon className="mx-auto text-slate-300 mb-2" size={40} />
                  <p className="text-sm font-bold text-slate-500 uppercase">Clique para selecionar o Banner</p>
                  <p className="text-[10px] text-slate-400">Tamanho recomendado: 1200x400px</p>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-black text-slate-400 uppercase ml-2">WhatsApp de Contato</label>
              <input 
                type="text"
                placeholder="(00) 00000-0000"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl font-bold text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
              />
            </div>

            <button 
              onClick={handlePublicar}
              disabled={loading}
              className={`w-full py-4 rounded-2xl font-black text-white shadow-lg transition-all flex items-center justify-center gap-2 ${
                loading ? 'bg-slate-400' : 'bg-blue-600 hover:bg-blue-700 shadow-blue-100'
              }`}
            >
              {loading ? 'Publicando...' : (
                <> <Send size={18} /> PUBLICAR NO MURAL </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
