
const path = require('path');

require('dotenv').config({
    path: path.resolve(__dirname, '../../.env')
});

const url = process.env.HA_URL;
const token = process.env.HA_TOKEN_ACESSO;

// Consultar entidade no Home Assistant
async function consultarEntidade(entityId) {

    try {
        console.error('URL carregada:', !!url);
        console.error('TOKEN carregado:', !!token);
        console.error('Consultando entidade:', entityId);
        const resposta = await fetch(`${url}/api/states/${entityId}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!resposta.ok) {
            throw new Error(`Erro ao consultar entidade: ${resposta.status}`);
        }
        const dados = await resposta.json();

        return dados.state;

    } catch (erro) {
        console.error('Erro ao consultar Home Assistant:', erro);
        return null;
    }
}


// Consultar histórico de uma entidade no Home Assistant
async function consultarHistorico(entityId, horas) {

    try {
        const dataInicio = new Date(
            Date.now() - horas * 60 * 60 * 1000
        ).toISOString();

        const resposta = await fetch(
            `${url}/api/history/period/${encodeURIComponent(dataInicio)}?filter_entity_id=${encodeURIComponent(entityId)}&minimal_response`,
            {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        if (!resposta.ok) {
            throw new Error(`Erro ao consultar histórico: ${resposta.status}`);
        }

        const dados = await resposta.json();

        // O histórico retorna uma lista de listas
        const registros = dados[0] || [];
        let valores = [];

        for (const registro of registros) {

            const valor = Number(registro.state);

            if (Number.isFinite(valor)) {
                valores.push(valor);
            }
        }

        if (valores.length === 0) {
            return null;
        }

        // Calcular média
        let soma = 0;

        for (const valor of valores) {
            soma += valor;
        }

        const media = soma / valores.length;

        // Encontrar mínimo e máximo
        let minimo = valores[0];
        let maximo = valores[0];

        for (const valor of valores) {

            if (valor < minimo) {
                minimo = valor;
            }

            if (valor > maximo) {
                maximo = valor;
            }
        }

        // Descobrir tendência
        const primeiro = valores[0];
        const ultimo = valores[valores.length - 1];

        if (ultimo > primeiro) {
            tendencia = '📈 subindo';
        } else if (ultimo < primeiro) {
            tendencia = '📉 descendo';
        } else {
            tendencia = '⚖️ estável';
        }

        return {
            media: Number(media.toFixed(2)),
            minimo,
            maximo,
            tendencia,
            quantidadeRegistros: valores.length
        };

    } catch (erro) {
        console.error('Erro ao consultar histórico:', erro);
        return null;
    }
}

// Exportar a função
module.exports = { consultarEntidade, consultarHistorico };
