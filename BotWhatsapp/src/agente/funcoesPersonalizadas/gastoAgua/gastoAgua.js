const fs = require('fs/promises');
const path = require('path');

// Arquivo JSON dos gastos de água
const caminhoGastos = path.join(__dirname, 'gastos_agua.json');

//Função auxiliar para ler e gravar gastos de água
// Ler arquivo JSON
async function lerGastos() {

    try {
        const dados = await fs.readFile(caminhoGastos, 'utf8');
         
        if (!dados.trim()) {
            const dadosIniciais = {
                gastos: [],
                proximoId: 1
            };

            await salvarGastos(dadosIniciais);

            return dadosIniciais;
        }

        return JSON.parse(dados);

    } catch (erro) {

        if (erro.code === 'ENOENT') {

            const dadosIniciais = {
                gastos: [],
                proximoId: 1
            };

            await salvarGastos(dadosIniciais);

            return dadosIniciais;
        }

        throw erro;
    }
}


// Salvar arquivo JSON
async function salvarGastos(dados) {

    await fs.writeFile(
        caminhoGastos,
        JSON.stringify(dados, null, 4),
        'utf8'
    );
}

// Exportar a função
module.exports = { lerGastos, salvarGastos };