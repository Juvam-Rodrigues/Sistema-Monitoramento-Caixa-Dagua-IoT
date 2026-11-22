
const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { consultarVolume } = require('./homeAssistant');

// 1. Criar servidor MCP
const servidor = new McpServer({
    name: 'servidor-caixa-dagua',
    version: '1.0.0'
});

// 2. Registrar ferramenta
servidor.registerTool(
    'consultar_volume_caixa',
    {
        description: 'Consulta o volume atual de água na caixa dágua, em litros.',
        inputSchema: {}
    },
    async () => {

        const volume = await consultarVolume(
            'sensor.caixa_d_agua_esp32_volume_da_caixa_d_agua'
        );

        return {
            content: [
                {
                    type: 'text',
                    text: `💧 O volume atual da caixa d'água é de *${volume} litros* 🚰`
                }
            ]
        };
    }
);

// 3. Iniciar comunicação
async function iniciarServidor() {

    const transporte = new StdioServerTransport();

    await servidor.connect(transporte);

    console.error('### SERVIDOR MCP INICIADO ###');
}

iniciarServidor();
