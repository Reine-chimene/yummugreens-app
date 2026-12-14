# YummuGreens – tableaux de bord pour un restaurant

Application de suivi d'activité pour un restaurant : chiffre d'affaires, ventes, stocks, marges et analyses, présentés dans des tableaux de bord.

L'API lit les données directement dans la base SQL Server du logiciel de gestion du restaurant (factures, articles, stocks) et les expose au frontend React.

## Stack

| Partie | Technologies |
|---|---|
| Frontend (`src/`) | React |
| API (`server.js`, `routes/`, `controllers/`) | Node.js, Express, SQL Server (`mssql`), JWT, bcryptjs, Helmet |

## Pages

Tableau de bord, Ventes, Stocks, Marges, Analyses.

## Lancer en local

```bash
npm install
node server.js   # API
npm start        # frontend React
```

Le fichier de connexion `config/database.js` n'est pas versionné : il faut le créer avec les accès à la base SQL Server avant de lancer l'API.
