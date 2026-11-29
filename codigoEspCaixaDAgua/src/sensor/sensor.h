
#ifndef SENSOR_H
#define SENSOR_H

#include <Arduino.h>

class Sensor{
    private:
        // Variáveis de interrupção
        volatile unsigned long inicioEcho = 0;
        volatile unsigned long fimEcho = 0;
        volatile bool medicaoPronta = false;

        //Variáveis de auxília de captura do sensor
        const int pinTrigger = 27;
        const int pinEcho = 35;
        unsigned long tempoLeitura = 300;
        unsigned long tempoAnterior = 0;
        unsigned long inicioTrigger = 0;
        bool triggerAtivo = false;

        // Medições
        float distanciaAlturaCalculada;
        float medicoes[7];
        int contador = 0;
        bool novaMedicaoDisponivel = false;
        float volumeMedido;
        float volumeMedidoFinal;
        float raio = 25;
        float alturaRealCaixaDagua = 25;
        float distanciaMinimaSensor = 20;
        float alturaQueAguaEsta;
        float alturaMaximaAgua = alturaRealCaixaDagua - distanciaMinimaSensor;
        float volumeTotalCaixa = (PI * raio * raio * alturaMaximaAgua) / 1000.0;
        
        const unsigned long timeoutEcho = 25000;  // Timeout do sensor: 25 ms

        void ordenarMedicoes(float *medicoes);

        //Para permitir interrupções mesmo estando dentro de uma classe
        static Sensor* instancia;
        static void IRAM_ATTR isrEcho();
        void IRAM_ATTR tratarInterrupcao();

    public:
        Sensor();
        void iniciar();
        void atualizar();
        bool possuiMedicaoDisponivel();
        float obterVolume();
        float obterPorcentagem();
        float obterAlturaAgua();
        float obterDistanciaDoSensorAteAgua();
        float obterVolumeMaximoCaixa();
        
};
#endif