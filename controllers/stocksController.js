import { getPool, sql } from '../config/database.js';

export const getStocksActuels = async (req, res, next) => {
    try {
        const pool = getPool();

        const result = await pool.request()
            .query(`
                SELECT 
                    a.code,
                    a.designation,
                    s.quantite as stock_actuel,
                    s.seuil_minimal,
                    s.seuil_critique,
                    a.prix_achat,
                    (s.quantite * a.prix_achat) as valeur_stock,
                    d.intitule as depot,
                    CASE 
                        WHEN s.quantite <= s.seuil_critique THEN 'CRITIQUE'
                        WHEN s.quantite <= s.seuil_minimal THEN 'ALERTE'
                        ELSE 'NORMAL'
                    END as niveau_alerte
                FROM GCM_STOCK s
                INNER JOIN GCM_ARTICLE a ON s.code_article = a.code
                LEFT JOIN GCM_DEPOT d ON s.code_depot = d.code
                WHERE a.inactif = 0
                ORDER BY s.quantite ASC, a.designation
            `);

        res.json({
            success: true,
            data: result.recordset
        });

    } catch (err) {
        next(err);
    }
};

export const getAlertesRupture = async (req, res, next) => {
    try {
        const pool = getPool();

        const result = await pool.request()
            .query(`
                SELECT 
                    a.code,
                    a.designation,
                    s.quantite as stock_actuel,
                    s.seuil_minimal,
                    s.seuil_critique,
                    d.intitule as depot,
                    CASE 
                        WHEN s.quantite <= s.seuil_critique THEN 'CRITIQUE'
                        WHEN s.quantite <= s.seuil_minimal THEN 'ALERTE'
                    END as niveau_alerte
                FROM GCM_STOCK s
                INNER JOIN GCM_ARTICLE a ON s.code_article = a.code
                LEFT JOIN GCM_DEPOT d ON s.code_depot = d.code
                WHERE s.quantite <= s.seuil_minimal
                AND a.inactif = 0
                ORDER BY s.quantite ASC
            `);

        res.json({
            success: true,
            data: result.recordset
        });

    } catch (err) {
        next(err);
    }
};

export const getCoutMatierePlats = async (req, res, next) => {
    try {
        const pool = getPool();

        const result = await pool.request()
            .query(`
                SELECT 
                    plat.code as code_plat,
                    plat.designation as nom_plat,
                    ingredient.designation as ingredient,
                    comp.quantite,
                    ingredient.prix_achat as prix_unitaire_ingredient,
                    (comp.quantite * ingredient.prix_achat) as cout_ingredient
                FROM GCM_COMPOSITION_ARTICLE comp
                INNER JOIN GCM_ARTICLE plat ON comp.code_article = plat.code
                INNER JOIN GCM_ARTICLE ingredient ON comp.code_matiere_premiere = ingredient.code
                WHERE plat.produit_fini = 1
                AND ingredient.matiere_premiere = 1
                ORDER BY plat.designation, cout_ingredient DESC
            `);

        // Regrouper par plat pour le coût total
        const plats = {};
        result.recordset.forEach(row => {
            if (!plats[row.code_plat]) {
                plats[row.code_plat] = {
                    nom_plat: row.nom_plat,
                    ingredients: [],
                    cout_total: 0
                };
            }
            plats[row.code_plat].ingredients.push({
                ingredient: row.ingredient,
                quantite: row.quantite,
                prix_unitaire: row.prix_unitaire_ingredient,
                cout_ingredient: row.cout_ingredient
            });
            plats[row.code_plat].cout_total += row.cout_ingredient;
        });

        res.json({
            success: true,
            data: Object.values(plats)
        });

    } catch (err) {
        next(err);
    }
};