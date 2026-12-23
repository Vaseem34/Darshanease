import React, { useEffect, useState } from 'react';
import { Alert, Badge, Breadcrumb, Button, Card, Col, Container, Form, Row, Spinner } from 'react-bootstrap';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { templeService } from '../../services/templeService';
import { paymentService } from '../../services/paymentService';
import { extractErrorMessage } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PriceSummaryCard from '../../components/devotee/PriceSummaryCard';
import RazorpayCheckoutModal from '../../components/devotee/RazorpayCheckoutModal';

const getTodayLocalISO = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const BookDarshanPage = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const preselectedServiceId = searchParams.get('service') || '';

  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [temple, setTemple] = useState(null);
  const [services, setServices] = useState([]);
  const [chargePercent, setChargePercent] = useState(5);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [devoteeName, setDevoteeName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [visitDate, setVisitDate] = useState(getTodayLocalISO());
  const [quantity, setQuantity] = useState(1);

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [availabilityMap, setAvailabilityMap] = useState(new Map());
  const [razorpayOrder, setRazorpayOrder] = useState(null);
  const [showRzpModal, setShowRzpModal] = useState(false);

  useEffect(() => {
    if (user) {
      setDevoteeName((prev) => prev || user.name || '');
      setPhone((prev) => prev || user.phone || '');
      setEmail((prev) => prev || user.email || '');
    }
  }, [user]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setLoadError('');
      try {
        const data = await templeService.getTempleById(id);
        setTemple(data.temple);
        const activeServices = data.darshanServices || [];
        setServices(activeServices);
        setChargePercent(data.convenienceChargePercent ?? 5);

        if (activeServices.length > 0) {
          const matched = activeServices.find((s) => s._id === preselectedServiceId);
          setSelectedServiceId(matched ? matched._id : activeServices[0]._id);
        }
      } catch (err) {
        setLoadError(extractErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id, preselectedServiceId]);

  const selectedService = services.find((s) => s._id === selectedServiceId) || null;
  const todayStr = getTodayLocalISO();

  useEffect(() => {
    if (!id || !visitDate) return;
    const loadAvailability = async () => {
      try {
        const res = await templeService.getAvailability(id, visitDate);
        const map = new Map();
        for (const item of res.availability || []) {
          map.set(item.serviceId, item);
        }
        setAvailabilityMap(map);
      } catch {
        setAvailabilityMap(new Map());
      }
    };
    loadAvailability();
  }, [id, visitDate]);

  const validate = () => {
    const newErrors = {};
    if (!selectedServiceId) {
      newErrors.service = 'Please select a darshan category.';
    }
    if (!devoteeName.trim() || devoteeName.trim().length < 2) {
      newErrors.devoteeName = 'Devotee name must be at least 2 characters.';
    }
    if (!phone.trim() || phone.trim().length < 7) {
      newErrors.phone = 'Valid phone number is required.';
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      newErrors.email = 'Valid email address is required.';
    }
    if (!visitDate || visitDate < todayStr) {
      newErrors.visitDate = 'Visit date must be today or a future date.';
    }
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 20) {
      newErrors.quantity = 'Ticket quantity must be between 1 and 20.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const finalizeVerifiedBooking = async (paymentPayload) => {
    const data = await paymentService.verifyAndBook({
      temple: temple._id,
      darshanService: selectedServiceId,
      devoteeName: devoteeName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      visitDate,
      quantity: Number(quantity),
      ...paymentPayload,
    });
    setShowRzpModal(false);
    showToast('Razorpay payment verified! Darshan booking confirmed!', 'success');
    navigate(`/bookings/success/${data.booking._id}`, {
      state: { booking: data.booking },
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const orderRes = await paymentService.createOrder({
        temple: temple._id,
        darshanService: selectedServiceId,
        quantity: Number(quantity),
      });

      if (orderRes.mode === 'razorpay_live') {
        const scriptLoaded = await paymentService.loadRazorpayScript();
        if (scriptLoaded && window.Razorpay) {
          const rzp = new window.Razorpay({
            key: orderRes.keyId,
            amount: orderRes.amountPaise,
            currency: orderRes.currency || 'INR',
            name: 'DarshanEase',
            description: `${orderRes.templeName} — ${orderRes.category} Darshan`,
            order_id: orderRes.orderId,
            prefill: {
              name: devoteeName.trim(),
              email: email.trim(),
              contact: phone.trim(),
            },
            theme: { color: '#6b1d1d' },
            handler: async (response) => {
              try {
                await finalizeVerifiedBooking({
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                  paymentMethod: 'Razorpay Live Gateway',
                });
              } catch (err) {
                setSubmitError(extractErrorMessage(err));
              }
            },
          });
          rzp.open();
          setSubmitting(false);
          return;
        }
      }

      // Open Razorpay Checkout (Test/Sandbox Modal with UPI QR, Card & NetBanking)
      setRazorpayOrder(orderRes);
      setShowRzpModal(true);
    } catch (err) {
      setSubmitError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner message="Preparing booking form..." />;

  if (loadError || !temple) {
    return (
      <Container className="py-5">
        <Alert variant="danger">{loadError || 'Temple not found.'}</Alert>
        <Button as={Link} to="/temples" className="btn-maroon">
          Back to Temples
        </Button>
      </Container>
    );
  }

  return (
    <Container className="py-4 py-md-5">
      <Breadcrumb className="mb-3 small">
        <Breadcrumb.Item linkAs={Link} linkProps={{ to: '/temples' }}>
          Temples
        </Breadcrumb.Item>
        <Breadcrumb.Item linkAs={Link} linkProps={{ to: `/temples/${temple._id}` }}>
          {temple.name}
        </Breadcrumb.Item>
        <Breadcrumb.Item active>Book Darshan</Breadcrumb.Item>
      </Breadcrumb>

      <div className="mb-4">
        <h1 className="font-display fw-bold mb-1">Book Darshan Tickets</h1>
        <p className="text-muted mb-0">
          <i className="bi bi-geo-alt-fill text-danger me-1" />
          {temple.name} — {temple.location} ({temple.timings})
        </p>
      </div>

      {services.length === 0 ? (
        <Alert variant="warning">
          This temple currently has no active darshan categories open for booking.{' '}
          <Link to={`/temples/${temple._id}`}>Go back</Link>.
        </Alert>
      ) : (
        <Row className="g-4">
          <Col lg={7}>
            <Card className="de-card p-4">
              {submitError && <Alert variant="danger">{submitError}</Alert>}
              {errors.service && <Alert variant="danger">{errors.service}</Alert>}

              <Form onSubmit={handleSubmit} noValidate>
                <h5 className="font-display fw-bold mb-3">1. Choose Darshan Category</h5>
                <Row className="g-3 mb-4">
                  {services.map((svc) => {
                    const isSelected = svc._id === selectedServiceId;
                    const slotInfo = availabilityMap.get(svc._id);
                    return (
                      <Col sm={6} key={svc._id}>
                        <Card
                          onClick={() => setSelectedServiceId(svc._id)}
                          className={`p-3 h-100 ${
                            isSelected ? 'border-2 border-warning bg-warning-subtle' : 'border'
                          }`}
                          style={{ cursor: 'pointer' }}
                        >
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <Badge
                              bg=""
                              className={svc.category === 'VIP' ? 'badge-vip' : 'badge-saffron'}
                            >
                              {svc.category} Darshan
                            </Badge>
                            <span className="fw-bold fs-5" style={{ color: '#6b1d1d' }}>
                              ₹{svc.price}
                            </span>
                          </div>
                          <p className="small text-muted mb-2">{svc.description}</p>
                          {slotInfo && (
                            <div className="mt-auto small fw-semibold text-success">
                              <i className="bi bi-calendar-check me-1" />
                              {slotInfo.remaining} slots left ({slotInfo.crowdLevel} Crowd)
                            </div>
                          )}
                        </Card>
                      </Col>
                    );
                  })}
                </Row>

                <h5 className="font-display fw-bold mb-3">2. Devotee &amp; Visit Details</h5>
                <Row className="g-3">
                  <Col xs={12}>
                    <Form.Group controlId="bookDevoteeName">
                      <Form.Label className="fw-semibold">Primary Devotee Name *</Form.Label>
                      <Form.Control
                        type="text"
                        value={devoteeName}
                        onChange={(e) => setDevoteeName(e.target.value)}
                        isInvalid={Boolean(errors.devoteeName)}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errors.devoteeName}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group controlId="bookPhone">
                      <Form.Label className="fw-semibold">Phone Number *</Form.Label>
                      <Form.Control
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        isInvalid={Boolean(errors.phone)}
                      />
                      <Form.Control.Feedback type="invalid">{errors.phone}</Form.Control.Feedback>
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group controlId="bookEmail">
                      <Form.Label className="fw-semibold">Email Address *</Form.Label>
                      <Form.Control
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        isInvalid={Boolean(errors.email)}
                      />
                      <Form.Control.Feedback type="invalid">{errors.email}</Form.Control.Feedback>
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group controlId="bookVisitDate">
                      <Form.Label className="fw-semibold">Visit Date *</Form.Label>
                      <Form.Control
                        type="date"
                        min={todayStr}
                        value={visitDate}
                        onChange={(e) => setVisitDate(e.target.value)}
                        isInvalid={Boolean(errors.visitDate)}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errors.visitDate}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group controlId="bookQuantity">
                      <Form.Label className="fw-semibold">Number of Tickets (1–20) *</Form.Label>
                      <Form.Control
                        type="number"
                        min={1}
                        max={20}
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        isInvalid={Boolean(errors.quantity)}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errors.quantity}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                </Row>

                <div className="mt-4 d-flex flex-wrap gap-2">
                  <Button
                    type="submit"
                    className="btn-saffron px-4 py-2 flex-grow-1"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <Spinner size="sm" className="me-2" /> Preparing Checkout Order...
                      </>
                    ) : (
                      <>
                        Proceed to Pay via Google Pay / Razorpay <i className="bi bi-shield-lock ms-1" />
                      </>
                    )}
                  </Button>
                  <Button
                    as={Link}
                    to={`/temples/${temple._id}`}
                    variant="outline-secondary"
                    className="px-4 py-2"
                  >
                    Cancel
                  </Button>
                </div>
              </Form>
            </Card>
          </Col>

          <Col lg={5}>
            <PriceSummaryCard
              selectedService={selectedService}
              quantity={quantity}
              convenienceChargePercent={chargePercent}
            />
          </Col>
        </Row>
      )}

      <RazorpayCheckoutModal
        show={showRzpModal}
        onHide={() => setShowRzpModal(false)}
        orderData={razorpayOrder}
        devoteeInfo={{ devoteeName, email, phone }}
        onConfirmPayment={finalizeVerifiedBooking}
      />
    </Container>
  );
};

export default BookDarshanPage;
