import React, { useEffect, useState } from 'react';
import { AnuncioService } from '../services/anuncios';
import api from '../services/api';

export const Anuncios = () => {
  const [anuncios, setAnuncios] = useState([]);
  const apiBaseUrl = (api.defaults.baseURL || 'http://localhost:3001').replace(/\/$/, '');

  useEffect(() => {
    AnuncioService.listar().then(res => setAnuncios(res.data));
  }, []);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4">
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
          
          {/* Botão WhatsApp */}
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
  );
};
