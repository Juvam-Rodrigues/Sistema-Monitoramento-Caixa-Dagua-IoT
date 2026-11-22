#include "mqtt.h"

Mqtt::Mqtt() : clienteMqtt(wifiClient){ //Construtor que já inicializa o client mqtt com o wifi client
}

void Mqtt::iniciar() {
    Serial.println("Inicializando MQTT...");
    clienteMqtt.setServer(MQTT_SERVER, MQTT_PORT);
    conectarWifi();
}

//Conectar ao WIFI
void Mqtt::conectarWifi() {

     if (WiFi.status() == WL_CONNECTED) {
        return;
    }
    if (!wifiIniciado) {
        WiFi.begin(SSID, PASSWORD);
        wifiIniciado = true;
        ultimaTentativaWifi = millis();
        Serial.println("Conectando ao Wi-Fi...");
    }

    if (millis() - ultimaTentativaWifi >= 500) {
        ultimaTentativaWifi = millis();
        Serial.print(".");
    }
}

// Conectar ao broker MQTT
void Mqtt::conectarBrokerMQTT() {
    if (millis() - ultimaTentativaMQTT >= 5000) {
        ultimaTentativaMQTT = millis();
        Serial.print("Conectando ao MQTT...");
        if (clienteMqtt.connect(MQTT_ID, MQTT_USER, MQTT_SENHA)) {
            Serial.println("Conectado!");
        } else {
            Serial.print("Falha: ");
            Serial.println(clienteMqtt.state());
        }
    }
}

void Mqtt::atualizar() {
    if (WiFi.status() != WL_CONNECTED) {
        conectarWifi();
        return;
    }
    if(!clienteMqtt.connected()){
        conectarBrokerMQTT();
    }else{
        clienteMqtt.loop();
    }
}

//Metodo de publicar
void Mqtt::publicar(
    const char* topico,
    const char* mensagem
) {

    if (clienteMqtt.connected()) {

        if (clienteMqtt.publish(topico, mensagem)) {
            Serial.print("Publicado em ");
            Serial.print(topico);
            Serial.print(": ");
            Serial.println(mensagem);
        } else {
            Serial.println("Falha ao publicar!");
        }
    }
}