
const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { consultarEntidade, consultarHistorico } = require('../homeAssistant/homeAssistant.js');
const { lerGastos, salvarGastos } = require('./funcoesPersonalizadas/gastoAgua/gastoAgua.js');

//Para validar o que vai entrar como parametro para uma tool no hermes
const { z } = require('zod');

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
        if (sensor == 'volume') {
            unidade = "L";
        } else {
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


servidor.registerTool(
    'cadastrar_gasto_agua',
    {
        description: 'Cadastra um equipamento ou atividade que consome água. Se já estiver cadastrado, atualiza seu consumo estimado.',
        inputSchema: {
            nome: z.string()
                .min(2)
                .max(100)
                .describe('Nome do equipamento ou atividade, por exemplo: máquina de lavar'),

            consumoLitros: z.number()
                .positive()
                .max(10000)
                .describe('Consumo estimado em litros por utilização')
        }
    },
    async ({ nome, consumoLitros }) => {

        try {

            const dados = await lerGastos();

            const nomeNormalizado = nome.trim().toLowerCase();

            const existente = dados.gastos.find(
                gasto => gasto.nome.trim().toLowerCase() === nomeNormalizado
            );

            let mensagem;

            if (existente) {

                // Atualizar gasto existente
                const consumoAnterior = existente.consumoLitros;

                existente.consumoLitros = consumoLitros;

                mensagem =
                    `🔄 Consumo atualizado com sucesso!\n\n` +
                    `💧 Equipamento: ${existente.nome}\n` +
                    `📊 Consumo anterior: ${consumoAnterior} L\n` +
                    `🚰 Novo consumo: ${consumoLitros} L`;

            } else {

                // Cadastrar novo gasto
                const novoGasto = {
                    id: dados.proximoId,
                    nome: nome.trim(),
                    consumoLitros
                };

                dados.gastos.push(novoGasto);
                dados.proximoId++;

                mensagem =
                    `✅ Gasto cadastrado com sucesso!\n\n` +
                    `💧 Equipamento: ${novoGasto.nome}\n` +
                    `🚰 Consumo estimado: ${novoGasto.consumoLitros} litros por utilização.`;
            }

            await salvarGastos(dados);

            return {
                content: [
                    {
                        type: 'text',
                        text: mensagem
                    }
                ]
            };

        } catch (erro) {

            return {
                content: [
                    {
                        type: 'text',
                        text: `❌ Erro ao cadastrar gasto: ${erro.message}`
                    }
                ],
                isError: true
            };
        }
    }
);

servidor.registerTool(
    'listar_gastos_agua',
    {
        description: 'Lista todos os equipamentos e atividades cadastrados com seus respectivos consumos estimados de água.',
        inputSchema: {}
    },
    async () => {

        try {

            const dados = await lerGastos();

            if (dados.gastos.length === 0) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: '📋 Nenhum gasto de água cadastrado.'
                        }
                    ]
                };
            }

            const lista = dados.gastos.map(gasto =>
                `💧 ${gasto.nome}: ${gasto.consumoLitros} litros por utilização`
            ).join('\n');

            return {
                content: [
                    {
                        type: 'text',
                        text: `📋 Gastos de água cadastrados:\n\n${lista}`
                    }
                ]
            };

        } catch (erro) {

            return {
                content: [
                    {
                        type: 'text',
                        text: `❌ Erro ao listar gastos: ${erro.message}`
                    }
                ],
                isError: true
            };
        }
    }
);

servidor.registerTool(
    'verificar_disponibilidade_agua',
    {
        description: 'Verifica se existe água suficiente na caixa para realizar uma atividade ou utilizar um equipamento cadastrado, preservando uma reserva mínima de água.',
        inputSchema: {
            nome: z.string()
                .min(2)
                .describe('Nome do equipamento ou atividade que deseja realizar'),

            reservaMinima: z.number()
                .nonnegative()
                .optional()
                .describe('Quantidade mínima de água que deve permanecer na caixa, em litros. Se não informada, utiliza 100 litros.')
        }
    },
    async ({ nome, reservaMinima = 100 }) => {

        try {

            // Consultar equipamento cadastrado
            const dados = await lerGastos();

            const gasto = dados.gastos.find(
                item => item.nome.toLowerCase() === nome.trim().toLowerCase()
            );

            if (!gasto) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: `⚠️ O equipamento "${nome}" não está cadastrado. Consulte os gastos cadastrados antes de verificar a disponibilidade.`
                        }
                    ],
                    isError: true
                };
            }

            // Consultar volume atual da caixa
            const volume = await consultarEntidade(
                'sensor.caixa_d_agua_esp32_volume_da_caixa_d_agua'
            );

            const volumeAtual = Number(
                String(volume).replace(',', '.')
            );

            if (!Number.isFinite(volumeAtual) || volumeAtual < 0) {
                throw new Error('Não foi possível obter um volume válido da caixa d\'água.');
            }

            // Calcular disponibilidade
            const consumo = gasto.consumoLitros;

            const volumeRestante = volumeAtual - consumo;

            const podeRealizar = volumeRestante >= reservaMinima;

            let mensagem;

            if (podeRealizar) {

                mensagem =
                    `✅ Sim! Você pode realizar essa atividade.\n\n` +
                    `💧 Equipamento: ${gasto.nome}\n` +
                    `📊 Volume atual: ${volumeAtual} L\n` +
                    `🚰 Consumo estimado: ${consumo} L\n` +
                    `💧 Volume após utilização: ${volumeRestante} L\n` +
                    `🛡️ Reserva mínima: ${reservaMinima} L`;

            } else {

                mensagem =
                    `⚠️ Não é recomendado realizar essa atividade agora.\n\n` +
                    `💧 Equipamento: ${gasto.nome}\n` +
                    `📊 Volume atual: ${volumeAtual} L\n` +
                    `🚰 Consumo estimado: ${consumo} L\n` +
                    `💧 Volume após utilização: ${volumeRestante} L\n` +
                    `🛡️ Reserva mínima: ${reservaMinima} L\n\n` +
                    `❌ A atividade comprometeria a reserva mínima de água.`;
            }

            return {
                content: [
                    {
                        type: 'text',
                        text: mensagem
                    }
                ]
            };

        } catch (erro) {

            return {
                content: [
                    {
                        type: 'text',
                        text: `❌ Erro ao verificar disponibilidade: ${erro.message}`
                    }
                ],
                isError: true
            };
        }
    }
);


servidor.registerTool(
    'deletar_gasto_agua',
    {
        description: `
            Gerencia a exclusão de equipamentos e atividades cadastrados no sistema de gastos de água.

            Utilize esta ferramenta sempre que o usuário solicitar a remoção, exclusão ou apagamento de um equipamento ou atividade cadastrada.

            A exclusão deve obrigatoriamente acontecer em duas etapas:

            1. SOLICITAÇÃO DE EXCLUSÃO:
            - Ao receber um pedido de exclusão, chame a ferramenta com confirmar=false.
            - Informe o nome do equipamento que o usuário deseja excluir.
            - A ferramenta verificará se o equipamento está cadastrado.
            - Se encontrar, apresentará o nome e o consumo registrado, solicitando confirmação explícita do usuário.
            - Nesta etapa, nenhum dado será removido do arquivo JSON.

            2. CONFIRMAÇÃO DA EXCLUSÃO:
            - Aguarde uma nova mensagem do usuário confirmando explicitamente a exclusão.
            - Se o usuário responder SIM, confirmar, pode excluir ou outra expressão inequívoca de autorização, chame novamente a ferramenta com confirmar=true.
            - Utilize o nome do mesmo equipamento apresentado na solicitação inicial.
            - Somente após essa confirmação a ferramenta removerá o registro do arquivo JSON.
            - Informe ao usuário que a exclusão foi realizada com sucesso.

            REGRAS IMPORTANTES:
            - NUNCA utilize confirmar=true na primeira chamada.
            - NUNCA interprete o pedido inicial de exclusão como confirmação.
            - NUNCA exclua um equipamento sem autorização explícita do usuário em uma mensagem posterior.
            - Se o usuário responder NÃO, cancelar, desistir ou equivalente, não realize a exclusão.
            - Se o usuário mudar de ideia ou solicitar a exclusão de outro equipamento, solicite uma nova confirmação.
            - Se o equipamento não estiver cadastrado, informe que não foi encontrado.
            - Se houver ambiguidade sobre qual equipamento deve ser removido, peça esclarecimentos antes de continuar.
            - Nunca informe que um cadastro foi excluído antes de receber o resultado de sucesso da ferramenta.

            O objetivo é permitir que o usuário gerencie seus gastos de água pelo WhatsApp com segurança, evitando exclusões acidentais.
                `,
        inputSchema: {
            nome: z.string()
                .min(2)
                .describe('Nome do equipamento que deseja excluir'),

            confirmar: z.boolean()
                .describe('false para solicitar confirmação; true somente após confirmação explícita do usuário')
        }
    },

    async ({ nome, confirmar }) => {

        try {

            const dados = await lerGastos();

            const nomeNormalizado = nome.trim().toLowerCase();

            const indice = dados.gastos.findIndex(
                gasto => gasto.nome.trim().toLowerCase() === nomeNormalizado
            );

            if (indice === -1) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: `⚠️ O equipamento "${nome}" não está cadastrado.`
                        }
                    ],
                    isError: true
                };
            }

            const gasto = dados.gastos[indice];

            // Primeira chamada: solicitar confirmação
            if (!confirmar) {

                return {
                    content: [
                        {
                            type: 'text',
                            text:
                                `⚠️ CONFIRMAÇÃO NECESSÁRIA!\n\n` +
                                `💧 Equipamento: ${gasto.nome}\n` +
                                `🚰 Consumo: ${gasto.consumoLitros} L por utilização\n\n` +
                                `Deseja realmente excluir este cadastro?\n\n` +
                                `Responda SIM para confirmar ou NÃO para cancelar.\n` +
                                `Nenhum dado foi excluído ainda.`
                        }
                    ]
                };
            }

            // Segunda chamada: excluir após confirmação
            const gastoRemovido = dados.gastos.splice(indice, 1)[0];

            await salvarGastos(dados);

            return {
                content: [
                    {
                        type: 'text',
                        text:
                            `🗑️ Cadastro excluído com sucesso!\n\n` +
                            `💧 Equipamento: ${gastoRemovido.nome}\n` +
                            `🚰 Consumo removido: ${gastoRemovido.consumoLitros} L`
                    }
                ]
            };

        } catch (erro) {

            return {
                content: [
                    {
                        type: 'text',
                        text: `❌ Erro ao excluir gasto: ${erro.message}`
                    }
                ],
                isError: true
            };
        }
    }
);


// Iniciar comunicação
async function iniciarServidor() {

    const transporte = new StdioServerTransport();

    await servidor.connect(transporte);

    console.error('### SERVIDOR MCP INICIADO ###');
}

iniciarServidor();
