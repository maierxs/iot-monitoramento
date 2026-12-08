
const API_URL = "http://localhost:8080/api";

export async function getReadings(signal) {
  const response = await fetch(
    `${API_URL}/sensor/data`,
    { signal }
  );

  if (!response.ok) {
    throw new Error("Falha ao consultar a API");
  }

  return response.json();
}
