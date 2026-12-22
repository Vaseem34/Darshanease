import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Container, Form, Nav, Row, Table } from 'react-bootstrap';
import { adminService } from '../../services/adminService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EditUserModal from '../../components/admin/EditUserModal';
import QrScannerModal from '../../components/common/QrScannerModal';

const AdminDashboardPage = () => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('devotees');

  const [stats, setStats] = useState(null);
  const [devotees, setDevotees] = useState([]);
  const [organizers, setOrganizers] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [temples, setTemples] = useState([]);
  const [bookings, setBookings] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [userSearch, setUserSearch] = useState('');

  const [editingUser, setEditingUser] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showQrScanner, setShowQrScanner] = useState(false);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, devoteesRes, organizersRes, adminsRes, templesRes, bookingsRes] =
        await Promise.all([
          adminService.getStats(),
          adminService.getDevotees(),
          adminService.getOrganizers(),
          adminService.getAdmins(),
          adminService.getAllTemples(),
          adminService.getAllBookings(),
        ]);
      setStats(statsRes.stats);
      setDevotees(devoteesRes.devotees || []);
      setOrganizers(organizersRes.organizers || []);
      setAdmins(adminsRes.admins || []);
      setTemples(templesRes.temples || []);
      setBookings(bookingsRes.bookings || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleEditUser = (u) => {
    setEditingUser(u);
    setShowEditModal(true);
  };

  const handleBookingStatusChange = async (bookingId, status) => {
    try {
      await adminService.updateBookingStatus(bookingId, status);
      showToast('Booking status updated.', 'success');
      await loadAdminData();
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    }
  };

  const handleDeleteTemple = async (temple) => {
    if (!window.confirm(`Delete temple "${temple.name}"? This cannot be undone.`)) return;
    try {
      await adminService.deleteTemple(temple._id);
      showToast('Temple removed successfully.', 'success');
      await loadAdminData();
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    }
  };

  const q = userSearch.trim().toLowerCase();
  const filteredDevotees = devotees.filter(
    (d) => !q || d.name.toLowerCase().includes(q) || d.email.toLowerCase().includes(q)
  );
  const filteredOrganizers = organizers.filter(
    (o) => !q || o.name.toLowerCase().includes(q) || o.email.toLowerCase().includes(q)
  );

  return (
    <>
      <section className="de-page-header py-4">
        <Container className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
          <div>
            <h1 className="font-display fw-bold mb-1">Administrator Control Center</h1>
            <p className="mb-0 opacity-90">
              Monitor platform metrics, manage devotees and temple organizers, and oversee records.
            </p>
          </div>
          <Button className="btn-saffron px-4" onClick={() => setShowQrScanner(true)}>
            <i className="bi bi-qr-code-scan me-2" /> Scan QR Pass
          </Button>
        </Container>
      </section>

      <Container className="py-4 py-md-5">
        {error && <Alert variant="danger">{error}</Alert>}

        {loading ? (
          <LoadingSpinner message="Loading platform records..." />
        ) : (
          <>
            {/* Platform Stats Cards */}
            {stats && (
              <>
                <Row className="g-3 mb-4">
                  <Col sm={6} lg={3}>
                    <Card className="de-stat-card p-3">
                      <div className="small text-muted fw-semibold">Registered Devotees</div>
                      <div className="fs-3 fw-bold">{stats.users.devotees}</div>
                      <div className="small text-muted">{stats.users.admins} admin accounts</div>
                    </Card>
                  </Col>
                  <Col sm={6} lg={3}>
                    <Card className="de-stat-card maroon p-3">
                      <div className="small text-muted fw-semibold">Temple Organizers</div>
                      <div className="fs-3 fw-bold">{stats.users.organizers}</div>
                    </Card>
                  </Col>
                  <Col sm={6} lg={3}>
                    <Card className="de-stat-card gold p-3">
                      <div className="small text-muted fw-semibold">Listed Temples</div>
                      <div className="fs-3 fw-bold">{stats.temples.totalTemples}</div>
                      <div className="small text-muted">
                        {stats.temples.totalDarshanServices} darshan services
                      </div>
                    </Card>
                  </Col>
                  <Col sm={6} lg={3}>
                    <Card className="de-stat-card teal p-3">
                      <div className="small text-muted fw-semibold">Platform Revenue</div>
                      <div className="fs-3 fw-bold">
                        ₹{Number(stats.bookings.totalRevenue).toFixed(2)}
                      </div>
                      <div className="small text-muted">
                        {stats.bookings.totalBookings} bookings ({stats.bookings.totalTicketsSold}{' '}
                        tickets)
                      </div>
                    </Card>
                  </Col>
                </Row>

                {/* Aggregation Breakdowns */}
                <Row className="g-4 mb-4">
                  <Col md={6}>
                    <Card className="de-card p-4 h-100">
                      <h6 className="font-display fw-bold mb-3">
                        Darshan Category Breakdown
                      </h6>
                      {stats.byCategory?.length > 0 ? (
                        <Table size="sm" responsive className="de-table mb-0">
                          <thead>
                            <tr>
                              <th>Category</th>
                              <th>Bookings</th>
                              <th>Tickets</th>
                              <th>Revenue (₹)</th>
                            </tr>
                          </thead>
                          <tbody>
                            {stats.byCategory.map((cat) => (
                              <tr key={cat.category}>
                                <td>
                                  <Badge
                                    bg=""
                                    className={
                                      cat.category === 'VIP' ? 'badge-vip' : 'badge-saffron'
                                    }
                                  >
                                    {cat.category}
                                  </Badge>
                                </td>
                                <td>{cat.bookings}</td>
                                <td>{cat.tickets}</td>
                                <td className="fw-bold">₹{Number(cat.revenue).toFixed(2)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </Table>
                      ) : (
                        <p className="text-muted small mb-0">No category booking data yet.</p>
                      )}
                    </Card>
                  </Col>
                  <Col md={6}>
                    <Card className="de-card p-4 h-100">
                      <h6 className="font-display fw-bold mb-3">Top Temples by Revenue</h6>
                      {stats.topTemples?.length > 0 ? (
                        <Table size="sm" responsive className="de-table mb-0">
                          <thead>
                            <tr>
                              <th>Temple</th>
                              <th>Bookings</th>
                              <th>Tickets</th>
                              <th>Revenue (₹)</th>
                            </tr>
                          </thead>
                          <tbody>
                            {stats.topTemples.map((t) => (
                              <tr key={t.templeId}>
                                <td>
                                  <div className="fw-semibold">{t.name}</div>
                                  <div className="small text-muted">{t.location}</div>
                                </td>
                                <td>{t.bookings}</td>
                                <td>{t.tickets}</td>
                                <td className="fw-bold">₹{Number(t.revenue).toFixed(2)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </Table>
                      ) : (
                        <p className="text-muted small mb-0">No temple booking data yet.</p>
                      )}
                    </Card>
                  </Col>
                </Row>
              </>
            )}

            {/* Navigation Pills */}
            <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
              <Nav variant="pills" className="de-pills gap-2">
                <Nav.Item>
                  <Nav.Link
                    active={activeTab === 'devotees'}
                    onClick={() => setActiveTab('devotees')}
                  >
                    Devotees ({devotees.length})
                  </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                  <Nav.Link
                    active={activeTab === 'organizers'}
                    onClick={() => setActiveTab('organizers')}
                  >
                    Organizers ({organizers.length})
                  </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                  <Nav.Link
                    active={activeTab === 'admins'}
                    onClick={() => setActiveTab('admins')}
                  >
                    Admins ({admins.length})
                  </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                  <Nav.Link
                    active={activeTab === 'temples'}
                    onClick={() => setActiveTab('temples')}
                  >
                    Temples ({temples.length})
                  </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                  <Nav.Link
                    active={activeTab === 'bookings'}
                    onClick={() => setActiveTab('bookings')}
                  >
                    All Bookings ({bookings.length})
                  </Nav.Link>
                </Nav.Item>
              </Nav>

              {(activeTab === 'devotees' || activeTab === 'organizers') && (
                <Form.Control
                  size="sm"
                  type="text"
                  placeholder="Filter users by name or email..."
                  style={{ maxWidth: 260 }}
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
              )}
            </div>

            {/* Tab Content */}
            <Card className="de-card p-3 p-md-4">
              {activeTab === 'devotees' && (
                <Table responsive hover className="de-table align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Bookings</th>
                      <th>Total Spent (₹)</th>
                      <th>Joined</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDevotees.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center text-muted py-4">
                          No devotees found.
                        </td>
                      </tr>
                    ) : (
                      filteredDevotees.map((d) => (
                        <tr key={d._id}>
                          <td className="fw-semibold">{d.name}</td>
                          <td>{d.email}</td>
                          <td>{d.phone}</td>
                          <td>{d.bookingCount ?? 0}</td>
                          <td>₹{Number(d.totalSpent ?? 0).toFixed(2)}</td>
                          <td className="small text-muted">
                            {new Date(d.createdAt).toLocaleDateString('en-IN')}
                          </td>
                          <td className="text-end">
                            <Button
                              size="sm"
                              className="btn-outline-maroon"
                              onClick={() => handleEditUser(d)}
                            >
                              <i className="bi bi-pencil me-1" /> Edit
                            </Button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </Table>
              )}

              {activeTab === 'organizers' && (
                <Table responsive hover className="de-table align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Organizer Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Temples Managed</th>
                      <th>Joined</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrganizers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center text-muted py-4">
                          No temple organizers found.
                        </td>
                      </tr>
                    ) : (
                      filteredOrganizers.map((o) => (
                        <tr key={o._id}>
                          <td className="fw-semibold">{o.name}</td>
                          <td>{o.email}</td>
                          <td>{o.phone}</td>
                          <td>{o.templeCount ?? 0}</td>
                          <td className="small text-muted">
                            {new Date(o.createdAt).toLocaleDateString('en-IN')}
                          </td>
                          <td className="text-end">
                            <Button
                              size="sm"
                              className="btn-outline-maroon"
                              onClick={() => handleEditUser(o)}
                            >
                              <i className="bi bi-pencil me-1" /> Edit
                            </Button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </Table>
              )}

              {activeTab === 'admins' && (
                <Table responsive hover className="de-table align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Admin Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Role</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {admins.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center text-muted py-4">
                          No administrators found.
                        </td>
                      </tr>
                    ) : (
                      admins.map((a) => (
                        <tr key={a._id}>
                          <td className="fw-semibold">{a.name}</td>
                          <td>{a.email}</td>
                          <td>{a.phone}</td>
                          <td>
                            <Badge bg="" className="badge-maroon text-uppercase">
                              {a.role}
                            </Badge>
                          </td>
                          <td className="small text-muted">
                            {new Date(a.createdAt).toLocaleDateString('en-IN')}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </Table>
              )}

              {activeTab === 'temples' && (
                <Table responsive hover className="de-table align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Temple Name</th>
                      <th>Location</th>
                      <th>Timings</th>
                      <th>Organizer</th>
                      <th>Services</th>
                      <th className="text-end">Manage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {temples.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center text-muted py-4">
                          No temples listed on the platform yet.
                        </td>
                      </tr>
                    ) : (
                      temples.map((t) => (
                        <tr key={t._id}>
                          <td className="fw-semibold">{t.name}</td>
                          <td>{t.location}</td>
                          <td className="small">{t.timings}</td>
                          <td>
                            <div>{t.organizer?.name}</div>
                            <div className="small text-muted">{t.organizer?.email}</div>
                          </td>
                          <td>{t.serviceCount ?? 0}</td>
                          <td className="text-end">
                            <Button
                              size="sm"
                              variant="outline-danger"
                              onClick={() => handleDeleteTemple(t)}
                            >
                              Delete
                            </Button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </Table>
              )}

              {activeTab === 'bookings' && (
                <Table responsive hover className="de-table align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Booking ID</th>
                      <th>Temple</th>
                      <th>Devotee</th>
                      <th>Category</th>
                      <th>Visit Date</th>
                      <th>Amount (₹)</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center text-muted py-4">
                          No bookings recorded on the platform yet.
                        </td>
                      </tr>
                    ) : (
                      bookings.map((b) => (
                        <tr key={b._id}>
                          <td className="fw-bold" style={{ color: '#6b1d1d' }}>
                            {b.bookingId}
                          </td>
                          <td>{b.temple?.name}</td>
                          <td>
                            <div className="fw-semibold">{b.devoteeName}</div>
                            <div className="small text-muted">{b.email}</div>
                          </td>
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
                          <td className="fw-bold">₹{Number(b.totalAmount).toFixed(2)}</td>
                          <td>
                            <Form.Select
                              size="sm"
                              style={{ width: 130 }}
                              value={b.status}
                              onChange={(e) => handleBookingStatusChange(b._id, e.target.value)}
                            >
                              <option value="Confirmed">Confirmed</option>
                              <option value="Completed">Completed</option>
                              <option value="Cancelled">Cancelled</option>
                            </Form.Select>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </Table>
              )}
            </Card>
          </>
        )}
      </Container>

      <EditUserModal
        show={showEditModal}
        onHide={() => setShowEditModal(false)}
        user={editingUser}
        onSaved={loadAdminData}
      />

      <QrScannerModal show={showQrScanner} onHide={() => setShowQrScanner(false)} />
    </>
  );
};

export default AdminDashboardPage;
