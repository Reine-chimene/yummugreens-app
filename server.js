import express from 'express';
import cors from 'cors';
import sql from 'mssql';

const application = express();
const PORT = process.env.PORT || 5000;

// Configuration de la base de données
const dbConfig = {
    server: 'reinechimene',
    database: 'YUMMYGREENS',
    user: 'CHIMENE',
    password: 'instagramm', 
    port: 1433,
    options: {
        encrypt: false,
        trustServerCertificate: true
    }
};

application.use(cors());
application.use(express.json());

let pool;
let dbConnected = false;

const connectDatabase = async () => {
    try {
        if (!pool) {
            console.log('🔄 Tentative de connexion à la base de données...');
            pool = await sql.connect(dbConfig);
            dbConnected = true;
            
            const testResult = await pool.request().query('SELECT GETDATE() as server_time, DB_NAME() as db_name');
            console.log('✅ Connexion à la base de données réussie !');
            console.log(`📊 Base de données: ${testResult.recordset[0].db_name}`);
            console.log(`🕐 Heure serveur SQL: ${testResult.recordset[0].server_time}`);
        }
        return pool;
    } catch (err) {
        console.error('❌ Erreur de connexion à la base de données:', err.message);
        dbConnected = false;
        return null;
    }
};

// Fonction utilitaire pour valider et formater les dates - CORRIGÉE
const validateAndFormatDates = (date_debut, date_fin, tableAlias = 'd') => {
    let hasValidDates = false;
    let conditionDate = "";
    const request = pool ? new sql.Request(pool) : new sql.Request();
    
    if (date_debut && date_fin && date_debut !== 'undefined' && date_fin !== 'undefined') {
        const startDate = new Date(date_debut);
        const endDate = new Date(date_fin);
        
        if (!isNaN(startDate.getTime()) && !isNaN(endDate.getTime())) {
            conditionDate = `AND ${tableAlias}.date_operation BETWEEN @date_debut AND @date_fin`;
            request.input('date_debut', sql.Date, startDate);
            request.input('date_fin', sql.Date, endDate);
            hasValidDates = true;
        }
    }

    // Si pas de dates valides, utiliser les 30 derniers jours par défaut
    if (!hasValidDates) {
        conditionDate = `AND ${tableAlias}.date_operation >= DATEADD(DAY, -30, GETDATE())`;
    }

    return { conditionDate, request, hasValidDates };
};

// Connexion au démarrage
connectDatabase().then(success => {
    if (success) {
        console.log('🎯 Base de données prête pour les requêtes');
    } else {
        console.log('⚠️  Le serveur démarre sans base de données');
    }
});

// 1. TABLEAU DE BORD COMPLET
application.get('/api/dashboard', async (req, res) => {
    try {
        const pool = await connectDatabase();
        if (!pool) {
            return res.json({
                success: false,
                message: "Base de données non connectée",
                data: null
            });
        }

        const caResult = await pool.request().query(`
            SELECT ISNULL(SUM(chiffre_affaires), 0) as ca_jour
            FROM GCM_DOCUMENT 
            WHERE type = 'VENTE' 
            AND statut = 'TERMINE'
            AND CONVERT(DATE, date_operation) = CONVERT(DATE, GETDATE())
        `);

        const commandesResult = await pool.request().query(`
            SELECT COUNT(*) as nb_commandes
            FROM GCM_DOCUMENT 
            WHERE type = 'VENTE' 
            AND statut = 'TERMINE'
            AND CONVERT(DATE, date_operation) = CONVERT(DATE, GETDATE())
        `);

        const alertesResult = await pool.request().query(`
            SELECT COUNT(*) as nb_alertes
            FROM GCM_STOCK s
            JOIN GCM_ARTICLE a ON s.code_article = a.code
            WHERE s.quantite <= s.seuil_minimal
            AND a.inactif = 0
        `);

        const topPlatsResult = await pool.request().query(`
            SELECT TOP 5 
                a.code, a.designation,
                SUM(ld.quantite) as quantite_vendue,
                SUM(ld.prix_total_ttc) as chiffre_affaires
            FROM GCM_LIGNE_DOCUMENT ld
            JOIN GCM_ARTICLE a ON ld.code_article = a.code
            JOIN GCM_DOCUMENT d ON ld.code_document = d.code
            WHERE d.type = 'VENTE'
            AND d.statut = 'TERMINE'
            AND CONVERT(DATE, d.date_operation) = CONVERT(DATE, GETDATE())
            GROUP BY a.code, a.designation
            ORDER BY quantite_vendue DESC
        `);

        res.json({
            success: true,
            data: {
                ca_jour: caResult.recordset[0].ca_jour,
                nb_commandes: commandesResult.recordset[0].nb_commandes,
                nb_alertes: alertesResult.recordset[0].nb_alertes,
                top_plats: topPlatsResult.recordset,
                source: 'base_de_donnees',
                db_connected: true
            }
        });

    } catch (err) {
        console.error('Erreur dashboard:', err);
        res.status(500).json({
            success: false,
            message: "Erreur serveur",
            db_connected: false
        });
    }
});

// 2. CA PAR PÉRIODE AVEC COMPARAISON - CORRIGÉ
application.get('/api/ca-periode', async (req, res) => {
    try {
        const { periode, date_debut, date_fin } = req.query;
        const pool = await connectDatabase();
        if (!pool) {
            return res.json({
                success: false,
                message: "Base de données non connectée",
                data: null
            });
        }

        let condition = "";
        let conditionComparaison = "";
        let request = pool.request();

        if (date_debut && date_fin && date_debut !== 'undefined' && date_fin !== 'undefined') {
            const startDate = new Date(date_debut);
            const endDate = new Date(date_fin);
            
            if (!isNaN(startDate.getTime()) && !isNaN(endDate.getTime())) {
                condition = `AND d.date_operation BETWEEN @date_debut AND @date_fin`;
                request.input('date_debut', sql.Date, startDate);
                request.input('date_fin', sql.Date, endDate);
                
                const dureeJours = Math.round((endDate - startDate) / (1000 * 60 * 60 * 24));
                
                const debutComparaison = new Date(startDate);
                debutComparaison.setDate(startDate.getDate() - dureeJours - 1);
                const finComparaison = new Date(debutComparaison);
                finComparaison.setDate(debutComparaison.getDate() + dureeJours);
                
                conditionComparaison = `AND d.date_operation BETWEEN @debut_comparaison AND @fin_comparaison`;
                request.input('debut_comparaison', sql.Date, debutComparaison);
                request.input('fin_comparaison', sql.Date, finComparaison);
            }
        }

        if (!condition) {
            switch(periode) {
                case 'semaine':
                    condition = "AND d.date_operation >= DATEADD(DAY, 1-DATEPART(WEEKDAY, GETDATE()), CONVERT(DATE, GETDATE()))";
                    conditionComparaison = "AND d.date_operation BETWEEN DATEADD(DAY, -13, GETDATE()) AND DATEADD(DAY, -7, GETDATE())";
                    break;
                case 'mois':
                    condition = "AND YEAR(d.date_operation) = YEAR(GETDATE()) AND MONTH(d.date_operation) = MONTH(GETDATE())";
                    conditionComparaison = "AND YEAR(d.date_operation) = YEAR(DATEADD(MONTH, -1, GETDATE())) AND MONTH(d.date_operation) = MONTH(DATEADD(MONTH, -1, GETDATE()))";
                    break;
                case 'annee':
                    condition = "AND YEAR(d.date_operation) = YEAR(GETDATE())";
                    conditionComparaison = "AND YEAR(d.date_operation) = YEAR(GETDATE())-1";
                    break;
                default:
                    condition = "AND CONVERT(DATE, d.date_operation) = CONVERT(DATE, GETDATE())";
                    conditionComparaison = "AND CONVERT(DATE, d.date_operation) = CONVERT(DATE, DATEADD(DAY, -1, GETDATE()))";
            }
        }

        const caActuel = await request.query(`
            SELECT ISNULL(SUM(chiffre_affaires), 0) as ca_total, COUNT(*) as nb_commandes
            FROM GCM_DOCUMENT d
            WHERE d.type = 'VENTE' AND d.statut = 'TERMINE' ${condition}
        `);

        const caComparaison = await request.query(`
            SELECT ISNULL(SUM(chiffre_affaires), 0) as ca_total, COUNT(*) as nb_commandes
            FROM GCM_DOCUMENT d
            WHERE d.type = 'VENTE' AND d.statut = 'TERMINE' ${conditionComparaison}
        `);

        const actuel = caActuel.recordset[0];
        const comparaison = caComparaison.recordset[0];
        const variationCA = comparaison.ca_total > 0 ? ((actuel.ca_total - comparaison.ca_total) / comparaison.ca_total) * 100 : 0;

        res.json({
            success: true,
            data: {
                periode_actuelle: actuel,
                periode_comparaison: comparaison,
                variation_ca: variationCA,
                db_connected: true
            }
        });

    } catch (err) {
        console.error('Erreur CA période:', err);
        res.status(500).json({ 
            success: false, 
            message: "Erreur calcul CA",
            db_connected: false
        });
    }
});

// 3. PLATS PLUS/MOINS VENDUS - CORRIGÉ
application.get('/api/plats-vendus', async (req, res) => {
    try {
        const { type = 'plus', limit = 10, date_debut, date_fin } = req.query;
        const pool = await connectDatabase();
        if (!pool) {
            return res.json({
                success: false,
                message: "Base de données non connectée",
                data: null
            });
        }

        const { conditionDate, request } = validateAndFormatDates(date_debut, date_fin, 'd');
        const order = type === 'plus' ? 'DESC' : 'ASC';

        const result = await request.query(`
            SELECT TOP ${limit}
                a.code, a.designation,
                SUM(ld.quantite) as quantite_vendue,
                SUM(ld.prix_total_ttc) as chiffre_affaires,
                COUNT(DISTINCT d.code) as nb_commandes
            FROM GCM_LIGNE_DOCUMENT ld
            INNER JOIN GCM_ARTICLE a ON ld.code_article = a.code
            INNER JOIN GCM_DOCUMENT d ON ld.code_document = d.code
            WHERE d.type = 'VENTE' AND d.statut = 'TERMINE'
            ${conditionDate}
            GROUP BY a.code, a.designation
            HAVING SUM(ld.quantite) > 0
            ORDER BY quantite_vendue ${order}
        `);

        res.json({ 
            success: true, 
            data: result.recordset,
            db_connected: true
        });

    } catch (err) {
        console.error('Erreur plats vendus:', err);
        res.status(500).json({ 
            success: false, 
            message: "Erreur analyse plats",
            db_connected: false
        });
    }
});

// 4. MARGE BRUTE PAR PLAT - CORRIGÉ
application.get('/api/marges-plats', async (req, res) => {
    try {
        const { date_debut, date_fin } = req.query;
        const pool = await connectDatabase();
        if (!pool) {
            return res.json({
                success: false,
                message: "Base de données non connectée",
                data: null
            });
        }

        const { conditionDate, request, hasValidDates } = validateAndFormatDates(date_debut, date_fin, 'd');

        const result = await request.query(`
            SELECT 
                a.code, 
                a.designation,
                SUM(ld.quantite) as quantite_vendue,
                SUM(ld.prix_total_ttc) as chiffre_affaires,
                SUM(ld.quantite * a.prix_achat) as cout_total,
                (SUM(ld.prix_total_ttc) - SUM(ld.quantite * a.prix_achat)) as marge_brute,
                CASE 
                    WHEN SUM(ld.prix_total_ttc) > 0 
                    THEN ((SUM(ld.prix_total_ttc) - SUM(ld.quantite * a.prix_achat)) * 100.0 / SUM(ld.prix_total_ttc))
                    ELSE 0 
                END as taux_marge
            FROM GCM_LIGNE_DOCUMENT ld
            INNER JOIN GCM_ARTICLE a ON ld.code_article = a.code
            INNER JOIN GCM_DOCUMENT d ON ld.code_document = d.code
            WHERE d.type = 'VENTE' 
            AND d.statut = 'TERMINE'
            ${conditionDate}
            GROUP BY a.code, a.designation
            HAVING SUM(ld.quantite) > 0
            ORDER BY marge_brute DESC
        `);

        const tousPlats = result.recordset;
        const plusRentables = tousPlats.slice(0, 10);
        const platsAvecMargePositive = tousPlats.filter(plat => plat.marge_brute > 0);
        const moinsRentables = platsAvecMargePositive.slice(-10);

        const stats = {
            marge_totale: tousPlats.reduce((sum, plat) => sum + plat.marge_brute, 0),
            ca_total: tousPlats.reduce((sum, plat) => sum + plat.chiffre_affaires, 0),
            nombre_plats: tousPlats.length,
            taux_marge_moyen: tousPlats.length > 0 ? 
                tousPlats.reduce((sum, plat) => sum + plat.taux_marge, 0) / tousPlats.length : 0
        };

        res.json({
            success: true,
            data: {
                tous_les_plats: tousPlats,
                plus_rentables: plusRentables,
                moins_rentables: moinsRentables,
                statistiques: stats
            },
            db_connected: true,
            periode_utilisee: hasValidDates ? 'dates_utilisateur' : '30_derniers_jours'
        });

    } catch (err) {
        console.error('Erreur marges:', err);
        res.status(500).json({ 
            success: false, 
            message: "Erreur calcul marges: " + err.message,
            db_connected: false
        });
    }
});

// 5. COÛT MATIÈRE DÉTAILLÉ
application.get('/api/cout-matiere', async (req, res) => {
    try {
        const pool = await connectDatabase();
        if (!pool) {
            return res.json({
                success: false,
                message: "Base de données non connectée",
                data: null
            });
        }

        const result = await pool.request().query(`
            SELECT 
                plat.code as code_plat,
                plat.designation as nom_plat,
                plat.prix_vente_actuel,
                ingredient.designation as ingredient,
                comp.quantite,
                ingredient.prix_achat,
                (comp.quantite * ingredient.prix_achat) as cout_ingredient
            FROM GCM_COMPOSITION_ARTICLE comp
            INNER JOIN GCM_ARTICLE plat ON comp.code_article = plat.code
            INNER JOIN GCM_ARTICLE ingredient ON comp.code_matiere_premiere = ingredient.code
            WHERE plat.produit_fini = 1
            ORDER BY plat.designation, cout_ingredient DESC
        `);

        const plats = {};
        result.recordset.forEach(row => {
            if (!plats[row.code_plat]) {
                plats[row.code_plat] = {
                    nom_plat: row.nom_plat,
                    prix_vente: row.prix_vente_actuel,
                    ingredients: [],
                    cout_total: 0
                };
            }
            plats[row.code_plat].ingredients.push({
                ingredient: row.ingredient,
                quantite: row.quantite,
                prix_unitaire: row.prix_achat,
                cout_ingredient: row.cout_ingredient
            });
            plats[row.code_plat].cout_total += row.cout_ingredient;
        });

        Object.values(plats).forEach(plat => {
            plat.marge_theorique = plat.prix_vente - plat.cout_total;
            plat.taux_marge = plat.prix_vente > 0 ? (plat.marge_theorique / plat.prix_vente) * 100 : 0;
        });

        res.json({ 
            success: true, 
            data: Object.values(plats),
            db_connected: true
        });

    } catch (err) {
        console.error('Erreur coût matière:', err);
        res.status(500).json({ 
            success: false, 
            message: "Erreur calcul coût matière",
            db_connected: false
        });
    }
});

// 6. TAUX DE GASPILLAGE
application.get('/api/gaspillage', async (req, res) => {
    try {
        const { date_debut, date_fin } = req.query;
        const pool = await connectDatabase();
        if (!pool) {
            return res.json({
                success: false,
                message: "Base de données non connectée",
                data: null
            });
        }

        let request = pool.request();
        let conditionDate = "";
        let hasValidDates = false;

        if (date_debut && date_fin && date_debut !== 'undefined' && date_fin !== 'undefined') {
            const startDate = new Date(date_debut);
            const endDate = new Date(date_fin);
            
            if (!isNaN(startDate.getTime()) && !isNaN(endDate.getTime())) {
                conditionDate = `AND i.date_creation BETWEEN @date_debut AND @date_fin`;
                request.input('date_debut', sql.Date, startDate);
                request.input('date_fin', sql.Date, endDate);
                hasValidDates = true;
            }
        }

        if (!hasValidDates) {
            conditionDate = `AND i.date_creation >= DATEADD(DAY, -30, GETDATE())`;
        }

        const result = await request.query(`
            SELECT 
                a.code, a.designation,
                SUM(i.ecart_en_moins) as quantite_gaspillee,
                SUM(i.ecart_en_moins * a.prix_achat) as cout_gaspillage
            FROM GCM_INVENTAIRE i
            INNER JOIN GCM_ARTICLE a ON i.code_article = a.code
            WHERE i.ecart_en_moins > 0
            ${conditionDate}
            GROUP BY a.code, a.designation
            ORDER BY cout_gaspillage DESC
        `);

        const totalGaspillage = result.recordset.reduce((sum, item) => sum + item.cout_gaspillage, 0);

        res.json({
            success: true,
            data: {
                details: result.recordset,
                total_gaspillage: totalGaspillage
            },
            db_connected: true,
            periode_utilisee: hasValidDates ? 'dates_utilisateur' : '30_derniers_jours'
        });

    } catch (err) {
        console.error('Erreur gaspillage:', err);
        res.status(500).json({ 
            success: false, 
            message: "Erreur calcul gaspillage",
            db_connected: false
        });
    }
});

// 7. PERFORMANCE CATÉGORIES - CORRIGÉ
application.get('/api/performance-categories', async (req, res) => {
    try {
        const { date_debut, date_fin } = req.query;
        const pool = await connectDatabase();
        if (!pool) {
            return res.json({
                success: false,
                message: "Base de données non connectée",
                data: null
            });
        }

        const { conditionDate, request, hasValidDates } = validateAndFormatDates(date_debut, date_fin, 'd');

        const result = await request.query(`
            SELECT 
                f.intitule as categorie,
                SUM(ld.quantite) as quantite_vendue,
                SUM(ld.prix_total_ttc) as chiffre_affaires,
                COUNT(DISTINCT d.code) as nb_commandes
            FROM GCM_LIGNE_DOCUMENT ld
            INNER JOIN GCM_ARTICLE a ON ld.code_article = a.code
            INNER JOIN GCM_FAMILLE_ARTICLE f ON a.code_famille = f.code
            INNER JOIN GCM_DOCUMENT d ON ld.code_document = d.code
            WHERE d.type = 'VENTE' AND d.statut = 'TERMINE'
            ${conditionDate}
            GROUP BY f.intitule
            ORDER BY chiffre_affaires DESC
        `);

        const caTotal = result.recordset.reduce((sum, cat) => sum + cat.chiffre_affaires, 0);
        
        const categoriesAvecPourcentage = result.recordset.map(cat => ({
            ...cat,
            pourcentage_ca: caTotal > 0 ? (cat.chiffre_affaires / caTotal) * 100 : 0
        }));

        res.json({ 
            success: true, 
            data: categoriesAvecPourcentage,
            db_connected: true,
            periode_utilisee: hasValidDates ? 'dates_utilisateur' : '30_derniers_jours'
        });

    } catch (err) {
        console.error('Erreur catégories:', err);
        res.status(500).json({ 
            success: false, 
            message: "Erreur analyse catégories: " + err.message,
            db_connected: false
        });
    }
});

// 8. ÉVOLUTION CA (pour graphique) - CORRIGÉ
application.get('/api/evolution-ca', async (req, res) => {
    try {
        const { jours = 30 } = req.query;
        const pool = await connectDatabase();
        if (!pool) {
            return res.json({
                success: false,
                message: "Base de données non connectée",
                data: null
            });
        }

        const result = await pool.request()
            .input('jours', sql.Int, parseInt(jours))
            .query(`
                SELECT 
                    CONVERT(DATE, d.date_operation) as date,
                    SUM(d.chiffre_affaires) as chiffre_affaires,
                    COUNT(*) as nb_commandes
                FROM GCM_DOCUMENT d
                WHERE d.type = 'VENTE' 
                AND d.statut = 'TERMINE'
                AND d.date_operation >= DATEADD(DAY, -@jours, GETDATE())
                GROUP BY CONVERT(DATE, d.date_operation)
                ORDER BY date ASC
            `);

        res.json({ 
            success: true, 
            data: result.recordset,
            db_connected: true
        });

    } catch (err) {
        console.error('Erreur évolution CA:', err);
        res.status(500).json({ 
            success: false, 
            message: "Erreur données graphique",
            db_connected: false
        });
    }
});

// 9. ALERTES STOCK
application.get('/api/alertes-stock', async (req, res) => {
    try {
        const pool = await connectDatabase();
        if (!pool) {
            return res.json({
                success: false,
                message: "Base de données non connectée",
                data: null
            });
        }

        const result = await pool.request().query(`
            SELECT 
                a.code, a.designation,
                s.quantite as stock_actuel,
                s.seuil_minimal,
                s.seuil_critique,
                a.prix_achat,
                (s.quantite * a.prix_achat) as valeur_stock,
                CASE 
                    WHEN s.quantite <= s.seuil_critique THEN 'CRITIQUE'
                    WHEN s.quantite <= s.seuil_minimal THEN 'ALERTE'
                    ELSE 'NORMAL'
                END as niveau_alerte
            FROM GCM_STOCK s
            INNER JOIN GCM_ARTICLE a ON s.code_article = a.code
            WHERE a.inactif = 0
            AND s.quantite <= s.seuil_minimal
            ORDER BY s.quantite ASC
        `);

        res.json({ 
            success: true, 
            data: result.recordset,
            db_connected: true
        });

    } catch (err) {
        console.error('Erreur alertes stock:', err);
        res.status(500).json({ 
            success: false, 
            message: "Erreur données stock",
            db_connected: false
        });
    }
});

// Routes de santé
application.get('/health', async (req, res) => {
    const pool = await connectDatabase();
    res.json({
        success: true,
        message: 'API Yummy Greens Backend en ligne',
        database_connected: !!pool,
        db_status: pool ? 'CONNECTÉ' : 'DÉCONNECTÉ',
        timestamp: new Date().toISOString()
    });
});

application.get('/api/health', async (req, res) => {
    const pool = await connectDatabase();
    res.json({
        success: true,
        message: 'API Yummy Greens Backend en ligne',
        database_connected: !!pool,
        db_status: pool ? 'CONNECTÉ' : 'DÉCONNECTÉ',
        timestamp: new Date().toISOString()
    });
});

application.get('/api/test', async (req, res) => {
    res.json({
        success: true,
        message: 'API test working',
        timestamp: new Date().toISOString()
    });
});

application.get('/', (req, res) => {
    res.json({
        success: true,
        message: '🚀 Yummy Greens API Server',
        version: '1.0.0',
        endpoints: {
            dashboard: '/api/dashboard',
            ventes: '/api/ca-periode, /api/plats-vendus',
            marges: '/api/marges-plats, /api/cout-matiere',
            stocks: '/api/alertes-stock, /api/gaspillage',
            analytics: '/api/performance-categories, /api/evolution-ca',
            health: '/health, /api/health'
        },
        timestamp: new Date().toISOString()
    });
});

application.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        message: `Route ${req.originalUrl} non trouvée`,
        available_routes: [
            'GET /',
            'GET /health',
            'GET /api/health',
            'GET /api/dashboard',
            'GET /api/ca-periode',
            'GET /api/plats-vendus',
            'GET /api/marges-plats',
            'GET /api/cout-matiere',
            'GET /api/gaspillage',
            'GET /api/performance-categories',
            'GET /api/evolution-ca',
            'GET /api/alertes-stock'
        ]
    });
});

application.use((err, req, res, next) => {
    console.error('❌ Erreur globale:', err);
    res.status(500).json({
        success: false,
        message: 'Erreur interne du serveur',
        error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
    });
});

application.listen(PORT, () => {
    console.log(`\n🚀 Yummy Greens Backend DÉMARRÉ sur le port ${PORT}`);
    console.log(`📍 URLs d'accès:`);
    console.log(`   • Frontend: http://localhost:3000`);
    console.log(`   • Backend:  http://localhost:${PORT}`);
    console.log(`   • Health:   http://localhost:${PORT}/health`);
    console.log(`\n📊 Endpoints API disponibles:`);
    console.log(`   • GET /api/dashboard           - Tableau de bord`);
    console.log(`   • GET /api/ca-periode          - CA par période`);
    console.log(`   • GET /api/plats-vendus        - Plats +/- vendus`);
    console.log(`   • GET /api/marges-plats        - Marges brutes`);
    console.log(`   • GET /api/cout-matiere        - Coût matière détaillé`);
    console.log(`   • GET /api/gaspillage          - Analyse gaspillage`);
    console.log(`   • GET /api/performance-categories - Performance catégories`);
    console.log(`   • GET /api/evolution-ca        - Évolution CA (graphiques)`);
    console.log(`   • GET /api/alertes-stock       - Alertes stock`);
    console.log(`\n🔍 Routes de diagnostic:`);
    console.log(`   • GET /health, /api/health     - Statut serveur`);
    console.log(`   • GET /api/test                - Test API`);
    console.log(`   • GET /                        - Informations API`);
});