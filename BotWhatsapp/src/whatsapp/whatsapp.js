const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const mqtt = require('../mqtt/mqtt');
const agente = require('../agente/agente');

// Configuração do WhatsApp
const whatsapp = new Client({
    authStrategy: new LocalAuth(),

    puppeteer: {
        headless: true,
        args: ['--no-sandbox']
    }
});

const destinarioDaMinhaConta =  process.env.WHATSAPP_USER_ID;

// Gerar QR Code
whatsapp.on('qr', (qr) => {
    console.log('Escaneie o QR Code pelo WhatsApp:');
    qrcode.generate(qr, { small: true });
});

// Mostra se o whatsapp foi autenticado
whatsapp.on('authenticated', () => {
    console.log('WhatsApp autenticado!');
});

// Quando conectar
whatsapp.on('ready', () => {
    console.log('WhatsApp conectado com sucesso!');
});

//Eventos para saber se tem erro
whatsapp.on('error', (erro) => {
    console.log('Erro interno do WhatsApp:', erro);
});

// Monitorar mensagens enviadas pela própria conta
whatsapp.on('message_create', async (mensagem) => {

    if (!mensagem.fromMe || mensagem.to !== destinarioDaMinhaConta) {
        return;
    }

    // Ignorar respostas do bot
    if (mensagem.body.trim().toUpperCase().startsWith('[BOT]')) {
        return;
    }

    try {

        // Segunda verificação por segurança
        if (mensagem.fromMe && mensagem.to === destinarioDaMinhaConta) {

            let comando;

            // Verificar se é áudio
            if (mensagem.hasMedia && (mensagem.type === 'ptt' || mensagem.type === 'audio')) {
                console.log('Áudio recebido! Transcrevendo...');
                comando = await agente.transcreverAudio(mensagem);
                console.log('Áudio transcrito:', comando);
            } else {
                comando = mensagem.body;
            }

            comando = comando.toUpperCase().trim();

            if (!comando){return;} 

            await whatsapp.sendMessage(
                destinarioDaMinhaConta,
                '[bot] ✅Comando já encaminhado. Em no máximo ' + agente.tempoMaximoRespostaAgente + 's, o agente responderá.'
            );
            mqtt.publicarMsgTopico(mqtt.topicoEntrada, comando);
        }

    } catch (erro) {
        let erroResposta;
        console.log('Erro ao processar mensagem:', erro.message);
        erroResposta = '[bot] Ocorreu um erro ao processar sua mensagem. Tente novamente.';
        await whatsapp.sendMessage(destinarioDaMinhaConta, erroResposta);
    }
});

// Aguardar uma resposta do MQTT
mqtt.eventos.on('mensagemRecebida', async (dados) => {

    if (dados.topico === mqtt.topicoSaida) {

        console.log('Resposta recebida do MQTT:', dados.mensagem);

        try {
            await whatsapp.sendMessage(
                destinarioDaMinhaConta,
                '[bot] ' + dados.mensagem
            );

            console.log('Resposta enviada para o WhatsApp!');

        } catch (erro) {
            console.error('Erro ao enviar mensagem:', erro);
        }
    }
});

// Exportar
module.exports = whatsapp;
