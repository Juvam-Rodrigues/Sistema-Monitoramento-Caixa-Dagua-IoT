const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const mqtt = require('./mqtt');
const agente = require('./agente');

// Configuração do WhatsApp
const whatsapp = new Client({
    authStrategy: new LocalAuth()
});

const destinarioDaMinhaConta = "143864274890901@lid";

// Gerar QR Code
whatsapp.on('qr', (qr) => {
    qrcode.generate(qr, { small: true });
});

// Quando conectar
whatsapp.on('ready', () => {
    console.log('WhatsApp conectado com sucesso!');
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

            console.log('Comando recebido:', comando);

            mqtt.publicarMsgTopico(mqtt.topicoSaida, comando);
        }

    } catch (erro) {
        let erroResposta;
        console.log('Erro ao processar mensagem:', erro.message);
        erroResposta = '[bot] Ocorreu um erro ao processar sua mensagem. Tente novamente.';
        await whatsapp.sendMessage(destinarioDaMinhaConta, erroResposta);
    }
});

// Aguardar uma resposta do MQTT
mqtt.eventos.on('mensagemRecebida', (dados) => {

    if (dados.topico === mqtt.topicoEntrada) {

        console.log('Resposta recebida do MQTT:', dados.mensagem);

        // Enviar resposta pelo WhatsApp
        whatsapp.sendMessage(destinarioDaMinhaConta, "[bot] " + dados.mensagem);

        console.log('Resposta enviada para o WhatsApp!');
    }
});

// Exportar
module.exports = whatsapp;
