<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Gilla WebXR - endlock.net</title>
    <style>
        body { margin: 0; overflow: hidden; background-color: #000; }
        #status {
            position: absolute;
            top: 10px;
            left: 10px;
            color: white;
            font-family: Arial, sans-serif;
            z-index: 100;
            background: rgba(0,0,0,0.5);
            padding: 10px;
            border-radius: 5px;
        }
    </style>
</head>
<body>
    <div id="status">Conectando...</div>
    
    <!-- Importando o módulo principal -->
    <script type="module">
        import GILLA_CONFIG from './config.js';

        const statusDiv = document.getElementById('status');
        let socket;
        let reconnectAttempts = 0;

        function connectToGilla() {
            statusDiv.textContent = `Conectando a ${GILLA_CONFIG.WS_URL}...`;
            
            try {
                socket = new WebSocket(GILLA_CONFIG.WS_URL);
                
                socket.onopen = () => {
                    statusDiv.textContent = "Conectado ao Gilla VR!";
                    reconnectAttempts = 0;
                    console.log("Conexão estabelecida com sucesso.");
                };

                socket.onmessage = (event) => {
                    const data = JSON.parse(event.data);
                    console.log("Mensagem recebida:", data);
                    // Lógica para processar mensagens do servidor
                };

                socket.onerror = (error) => {
                    statusDiv.textContent = "Erro de conexão. Tentando reconectar...";
                    console.error("Erro WebSocket:", error);
                };

                socket.onclose = (event) => {
                    if (event.code === 1008) {
                        statusDiv.textContent = "Erro 1008: Origem não autorizada. Verifique o config.js";
                    } else {
                        statusDiv.textContent = `Desconectado. Código: ${event.code}`;
                    }
                    
                    // Tenta reconectar se não excedeu o limite
                    if (reconnectAttempts < GILLA_CONFIG.MAX_RECONNECT_ATTEMPTS) {
                        setTimeout(connectToGilla, GILLA_CONFIG.RECONNECT_INTERVAL);
                        reconnectAttempts++;
                    } else {
                        statusDiv.textContent = "Falha ao conectar após várias tentativas.";
                    }
                };

            } catch (e) {
                statusDiv.textContent = "Erro ao iniciar conexão: " + e.message;
            }
        }

        // Inicia a conexão
        connectToGilla();
    </script>
</body>
</html>
