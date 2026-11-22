
const path = require('path');

const caminhoEnv = path.resolve(__dirname, '..', '.env');

const resultadoEnv = require('dotenv').config({
    path: caminhoEnv
});

console.error('Arquivo .env:', caminhoEnv);
console.error('Arquivo .env encontrado:', !resultadoEnv.error);
console.error('HA_URL carregada:', !!process.env.HA_URL);
console.error('HA_TOKEN_ACESSO carregado:', !!process.env.HA_TOKEN_ACESSO);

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
// Exportar a função
module.exports = { consultarEntidade };
