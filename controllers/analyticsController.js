import { getPool, sql } from '../config/database.js';

export const getComparatifPeriodes = async (req, res, next) => {
    try {
        const { periode1_debut, periode1_fin, periode2_debut, periode2_fin } = req.query;
        const pool = getPool();

        // Période 1
        const periode1Result = await pool.request()
            .input('debut', sql.Date, periode1_debut)
            .input('fin', sql.Date, periode1_fin)
            .query(`
                SELECT 
                    SUM(chiffre_affaires) as ca_total,
                    COUNT(*) as nb_commandes,
                    AVG(chiffre_affaires) as ticket_moyen
                FROM GCM_DOCUMENT 
                WHERE type = 'VENTE' 
                AND statut = 'TERMINE'
                AND date_operation BETWEEN @debut AND @fin
            `);

        // Période 2
        const periode2Result = await pool.request()
            .input('debut', sql.Date, periode2_debut)
            .input('fin', sql.Date, periode2_fin)
            .query(`
                SELECT 
                    SUM(chiffre_affaires) as ca_total,
                    COUNT(*) as nb_commandes,
                    AVG(chiffre_affaires) as ticket_moyen
                FROM GCM_DOCUMENT 
                WHERE type = 'VENTE' 
                AND statut = 'TERMINE'
                AND date_operation BETWEEN @debut AND @fin
            `);

        const periode1 = periode1Result.recordset[0];
        const periode2 = periode2Result.recordset[0];

        // Calcul des variations
        const variationCA = periode1.ca_total && periode2.ca_total ? 
            ((periode1.ca_total - periode2.ca_total) / periode2.ca_total) * 100 : 0;

        const variationCommandes = periode1.nb_commandes && periode2.nb_commandes ? 
            ((periode1.nb_commandes - periode2.nb_commandes) / periode2.nb_commandes) * 100 : 0;

        res.json({
            success: true,
            data: {
                periode1: {
                    ...periode1,
                    date_debut: periode1_debut,
                    date_fin: periode1_fin
                },
                periode2: {
                    ...periode2,
                    date_debut: periode2_debut,
                    date_fin: periode2_fin
                },
                variations: {
                    ca: variationCA,
                    commandes: variationCommandes
                }
            }
        });

    } catch (err) {
        next(err);
    }
};

export const getTendancesVentes = async (req, res, next) => {
    try {
        const { jours = 30 } = req.query;
        const pool = getPool();

        const result = await pool.request()
            .input('jours', sql.Int, parseInt(jours))
            .query(`
                SELECT 
                    CONVERT(DATE, date_operation) as date,
                    SUM(chiffre_affaires) as chiffre_affaires,
                    COUNT(*) as nb_commandes
                FROM GCM_DOCUMENT 
                WHERE type = 'VENTE' 
                AND statut = 'TERMINE'
                AND date_operation >= DATEADD(DAY, -@jours, GETDATE())
                GROUP BY CONVERT(DATE, date_operation)
                ORDER BY date ASC
            `);

        res.json({
            success: true,
            data: result.recordset,
            periode: `Derniers ${jours} jours`
        });

    } catch (err) {
        next(err);
    }
};

export const getPourcentageContribution = async (req, res, next) => {
    try {
        const { date_debut, date_fin } = req.query;
        const pool = getPool();

        // CA total de la période
        const caTotalResult = await pool.request()
            .input('date_debut', sql.Date, date_debut)
            .input('date_fin', sql.Date, date_fin)
            .query(`
                SELECT SUM(chiffre_affaires) as ca_total
                FROM GCM_DOCUMENT 
                WHERE type = 'VENTE' 
                AND statut = 'TERMINE'
                AND date_operation BETWEEN @date_debut AND @date_fin
            `);

        const caTotal = caTotalResult.recordset[0]?.ca_total || 0;

        // CA par plat
        const caPlatsResult = await pool.request()
            .input('date_debut', sql.Date, date_debut)
            .input('date_fin', sql.Date, date_fin)
            .query(`
                SELECT 
                    a.code,
                    a.designation,
                    SUM(ld.prix_total_ttc) as ca_plat,
                    SUM(ld.quantite) as quantite_vendue,
                    (SUM(ld.prix_total_ttc) * 100.0 / NULLIF(@caTotal, 0)) as pourcentage_ca
                FROM GCM_LIGNE_DOCUMENT ld
                INNER JOIN GCM_ARTICLE a ON ld.code_article = a.code
                INNER JOIN GCM_DOCUMENT d ON ld.code_document = d.code
                WHERE d.type = 'VENTE'
                AND d.statut = 'TERMINE'
                AND d.date_operation BETWEEN @date_debut AND @date_fin
                GROUP BY a.code, a.designation
                ORDER BY ca_plat DESC
            `);

        res.json({
            success: true,
            data: {
                ca_total: caTotal,
                plats: caPlatsResult.recordset
            }
        });

    } catch (err) {
        next(err);
    }
};

export const getGaspillage = async (req, res, next) => {
    try {
        const { date_debut, date_fin } = req.query;
        const pool = getPool();

        // Calcul du gaspillage basé sur les écarts d'inventaire
        const result = await pool.request()
            .input('date_debut', sql.Date, date_debut)
            .input('date_fin', sql.Date, date_fin)
            .query(`
                SELECT 
                    a.code,
                    a.designation,
                    SUM(i.ecart_en_moins) as quantite_gaspillee,
                    SUM(i.ecart_en_moins * a.prix_achat) as cout_gaspillage
                FROM GCM_INVENTAIRE i
                INNER JOIN GCM_ARTICLE a ON i.code_article = a.code
                WHERE i.date_creation BETWEEN @date_debut AND @date_fin
                AND i.ecart_en_moins > 0
                GROUP BY a.code, a.designation
                ORDER BY cout_gaspillage DESC
            `);

        // Total gaspillage
        const totalGaspillage = result.recordset.reduce((total, item) => total + item.cout_gaspillage, 0);

        res.json({
            success: true,
            data: {
                details: result.recordset,
                total_gaspillage: totalGaspillage
            }
        });

    } catch (err) {
        next(err);
    }
};

export const getArticleStar = async (req, res, next) => {
    try {
        const { date_debut, date_fin } = req.query;
        const pool = getPool();

        const result = await pool.request()
            .input('date_debut', sql.Date, date_debut)
            .input('date_fin', sql.Date, date_fin)
            .query(`
                SELECT TOP 1
                    a.code,
                    a.designation,
                    SUM(ld.quantite) as quantite_vendue,
                    SUM(ld.prix_total_ttc) as chiffre_affaires,
                    (SUM(ld.prix_total_ttc) - SUM(ld.quantite * a.prix_achat)) as marge_brute,
                    ((SUM(ld.prix_total_ttc) - SUM(ld.quantite * a.prix_achat)) * 100.0 / NULLIF(SUM(ld.prix_total_ttc), 0)) as taux_marge
                FROM GCM_LIGNE_DOCUMENT ld
                INNER JOIN GCM_ARTICLE a ON ld.code_article = a.code
                INNER JOIN GCM_DOCUMENT d ON ld.code_document = d.code
                WHERE d.type = 'VENTE'
                AND d.statut = 'TERMINE'
                AND d.date_operation BETWEEN @date_debut AND @date_fin
                GROUP BY a.code, a.designation
                ORDER BY marge_brute DESC
            `);

        res.json({
            success: true,
            data: result.recordset[0] || null
        });

    } catch (err) {
        next(err);
    }
};