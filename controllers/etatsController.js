import { DatabaseQueries } from '../models/databaseQueries.js';

export const etatsController = {
  
  // Chiffre d'affaires
  async getChiffreAffaires(req, res) {
    try {
      const { periode } = req.query;
      const data = await DatabaseQueries.getChiffreAffaires(periode);
      
      res.json({
        success: true,
        periode: periode || 'jour',
        data: data
      });
    } catch (error) {
      console.error('Erreur dans getChiffreAffaires:', error);
      res.status(500).json({
        success: false,
        error: 'Erreur lors de la récupération du CA'
      });
    }
  },

  // Plats populaires
  async getPlatsPopulaires(req, res) {
    try {
      const { limit } = req.query;
      const data = await DatabaseQueries.getPlatsPopulaires(parseInt(limit) || 10);
      
      res.json({
        success: true,
        data: data
      });
    } catch (error) {
      console.error('Erreur dans getPlatsPopulaires:', error);
      res.status(500).json({
        success: false,
        error: 'Erreur lors de la récupération des plats populaires'
      });
    }
  },

  // Alertes stocks
  async getAlertesStocks(req, res) {
    try {
      const data = await DatabaseQueries.getAlertesStocks();
      
      res.json({
        success: true,
        count: data.length,
        data: data
      });
    } catch (error) {
      console.error('Erreur dans getAlertesStocks:', error);
      res.status(500).json({
        success: false,
        error: 'Erreur lors de la récupération des alertes stock'
      });
    }
  },

  // Nombre de couverts
  async getNombreCouverts(req, res) {
    try {
      const { dateDebut, dateFin } = req.query;
      
      // Dates par défaut (7 derniers jours)
      const defaultDateFin = new Date();
      const defaultDateDebut = new Date();
      defaultDateDebut.setDate(defaultDateDebut.getDate() - 7);
      
      const data = await DatabaseQueries.getNombreCouverts(
        dateDebut || defaultDateDebut.toISOString().split('T')[0],
        dateFin || defaultDateFin.toISOString().split('T')[0]
      );
      
      res.json({
        success: true,
        data: data
      });
    } catch (error) {
      console.error('Erreur dans getNombreCouverts:', error);
      res.status(500).json({
        success: false,
        error: 'Erreur lors de la récupération des couverts'
      });
    }
  }
};