# 💧 Sistema de Monitoramento de Caixa d'Água IoT

Projeto desenvolvido para monitorar o nível de água de uma caixa d'água utilizando ESP32, MQTT, Home Assistant e um agente de inteligência artificial chamado Hermes.

A ideia é acompanhar o volume de água em tempo real, consultar informações pelo WhatsApp e receber alertas automaticamente quando o nível estiver baixo.

## 🚀 Funcionalidades

- 📡 Monitoramento do nível de água utilizando ESP32 e sensor ultrassônico.
- 📊 Cálculo do volume de água em litros e da porcentagem de ocupação da caixa.
- 🔄 Comunicação entre os dispositivos utilizando MQTT.
- 🏠 Integração com Home Assistant para acompanhar os dados e configurar automações.
- 🚨 Envio de alertas automáticos pelo WhatsApp.
- 🤖 Integração com o agente Hermes para interpretar mensagens e responder às solicitações do usuário.
- 🎙️ Recebimento de mensagens de áudio pelo WhatsApp, com transcrição utilizando Whisper.
- 🔌 Integração com ferramentas MCP para consultar o volume, a porcentagem e o histórico de medições.
- 📈 Consulta ao histórico dos dados da caixa d'água.
- 💧 Cadastro de equipamentos e atividades domésticas com seus respectivos consumos estimados de água.
- 📋 Listagem dos gastos de água cadastrados.
- 🛡️ Verificação da disponibilidade de água para realizar atividades, considerando uma reserva mínima.
- 🗑️ Exclusão de equipamentos e atividades cadastrados mediante confirmação do usuário.
- 📁 Armazenamento dos gastos de água em arquivo JSON.

## 🛠️ Tecnologias utilizadas

| Tecnologia | Utilização |
|---|---|
| ESP32 | Leitura dos dados do sensor |
| C++ / Arduino | Programação do ESP32 |
| MQTT | Comunicação entre os componentes |
| Mosquitto | Broker MQTT |
| Home Assistant | Monitoramento e automações |
| Node.js | Desenvolvimento do bot e integração |
| WhatsApp Web.js | Comunicação pelo WhatsApp |
| Python | Modelo de IA Whisper para tradução de aúdio para texto |


## 🔐 Configuração das credenciais

Antes de executar o projeto, configure os arquivos de credenciais.

### Bot WhatsApp

1. Entre na pasta `BotWhatsapp`.
2. Copie `.env.example` para `.env`.
3. Preencha as informações de MQTT, Home Assistant, Hermes e WhatsApp.

### ESP32

1. Entre em `codigoEspCaixaDAgua/include/`.
2. Copie `secrets.example.h` para `secrets.h`.
3. Configure as credenciais Wi-Fi e MQTT.

Os arquivos `.env` e `secrets.h` contêm informações
sensíveis e não devem ser enviados ao repositório.

