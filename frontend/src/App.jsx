
import { useEffect, useState } from "react";

import {
  Activity,
  Thermometer,
  Droplets,
  Sun,
  Footprints,
  Database,
  Wifi,
  WifiOff,
  Clock
} from "lucide-react";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
} from "chart.js";

import { Line } from "react-chartjs-2";
import { getReadings } from "./api";
import "./App.css";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

// Configuracao dos quatro sensores
const SENSORS = [
  {
    id: "T010",
    type: "temperature",
    name: "Temperatura",
    unit: "°C",
    color: "#fb923c",
    icon: Thermometer
  },
  {
    id: "U010",
    type: "humidity",
    name: "Umidade",
    unit: "%",
    color: "#38bdf8",
    icon: Droplets
  },
  {
    id: "L010",
    type: "luminosity",
    name: "Luminosidade",
    unit: "lux",
    color: "#facc15",
    icon: Sun
  },
  {
    id: "M010",
    type: "movement",
    name: "Movimento",
    unit: "",
    color: "#34d399",
    icon: Footprints
  }
];

// Formatacao dos valores
function formatValue(value, sensor) {
  if (value === undefined || value === null) {
    return "--";
  }

  if (sensor.type === "movement") {
    return value === 1 ? "Detectado" : "Ausente";
  }

  return `${value.toLocaleString("pt-BR")} ${sensor.unit}`;
}

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString("pt-BR");
}

// Componente reutilizavel de indicador
function SensorCard({ sensor, reading }) {
  const Icon = sensor.icon;

  return (
    <div className="sensor-card">
      <div className="sensor-header">
        <Icon size={24} color={sensor.color} />
        <span>{sensor.name}</span>
      </div>

      <h2 style={{ color: sensor.color }}>
        {formatValue(reading?.value, sensor)}
      </h2>

      <div className="sensor-footer">
        <span>{sensor.id}</span>
        <span>
          {reading
            ? formatTime(reading.timestamp)
            : "Sem leituras"}
        </span>
      </div>
    </div>
  );
}

// Componente reutilizavel de grafico
function SensorChart({ sensor, readings }) {
  const history = readings
    .filter((r) => r.sensorId === sensor.id)
    .slice(0, 30)
    .reverse();

  const data = {
    labels: history.map((r) =>
      formatTime(r.timestamp)
    ),
    datasets: [
      {
        label: sensor.name,
        data: history.map((r) => r.value),
        borderColor: sensor.color,
        backgroundColor: sensor.color + "20",
        fill: true,
        tension: sensor.type === "movement" ? 0 : 0.3,
        stepped: sensor.type === "movement",
        pointRadius: 2,
        borderWidth: 2
      }
    ]
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    plugins: {
      legend: {
        display: false
      }
    },
    scales: {
      x: {
        ticks: {
          color: "#94a3b8",
          maxTicksLimit: 6
        },
        grid: {
          display: false
        }
      },
      y: {
        ...(sensor.type === "movement"
          ? { min: 0, max: 1 }
          : {}),
        ticks: {
          color: "#94a3b8",
          ...(sensor.type === "movement"
            ? {
                stepSize: 1,
                callback: (value) =>
                  value === 1 ? "Sim" : "Não"
              }
            : {})
        },
        grid: {
          color: "#263247"
        }
      }
    }
  };

  return (
    <div className="chart-card">
      <h3>{sensor.name}</h3>
      <p>Últimas 30 leituras</p>

      <div className="chart-container">
        <Line
          data={data}
          options={options}
          role="img"
          aria-label={`Histórico de ${sensor.name}`}
        />
      </div>
    </div>
  );
}

// Aplicacao principal
function App() {
  const [readings, setReadings] = useState([]);
  const [online, setOnline] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [filter, setFilter] = useState("all");

  // Atualizacao automatica via HTTP GET
  useEffect(() => {
    let active = true;
    let timer;
    const controller = new AbortController();

    async function updateData() {
      try {
        const data = await getReadings(controller.signal);

        if (active) {
          setReadings(data);
          setOnline(true);
          setLastUpdate(new Date());
        }
      } catch {
        if (active) {
          setOnline(false);
        }
      } finally {
        if (active) {
          timer = setTimeout(updateData, 5000);
        }
      }
    }

    updateData();

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  // Filtragem da tabela
  const filteredReadings = readings
    .filter((r) =>
      filter === "all" || r.type === filter
    )
    .slice(0, 50);

  return (
    <div className="dashboard">

      <header className="header">
        <div className="brand">
          <Activity size={36} color="#38bdf8" />

          <div>
            <h1>IoT Monitor</h1>
            <p>Central de monitoramento de sensores</p>
          </div>
        </div>

        <div
          role="status"
          className={`status ${
            online === null
              ? "pending"
              : online
                ? "online"
                : "offline"
          }`}
        >
          {online
            ? <Wifi size={18} />
            : <WifiOff size={18} />}

          {online === null
            ? "Conectando..."
            : online
              ? "API online"
              : "API offline"}
        </div>
      </header>

      {online === false && (
        <div className="warning">
          Comunicação com a API indisponível.
          Exibindo os últimos dados recebidos.
          Tentando reconectar automaticamente.
        </div>
      )}

      <section className="summary">

        <div className="summary-item">
          <Database size={22} />
          <div>
            <span>Leituras armazenadas</span>
            <strong>
              {readings.length.toLocaleString("pt-BR")}
            </strong>
          </div>
        </div>

        <div className="summary-item">
          <Activity size={22} />
          <div>
            <span>Sensores cadastrados</span>
            <strong>4</strong>
          </div>
        </div>

        <div className="summary-item">
          <Clock size={22} />
          <div>
            <span>Última atualização</span>
            <strong>
              {lastUpdate
                ? lastUpdate.toLocaleTimeString("pt-BR")
                : "--:--:--"}
            </strong>
          </div>
        </div>

      </section>

      <h2 className="section-title">
        Visão geral dos sensores
      </h2>

      <section className="sensor-grid">
        {SENSORS.map((sensor) => (
          <SensorCard
            key={sensor.id}
            sensor={sensor}
            reading={readings.find(
              (r) => r.sensorId === sensor.id
            )}
          />
        ))}
      </section>

      <h2 className="section-title">
        Histórico de monitoramento
      </h2>

      <section className="charts-grid">
        {SENSORS.map((sensor) => (
          <SensorChart
            key={sensor.id}
            sensor={sensor}
            readings={readings}
          />
        ))}
      </section>

      <section className="table-card">
        <div className="table-header">
          <div>
            <h2>Leituras recentes</h2>
            <p>Últimos 50 registros</p>
          </div>

          <select
            aria-label="Filtrar por sensor"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">
              Todos os sensores
            </option>

            {SENSORS.map((sensor) => (
              <option
                key={sensor.type}
                value={sensor.type}
              >
                {sensor.name}
              </option>
            ))}
          </select>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Sensor</th>
                <th>Tipo</th>
                <th>Valor</th>
                <th>Data e hora</th>
              </tr>
            </thead>

            <tbody>
              {filteredReadings.map((reading) => {
                const sensor = SENSORS.find(
                  (s) => s.type === reading.type
                );

                return (
                  <tr key={reading.id}>
                    <td>{reading.id}</td>
                    <td>{reading.sensorId}</td>

                    <td>
                      {sensor?.name || reading.type}
                    </td>

                    <td style={{ color: sensor?.color }}>
                      {sensor
                        ? formatValue(reading.value, sensor)
                        : reading.value}
                    </td>

                    <td>
                      {new Date(reading.timestamp)
                        .toLocaleString("pt-BR")}
                    </td>
                  </tr>
                );
              })}

              {filteredReadings.length === 0 && (
                <tr>
                  <td colSpan={5} className="empty">
                    Nenhuma leitura encontrada.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <footer>
        IoT Monitor — Sistemas Distribuídos
        <br />
        React · Flask · SQLite · HTTP REST
      </footer>

    </div>
  );
}

export default App;
