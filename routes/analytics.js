import express from 'express';
import { 
    getComparatifPeriodes,
    getTendancesVentes,
    getPourcentageContribution,
    getGaspillage,
    getArticleStar
} from '../controllers/analyticsController.js';

const router = express.Router();

router.get('/comparatif', getComparatifPeriodes);
router.get('/tendances', getTendancesVentes);
router.get('/contribution', getPourcentageContribution);
router.get('/gaspillage', getGaspillage);
router.get('/article-star', getArticleStar);

export default router;