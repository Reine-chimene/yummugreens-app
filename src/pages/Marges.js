import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Table, Alert, Spinner, Button, Form, Badge, Accordion } from 'react-bootstrap';
import { analyticsAPI } from '../Services/api';

const Marges = () => {
  const [margesData, setMargesData] = useState(null);
  const [coutMatiereData, setCoutMatiereData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin] = useState('');
  const [selectedPlat, setSelectedPlat] = useState(null);

  useEffect(() => {
    fetchMargesData();
  }, []);

  const fetchMargesData = async () => {
    try {
      setLoading(true);
      
      // Marges des plats
      const margesResponse = await analyticsAPI.getMargesPlats(dateDebut, dateFin);
      setMargesData(margesResponse.data.data);

      // Coût matière détaillé
      const coutResponse = await analyticsAPI.getCoutMatiere();
      setCoutMatiereData(coutResponse.data.data);

    } catch (err) {
      console.error('Erreur marges:', err);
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

  const getMargeColor = (tauxMarge) => {
    if (tauxMarge >= 60) return 'success';
    if (tauxMarge >= 40) return 'primary';
    if (tauxMarge >= 20) return 'warning';
    return 'danger';
  };

  const handleShowDetails = (plat) => {
    setSelectedPlat(plat);
  };

  return (
    <Container fluid className="py-4">
      <Row className="mb-4">
        <Col>
          <h1 className="text-white text-center">💵 Analyse de Rentabilité</h1>
          <p className="text-white text-center opacity-75">
            Performance financière de vos plats
          </p>
        </Col>
      </Row>

      {/* Filtres */}
      <Card className="custom-card mb-4">
        <Card.Body>
          <Row className="g-3 align-items-end">
            <Col md={4}>
              <Form.Label>Période analyse</Form.Label>
              <Form.Control 
                type="date" 
                value={dateDebut}
                onChange={(e) => setDateDebut(e.target.value)}
                placeholder="Date début"
              />
            </Col>
            <Col md={4}>
              <Form.Label>&nbsp;</Form.Label>
              <Form.Control 
                type="date" 
                value={dateFin}
                onChange={(e) => setDateFin(e.target.value)}
                placeholder="Date fin"
              />
            </Col>
            <Col md={4}>
              <Button onClick={fetchMargesData} className="w-100" variant="primary">
                📊 Analyser la Rentabilité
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
          {/* Résumé Rentabilité */}
          {margesData?.statistiques && (
            <Row className="g-3 mb-4">
              <Col md={3}>
                <Card className="kpi-card success h-100">
                  <Card.Body className="text-center">
                    <div className="kpi-value">
                      {formatCurrency(margesData.statistiques.marge_totale)}
                    </div>
                    <div className="kpi-label">Bénéfice Total</div>
                    <small>Marge brute sur la période</small>
                  </Card.Body>
                </Card>
              </Col>
              <Col md={3}>
                <Card className="kpi-card primary h-100">
                  <Card.Body className="text-center">
                    <div className="kpi-value">
                      {formatCurrency(margesData.statistiques.ca_total)}
                    </div>
                    <div className="kpi-label">Chiffre d'Affaires</div>
                    <small>Total des ventes</small>
                  </Card.Body>
                </Card>
              </Col>
              <Col md={3}>
                <Card className="kpi-card info h-100">
                  <Card.Body className="text-center">
                    <div className="kpi-value">
                      {margesData.statistiques.nombre_plats}
                    </div>
                    <div className="kpi-label">Plats Vendus</div>
                    <small>Nombre de références</small>
                  </Card.Body>
                </Card>
              </Col>
              <Col md={3}>
                <Card className="kpi-card warning h-100">
                  <Card.Body className="text-center">
                    <div className="kpi-value">
                      {margesData.statistiques.taux_marge_moyen?.toFixed(1)}%
                    </div>
                    <div className="kpi-label">Rentabilité Moyenne</div>
                    <small>Taux de marge moyen</small>
                  </Card.Body>
                </Card>
              </Col>
            </Row>
          )}

          {/* Plats les Plus Rentables */}
          <Row className="g-4 mb-4">
            <Col lg={6}>
              <Card className="custom-card h-100">
                <Card.Header className="bg-success text-white">
                  <h5 className="mb-0">⭐ Plats les Plus Rentables</h5>
                </Card.Header>
                <Card.Body>
                  {margesData?.plus_rentables?.length > 0 ? (
                    <div className="table-responsive">
                      <Table className="table-custom">
                        <thead>
                          <tr>
                            <th>Plat</th>
                            <th className="text-end">Bénéfice</th>
                            <th className="text-end">Rentabilité</th>
                          </tr>
                        </thead>
                        <tbody>
                          {margesData.plus_rentables.map((plat, index) => (
                            <tr key={plat.code}>
                              <td>
                                <div>
                                  <strong>#{index + 1} {plat.designation}</strong>
                                  <br />
                                  <small className="text-muted">
                                    Ventes: {plat.quantite_vendue} | 
                                    CA: {formatCurrency(plat.chiffre_affaires)}
                                  </small>
                                </div>
                              </td>
                              <td className="text-end">
                                <Badge bg="success" className="fs-6">
                                  {formatCurrency(plat.marge_brute)}
                                </Badge>
                              </td>
                              <td className="text-end">
                                <Badge bg={getMargeColor(plat.taux_marge)} className="fs-6">
                                  {plat.taux_marge?.toFixed(1)}%
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </div>
                  ) : (
                    <Alert variant="info" className="mb-0">
                      Aucune donnée de rentabilité disponible
                    </Alert>
                  )}
                </Card.Body>
              </Card>
            </Col>

            {/* Plats les Moins Rentables */}
            <Col lg={6}>
              <Card className="custom-card h-100">
                <Card.Header className="bg-warning text-dark">
                  <h5 className="mb-0">📉 Plats les Moins Rentables</h5>
                </Card.Header>
                <Card.Body>
                  {margesData?.moins_rentables?.length > 0 ? (
                    <div className="table-responsive">
                      <Table className="table-custom">
                        <thead>
                          <tr>
                            <th>Plat</th>
                            <th className="text-end">Bénéfice</th>
                            <th className="text-end">Rentabilité</th>
                          </tr>
                        </thead>
                        <tbody>
                          {margesData.moins_rentables.map((plat, index) => (
                            <tr key={plat.code}>
                              <td>
                                <div>
                                  <strong>#{index + 1} {plat.designation}</strong>
                                  <br />
                                  <small className="text-muted">
                                    Ventes: {plat.quantite_vendue} | 
                                    CA: {formatCurrency(plat.chiffre_affaires)}
                                  </small>
                                </div>
                              </td>
                              <td className="text-end">
                                <Badge bg="warning" className="fs-6">
                                  {formatCurrency(plat.marge_brute)}
                                </Badge>
                              </td>
                              <td className="text-end">
                                <Badge bg={getMargeColor(plat.taux_marge)} className="fs-6">
                                  {plat.taux_marge?.toFixed(1)}%
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </div>
                  ) : (
                    <Alert variant="info" className="mb-0">
                      Aucune donnée de rentabilité disponible
                    </Alert>
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* NOUVELLE SECTION : Coût matière première par plat */}
          <Row className="g-4 mb-4">
            <Col>
              <Card className="custom-card">
                <Card.Header className="bg-info text-white">
                  <h5 className="mb-0">🧮 Coût Matière Première par Plat (Détail Ingrédients)</h5>
                </Card.Header>
                <Card.Body>
                  {coutMatiereData.length > 0 ? (
                    <Accordion>
                      {coutMatiereData.map((plat, index) => (
                        <Accordion.Item key={plat.nom_plat} eventKey={index.toString()}>
                          <Accordion.Header>
                            <div className="d-flex justify-content-between w-100 me-3">
                              <div>
                                <strong>{plat.nom_plat}</strong>
                                <Badge bg="light" text="dark" className="ms-2">
                                  {plat.ingredients.length} ingrédients
                                </Badge>
                              </div>
                              <div className="text-end">
                                <span className="me-3">
                                  Prix vente: <strong>{formatCurrency(plat.prix_vente)}</strong>
                                </span>
                                <span className="me-3">
                                  Coût matières: <strong>{formatCurrency(plat.cout_total)}</strong>
                                </span>
                                <span>
                                  Marge: 
                                  <Badge bg={getMargeColor(plat.taux_marge)} className="ms-1">
                                    {formatCurrency(plat.marge_theorique)} ({plat.taux_marge?.toFixed(1)}%)
                                  </Badge>
                                </span>
                              </div>
                            </div>
                          </Accordion.Header>
                          <Accordion.Body>
                            {/* Détail des ingrédients */}
                            <Card className="bg-light">
                              <Card.Header>
                                <h6 className="mb-0">📋 Composition détaillée</h6>
                              </Card.Header>
                              <Card.Body>
                                <Table striped bordered size="sm">
                                  <thead className="table-dark">
                                    <tr>
                                      <th>Ingrédient</th>
                                      <th className="text-center">Quantité</th>
                                      <th className="text-end">Prix Unitaire</th>
                                      <th className="text-end">Coût Ingrédient</th>
                                      <th className="text-center">% du Coût Total</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {plat.ingredients.map((ingredient, idx) => (
                                      <tr key={idx}>
                                        <td>{ingredient.ingredient}</td>
                                        <td className="text-center">{ingredient.quantite}</td>
                                        <td className="text-end">{formatCurrency(ingredient.prix_unitaire)}</td>
                                        <td className="text-end">
                                          <strong>{formatCurrency(ingredient.cout_ingredient)}</strong>
                                        </td>
                                        <td className="text-center">
                                          {plat.cout_total > 0 ? 
                                            ((ingredient.cout_ingredient / plat.cout_total) * 100).toFixed(1) + '%' 
                                            : '0%'}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                  <tfoot className="table-active">
                                    <tr>
                                      <td colSpan="3" className="text-end">
                                        <strong>Total coût matière première:</strong>
                                      </td>
                                      <td className="text-end">
                                        <strong>{formatCurrency(plat.cout_total)}</strong>
                                      </td>
                                      <td className="text-center">
                                        <strong>100%</strong>
                                      </td>
                                    </tr>
                                    <tr>
                                      <td colSpan="3" className="text-end">
                                        <strong>Prix de vente:</strong>
                                      </td>
                                      <td className="text-end">
                                        <strong className="text-primary">{formatCurrency(plat.prix_vente)}</strong>
                                      </td>
                                      <td></td>
                                    </tr>
                                    <tr>
                                      <td colSpan="3" className="text-end">
                                        <strong>Marge brute unitaire:</strong>
                                      </td>
                                      <td className="text-end">
                                        <strong className={plat.marge_theorique >= 0 ? "text-success" : "text-danger"}>
                                          {formatCurrency(plat.marge_theorique)}
                                        </strong>
                                      </td>
                                      <td className="text-center">
                                        <Badge bg={getMargeColor(plat.taux_marge)}>
                                          {plat.taux_marge?.toFixed(1)}%
                                        </Badge>
                                      </td>
                                    </tr>
                                  </tfoot>
                                </Table>

                                {/* Résumé visuel de la structure des coûts */}
                                <Row className="mt-3">
                                  <Col md={6}>
                                    <h6>📊 Répartition des coûts</h6>
                                    <div className="d-flex align-items-center mb-2">
                                      <div 
                                        className="bg-success rounded me-2" 
                                        style={{ 
                                          width: `${plat.taux_marge}%`, 
                                          height: '20px' 
                                        }}
                                        title={`Marge: ${plat.taux_marge?.toFixed(1)}%`}
                                      ></div>
                                      <small>Marge ({plat.taux_marge?.toFixed(1)}%)</small>
                                    </div>
                                    <div className="d-flex align-items-center">
                                      <div 
                                        className="bg-danger rounded me-2" 
                                        style={{ 
                                          width: `${100 - plat.taux_marge}%`, 
                                          height: '20px' 
                                        }}
                                        title={`Coût matière: ${(100 - plat.taux_marge)?.toFixed(1)}%`}
                                      ></div>
                                      <small>Coût matière ({(100 - plat.taux_marge)?.toFixed(1)}%)</small>
                                    </div>
                                  </Col>
                                  <Col md={6}>
                                    <h6>💰 Analyse de rentabilité</h6>
                                    <ul className="list-unstyled">
                                      <li>
                                        <strong>Seuil de rentabilité:</strong>{' '}
                                        {plat.marge_theorique > 0 ? '✅ Rentable' : '❌ Non rentable'}
                                      </li>
                                      <li>
                                        <strong>Niveau de marge:</strong>{' '}
                                        <Badge bg={getMargeColor(plat.taux_marge)}>
                                          {plat.taux_marge >= 60 ? 'Excellente' : 
                                           plat.taux_marge >= 40 ? 'Bonne' : 
                                           plat.taux_marge >= 20 ? 'Moyenne' : 'Faible'}
                                        </Badge>
                                      </li>
                                      <li>
                                        <strong>Ratio prix/coût:</strong>{' '}
                                        {plat.cout_total > 0 ? (plat.prix_vente / plat.cout_total).toFixed(2) + 'x' : 'N/A'}
                                      </li>
                                    </ul>
                                  </Col>
                                </Row>
                              </Card.Body>
                            </Card>
                          </Accordion.Body>
                        </Accordion.Item>
                      ))}
                    </Accordion>
                  ) : (
                    <Alert variant="info" className="mb-0">
                      Aucune donnée de coût matière première disponible
                    </Alert>
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Légende Rentabilité */}
          <Row className="mb-4">
            <Col>
              <Card className="custom-card">
                <Card.Body className="text-center">
                  <h6 className="mb-3">📊 Niveaux de Rentabilité</h6>
                  <div className="d-flex justify-content-center flex-wrap gap-2">
                    <Badge bg="success" className="fs-6">≥60% : Excellente</Badge>
                    <Badge bg="primary" className="fs-6">40-60% : Bonne</Badge>
                    <Badge bg="warning" className="fs-6">20-40% : Moyenne</Badge>
                    <Badge bg="danger" className="fs-6">{'<20%'} : À améliorer</Badge>
                  </div>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Recommandations */}
          {margesData?.moins_rentables?.length > 0 && (
            <Row className="mt-4">
              <Col>
                <Card className="custom-card border-warning">
                  <Card.Header className="bg-warning text-dark">
                    <h5 className="mb-0">💡 Recommandations</h5>
                  </Card.Header>
                  <Card.Body>
                    <Row>
                      <Col md={6}>
                        <h6>🔄 Actions Recommandées :</h6>
                        <ul>
                          <li>Revoir les prix des plats peu rentables</li>
                          <li>Optimiser les coûts des ingrédients</li>
                          <li>Promouvoir les plats les plus rentables</li>
                          <li>Renégocier le prix des matières premières coûteuses</li>
                        </ul>
                      </Col>
                      <Col md={6}>
                        <h6>📈 Opportunités :</h6>
                        <ul>
                          <li>{margesData.plus_rentables.length} plats très performants</li>
                          <li>Marge totale: {formatCurrency(margesData.statistiques?.marge_totale)}</li>
                          <li>Taux moyen: {margesData.statistiques?.taux_marge_moyen?.toFixed(1)}%</li>
                          <li>Analyse détaillée des coûts disponible</li>
                        </ul>
                      </Col>
                    </Row>
                  </Card.Body>
                </Card>
              </Col>
            </Row>
          )}

          {/* Bouton actualisation */}
          <Row className="mt-4">
            <Col className="text-center">
              <Button onClick={fetchMargesData} variant="outline-primary" size="lg">
                🔄 Actualiser l'Analyse
              </Button>
            </Col>
          </Row>
        </>
      )}
    </Container>
  );
};

export default Marges;