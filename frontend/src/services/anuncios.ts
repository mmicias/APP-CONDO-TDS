import api from './api'; // Reutiliza sua instância configurada

export const AnuncioService = {
  // GET: Lista todos os anúncios para o mural
  listar: () => api.get('/anuncios'),

  // POST: Cria novo anúncio com FormData (suporte a upload de imagem)
  criar: (data: FormData) => api.post('/anuncios', data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),

  // PATCH: Edição de anúncio existente
  editar: (id: string, data: FormData) => api.patch(`/anuncios/${id}`, data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),

  // DELETE: Remove anúncio
  remover: (id: string) => api.delete(`/anuncios/${id}`)
};