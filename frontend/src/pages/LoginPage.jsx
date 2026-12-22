import React, { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Container,
  Form,
  Nav,
  Row,
  Spinner,
  Table,
} from 'react-bootstrap';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';

const roleRedirectMap = {
  devotee: '/temples',
  organizer: '/organizer/dashboard',
  admin: '/admin/dashboard',
};

const DEMO_LOGINS = {
  devotees: [
    { name: 'Aarav Sharma', email: 'devotee@darshanease.com', password: 'Devotee@123', note: '5 bookings (Kashi, Tirumala, Mahakal)' },
    { name: 'Meera Nair', email: 'meera@darshanease.com', password: 'Devotee@123', note: '3 bookings (Madurai, Rameswaram, Somnath)' },
    { name: 'Rohan Deshmukh', email: 'rohan@darshanease.com', password: 'Devotee@123', note: '3 bookings (Kedarnath, Badrinath, Puri)' },
    { name: 'Ananya Iyer', email: 'ananya@darshanease.com', password: 'Devotee@123', note: '2 bookings (Vaishno Devi, Dwarkadhish)' },
    { name: 'Vikramaditya Rao', email: 'vikram@darshanease.com', password: 'Devotee@123', note: '2 bookings (Tirumala, Kashi)' },
    { name: 'Kabir Malhotra', email: 'kabir@darshanease.com', password: 'Devotee@123', note: '2 bookings (Thanjavur, Kamakhya)' },
    { name: 'Priya Kulkarni', email: 'priya@darshanease.com', password: 'Devotee@123', note: '2 bookings (Dakshineswar, Siddhivinayak)' },
    { name: 'Siddharth Menon', email: 'siddharth@darshanease.com', password: 'Devotee@123', note: '3 bookings (Kamakhya, Dakshineswar, Thanjavur)' },
  ],
  organizers: [
    { name: 'Sri Kashi Temple Trust', email: 'organizer@darshanease.com', password: 'Organizer@123', note: 'Kashi Vishwanath, Mahakaleshwar, Somnath' },
    { name: 'Devasthanam Heritage Board', email: 'devasthanam@darshanease.com', password: 'Organizer@123', note: 'Tirumala Venkateswara, Meenakshi Amman' },
    { name: 'Himalayan & Char Dham Board', email: 'himalayandham@darshanease.com', password: 'Organizer@123', note: 'Kedarnath, Badrinath, Vaishno Devi' },
    { name: 'Paschim & Coastal Shrine Trust', email: 'coastalshrines@darshanease.com', password: 'Organizer@123', note: 'Puri Jagannath, Siddhivinayak, Dwarkadhish' },
    { name: 'Dakshin Sacred Mandirs Trust', email: 'dakshin@darshanease.com', password: 'Organizer@123', note: 'Rameswaram, Brihadeeswarar Thanjavur' },
    { name: 'Purva & Shakti Peeth Board', email: 'shaktipeeth@darshanease.com', password: 'Organizer@123', note: 'Kamakhya Guwahati, Dakshineswar Kali' },
  ],
  admins: [
    { name: 'Platform Administrator', email: 'admin@darshanease.com', password: 'Admin@123', note: 'Super Admin — Full Platform & User Oversight' },
    { name: 'Trust Operations Admin', email: 'ops.admin@darshanease.com', password: 'Admin@123', note: 'Temple & Organizer Operations Oversight' },
    { name: 'Devotee Support Admin', email: 'support.admin@darshanease.com', password: 'Admin@123', note: 'Devotee Accounts & Booking Records Oversight' },
  ],
};

const LoginPage = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('devotees');

  const validate = () => {
    const newErrors = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      newErrors.email = 'Please enter a valid email address.';
    }
    if (!password) {
      newErrors.password = 'Password is required.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const performLogin = async (loginEmail, loginPassword) => {
    setServerError('');
    setSubmitting(true);
    try {
      const user = await login({ email: loginEmail.trim(), password: loginPassword });
      showToast(`Welcome back, ${user.name}!`, 'success');
      const fromPath = location.state?.from?.pathname
        ? `${location.state.from.pathname}${location.state.from.search || ''}`
        : null;
      navigate(fromPath || roleRedirectMap[user.role] || '/', { replace: true });
    } catch (err) {
      setServerError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    await performLogin(email, password);
  };

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setErrors({});
    setServerError('');
  };

  const activeRows = DEMO_LOGINS[activeTab] || [];

  return (
    <Container className="py-5">
      <Row className="g-4 align-items-start justify-content-center">
        {/* Login Card */}
        <Col lg={5}>
          <Card className="de-card p-4 p-md-5">
            <div className="text-center mb-4">
              <div
                className="mx-auto mb-2 d-flex align-items-center justify-content-center rounded-circle"
                style={{ width: 52, height: 52, backgroundColor: '#fff3e0', color: '#e65100' }}
              >
                <i className="bi bi-brightness-high-fill fs-3" />
              </div>
              <h2 className="font-display fw-bold mb-1">Welcome Back</h2>
              <p className="text-muted small mb-0">
                Sign in to your DarshanEase account
              </p>
            </div>

            {serverError && <Alert variant="danger">{serverError}</Alert>}

            <Form onSubmit={handleSubmit} noValidate>
              <Form.Group className="mb-3" controlId="loginEmail">
                <Form.Label className="fw-semibold">Email Address</Form.Label>
                <Form.Control
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  isInvalid={Boolean(errors.email)}
                />
                <Form.Control.Feedback type="invalid">{errors.email}</Form.Control.Feedback>
              </Form.Group>

              <Form.Group className="mb-4" controlId="loginPassword">
                <Form.Label className="fw-semibold">Password</Form.Label>
                <Form.Control
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  isInvalid={Boolean(errors.password)}
                />
                <Form.Control.Feedback type="invalid">{errors.password}</Form.Control.Feedback>
              </Form.Group>

              <Button type="submit" className="btn-saffron w-100 py-2 mb-3" disabled={submitting}>
                {submitting ? (
                  <>
                    <Spinner size="sm" className="me-2" /> Signing In...
                  </>
                ) : (
                  'Sign In'
                )}
              </Button>
            </Form>

            <p className="text-center small text-muted mb-0">
              New to DarshanEase?{' '}
              <Link to="/register" className="fw-semibold" style={{ color: '#e65100' }}>
                Create an Account
              </Link>
            </p>
          </Card>
        </Col>

        {/* Client & Admin Logins Directory */}
        <Col lg={7}>
          <Card className="de-card p-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
              <div>
                <h5 className="font-display fw-bold mb-0">
                  <i className="bi bi-people-fill text-warning me-2" />
                  Client &amp; Admin Demo Logins
                </h5>
                <div className="small text-muted">
                  Click <strong>Fill</strong> to populate credentials or{' '}
                  <strong>Sign In</strong> for instant access.
                </div>
              </div>
              <Badge bg="" className="badge-maroon px-3 py-2">
                17 Seeded Accounts
              </Badge>
            </div>

            <Nav variant="pills" className="de-pills gap-2 mb-3">
              <Nav.Item>
                <Nav.Link
                  active={activeTab === 'devotees'}
                  onClick={() => setActiveTab('devotees')}
                >
                  Devotee Clients ({DEMO_LOGINS.devotees.length})
                </Nav.Link>
              </Nav.Item>
              <Nav.Item>
                <Nav.Link
                  active={activeTab === 'organizers'}
                  onClick={() => setActiveTab('organizers')}
                >
                  Organizer Clients ({DEMO_LOGINS.organizers.length})
                </Nav.Link>
              </Nav.Item>
              <Nav.Item>
                <Nav.Link
                  active={activeTab === 'admins'}
                  onClick={() => setActiveTab('admins')}
                >
                  Admins ({DEMO_LOGINS.admins.length})
                </Nav.Link>
              </Nav.Item>
            </Nav>

            <div className="table-responsive" style={{ maxHeight: 410 }}>
              <Table hover size="sm" className="de-table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Account</th>
                    <th>Email &amp; Password</th>
                    <th className="text-end">Quick Action</th>
                  </tr>
                </thead>
                <tbody>
                  {activeRows.map((acc) => (
                    <tr key={acc.email}>
                      <td>
                        <div className="fw-semibold small">{acc.name}</div>
                        <div className="text-muted" style={{ fontSize: '0.74rem' }}>
                          {acc.note}
                        </div>
                      </td>
                      <td>
                        <div className="font-monospace" style={{ fontSize: '0.78rem' }}>
                          {acc.email}
                        </div>
                        <div className="text-muted font-monospace" style={{ fontSize: '0.74rem' }}>
                          Pass: <strong>{acc.password}</strong>
                        </div>
                      </td>
                      <td className="text-end text-nowrap">
                        <Button
                          size="sm"
                          variant="outline-secondary"
                          className="me-1 py-1 px-2"
                          onClick={() => fillDemo(acc.email, acc.password)}
                          disabled={submitting}
                        >
                          Fill
                        </Button>
                        <Button
                          size="sm"
                          className="btn-saffron py-1 px-2"
                          onClick={() => {
                            fillDemo(acc.email, acc.password);
                            performLogin(acc.email, acc.password);
                          }}
                          disabled={submitting}
                        >
                          Sign In
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default LoginPage;
