
from flask import Flask, request, jsonify
from flask_cors import CORS
from database import get_connection, init_db
from datetime import datetime, timezone
from contextlib import closing
import math

app = Flask(__name__)
CORS(app)

# Tipos de sensores permitidos
SENSOR_TYPES = {
    "temperature",
    "humidity",
    "luminosity",
    "movement"
}

# Inicializa o banco de dados
init_db()


# ==========================================
# VERIFICACAO DA API
# ==========================================

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "online",
        "message": "API IoT funcionando"
    }), 200


# ==========================================
# RECEBER LEITURAS DOS SENSORES
# ==========================================

@app.route("/api/sensor/data", methods=["POST"])
def receive_data():

    data = request.get_json(silent=True)

    # Verifica se o JSON e valido
    if not isinstance(data, dict):
        return jsonify({
            "error": "JSON invalido"
        }), 400

    # Campos obrigatorios
    required_fields = [
        "sensorId", "type", "value", "timestamp"
    ]

    for field in required_fields:
        if field not in data:
            return jsonify({
                "error": f"Campo obrigatorio: {field}"
            }), 400

    sensor_id = data["sensorId"]
    sensor_type = data["type"]
    value = data["value"]
    timestamp = data["timestamp"]

    # Valida o identificador
    if not isinstance(sensor_id, str) or not sensor_id.strip():
        return jsonify({
            "error": "Identificador invalido"
        }), 400

    # Valida o tipo de sensor
    if not isinstance(sensor_type, str) or sensor_type not in SENSOR_TYPES:
        return jsonify({
            "error": "Tipo de sensor invalido"
        }), 400

    # Valida o valor numerico
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return jsonify({
            "error": "O valor deve ser numerico"
        }), 400

    try:
        value = float(value)
        if not math.isfinite(value):
            raise ValueError
    except (ValueError, OverflowError):
        return jsonify({
            "error": "Valor numerico invalido"
        }), 400

    # Movimento: 0 = ausente, 1 = detectado
    if sensor_type == "movement" and value not in (0, 1):
        return jsonify({
            "error": "Movimento deve ser 0 ou 1"
        }), 400

    # Valida e padroniza o timestamp em UTC
    try:
        date = datetime.fromisoformat(
            timestamp.replace("Z", "+00:00")
        )

        if date.tzinfo is None:
            raise ValueError

        timestamp = date.astimezone(timezone.utc).isoformat().replace(
            "+00:00", "Z"
        )

    except (ValueError, TypeError, AttributeError, OverflowError):
        return jsonify({
            "error": "Timestamp ISO 8601 invalido"
        }), 400

    # Armazena a leitura no SQLite
    with closing(get_connection()) as conn:

        cursor = conn.execute("""
            INSERT INTO readings
            (sensorId, type, value, timestamp)
            VALUES (?, ?, ?, ?)
        """, (
            sensor_id.strip(),
            sensor_type,
            value,
            timestamp
        ))

        reading_id = cursor.lastrowid
        conn.commit()

    return jsonify({
        "message": "Leitura armazenada com sucesso",
        "id": reading_id
    }), 201


# ==========================================
# CONSULTAR LEITURAS
# ==========================================

@app.route("/api/sensor/data", methods=["GET"])
def get_data():

    with closing(get_connection()) as conn:

        readings = conn.execute("""
            SELECT * FROM readings
            ORDER BY id DESC
        """).fetchall()

    return jsonify([
        dict(reading) for reading in readings
    ]), 200


# ==========================================
# INICIALIZACAO DO SERVIDOR
# ==========================================

if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=8080,
        debug=False
    )
