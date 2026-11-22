
const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const {consultarEntidade } = require('./homeAssistant');

// Criar servidor MCP
const servidor = new McpServer({
    name: 'servidor-caixa-dagua',
    version: '1.0.0'
});

// Registrar ferramenta
servidor.registerTool(
    'consultar_volume_caixa',
    {
        description: 'Consulta o volume atual de água na caixa dágua, em litros.',
        inputSchema: {}
    },
    async () => {

        const volume = await consultarEntidade(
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

servidor.registerTool(
    'consultar_porcentagem_caixa',
    {
        description: 'Consulta a porcentagem atual de água na caixa dágua.',
        inputSchema: {}
    },
    async () => {

        const porcentagem = await consultarEntidade(
            'sensor.caixa_d_agua_esp32_porcentagem_da_caixa_d_agua'
        );

        return {
            content: [
                {
                    type: 'text',
                    text: `📊 A caixa d'água está com *${porcentagem}%* de sua capacidade. 💧`
                }
            ]
        };
    }
);

// Iniciar comunicação
async function iniciarServidor() {

    const transporte = new StdioServerTransport();

    await servidor.connect(transporte);

    console.error('### SERVIDOR MCP INICIADO ###');
}

iniciarServidor();
