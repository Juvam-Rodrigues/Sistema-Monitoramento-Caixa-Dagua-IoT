
const { execFile } = require('child_process');
const path = require('path');

const mqtt = require('../mqtt/mqtt');

const caminhoHermes = process.env.HERMES_CAMINHO;

const tempoMaximoRespostaAgente = 120000;

if (!caminhoHermes) {
    throw new Error('HERMES_CAMINHO não foi definido no .env');
}

// Consultar Hermes
function consultarHermes(mensagem) {

    return new Promise((resolve, reject) => {

        execFile(
            caminhoHermes,
            [
                'chat',
                '-q', mensagem,
                '--oneshot',
                '--quiet',
                '--source', 'tool'
            ],
            {
                windowsHide: true,
                timeout: tempoMaximoRespostaAgente,
                encoding: 'utf8'
            },
            (erro, stdout, stderr) => {

                if (erro) {

                    console.error('Código de saída:', erro.code);
                    console.error('stdout:', stdout);
                    console.error('stderr:', stderr);
                    console.error('Erro completo:', erro);

                    reject(new Error(
                        stderr || stdout || erro.message
                    ));

                    return;
                }

                resolve(stdout.trim());
            }
        );

    });
}

// Iniciar agente
async function iniciarAgente() {

    await mqtt.conectarBroker();

    await mqtt.inscreverTopico(mqtt.topicoSaida);
    await mqtt.inscreverTopico(mqtt.topicoEntrada);

    mqtt.receberMensagens();

    // Aguardar mensagens recebidas pelo MQTT
    mqtt.eventos.on('mensagemRecebida', async (dados) => {

        if (dados.topico === mqtt.topicoEntrada) {

            try {

                console.log('Mensagem recebida pelo Hermes:', dados.mensagem);

                const resposta = await consultarHermes(dados.mensagem);

                console.log('Resposta do Hermes:', resposta);

                mqtt.publicarMsgTopico(mqtt.topicoSaida, resposta);

            } catch (erro) {

                console.log('Erro ao consultar Hermes:', erro.message);

                mqtt.publicarMsgTopico(
                    mqtt.topicoSaida,
                    'Desculpe, ocorreu um erro ao processar sua mensagem.'
                );
            }
        }
    });
}

//Função de transcrever audio
async function transcreverAudio(mensagem) {

    const fs = require('fs');

    const midia = await mensagem.downloadMedia();

    if (!midia) {
        throw new Error('Não foi possível baixar o áudio.');
    }

    const buffer = Buffer.from(midia.data, 'base64');

    const pastaAudios = path.resolve(__dirname, '../../audios');

    fs.mkdirSync(pastaAudios, { recursive: true });

    const caminhoAudio = path.join(pastaAudios, 'audio.ogg');

    fs.writeFileSync(caminhoAudio, buffer);

    return new Promise((resolve, reject) => {

        const caminhoPython = path.join(
            __dirname,
            'transcritor',
            'transcrever.py'
        );

        execFile('py', [caminhoPython, caminhoAudio], (erro, stdout, stderr) => {

            if (erro) {
                reject(new Error(stderr || erro.message));
                return;
            }

            resolve(stdout.trim());
        });

    });
}

// Exportar
module.exports = {
    iniciarAgente, transcreverAudio, tempoMaximoRespostaAgente
};
