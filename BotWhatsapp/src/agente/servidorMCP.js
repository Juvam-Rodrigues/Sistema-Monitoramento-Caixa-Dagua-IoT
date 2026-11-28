
const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const {consultarEntidade, consultarHistorico } = require('../homeAssistant/homeAssistant');
const { z } = require('zod'); //Para validar o que vai entrar como parametro para uma tool no hermes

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


servidor.registerTool(
    'consultar_historico',
    {
        description: 'Consulta o histórico do volume ou da porcentagem da caixa dágua em determinado período. Retorna média, mínimo, máximo e tendência.',
        inputSchema: {
            sensor: z.enum(['volume', 'porcentagem']).describe('Informação que deseja consultar: volume ou porcentagem'),

            horas: z.number()
                .int()
                .min(1)
                .max(168)
                .describe('Quantidade de horas do histórico, entre 1 e 168')
        }
    },
    async ({ sensor, horas }) => {

        let entidade;

        if (sensor === 'volume') {
            entidade = 'sensor.caixa_d_agua_esp32_volume_da_caixa_d_agua';
        } else {
            entidade = 'sensor.caixa_d_agua_esp32_porcentagem_da_caixa_d_agua';
        }

        const historico = await consultarHistorico(entidade, horas);

        if (!historico) {
            return {
                content: [
                    {
                        type: 'text',
                        text: 'Não foi possível consultar o histórico. Não existem registros válidos ou ocorreu um erro.'
                    }
                ],
                isError: true
            };
        }

        let unidade;
        if (sensor == 'volume'){
            unidade = "L";
        }else{
            unidade = "%";
        }

        return {
            content: [
                {
                    type: 'text',
                    text:
                        `📊 Histórico da caixa d'água nas últimas ${horas} horas:\n\n` +
                        `📈 Média: ${historico.media} ${unidade}\n` +
                        `🔺 Máximo: ${historico.maximo} ${unidade}\n` +
                        `🔻 Mínimo: ${historico.minimo} ${unidade}\n` +
                        `🧭 Tendência: ${historico.tendencia}\n` +
                        `📝 Registros analisados: ${historico.quantidadeRegistros}`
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
