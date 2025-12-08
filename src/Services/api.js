import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

// Intercepteur pour le logging
api.interceptors.request.use(
  (config) => {
    console.log(`🔄 API Call: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => {
    console.log(`✅ API Success: ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error(`❌ API Error: ${error.config?.url}`, error.message);
    return Promise.reject(error);
  }
);

// Services API
export const dashboardAPI = {
  getDashboardData: () => api.get('/dashboard'),
};

export const analyticsAPI = {
  getCAPeriode: (periode, date_debut, date_fin) => 
    api.get('/ca-periode', {
      params: { periode, date_debut, date_fin }
    }),
  
  getPlatsVendus: (type, limit, date_debut, date_fin) =>
    api.get('/plats-vendus', {
      params: { type, limit, date_debut, date_fin }
    }),
  
  getMargesPlats: (date_debut, date_fin) =>
    api.get('/marges-plats', {
      params: { date_debut, date_fin }
    }),
  
  getCoutMatiere: () => api.get('/cout-matiere'),
  
  getGaspillage: (date_debut, date_fin) =>
    api.get('/gaspillage', {
      params: { date_debut, date_fin }
    }),
  
  getPerformanceCategories: (date_debut, date_fin) =>
    api.get('/performance-categories', {
      params: { date_debut, date_fin }
    }),
  
  getEvolutionCA: (jours) => 
    api.get('/evolution-ca', {
      params: { jours }
    }),
};

export const stocksAPI = {
  getAlertesStock: () => api.get('/alertes-stock'),
};

export const healthAPI = {
  getHealth: () => api.get('/health'),
};

export default api;