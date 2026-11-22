#include "sensor/sensor.h"
#include "mqtt/mqtt.h"

Sensor sensor;
Mqtt mqtt;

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

    if (sensor.possuiMedicaoDisponivel()) {
        String mensagem = String(sensor.obterVolume(), 2);
        mqtt.publicar(mqtt.topicoVolume, mensagem.c_str());

        mensagem = String(sensor.obterDistanciaDoSensorAteAgua(), 2);
        mqtt.publicar(mqtt.topicoDistancia, mensagem.c_str());

        mensagem = String(sensor.obterAlturaAgua(), 2);
        mqtt.publicar(mqtt.topicoAltura, mensagem.c_str());

        mensagem = String(sensor.obterPorcentagem(), 2);
        mqtt.publicar(mqtt.topicoVolumePorcentagem, mensagem.c_str());
    }

}