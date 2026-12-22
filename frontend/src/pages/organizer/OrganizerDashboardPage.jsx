import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Container, Form, InputGroup, Row, Table } from 'react-bootstrap';
import { templeService } from '../../services/templeService';
import { bookingService } from '../../services/bookingService';
import { extractErrorMessage, getImageUrl } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import TempleFormModal from '../../components/organizer/TempleFormModal';
import DarshanManagerModal from '../../components/organizer/DarshanManagerModal';
import QrScannerModal from '../../components/common/QrScannerModal';

const OrganizerDashboardPage = () => {
  const [temples, setTemples] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [summary, setSummary] = useState({
    totalTemples: 0,
    totalBookings: 0,
    totalTickets: 0,
    totalRevenue: 0,
    perTempleStats: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [templeFilter, setTempleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [showTempleModal, setShowTempleModal] = useState(false);
  const [editingTemple, setEditingTemple] = useState(null);

  const [showDarshanModal, setShowDarshanModal] = useState(false);
  const [selectedTempleForDarshan, setSelectedTempleForDarshan] = useState(null);

  const { showToast } = useToast();
  const [verifyCode, setVerifyCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifiedPass, setVerifiedPass] = useState(null);
  const [verifyError, setVerifyError] = useState('');
  const [showQrScanner, setShowQrScanner] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [templesRes, bookingsRes] = await Promise.all([
        templeService.getMyTemples(),
        bookingService.getOrganizerBookings(),
      ]);
      setTemples(templesRes.temples || []);
      setBookings(bookingsRes.bookings || []);
      setSummary(
        bookingsRes.summary || {
          totalTemples: 0,
          totalBookings: 0,
          totalTickets: 0,
          totalRevenue: 0,
          perTempleStats: [],
        }
      );
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleOpenCreateTemple = () => {
    setEditingTemple(null);
    setShowTempleModal(true);
  };

  const handleOpenEditTemple = (temple) => {
    setEditingTemple(temple);
    setShowTempleModal(true);
  };

  const handleOpenDarshanModal = (temple) => {
    setSelectedTempleForDarshan(temple);
    setShowDarshanModal(true);
  };

  const handleVerifyPass = async (e) => {
    e.preventDefault();
    if (!verifyCode.trim()) return;
    setVerifying(true);
    setVerifyError('');
    setVerifiedPass(null);
    try {
      const data = await bookingService.verifyPass(verifyCode.trim());
      setVerifiedPass(data.pass);
      showToast(`Verified ${data.pass.bookingId}`, 'success');
    } catch (err) {
      setVerifyError(extractErrorMessage(err));
    } finally {
      setVerifying(false);
    }
  };

  const filteredBookings = bookings.filter((b) => {
    const matchesTemple = !templeFilter || b.temple?._id === templeFilter;
    const matchesStatus = !statusFilter || b.status === statusFilter;
    return matchesTemple && matchesStatus;
  });

  return (
    <>
      <section className="de-page-header py-4">
        <Container className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
          <div>
            <h1 className="font-display fw-bold mb-1">Temple Organizer Dashboard</h1>
            <p className="mb-0 opacity-90">
              Manage your temple profiles, configure Normal &amp; VIP darshan prices, and monitor
              devotee bookings.
            </p>
          </div>
          <Button className="btn-saffron px-4" onClick={handleOpenCreateTemple}>
            <i className="bi bi-plus-lg me-2" /> Add New Temple
          </Button>
        </Container>
      </section>

      <Container className="py-4 py-md-5">
        {error && <Alert variant="danger">{error}</Alert>}

        {loading ? (
          <LoadingSpinner message="Loading organizer workspace..." />
        ) : (
          <>
            {/* KPI Stats */}
            <Row className="g-3 mb-4">
              <Col sm={6} lg={3}>
                <Card className="de-stat-card p-3">
                  <div className="small text-muted fw-semibold">Managed Temples</div>
                  <div className="fs-3 fw-bold">{summary.totalTemples}</div>
                </Card>
              </Col>
              <Col sm={6} lg={3}>
                <Card className="de-stat-card maroon p-3">
                  <div className="small text-muted fw-semibold">Total Bookings</div>
                  <div className="fs-3 fw-bold">{summary.totalBookings}</div>
                </Card>
              </Col>
              <Col sm={6} lg={3}>
                <Card className="de-stat-card gold p-3">
                  <div className="small text-muted fw-semibold">Total Tickets Issued</div>
                  <div className="fs-3 fw-bold">{summary.totalTickets}</div>
                </Card>
              </Col>
              <Col sm={6} lg={3}>
                <Card className="de-stat-card teal p-3">
                  <div className="small text-muted fw-semibold">Total Revenue</div>
                  <div className="fs-3 fw-bold">₹{Number(summary.totalRevenue).toFixed(2)}</div>
                </Card>
              </Col>
            </Row>

            {/* Aggregated Revenue Breakdown Per Temple */}
            {summary.perTempleStats?.length > 0 && (
              <Card className="de-card p-4 mb-4">
                <h5 className="font-display fw-bold mb-3">
                  Per-Temple Booking &amp; Revenue Analytics
                </h5>
                <Table responsive hover className="de-table align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Temple</th>
                      <th>Location</th>
                      <th>Confirmed Bookings</th>
                      <th>Tickets Sold</th>
                      <th>Base Revenue (₹)</th>
                      <th>Total Revenue (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.perTempleStats.map((stat) => (
                      <tr key={stat.templeId}>
                        <td className="fw-semibold">{stat.templeName}</td>
                        <td className="text-muted small">{stat.location}</td>
                        <td>{stat.totalBookings}</td>
                        <td>{stat.totalTickets}</td>
                        <td>₹{Number(stat.baseRevenue).toFixed(2)}</td>
                        <td className="fw-bold" style={{ color: '#1b5e20' }}>
                          ₹{Number(stat.totalRevenue).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card>
            )}

            {/* My Temples Management */}
            <div className="mb-4">
              <h4 className="font-display fw-bold mb-3">My Temples</h4>
              {temples.length === 0 ? (
                <Card className="de-card p-5 text-center">
                  <p className="text-muted mb-3">
                    You haven&apos;t created any temple profiles yet.
                  </p>
                  <div>
                    <Button className="btn-saffron" onClick={handleOpenCreateTemple}>
                      Create Your First Temple
                    </Button>
                  </div>
                </Card>
              ) : (
                <Row className="g-4">
                  {temples.map((temple) => (
                    <Col md={6} key={temple._id}>
                      <Card className="de-card h-100 overflow-hidden">
                        <Row className="g-0 h-100">
                          <Col sm={4}>
                            {temple.images?.length > 0 ? (
                              <img
                                src={getImageUrl(temple.images[0])}
                                alt={temple.name}
                                className="w-100 h-100"
                                style={{ minHeight: 190, objectFit: 'cover' }}
                              />
                            ) : (
                              <div className="de-temple-fallback h-100 rounded-0">
                                <i className="bi bi-bank2 fs-2" />
                              </div>
                            )}
                          </Col>
                          <Col sm={8}>
                            <Card.Body className="d-flex flex-column h-100 p-3">
                              <h5 className="font-display fw-bold mb-1">{temple.name}</h5>
                              <div className="small text-muted mb-1">
                                <i className="bi bi-geo-alt me-1" />
                                {temple.location}
                              </div>
                              <div className="small text-muted mb-2">
                                <i className="bi bi-clock me-1" />
                                {temple.timings}
                              </div>

                              <div className="d-flex flex-wrap gap-1 mb-3">
                                {temple.darshanServices?.length > 0 ? (
                                  temple.darshanServices.map((svc) => (
                                    <Badge
                                      key={svc._id}
                                      bg=""
                                      className={
                                        svc.category === 'VIP' ? 'badge-vip' : 'badge-saffron'
                                      }
                                    >
                                      {svc.category}: ₹{svc.price}
                                      {!svc.isActive && ' (Inactive)'}
                                    </Badge>
                                  ))
                                ) : (
                                  <Badge bg="secondary">No Darshan Services</Badge>
                                )}
                              </div>

                              <div className="mt-auto d-flex flex-wrap gap-2">
                                <Button
                                  size="sm"
                                  className="btn-outline-maroon"
                                  onClick={() => handleOpenEditTemple(temple)}
                                >
                                  <i className="bi bi-pencil-square me-1" /> Edit Temple
                                </Button>
                                <Button
                                  size="sm"
                                  className="btn-saffron"
                                  onClick={() => handleOpenDarshanModal(temple)}
                                >
                                  <i className="bi bi-sliders me-1" /> Darshan Prices
                                </Button>
                              </div>
                            </Card.Body>
                          </Col>
                        </Row>
                      </Card>
                    </Col>
                  ))}
                </Row>
              )}
            </div>

            {/* Gate Pass Verification Tool */}
            <Card className="de-summary-box p-4 mb-4">
              <Row className="align-items-center gy-3">
                <Col lg={5}>
                  <h5 className="font-display fw-bold mb-1">
                    <i className="bi bi-qr-code-scan text-warning me-2" />
                    Verify Entry Pass (Booking ID)
                  </h5>
                  <p className="small text-muted mb-0">
                    Validate ticket status, temple slot, and ticket count at the gate without
                    exposing private devotee contact details.
                  </p>
                </Col>
                <Col lg={7}>
                  <Form onSubmit={handleVerifyPass}>
                    <InputGroup>
                      <Form.Control
                        type="text"
                        placeholder="Enter Booking Reference (e.g. DE-20261222-A1B2C3)"
                        value={verifyCode}
                        onChange={(e) => setVerifyCode(e.target.value)}
                      />
                      <Button type="submit" className="btn-maroon px-4" disabled={verifying}>
                        {verifying ? 'Checking...' : 'Verify Pass'}
                      </Button>
                      <Button
                        type="button"
                        className="btn-saffron px-3"
                        onClick={() => setShowQrScanner(true)}
                      >
                        <i className="bi bi-camera-fill me-1" /> Scan QR
                      </Button>
                    </InputGroup>
                  </Form>
                </Col>
              </Row>

              {verifyError && (
                <Alert variant="danger" className="mt-3 mb-0 small">
                  {verifyError}
                </Alert>
              )}

              {verifiedPass && (
                <Alert variant={verifiedPass.valid ? 'success' : 'warning'} className="mt-3 mb-0 small">
                  <strong>{verifiedPass.bookingId}</strong> — Status:{' '}
                  <strong>{verifiedPass.status}</strong> | Temple: {verifiedPass.templeName} |{' '}
                  {verifiedPass.category} Darshan ({verifiedPass.quantity} ticket(s)) | Visit:{' '}
                  {new Date(verifiedPass.visitDate).toLocaleDateString('en-IN')}
                </Alert>
              )}
            </Card>

            {/* Bookings Table for Organizer's Own Temples */}
            <Card className="de-card p-4">
              <div className="d-flex flex-wrap justify-content-between align-items-center mb-2 gap-2">
                <div>
                  <h5 className="font-display fw-bold mb-0">Bookings for My Temples</h5>
                  <div className="small text-muted">
                    <i className="bi bi-shield-lock-fill text-warning me-1" />
                    Privacy Protected: Who booked tickets is restricted to Administrators only.
                  </div>
                </div>
                <div className="d-flex flex-wrap gap-2">
                  <Form.Select
                    size="sm"
                    style={{ width: 200 }}
                    value={templeFilter}
                    onChange={(e) => setTempleFilter(e.target.value)}
                  >
                    <option value="">All My Temples</option>
                    {temples.map((t) => (
                      <option key={t._id} value={t._id}>
                        {t.name}
                      </option>
                    ))}
                  </Form.Select>
                  <Form.Select
                    size="sm"
                    style={{ width: 150 }}
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="">All Statuses</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </Form.Select>
                </div>
              </div>

              {filteredBookings.length === 0 ? (
                <p className="text-muted mb-0 py-3 text-center">
                  No bookings found matching the selected filters.
                </p>
              ) : (
                <Table responsive hover className="de-table align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Booking ID</th>
                      <th>Temple</th>
                      <th>Category</th>
                      <th>Visit Date</th>
                      <th>Tickets</th>
                      <th>Amount (₹)</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBookings.map((b) => (
                      <tr key={b._id}>
                        <td className="fw-bold" style={{ color: '#6b1d1d' }}>
                          {b.bookingId}
                        </td>
                        <td>{b.temple?.name}</td>
                        <td>
                          <Badge
                            bg=""
                            className={
                              b.darshanService?.category === 'VIP' ? 'badge-vip' : 'badge-saffron'
                            }
                          >
                            {b.darshanService?.category}
                          </Badge>
                        </td>
                        <td>
                          {new Date(b.visitDate).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </td>
                        <td>{b.quantity}</td>
                        <td className="fw-bold">₹{Number(b.totalAmount).toFixed(2)}</td>
                        <td>
                          <Badge
                            bg={
                              b.status === 'Cancelled'
                                ? 'danger'
                                : b.status === 'Completed'
                                ? 'primary'
                                : 'success'
                            }
                          >
                            {b.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card>
          </>
        )}
      </Container>

      <TempleFormModal
        show={showTempleModal}
        onHide={() => setShowTempleModal(false)}
        temple={editingTemple}
        onSaved={loadDashboard}
      />

      <DarshanManagerModal
        show={showDarshanModal}
        onHide={() => setShowDarshanModal(false)}
        temple={selectedTempleForDarshan}
        onUpdated={loadDashboard}
      />

      <QrScannerModal show={showQrScanner} onHide={() => setShowQrScanner(false)} />
    </>
  );
};

export default OrganizerDashboardPage;
