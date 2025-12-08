import { getConnection } from '../config/database.js';

export class DatabaseQueries {
  
  // Chiffre d'affaires par période
  static async getChiffreAffaires(periode = 'jour') {
    const pool = await getConnection();
    try {
      let query = `
        SELECT 
          CONVERT(DATE, date_operation) AS Date,
          SUM(montant_total) AS CA_Total,
          COUNT(DISTINCT code) AS Nb_Commandes
        FROM GCM_DOCUMENT 
        WHERE type = 'FACTURE' AND statut = 'TERMINEE'
      `;

      // Filtre par période
      switch(periode) {
        case 'jour':
          query += ` AND CONVERT(DATE, date_operation) = CONVERT(DATE, GETDATE())`;
          break;
        case 'semaine':
          query += ` AND DATEPART(WEEK, date_operation) = DATEPART(WEEK, GETDATE())`;
          break;
        case 'mois':
          query += ` AND MONTH(date_operation) = MONTH(GETDATE()) AND YEAR(date_operation) = YEAR(GETDATE())`;
          break;
      }

      query += ` GROUP BY CONVERT(DATE, date_operation) ORDER BY Date DESC`;

      const result = await pool.request().query(query);
      return result.recordset;
    } finally {
      // Ne pas fermer le pool pour réutiliser les connexions
    }
  }

  // Plats les plus vendus
  static async getPlatsPopulaires(limit = 10) {
    const pool = await getConnection();
    try {
      const query = `
        SELECT TOP ${limit}
          a.code AS Code_Plat,
          a.designation AS Plat,
          SUM(ld.quantite) AS Quantite_Vendue,
          SUM(ld.prix_total) AS CA_Total
        FROM GCM_LIGNE_DOCUMENT ld
        JOIN GCM_ARTICLE a ON ld.code_article = a.code
        JOIN GCM_DOCUMENT d ON ld.code_document = d.code
        WHERE d.type = 'FACTURE' AND d.statut = 'TERMINEE'
        GROUP BY a.code, a.designation
        ORDER BY Quantite_Vendue DESC
      `;

      const result = await pool.request().query(query);
      return result.recordset;
    } finally {
      // Ne pas fermer le pool
    }
  }

  // Alertes de stock
  static async getAlertesStocks() {
    const pool = await getConnection();
    try {
      const query = `
        SELECT 
          code AS Code_Article,
          designation AS Plat,
          stock_reel AS Stock_Actuel,
          quantite_seuil_minimale AS Seuil_Minimum
        FROM GCM_ARTICLE 
        WHERE inactif = 0 
        AND stock_reel <= quantite_seuil_minimale
        ORDER BY stock_reel ASC
      `;

      const result = await pool.request().query(query);
      return result.recordset;
    } finally {
      // Ne pas fermer le pool
    }
  }

  // Nombre de couverts
  static async getNombreCouverts(dateDebut, dateFin) {
    const pool = await getConnection();
    try {
      const query = `
        SELECT 
          CONVERT(DATE, date_operation) AS Date,
          SUM(ld.quantite) AS Nb_Couverts
        FROM GCM_LIGNE_DOCUMENT ld
        JOIN GCM_DOCUMENT d ON ld.code_document = d.code
        JOIN GCM_ARTICLE a ON ld.code_article = a.code
        WHERE d.type = 'FACTURE' AND d.statut = 'TERMINEE'
        AND a.designation LIKE '%menu%'
        AND date_operation BETWEEN @dateDebut AND @dateFin
        GROUP BY CONVERT(DATE, date_operation)
        ORDER BY Date DESC
      `;

      const result = await pool.request()
        .input('dateDebut', sql.Date, dateDebut)
        .input('dateFin', sql.Date, dateFin)
        .query(query);

      return result.recordset;
    } finally {
      // Ne pas fermer le pool
    }
  }
}