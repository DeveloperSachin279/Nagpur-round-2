import axios from 'axios';

const API_BASE = '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

export async function getStations() {
  const res = await api.get('/stations');
  return res.data;
}

export async function getStationDetail(stationId) {
  const res = await api.get(`/stations/${stationId}`);
  return res.data;
}

export async function getEVModels() {
  const res = await api.get('/models');
  return res.data;
}

export async function submitInput(userInput) {
  const res = await api.post('/input', userInput);
  return res.data;
}

export async function optimize(userInput) {
  const res = await api.post('/optimize', userInput);
  return res.data;
}

export async function getExplanation(decisionData) {
  const res = await api.post('/explain', { decision_data: decisionData });
  return res.data;
}

export async function navigateToStation(navData) {
  const res = await api.post('/navigate', navData);
  return res.data;
}

export async function bookSlot(bookingData) {
  const res = await api.post('/book-slot', bookingData);
  return res.data;
}

export async function getBookings() {
  const res = await api.get('/bookings');
  return res.data;
}

export async function cancelBooking(bookingId) {
  const res = await api.delete(`/bookings/${bookingId}`);
  return res.data;
}

export default api;
