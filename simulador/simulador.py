
import random
import time
import requests
from datetime import datetime, timezone

# ==========================================
# CONFIGURACOES
# ==========================================

API_URL = "http://localhost:8080/api/sensor/data"
INTERVALO = 5

SENSORES = [
    {"sensorId": "T010", "type": "temperature"},
    {"sensorId": "U010", "type": "humidity"},
    {"sensorId": "L010", "type": "luminosity"},
    {"sensorId": "M010", "type": "movement"}
]


# ==========================================
# GERACAO DOS VALORES SIMULADOS
# ==========================================

def gerar_valor(tipo):

    if tipo == "temperature":
        return round(random.uniform(18, 35), 1)

    elif tipo == "humidity":
        return round(random.uniform(40, 90), 1)

    elif tipo == "luminosity":
        return random.randint(0, 1000)

    elif tipo == "movement":
        return random.randint(0, 1)


# ==========================================
# CONSTRUCAO DA LEITURA JSON
# ==========================================

def gerar_leitura(sensor):

    return {
        "sensorId": sensor["sensorId"],
        "type": sensor["type"],
        "value": gerar_valor(sensor["type"]),
        "timestamp": datetime.now(timezone.utc)
            .isoformat(timespec="seconds")
            .replace("+00:00", "Z")
    }


# ==========================================
# ENVIO HTTP POST
# ==========================================

def enviar_leitura(leitura):

    try:
        resposta = requests.post(
            API_URL,
            json=leitura,
            timeout=3
        )

        if resposta.status_code == 201:

            print(
                f"[SUCESSO] "
                f"{leitura['sensorId']} | "
                f"{leitura['type']} | "
                f"Valor: {leitura['value']} | "
                f"HTTP {resposta.status_code}"
            )

        else:

            print(
                f"[ERRO] "
                f"{leitura['sensorId']} | "
                f"HTTP {resposta.status_code} | "
                f"{resposta.text}"
            )

    except requests.exceptions.ConnectionError:
        print("[FALHA] Nao foi possivel conectar a API.")

    except requests.exceptions.Timeout:
        print("[FALHA] Tempo limite da requisicao excedido.")

    except requests.exceptions.RequestException as erro:
        print(f"[FALHA] Erro na requisicao: {erro}")


# ==========================================
# EXECUCAO DO SIMULADOR
# ==========================================

def iniciar_simulador():

    ciclo = 1

    print("=" * 55)
    print("       SIMULADOR DE SENSORES IoT")
    print("=" * 55)

    print(f"API: {API_URL}")
    print(f"Sensores ativos: {len(SENSORES)}")
    print(f"Intervalo: {INTERVALO} segundos")
    print("Pressione CTRL+C para encerrar.")

    try:

        while True:

            print(f"\n--- CICLO {ciclo} ---")

            inicio = time.monotonic()

            for sensor in SENSORES:

                leitura = gerar_leitura(sensor)
                enviar_leitura(leitura)

            ciclo += 1

            tempo_decorrido = time.monotonic() - inicio

            time.sleep(max(0, INTERVALO - tempo_decorrido))

    except KeyboardInterrupt:

        print("\n" + "=" * 55)
        print("Simulador encerrado pelo usuario.")
        print("=" * 55)


if __name__ == "__main__":
    iniciar_simulador()
