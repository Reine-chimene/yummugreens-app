import { getPool, sql } from '../config/database.js';

export const getVentesParPeriode = async (req, res, next) => {
    try {
        const { date_debut, date_fin } = req.query;
        const pool = getPool();

        const result = await pool.request()
            .input('date_debut', sql.Date, date_debut)
            .input('date_fin', sql.Date, date_fin)
            .query(`
                SELECT 
                    CONVERT(DATE, date_operation) as date,
                    SUM(chiffre_affaires) as chiffre_affaires,
                    COUNT(*) as nb_commandes
                FROM GCM_DOCUMENT 
                WHERE type = 'VENTE' 
                AND statut = 'TERMINE'
                AND date_operation BETWEEN @date_debut AND @date_fin
                GROUP BY CONVERT(DATE, date_operation)
                ORDER BY date DESC
            `);

        res.json({
            success: true,
            data: result.recordset,
            periode: { date_debut, date_fin }
        });

    } catch (err) {
        next(err);
    }
};

export const getTopPlats = async (req, res, next) => {
    try {
        const { date_debut, date_fin, limit = 10 } = req.query;
        const pool = getPool();

        const result = await pool.request()
            .input('date_debut', sql.Date, date_debut)
            .input('date_fin', sql.Date, date_fin)
            .input('limit', sql.Int, parseInt(limit))
            .query(`
                SELECT TOP (@limit)
                    a.code,
                    a.designation,
                    SUM(ld.quantite) as quantite_vendue,
                    SUM(ld.prix_total_ttc) as chiffre_affaires,
                    COUNT(DISTINCT ld.code_document) as nb_commandes
                FROM GCM_LIGNE_DOCUMENT ld
                INNER JOIN GCM_ARTICLE a ON ld.code_article = a.code
                INNER JOIN GCM_DOCUMENT d ON ld.code_document = d.code
                WHERE d.type = 'VENTE'
                AND d.statut = 'TERMINE'
                AND d.date_operation BETWEEN @date_debut AND @date_fin
                GROUP BY a.code, a.designation
                ORDER BY quantite_vendue DESC
            `);

        res.json({
            success: true,
            data: result.recordset
        });

    } catch (err) {
        next(err);
    }
};

export const getPlatsMoinsVendus = async (req, res, next) => {
    try {
        const { date_debut, date_fin, limit = 10 } = req.query;
        const pool = getPool();

        const result = await pool.request()
            .input('date_debut', sql.Date, date_debut)
            .input('date_fin', sql.Date, date_fin)
            .input('limit', sql.Int, parseInt(limit))
            .query(`
                SELECT TOP (@limit)
                    a.code,
                    a.designation,
                    ISNULL(SUM(ld.quantite), 0) as quantite_vendue,
                    ISNULL(SUM(ld.prix_total_ttc), 0) as chiffre_affaires
                FROM GCM_ARTICLE a
                LEFT JOIN GCM_LIGNE_DOCUMENT ld ON a.code = ld.code_article
                    AND EXISTS (
                        SELECT 1 FROM GCM_DOCUMENT d 
                        WHERE d.code = ld.code_document 
                        AND d.type = 'VENTE' 
                        AND d.statut = 'TERMINE'
                        AND d.date_operation BETWEEN @date_debut AND @date_fin
                    )
                WHERE a.inactif = 0
                AND a.produit_fini = 1
                GROUP BY a.code, a.designation
                HAVING ISNULL(SUM(ld.quantite), 0) > 0
                ORDER BY quantite_vendue ASC
            `);

        res.json({
            success: true,
            data: result.recordset
        });

    } catch (err) {
        next(err);
    }
};