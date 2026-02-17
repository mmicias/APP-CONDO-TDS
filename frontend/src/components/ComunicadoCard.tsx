import React from 'react';
import { AlertTriangle, Info, Wrench } from 'lucide-react';

const styles = {
  urgente: "bg-red-50 border-red-200 text-red-800",
  informativo: "bg-blue-50 border-blue-200 text-blue-800",
  manutencao: "bg-amber-50 border-amber-200 text-amber-800"
};

const icons = {
  urgente: <AlertTriangle className="text-red-500" />,
  informativo: <Info className="text-blue-500" />,
  manutencao: <Wrench className="text-amber-500" />
};

interface CardProps {
  titulo: string;
  conteudo: string;
  tipo?: 'urgente' | 'informativo' | 'manutencao';
  data: string;
}

export const ComunicadoCard = ({ titulo, conteudo, tipo = 'informativo', data }: CardProps) => {
  // Garante que o tipo existe nos estilos, senão usa informativo
  const activeStyle = styles[tipo] || styles.informativo;
  const activeIcon = icons[tipo] || icons.informativo;

  return (
    <div className={`p-5 border-l-4 rounded-r-xl mb-4 shadow-sm ${activeStyle}`}>
      <div className="flex items-center gap-3 mb-2">
        {activeIcon}
        <h4 className="font-bold text-lg">{titulo}</h4>
      </div>
      <p className="text-sm opacity-90 mb-3">{conteudo}</p>
      <span className="text-xs font-medium opacity-60">
        {new Date(data).toLocaleDateString('pt-BR')}
      </span>
    </div>
  );
};