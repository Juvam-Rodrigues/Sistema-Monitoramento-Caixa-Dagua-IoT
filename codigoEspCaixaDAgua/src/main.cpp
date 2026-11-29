#include "sensor/sensor.h"
#include "mqtt/mqtt.h"

Sensor sensor;
Mqtt mqtt;

unsigned long ultimaPublicacao = 0;
//A cada 5s que publica
const unsigned long intervaloPublicacao = 5000;

void setup()
{
    Serial.begin(115200);
    Serial.println("ESP32 iniciado!");

    sensor.iniciar();
    mqtt.iniciar();
}

void loop()
{
    // Gerencia as conexões Wi-Fi e MQTT
    mqtt.atualizar();

    // Atualiza as medições do sensor
    sensor.atualizar();

    // Verifica se existe uma medição disponível
    if (sensor.possuiMedicaoDisponivel()) {

        // Controla o intervalo de publicação
        if (millis() - ultimaPublicacao >= intervaloPublicacao) {

            ultimaPublicacao = millis();

            Serial.print("Publicando no MQTT em: ");
            Serial.print(ultimaPublicacao / 1000);
            Serial.println(" segundos");
            String mensagem = String(sensor.obterVolume(), 2);
            mqtt.publicar(mqtt.topicoVolume, mensagem.c_str());

            mensagem = String(sensor.obterVolumeMaximoCaixa(), 2);
            mqtt.publicar(mqtt.topicoVolumeMaximo, mensagem.c_str());

            mensagem = String(sensor.obterDistanciaDoSensorAteAgua(), 2);
            mqtt.publicar(mqtt.topicoDistancia, mensagem.c_str());

            mensagem = String(sensor.obterAlturaAgua(), 2);
            mqtt.publicar(mqtt.topicoAltura, mensagem.c_str());

            mensagem = String(sensor.obterPorcentagem(), 2);
            mqtt.publicar(mqtt.topicoVolumePorcentagem, mensagem.c_str());
            Serial.println();
        }
    }
}