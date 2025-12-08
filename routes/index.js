const express = require('express');
const dashboardRoutes = require('./Dashboard.js');

const router = express.Router();

router.use('/dashboard', dashboardRoutes);

module.exports = router;