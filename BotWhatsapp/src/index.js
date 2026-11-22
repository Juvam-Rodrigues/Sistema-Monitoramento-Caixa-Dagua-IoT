const path = require('path');

require('dotenv').config({
    path: path.resolve(__dirname, '..', '.env')
});


const whatsapp = require('./whatsapp');
const agente = require('./agente');

// Inicializar WhatsApp
whatsapp.initialize();

// Inicializar agente
agente.iniciarAgente().catch(erro => {
    console.log('Erro ao iniciar agente:', erro.message);
});

console.log('Sistema iniciado!');