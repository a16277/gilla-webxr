// config.js
// Configuração para conectar à infraestrutura oficial do Gilla VR

const GILLA_CONFIG = {
    // Endpoint WebSocket oficial do Gilla VR
    // Nota: Use wss:// se seu site for HTTPS, ws:// se for HTTP
    WS_URL: 'wss://endlock.net/ws', 
    
    // Origem do servidor (para CORS)
    ORIGIN: 'https://endlock.net',
    
    // Versão do protocolo (ajuste conforme necessário)
    PROTOCOL_VERSION: '1.0',
    
    // Tempo de reconexão em milissegundos
    RECONNECT_INTERVAL: 5000,
    
    // Máximo de tentativas de reconexão
    MAX_RECONNECT_ATTEMPTS: 10
};

export default GILLA_CONFIG;
