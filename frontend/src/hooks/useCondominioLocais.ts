import { useEffect, useState } from 'react';
import { LazerService } from '../services/lazer';

export const useCondominioLocais = () => {
  const [locationOptions, setLocationOptions] = useState<string[]>([]);
  const [loadingLocations, setLoadingLocations] = useState(true);

  useEffect(() => {
    let active = true;

    const loadLocations = async () => {
      try {
        setLoadingLocations(true);
        const response = await LazerService.listarLocaisCondominio();
        if (!active) return;
        setLocationOptions(response.data.map((item) => item.value));
      } catch (error) {
        console.error('Erro ao carregar locais do condomínio:', error);
      } finally {
        if (active) {
          setLoadingLocations(false);
        }
      }
    };

    void loadLocations();

    return () => {
      active = false;
    };
  }, []);

  return {
    loadingLocations,
    locationOptions,
  };
};
