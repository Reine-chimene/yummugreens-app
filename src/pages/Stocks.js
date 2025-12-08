import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Table, Alert, Spinner, Button, Badge } from 'react-bootstrap';
import { stocksAPI, analyticsAPI } from '../Services/api';

const Stocks = () => {
  const [alertesStock, setAlertesStock] = useState([]);
  const [gaspillageData, setGaspillageData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStocksData();
  }, []);

  const fetchStocksData = async () => {
    try {
      setLoading(true);
      
      // Alertes stock
      const alertesResponse = await stocksAPI.getAlertesStock();
      setAlertesStock(alertesResponse.data.data);

      // Gaspillage
      const gaspillageResponse = await analyticsAPI.getGaspillage();
      setGaspillageData(gaspillageResponse.data.data);

    } catch (err) {
      console.error('Erreur stocks:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XAF'
    }).format(amount || 0);
  };

  const getNiveauAlerteColor = (niveau) => {
    switch (niveau) {
      case 'CRITIQUE': return 'danger';
      case 'ALERTE': return 'warning';
      default: return 'secondary';
    }
  };

  return (
    <Container fluid className="py-4">
      <Row className="mb-4">
        <Col>
          <h1 className="text-white text-center">📦 Gestion des Stocks</h1>
          <p className="text-white text-center opacity-75">
            Niveaux de stock, alertes rupture et gaspillage
          </p>
        </Col>
      </Row>

      {loading ? (
        <div className="loader-container">
          <Spinner animation="border" variant="primary" />
        </div>
      ) : (
        <>
          {/* Alertes Stock */}
          <Row className="g-4 mb-4">
            <Col lg={6}>
              <Card className="custom-card h-100">
                <Card.Header>
                  <h5 className="mb-0">⚠️ Alertes Rupture de Stock</h5>
                </Card.Header>
                <Card.Body>
                  {alertesStock.length > 0 ? (
                    <div className="table-responsive">
                      <Table className="table-custom">
                        <thead>
                          <tr>
                            <th>Produit</th>
                            <th className="text-end">Stock Actuel</th>
                            <th className="text-end">Seuil Min</th>
                            <th>Niveau</th>
                            <th className="text-end">Valeur</th>
                          </tr>
                        </thead>
                        <tbody>
                          {alertesStock.map((produit) => (
                            <tr key={produit.code}>
                              <td>
                                <strong>{produit.designation}</strong>
                              </td>
                              <td className="text-end">
                                <strong>{produit.stock_actuel}</strong>
                              </td>
                              <td className="text-end">{produit.seuil_minimal}</td>
                              <td>
                                <Badge bg={getNiveauAlerteColor(produit.niveau_alerte)}>
                                  {produit.niveau_alerte}
                                </Badge>
                              </td>
                              <td className="text-end">
                                {formatCurrency(produit.valeur_stock)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </div>
                  ) : (
                    <Alert variant="success" className="mb-0">
                      <strong>✅ Aucune alerte de stock</strong>
                      <br />
                      <small>Tous les produits sont suffisamment approvisionnés</small>
                    </Alert>
                  )}
                </Card.Body>
              </Card>
            </Col>

            {/* Analyse Gaspillage */}
            <Col lg={6}>
              <Card className="custom-card h-100">
                <Card.Header>
                  <h5 className="mb-0">🗑️ Analyse du Gaspillage</h5>
                </Card.Header>
                <Card.Body>
                  {gaspillageData?.details?.length > 0 ? (
                    <>
                      <Alert variant="warning" className="mb-3">
                        <strong>Coût total du gaspillage: {formatCurrency(gaspillageData.total_gaspillage)}</strong>
                        <br />
                        <small>{gaspillageData.details.length} produits gaspillés</small>
                      </Alert>

                      <div className="table-responsive">
                        <Table className="table-custom">
                          <thead>
                            <tr>
                              <th>Produit</th>
                              <th className="text-end">Quantité</th>
                              <th className="text-end">Coût</th>
                            </tr>
                          </thead>
                          <tbody>
                            {gaspillageData.details.slice(0, 8).map((produit) => (
                              <tr key={produit.code}>
                                <td>{produit.designation}</td>
                                <td className="text-end">
                                  <Badge bg="warning">{produit.quantite_gaspillee}</Badge>
                                </td>
                                <td className="text-end">
                                  <strong>{formatCurrency(produit.cout_gaspillage)}</strong>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </Table>
                      </div>
                    </>
                  ) : (
                    <Alert variant="success" className="mb-0">
                      <strong>✅ Aucun gaspillage enregistré</strong>
                      <br />
                      <small>Excellent gestion des stocks !</small>
                    </Alert>
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Statistiques résumées */}
          <Row>
            <Col>
              <Card className="custom-card">
                <Card.Header>
                  <h5 className="mb-0">📊 Résumé Stocks</h5>
                </Card.Header>
                <Card.Body>
                  <Row className="text-center">
                    <Col md={3}>
                      <div className="kpi-value text-primary">
                        {alertesStock.filter(p => p.niveau_alerte === 'CRITIQUE').length}
                      </div>
                      <div className="kpi-label">Alertes Critiques</div>
                    </Col>
                    <Col md={3}>
                      <div className="kpi-value text-warning">
                        {alertesStock.filter(p => p.niveau_alerte === 'ALERTE').length}
                      </div>
                      <div className="kpi-label">Alertes Normales</div>
                    </Col>
                    <Col md={3}>
                      <div className="kpi-value text-success">
                        {gaspillageData?.details?.length || 0}
                      </div>
                      <div className="kpi-label">Produits Gaspillés</div>
                    </Col>
                    <Col md={3}>
                      <div className="kpi-value text-danger">
                        {formatCurrency(gaspillageData?.total_gaspillage || 0)}
                      </div>
                      <div className="kpi-label">Coût Gaspillage</div>
                    </Col>
                  </Row>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Bouton actualisation */}
          <Row className="mt-4">
            <Col className="text-center">
              <Button onClick={fetchStocksData} variant="light">
                🔄 Actualiser les données
              </Button>
            </Col>
          </Row>
        </>
      )}
    </Container>
  );
};

export default Stocks;