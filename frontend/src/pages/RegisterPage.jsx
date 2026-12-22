import React, { useState } from 'react';
import { Alert, Button, Card, Col, Container, Form, Row, Spinner } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';

const RegisterPage = () => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'devotee',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      newErrors.name = 'Full name must be at least 2 characters.';
    }
    if (!/^\S+@\S+\.\S+$/.test(formData.email.trim())) {
      newErrors.email = 'Please enter a valid email address.';
    }
    if (!formData.phone.trim() || formData.phone.trim().length < 7) {
      newErrors.phone = 'Please enter a valid phone number.';
    }
    if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters.';
    }
    if (formData.confirmPassword !== formData.password) {
      newErrors.confirmPassword = 'Passwords do not match.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const user = await register({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        password: formData.password,
        role: formData.role,
      });
      showToast('Account registered successfully!', 'success');
      navigate(user.role === 'organizer' ? '/organizer/dashboard' : '/temples', {
        replace: true,
      });
    } catch (err) {
      setServerError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container className="py-5">
      <Row className="justify-content-center">
        <Col md={8} lg={6}>
          <Card className="de-card p-4 p-md-5">
            <div className="text-center mb-4">
              <h2 className="font-display fw-bold mb-1">Create Your Account</h2>
              <p className="text-muted small mb-0">
                Join DarshanEase as a Devotee or Temple Organizer
              </p>
            </div>

            {serverError && <Alert variant="danger">{serverError}</Alert>}

            <Form onSubmit={handleSubmit} noValidate>
              <Form.Group className="mb-3">
                <Form.Label className="fw-semibold">Account Type *</Form.Label>
                <Row className="g-2">
                  <Col sm={6}>
                    <Card
                      onClick={() => setFormData((p) => ({ ...p, role: 'devotee' }))}
                      className={`p-3 cursor-pointer ${
                        formData.role === 'devotee'
                          ? 'border-2 border-warning bg-warning-subtle'
                          : 'border'
                      }`}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="fw-bold">
                        <i className="bi bi-person-heart me-1 text-danger" /> Devotee
                      </div>
                      <div className="small text-muted">Browse temples &amp; book darshan passes</div>
                    </Card>
                  </Col>
                  <Col sm={6}>
                    <Card
                      onClick={() => setFormData((p) => ({ ...p, role: 'organizer' }))}
                      className={`p-3 cursor-pointer ${
                        formData.role === 'organizer'
                          ? 'border-2 border-warning bg-warning-subtle'
                          : 'border'
                      }`}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="fw-bold">
                        <i className="bi bi-bank me-1 text-warning" /> Temple Organizer
                      </div>
                      <div className="small text-muted">Manage temples, darshan prices &amp; bookings</div>
                    </Card>
                  </Col>
                </Row>
              </Form.Group>

              <Row className="g-3">
                <Col md={6}>
                  <Form.Group controlId="regName">
                    <Form.Label className="fw-semibold">Full Name *</Form.Label>
                    <Form.Control
                      type="text"
                      name="name"
                      placeholder="Enter your full name"
                      value={formData.name}
                      onChange={handleChange}
                      isInvalid={Boolean(errors.name)}
                    />
                    <Form.Control.Feedback type="invalid">{errors.name}</Form.Control.Feedback>
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group controlId="regPhone">
                    <Form.Label className="fw-semibold">Phone Number *</Form.Label>
                    <Form.Control
                      type="text"
                      name="phone"
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onChange={handleChange}
                      isInvalid={Boolean(errors.phone)}
                    />
                    <Form.Control.Feedback type="invalid">{errors.phone}</Form.Control.Feedback>
                  </Form.Group>
                </Col>
                <Col xs={12}>
                  <Form.Group controlId="regEmail">
                    <Form.Label className="fw-semibold">Email Address *</Form.Label>
                    <Form.Control
                      type="email"
                      name="email"
                      placeholder="you@example.com"
                      value={formData.email}
                      onChange={handleChange}
                      isInvalid={Boolean(errors.email)}
                    />
                    <Form.Control.Feedback type="invalid">{errors.email}</Form.Control.Feedback>
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group controlId="regPassword">
                    <Form.Label className="fw-semibold">Password *</Form.Label>
                    <Form.Control
                      type="password"
                      name="password"
                      placeholder="Min 6 characters"
                      value={formData.password}
                      onChange={handleChange}
                      isInvalid={Boolean(errors.password)}
                    />
                    <Form.Control.Feedback type="invalid">{errors.password}</Form.Control.Feedback>
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group controlId="regConfirmPassword">
                    <Form.Label className="fw-semibold">Confirm Password *</Form.Label>
                    <Form.Control
                      type="password"
                      name="confirmPassword"
                      placeholder="Re-enter password"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      isInvalid={Boolean(errors.confirmPassword)}
                    />
                    <Form.Control.Feedback type="invalid">
                      {errors.confirmPassword}
                    </Form.Control.Feedback>
                  </Form.Group>
                </Col>
              </Row>

              <Button type="submit" className="btn-saffron w-100 py-2 mt-4 mb-3" disabled={submitting}>
                {submitting ? (
                  <>
                    <Spinner size="sm" className="me-2" /> Creating Account...
                  </>
                ) : (
                  'Create Account'
                )}
              </Button>
            </Form>

            <p className="text-center small text-muted mb-0">
              Already have an account?{' '}
              <Link to="/login" className="fw-semibold" style={{ color: '#e65100' }}>
                Sign In
              </Link>
            </p>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default RegisterPage;
