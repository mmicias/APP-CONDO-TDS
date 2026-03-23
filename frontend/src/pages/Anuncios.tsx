import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { AnuncioService } from '../services/anuncios';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { getHomeRouteForRole, isAdminLikeRole } from '../utils/access';
import { useBackOrFallback } from '../utils/navigation';

export const Anuncios = () => {
  const { user } = useAuth();
  const goBack = useBackOrFallback(getHomeRouteForRole(user?.role), { preferFallback: isAdminLikeRole(user?.role) });
  const [anuncios, setAnuncios] = useState([]);
  const apiBaseUrl = (api.defaults.baseURL || 'http://localhost:3001').replace(/\/$/, '');

  useEffect(() => {
    AnuncioService.listar().then(res => setAnuncios(res.data));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <header className="mb-6 flex items-center gap-3">
          <button
            type="button"
            onClick={goBack}
            className="p-2 bg-white rounded-xl border border-slate-200 hover:bg-slate-100 transition"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-2xl font-black text-slate-800">Mural de Anúncios</h1>
            <p className="text-slate-500 text-sm">Serviços e oportunidades no condomínio.</p>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {anuncios.map((anuncio: any) => (
            <div key={anuncio.id} className="card shadow-lg p-4 rounded-lg bg-white">
              {anuncio.imagemUrl && (
                <img 
                  src={`${apiBaseUrl}${anuncio.imagemUrl}`} 
                  className="w-full h-40 object-cover rounded"
                />
              )}
              <h3 className="font-bold mt-2">{anuncio.titulo}</h3>
              <p className="text-sm text-gray-600">{anuncio.descricao}</p>
              
              <a
                href={`https://wa.me/${anuncio.whatsapp?.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block mt-4 text-center bg-green-500 text-white py-2 rounded"
              >
                Contactar Prestador
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
