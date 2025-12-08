import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Table, Alert, Spinner, Button, Form, Badge } from 'react-bootstrap';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { analyticsAPI } from '../Services/api';

const Analytics = () => {
  const [evolutionData, setEvolutionData] = useState([]);
  const [categoriesData, setCategoriesData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [jours, setJours] = useState(30);

  useEffect(() => {
    fetchAnalyticsData();
  }, [jours]);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      
      // Évolution CA
      const evolutionResponse = await analyticsAPI.getEvolutionCA(jours);
      setEvolutionData(evolutionResponse.data.data);

      // Performance catégories
      const categoriesResponse = await analyticsAPI.getPerformanceCategories();
      setCategoriesData(categoriesResponse.data.data);

    } catch (err) {
      console.error('Erreur analytics:', err);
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

  // Couleurs pour le graphique camembert
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

  return (
    <Container fluid className="py-4">
      <Row className="mb-4">
        <Col>
          <h1 className="text-white text-center">📈 Analytics & Rapports</h1>
          <p className="text-white text-center opacity-75">
            Analyses avancées et tendances
          </p>
        </Col>
      </Row>

      {/* Filtres */}
      <Card className="custom-card mb-4">
        <Card.Body>
          <Row className="g-3 align-items-end">
            <Col md={6}>
              <Form.Label>Période d'analyse (jours)</Form.Label>
              <Form.Select value={jours} onChange={(e) => setJours(parseInt(e.target.value))}>
                <option value={7}>7 derniers jours</option>
                <option value={30}>30 derniers jours</option>
                <option value={90}>3 derniers mois</option>
                <option value={180}>6 derniers mois</option>
              </Form.Select>
            </Col>
            <Col md={6}>
              <Button onClick={fetchAnalyticsData} className="w-100">
                🔄 Actualiser les graphiques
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
          {/* Graphique Évolution CA */}
          <Row className="g-4 mb-4">
            <Col>
              <Card className="custom-card">
                <Card.Header>
                  <h5 className="mb-0">📈 Évolution du Chiffre d'Affaires</h5>
                </Card.Header>
                <Card.Body>
                  {evolutionData.length > 0 ? (
                    <div style={{ height: '400px' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={evolutionData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis 
                            dataKey="date" 
                            tickFormatter={(value) => new Date(value).toLocaleDateString('fr-FR')}
                          />
                          <YAxis 
                            tickFormatter={(value) => `${(value/1000).toFixed(0)}k`}
                          />
                          <Tooltip 
                            formatter={(value) => [formatCurrency(value), 'CA']}
                            labelFormatter={(label) => `Date: ${new Date(label).toLocaleDateString('fr-FR')}`}
                          />
                          <Legend />
                          <Line 
                            type="monotone" 
                            dataKey="chiffre_affaires" 
                            stroke="#8884d8" 
                            strokeWidth={3}
                            name="Chiffre d'Affaires"
                            dot={{ fill: '#8884d8', strokeWidth: 2, r: 4 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <Alert variant="info" className="mb-0">
                      Aucune donnée disponible pour la période sélectionnée
                    </Alert>
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>

          <Row className="g-4">
            {/* Performance par Catégorie */}
            <Col lg={6}>
              <Card className="custom-card h-100">
                <Card.Header>
                  <h5 className="mb-0">🍽️ Performance par Catégorie</h5>
                </Card.Header>
                <Card.Body>
                  {categoriesData.length > 0 ? (
                    <div style={{ height: '300px' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={categoriesData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            label={({ categorie, pourcentage_ca }) => `${categorie}: ${pourcentage_ca.toFixed(1)}%`}
                            outerRadius={80}
                            fill="#8884d8"
                            dataKey="chiffre_affaires"
                            nameKey="categorie"
                          >
                            {categoriesData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value) => [formatCurrency(value), 'CA']} />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <Alert variant="info" className="mb-0">
                      Aucune donnée de catégorie disponible
                    </Alert>
                  )}
                </Card.Body>
              </Card>
            </Col>

            {/* Détail Catégories */}
            <Col lg={6}>
              <Card className="custom-card h-100">
                <Card.Header>
                  <h5 className="mb-0">📊 Détail des Catégories</h5>
                </Card.Header>
                <Card.Body>
                  {categoriesData.length > 0 ? (
                    <div className="table-responsive">
                      <Table className="table-custom">
                        <thead>
                          <tr>
                            <th>Catégorie</th>
                            <th className="text-end">CA</th>
                            <th className="text-end">Part</th>
                            <th className="text-end">Ventes</th>
                          </tr>
                        </thead>
                        <tbody>
                          {categoriesData.map((categorie) => (
                            <tr key={categorie.categorie}>
                              <td>
                                <strong>{categorie.categorie}</strong>
                              </td>
                              <td className="text-end">
                                {formatCurrency(categorie.chiffre_affaires)}
                              </td>
                              <td className="text-end">
                                <Badge bg="primary">
                                  {categorie.pourcentage_ca?.toFixed(1)}%
                                </Badge>
                              </td>
                              <td className="text-end">
                                {categorie.quantite_vendue}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </div>
                  ) : (
                    <Alert variant="info" className="mb-0">
                      Aucune donnée de catégorie disponible
                    </Alert>
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Statistiques globales */}
          <Row className="mt-4">
            <Col>
              <Card className="custom-card">
                <Card.Header>
                  <h5 className="mb-0">📋 Statistiques Globales</h5>
                </Card.Header>
                <Card.Body>
                  <Row className="text-center">
                    <Col md={2}>
                      <div className="kpi-value text-primary">
                        {evolutionData.length}
                      </div>
                      <div className="kpi-label">Jours analysés</div>
                    </Col>
                    <Col md={2}>
                      <div className="kpi-value text-success">
                        {formatCurrency(evolutionData.reduce((sum, day) => sum + (day.chiffre_affaires || 0), 0))}
                      </div>
                      <div className="kpi-label">CA Total Période</div>
                    </Col>
                    <Col md={2}>
                      <div className="kpi-value text-info">
                        {categoriesData.length}
                      </div>
                      <div className="kpi-label">Catégories</div>
                    </Col>
                    <Col md={2}>
                      <div className="kpi-value text-warning">
                        {evolutionData.reduce((sum, day) => sum + (day.nb_commandes || 0), 0)}
                      </div>
                      <div className="kpi-label">Commandes Total</div>
                    </Col>
                    <Col md={2}>
                      <div className="kpi-value text-secondary">
                        {categoriesData.reduce((sum, cat) => sum + (cat.quantite_vendue || 0), 0)}
                      </div>
                      <div className="kpi-label">Plats Vendus</div>
                    </Col>
                    <Col md={2}>
                      <div className="kpi-value text-danger">
                        {categoriesData[0]?.categorie || '-'}
                      </div>
                      <div className="kpi-label">Catégorie Leader</div>
                    </Col>
                  </Row>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </>
      )}
    </Container>
  );
};

export default Analytics;