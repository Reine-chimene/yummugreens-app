const { getPool, sql } = require('./server.js');

const getDashboardData = async (req, res, next) => {
    try {
        const pool = getPool();
        
        const caResult = await pool.request()
            .query(`
                SELECT ISNULL(SUM(chiffre_affaires), 0) as ca_jour
                FROM GCM_DOCUMENT 
                WHERE type = 'VENTE' 
                AND statut = 'TERMINE'
                AND CONVERT(DATE, date_operation) = CONVERT(DATE, GETDATE())
            `);

        const commandesResult = await pool.request()
            .query(`
                SELECT COUNT(*) as nb_commandes
                FROM GCM_DOCUMENT 
                WHERE type = 'VENTE' 
                AND statut = 'TERMINE'
                AND CONVERT(DATE, date_operation) = CONVERT(DATE, GETDATE())
            `);

        const alertesResult = await pool.request()
            .query(`
                SELECT COUNT(*) as nb_alertes
                FROM GCM_STOCK s
                JOIN GCM_ARTICLE a ON s.code_article = a.code
                WHERE s.quantite <= s.seuil_minimal
                AND a.inactif = 0
            `);

        res.json({
            success: true,
            data: {
                ca_jour: caResult.recordset[0].ca_jour,
                nb_commandes: commandesResult.recordset[0].nb_commandes,
                nb_alertes: alertesResult.recordset[0].nb_alertes
            },
            timestamp: new Date().toISOString()
        });

    } catch (err) {
        next(err);
    }
};

module.exports = { getDashboardData };