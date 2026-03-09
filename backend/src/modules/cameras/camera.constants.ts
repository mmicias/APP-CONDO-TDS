export const CAMERA_GRUPOS = ['PRINCIPAL', 'SECUNDARIA'] as const;
export const CAMERA_STATUS = ['ATIVA', 'INATIVA', 'MANUTENCAO'] as const;
export const CAMERA_INTEGRACOES = ['INTELBRAS', 'RTSP_CUSTOM'] as const;
export const CAMERA_STREAM_PROTOCOLS = ['HLS', 'WEBRTC', 'RTSP'] as const;

export type CameraGrupo = (typeof CAMERA_GRUPOS)[number];
export type CameraStatusInput = (typeof CAMERA_STATUS)[number];
export type CameraIntegracaoInput = (typeof CAMERA_INTEGRACOES)[number];
export type CameraStreamProtocolInput = (typeof CAMERA_STREAM_PROTOCOLS)[number];
