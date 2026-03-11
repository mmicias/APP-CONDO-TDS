import { useEffect, useState } from 'react';
import { TelefoneUtil, TelefonesUteisService } from '../services/telefonesUteis';
import { buildPortalConfig, getPortalConfigFallback, PortalConfig } from '../utils/portalConfig';

export function usePortalConfig(userId?: string, tenantId?: string) {
  const [portalConfig, setPortalConfig] = useState<PortalConfig>(() => getPortalConfigFallback());

  useEffect(() => {
    if (!userId) {
      setPortalConfig(getPortalConfigFallback());
      return;
    }

    const loadPortalConfig = async () => {
      try {
        const response = await TelefonesUteisService.listar();
        const items = Array.isArray(response.data) ? (response.data as TelefoneUtil[]) : [];
        setPortalConfig(buildPortalConfig(items));
      } catch (error) {
        console.error('Erro ao carregar configuração pública do condomínio:', error);
        setPortalConfig(getPortalConfigFallback());
      }
    };

    void loadPortalConfig();
  }, [tenantId, userId]);

  return portalConfig;
}
