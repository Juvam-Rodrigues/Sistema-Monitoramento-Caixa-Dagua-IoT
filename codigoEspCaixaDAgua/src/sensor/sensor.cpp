#include "sensor.h"

// Instância utilizada pela interrupção
Sensor* Sensor::instancia = nullptr;

Sensor::Sensor(){ //Construtor
    instancia = this;
    volumeMedido = 0;
    volumeMedidoFinal = 0;
}

// Interrupção estática
void IRAM_ATTR Sensor::isrEcho(){
    if (instancia != nullptr)
    {
        instancia->tratarInterrupcao();
    }
}

// Tratamento da interrupção
void IRAM_ATTR Sensor::tratarInterrupcao(){
    if (digitalRead(pinEcho) == HIGH)
    {
        inicioEcho = micros();
    }
    else
    {
        fimEcho = micros();
        medicaoPronta = true;
    }
}

void Sensor::iniciar(){
    Serial.println("Inicializando sensor...");

    pinMode(pinTrigger, OUTPUT);
    digitalWrite(pinTrigger, LOW);

    pinMode(pinEcho, INPUT);

    attachInterrupt(digitalPinToInterrupt(pinEcho), isrEcho, CHANGE);
    Serial.println("Sensor iniciado!");

}

void Sensor::atualizar(){
    // Dispara o sensor a cada 300 ms
    if (!triggerAtivo && millis() - tempoAnterior >= tempoLeitura)
    {
        tempoAnterior = millis();

        digitalWrite(pinTrigger, HIGH);
        inicioTrigger = micros();
        triggerAtivo = true;
    }

    // Mantém o TRIGGER em HIGH por pelo menos 10 us
    if (triggerAtivo && micros() - inicioTrigger >= 10)
    {
        digitalWrite(pinTrigger, LOW);
        triggerAtivo = false;
    }

    // Verifica se existe uma medição pronta
    noInterrupts();

    bool pronta = medicaoPronta;
    unsigned long tempoEcho = fimEcho - inicioEcho;

    if (pronta)
    {
        medicaoPronta = false;
    }

    interrupts();

    if (pronta)
    {
        // Verifica se o pulso é válido
        if (tempoEcho > 0 && tempoEcho < timeoutEcho)
        {
            distanciaAlturaCalculada = tempoEcho * 0.0343 / 2;

            // Área cinza do sensor
            if (distanciaAlturaCalculada <= distanciaMinimaSensor)
            {
                // Considera a caixa cheia
                alturaQueAguaEsta = alturaMaximaAgua;
            }
            else
            {
                alturaQueAguaEsta = alturaRealCaixaDagua - distanciaAlturaCalculada;
            }

            if (alturaQueAguaEsta < 0)
            {
                alturaQueAguaEsta = 0;
            }

            alturaQueAguaEsta = constrain(alturaQueAguaEsta, 0, alturaMaximaAgua);
            
            volumeMedido = (PI * raio * raio * alturaQueAguaEsta) / 1000.0;

            medicoes[contador] = volumeMedido;
            contador++;

            // Quando tiver 7 medições
            if (contador == 7)
            {
                ordenarMedicoes(medicoes);
                float mediana = medicoes[3];
                volumeMedidoFinal = mediana;
                contador = 0;
                novaMedicaoDisponivel = true;
                Serial.print("Distancia sensor -> agua: ");
                Serial.print(distanciaAlturaCalculada);
                Serial.println(" cm");

                Serial.print("Altura da agua: ");
                Serial.print(alturaQueAguaEsta);
                Serial.println(" cm");

                Serial.print("Volume: ");
                Serial.print(mediana);
                Serial.println(" L");

                Serial.print("Porcentagem: ");
                Serial.print(obterPorcentagem());
                Serial.println(" % \n");
            }
        }
    }
}

void Sensor::ordenarMedicoes(float *medicoes){
  
  for (int i = 1; i < 7; i++)
  {
    float chave = medicoes[i];
    int j = i - 1;

    while (j >= 0 && medicoes[j] > chave)
    {
      medicoes[j + 1] = medicoes[j];
      j--;
    }

    medicoes[j + 1] = chave;
  }
}

bool Sensor::possuiMedicaoDisponivel(){
    if (!novaMedicaoDisponivel) {
        return false;
    }

    novaMedicaoDisponivel = false;
    return true;
}

float Sensor::obterVolume(){
    return volumeMedidoFinal;
}

float Sensor::obterAlturaAgua(){
    return alturaQueAguaEsta;
}

float Sensor::obterDistanciaDoSensorAteAgua(){
    return distanciaAlturaCalculada;
}

float Sensor::obterVolumeMaximoCaixa(){
    return volumeTotalCaixa;
}

float Sensor::obterPorcentagem(){
    return (volumeMedidoFinal * 100) / volumeTotalCaixa;
}