import express from 'express';
import { 
    getVentesParPeriode, 
    getTopPlats, 
    getPlatsMoinsVendus 
} from '../controllers/ventesController.js';

const router = express.Router();

router.get('/', getVentesParPeriode);
router.get('/top-plats', getTopPlats);
router.get('/plats-moins-vendus', getPlatsMoinsVendus);

export default router;