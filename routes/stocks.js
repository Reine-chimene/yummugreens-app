import express from 'express';
import { 
    getStocksActuels, 
    getAlertesRupture, 
    getCoutMatierePlats 
} from '../controllers/stocksController.js';

const router = express.Router();

router.get('/', getStocksActuels);
router.get('/alertes', getAlertesRupture);
router.get('/cout-matiere', getCoutMatierePlats);

export default router;