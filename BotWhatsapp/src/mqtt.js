// EventEmitter
const EventEmitter = require('events');
const eventos = new EventEmitter();

const mqtt = require('mqtt');

// Dados de conexão
const host = process.env.MQTT_HOST;
const port = Number(process.env.MQTT_PORT);
const username = process.env.MQTT_USER;
const password = process.env.MQTT_PASSWORD;

// Tópicos
const topicoSaida = "bot/saida";
const topicoEntrada = "bot/entrada";

// Cliente MQTT
let cliente;

// Conectar ao broker
function conectarBroker() {
    return new Promise((resolve, reject) => {

        cliente = mqtt.connect(`mqtt://${host}:${port}`, {
            username: username,
            password: password
        });

        cliente.on('connect', () => {
            console.log('Conectado ao broker MQTT!');
            resolve();
        });

        cliente.on('error', (erro) => {
            console.log('Erro MQTT:', erro.message);
            reject(erro);
        });
    });
}

function publicarMsgTopico(topico, mensagem){
    cliente.publish(topico, mensagem, (erro) =>{
        if (erro) {
            console.log('Erro ao publicar:', erro);
            return;
        }
        console.log(`Mensagem publicada em ${topico}: ${mensagem}`);
    });
}

// Inscrever em um tópico
function inscreverTopico(topico) {
    return new Promise((resolve, reject) => {

        cliente.subscribe(topico, (erro) => {

            if (erro) {
                console.log('Erro ao se inscrever:', erro.message);
                reject(erro);
                return;
            }

            console.log('Inscrito no tópico:', topico);
            resolve();
        });
    });
}

// Receber mensagens
function receberMensagens() {

    cliente.on('message', (topico, mensagem) => {

        console.log('Tópico:', topico);
        console.log('Mensagem recebida:', mensagem.toString());

        eventos.emit('mensagemRecebida', {
            topico: topico,
            mensagem: mensagem.toString()
        });

    });
}

// Exportar
module.exports = {
    cliente,
    topicoEntrada,
    topicoSaida,
    eventos,
    conectarBroker,
    inscreverTopico,
    receberMensagens,
    publicarMsgTopico
};
