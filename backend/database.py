
import sqlite3
from pathlib import Path

# Caminho do banco de dados
DB_PATH = Path(__file__).resolve().parent / "sensores.db"


# Estabelece uma conexão com o banco
def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


# Cria a tabela de leituras
def init_db():
    conn = get_connection()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS readings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sensorId TEXT NOT NULL,
            type TEXT NOT NULL,
            value REAL NOT NULL,
            timestamp TEXT NOT NULL
        )
    """)

    conn.commit()
    conn.close()

    print("Banco de dados inicializado com sucesso!")


if __name__ == "__main__":
    init_db()
