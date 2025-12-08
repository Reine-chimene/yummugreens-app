import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Alert, Spinner, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { dashboardAPI, healthAPI } from '../Services/api';

const Dashboard = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [healthData, setHealthData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Séparez les useEffect pour éviter l'erreur
  useEffect(() => {
    fetchDashboardData();
  }, []); // Tableau de dépendances vide et constant

  useEffect(() => {
    fetchHealthData();
  }, []); // Tableau de dépendances vide et constant

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await dashboardAPI.getDashboardData();
      setDashboardData(response.data.data);
      setError(null);
    } catch (err) {
      setError('Erreur lors du chargement des données du tableau de bord');
      console.error('Dashboard error:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchHealthData = async () => {
    try {
      const response = await healthAPI.getHealth();
      setHealthData(response.data);
    } catch (err) {
      console.error('Health check error:', err);
      // En cas d'erreur, essayez la route alternative
      try {
        const response = await healthAPI.getHealthAPI();
        setHealthData(response.data);
      } catch (secondErr) {
        console.error('Health API check also failed:', secondErr);
        setHealthData({
          database_connected: false,
          db_status: 'ERREUR CONNEXION',
          message: 'Impossible de contacter le serveur'
        });
      }
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XAF'
    }).format(amount || 0);
  };

  if (loading) {
    return (
      <Container className="d-flex justify-content-center align-items-center" style={{height: '50vh'}}>
        <Spinner animation="border" role="status" variant="primary">
          <span className="visually-hidden">Chargement...</span>
        </Spinner>
      </Container>
    );
  }

  return (
    <Container fluid className="py-4">
      {/* En-tête */}
      <Row className="mb-4">
        <Col>
          <h1 className="text-white text-center">Tableau de Bord</h1>
          <p className="text-white text-center opacity-75">
            Vue d'ensemble en temps réel de votre restaurant
          </p>
        </Col>
      </Row>

      {/* Statut base de données */}
      <Row className="mb-3">
        <Col>
          <Alert variant={healthData?.database_connected ? 'success' : 'warning'} className="custom-card">
            <strong>
              {healthData?.database_connected ? '✅ Base de données connectée' : '⚠️ Vérification connexion en cours...'}
            </strong>
            <br />
            <small>Statut: {healthData?.db_status || 'En cours...'} | Dernière vérification: {new Date().toLocaleTimeString()}</small>
          </Alert>
        </Col>
      </Row>

      {/* Alertes erreur */}
      {error && (
        <Row className="mb-3">
          <Col>
            <Alert variant="warning" className="custom-card">
              ⚠️ {error}
            </Alert>
          </Col>
        </Row>
      )}

      {/* KPI Cards */}
      <Row className="g-3 mb-4">
        <Col md={3} sm={6}>
          <Card className="kpi-card primary h-100">
            <Card.Body className="text-center">
              <div className="kpi-value">
                {formatCurrency(dashboardData?.ca_jour)}
              </div>
              <div className="kpi-label">💰 CA Aujourd'hui</div>
            </Card.Body>
          </Card>
        </Col>

        <Col md={3} sm={6}>
          <Card className="kpi-card success h-100">
            <Card.Body className="text-center">
              <div className="kpi-value">
                {dashboardData?.nb_commandes || 0}
              </div>
              <div className="kpi-label">🛒 Commandes</div>
            </Card.Body>
          </Card>
        </Col>

        <Col md={3} sm={6}>
          <Card className="kpi-card warning h-100">
            <Card.Body className="text-center">
              <div className="kpi-value">
                {dashboardData?.nb_alertes || 0}
              </div>
              <div className="kpi-label">⚠️ Alertes Stock</div>
            </Card.Body>
          </Card>
        </Col>

        <Col md={3} sm={6}>
          <Card className="kpi-card info h-100">
            <Card.Body className="text-center">
              <div className="kpi-value">
                {dashboardData?.top_plats?.length || 0}
              </div>
              <div className="kpi-label">🍽️ Plats Vendus</div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Contenu principal */}
      <Row className="g-4">
        {/* Top Plats du Jour */}
        <Col lg={6}>
          <Card className="custom-card h-100">
            <Card.Header>
              <h5 className="mb-0">🏆 Top 5 Plats du Jour</h5>
            </Card.Header>
            <Card.Body>
              {dashboardData?.top_plats && dashboardData.top_plats.length > 0 ? (
                <div>
                  {dashboardData.top_plats.map((plat, index) => (
                    <div key={plat.code} className="d-flex justify-content-between align-items-center py-2 border-bottom">
                      <div className="d-flex align-items-center">
                        <span className="badge bg-primary me-2">{index + 1}</span>
                        <div>
                          <strong>{plat.designation}</strong>
                          <br />
                          <small className="text-muted">{formatCurrency(plat.chiffre_affaires)}</small>
                        </div>
                      </div>
                      <div>
                        <span className="badge bg-success">{plat.quantite_vendue} ventes</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <Alert variant="info" className="mb-0">
                  <strong>Aucune vente aujourd'hui</strong>
                  <br />
                  <small>Les données seront affichées après les premières ventes</small>
                </Alert>
              )}
            </Card.Body>
          </Card>
        </Col>

        {/* Actions rapides */}
        <Col lg={6}>
          <Card className="custom-card h-100">
            <Card.Header>
              <h5 className="mb-0">🚀 Accès Rapide</h5>
            </Card.Header>
            <Card.Body>
              <Row className="g-2">
                <Col sm={6}>
                  <Button as={Link} to="/ventes" variant="outline-primary" className="w-100 mb-2">
                    📊 Analyse Ventes
                  </Button>
                </Col>
                <Col sm={6}>
                  <Button as={Link} to="/marges" variant="outline-success" className="w-100 mb-2">
                    💵 Marges & Rentabilité
                  </Button>
                </Col>
                <Col sm={6}>
                  <Button as={Link} to="/stocks" variant="outline-warning" className="w-100 mb-2">
                    📦 Gestion Stocks
                  </Button>
                </Col>
                <Col sm={6}>
                  <Button as={Link} to="/analytics" variant="outline-info" className="w-100 mb-2">
                    📈 Analytics
                  </Button>
                </Col>
              </Row>
              
              <hr />
              
              <div className="text-center">
                <small className="text-muted">
                  Données en temps réel depuis la base de données
                  <br />
                  <strong>Source: {dashboardData?.source === 'base_de_donnees' ? 'Base de données' : 'Mockées'}</strong>
                </small>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Boutons d'action */}
      <Row className="mt-4">
        <Col className="text-center">
          <Button 
            variant="light" 
            className="me-2"
            onClick={fetchDashboardData}
          >
            🔄 Actualiser
          </Button>
          <Button 
            variant="outline-light"
            onClick={fetchHealthData}
          >
            🔍 Vérifier Connexion
          </Button>
        </Col>
      </Row>
    </Container>
  );
};

export default Dashboard;