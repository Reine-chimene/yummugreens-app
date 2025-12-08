import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Table, Alert, Spinner, Button, Form } from 'react-bootstrap';
import { analyticsAPI } from '../Services/api';

const Ventes = () => {
  const [caData, setCaData] = useState(null);
  const [platsPlusVendus, setPlatsPlusVendus] = useState([]);
  const [platsMoinsVendus, setPlatsMoinsVendus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [periode, setPeriode] = useState('jour');
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin] = useState('');

  useEffect(() => {
    fetchVentesData();
  }, [periode, dateDebut, dateFin]);

  const fetchVentesData = async () => {
    try {
      setLoading(true);
      
      // CA par période
      const caResponse = await analyticsAPI.getCAPeriode(periode, dateDebut, dateFin);
      setCaData(caResponse.data.data);

      // Plats plus vendus
      const plusResponse = await analyticsAPI.getPlatsVendus('plus', 10, dateDebut, dateFin);
      setPlatsPlusVendus(plusResponse.data.data);

      // Plats moins vendus
      const moinsResponse = await analyticsAPI.getPlatsVendus('moins', 10, dateDebut, dateFin);
      setPlatsMoinsVendus(moinsResponse.data.data);

    } catch (err) {
      console.error('Erreur ventes:', err);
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

  const formatPercentage = (value) => {
    return `${value > 0 ? '+' : ''}${value?.toFixed(1)}%`;
  };

  return (
    <Container fluid className="py-4">
      <Row className="mb-4">
        <Col>
          <h1 className="text-white text-center">💰 Analyse des Ventes</h1>
          <p className="text-white text-center opacity-75">
            Performance commerciale et analyse des plats
          </p>
        </Col>
      </Row>

      {/* Filtres */}
      <Card className="custom-card mb-4">
        <Card.Body>
          <Row className="g-3 align-items-end">
            <Col md={3}>
              <Form.Label>Période</Form.Label>
              <Form.Select value={periode} onChange={(e) => setPeriode(e.target.value)}>
                <option value="jour">Aujourd'hui</option>
                <option value="semaine">Cette semaine</option>
                <option value="mois">Ce mois</option>
                <option value="annee">Cette année</option>
                <option value="personnalise">Personnalisée</option>
              </Form.Select>
            </Col>
            
            {periode === 'personnalise' && (
              <>
                <Col md={3}>
                  <Form.Label>Date début</Form.Label>
                  <Form.Control 
                    type="date" 
                    value={dateDebut}
                    onChange={(e) => setDateDebut(e.target.value)}
                  />
                </Col>
                <Col md={3}>
                  <Form.Label>Date fin</Form.Label>
                  <Form.Control 
                    type="date" 
                    value={dateFin}
                    onChange={(e) => setDateFin(e.target.value)}
                  />
                </Col>
              </>
            )}
            
            <Col md={periode === 'personnalise' ? 3 : 9}>
              <Button onClick={fetchVentesData} className="w-100">
                🔄 Actualiser
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {loading ? (
        <div className="loader-container">
          <Spinner animation="border" variant="primary" />
        </div>
      ) : (
        <>
          {/* KPI Chiffre d'Affaires */}
          {caData && (
            <Row className="g-3 mb-4">
              <Col md={4}>
                <Card className="kpi-card primary h-100">
                  <Card.Body className="text-center">
                    <div className="kpi-value">
                      {formatCurrency(caData.periode_actuelle?.ca_total)}
                    </div>
                    <div className="kpi-label">CA Période Actuelle</div>
                    <small>{caData.periode_actuelle?.nb_commandes} commandes</small>
                  </Card.Body>
                </Card>
              </Col>
              
              <Col md={4}>
                <Card className="kpi-card info h-100">
                  <Card.Body className="text-center">
                    <div className="kpi-value">
                      {formatCurrency(caData.periode_comparaison?.ca_total)}
                    </div>
                    <div className="kpi-label">CA Période Précédente</div>
                    <small>{caData.periode_comparaison?.nb_commandes} commandes</small>
                  </Card.Body>
                </Card>
              </Col>
              
              <Col md={4}>
                <Card className={`kpi-card ${caData.variation_ca >= 0 ? 'success' : 'danger'} h-100`}>
                  <Card.Body className="text-center">
                    <div className="kpi-value">
                      {formatPercentage(caData.variation_ca)}
                    </div>
                    <div className="kpi-label">Variation CA</div>
                    <small>vs période précédente</small>
                  </Card.Body>
                </Card>
              </Col>
            </Row>
          )}

          <Row className="g-4">
            {/* Plats les plus vendus */}
            <Col lg={6}>
              <Card className="custom-card h-100">
                <Card.Header>
                  <h5 className="mb-0">🏆 Top 10 Plats les Plus Vendus</h5>
                </Card.Header>
                <Card.Body>
                  {platsPlusVendus.length > 0 ? (
                    <div className="table-responsive">
                      <Table className="table-custom">
                        <thead>
                          <tr>
                            <th>#</th>
                            <th>Plat</th>
                            <th className="text-end">Quantité</th>
                            <th className="text-end">CA</th>
                          </tr>
                        </thead>
                        <tbody>
                          {platsPlusVendus.map((plat, index) => (
                            <tr key={plat.code}>
                              <td><strong>{index + 1}</strong></td>
                              <td>{plat.designation}</td>
                              <td className="text-end">
                                <span className="badge bg-success">{plat.quantite_vendue}</span>
                              </td>
                              <td className="text-end">{formatCurrency(plat.chiffre_affaires)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </div>
                  ) : (
                    <Alert variant="info" className="mb-0">
                      Aucune donnée de vente disponible
                    </Alert>
                  )}
                </Card.Body>
              </Card>
            </Col>

            {/* Plats les moins vendus */}
            <Col lg={6}>
              <Card className="custom-card h-100">
                <Card.Header>
                  <h5 className="mb-0">📉 Top 10 Plats les Moins Vendus</h5>
                </Card.Header>
                <Card.Body>
                  {platsMoinsVendus.length > 0 ? (
                    <div className="table-responsive">
                      <Table className="table-custom">
                        <thead>
                          <tr>
                            <th>#</th>
                            <th>Plat</th>
                            <th className="text-end">Quantité</th>
                            <th className="text-end">CA</th>
                          </tr>
                        </thead>
                        <tbody>
                          {platsMoinsVendus.map((plat, index) => (
                            <tr key={plat.code}>
                              <td><strong>{index + 1}</strong></td>
                              <td>{plat.designation}</td>
                              <td className="text-end">
                                <span className="badge bg-warning">{plat.quantite_vendue}</span>
                              </td>
                              <td className="text-end">{formatCurrency(plat.chiffre_affaires)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </div>
                  ) : (
                    <Alert variant="info" className="mb-0">
                      Aucune donnée de vente disponible
                    </Alert>
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </>
      )}
    </Container>
  );
};

export default Ventes;