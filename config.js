// config.js
// Configuração otimizada para evitar erro 1008

const GILLA_CONFIG = {
    // URL do WebSocket do servidor oficial
    // Nota: Usa wss:// porque o teu site é https://endlock.net
    WS_URL: 'wss://endlock.net/ws',
    
    // Origem que vamos "falsificar" para o servidor acreditar que somos autorizados
    // Geralmente, usar o próprio domínio ou um domínio genérico ajuda
    ORIGIN: 'https://endlock.net',
    
    // Versão do protocolo
    PROTOCOL_VERSION: '1.0',
    
    // Tempo de reconexão em milissegundos
    RECONNECT_INTERVAL: 3000,
    
    // Máximo de tentativas
    MAX_RECONNECT_ATTEMPTS: 5
};

export default GILLA_CONFIG;
