import React, { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Container, Row, Spinner } from 'react-bootstrap';
import { Link, useLocation, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { bookingService } from '../../services/bookingService';
import { feedbackService } from '../../services/feedbackService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import FeedbackFormCard from '../../components/devotee/FeedbackFormCard';

const BookingSuccessPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const { showToast } = useToast();

  const [booking, setBooking] = useState(location.state?.booking || null);
  const [loading, setLoading] = useState(!location.state?.booking);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [existingFeedback, setExistingFeedback] = useState(null);

  useEffect(() => {
    const loadFeedbackCheck = async () => {
      if (!booking?._id) return;
      try {
        const res = await feedbackService.getMyFeedback();
        const found = (res.feedbacks || []).find((f) => f.booking === booking._id);
        if (found) setExistingFeedback(found);
      } catch {
        // Non-blocking check
      }
    };
    loadFeedbackCheck();
  }, [booking?._id]);

  useEffect(() => {
    if (booking) return;
    const loadBooking = async () => {
      setLoading(true);
      try {
        const data = await bookingService.getBookingById(id);
        setBooking(data.booking);
      } catch (err) {
        setError(extractErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    loadBooking();
  }, [id, booking]);

  const handleDownloadPdf = async () => {
    if (!booking) return;
    setDownloading(true);
    try {
      await bookingService.downloadBookingPdf(booking._id, booking.bookingId);
      showToast('PDF ticket downloaded!', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to download PDF'), 'danger');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading booking confirmation..." />;

  if (error || !booking) {
    return (
      <Container className="py-5">
        <Alert variant="danger">{error || 'Booking record could not be loaded.'}</Alert>
        <Button as={Link} to="/my-bookings" className="btn-maroon">
          Go to My Bookings
        </Button>
      </Container>
    );
  }

  const qrPayload = JSON.stringify({
    bookingId: booking.bookingId,
    temple: booking.temple?.name,
    category: booking.darshanService?.category,
    devoteeName: booking.devoteeName,
    visitDate: new Date(booking.visitDate).toISOString().split('T')[0],
    quantity: booking.quantity,
    totalAmount: booking.totalAmount,
    status: booking.status,
  });

  return (
    <Container className="py-5">
      <Row className="justify-content-center">
        <Col lg={9}>
          <Card className="de-card overflow-hidden">
            <div
              className="p-4 text-center text-white"
              style={{ background: 'linear-gradient(135deg, #1b5e20, #2e7d32)' }}
            >
              <i className="bi bi-check-circle-fill display-4 d-block mb-2" />
              <h2 className="font-display fw-bold mb-1">Darshan Booking Confirmed!</h2>
              <p className="mb-0 opacity-90">
                Reference ID: <strong>{booking.bookingId}</strong>
              </p>
            </div>

            <Card.Body className="p-4 p-md-5">
              <Row className="g-4 align-items-center">
                <Col md={8}>
                  <div className="d-flex flex-wrap gap-2 mb-3">
                    <Badge bg="success" className="px-3 py-2">
                      {booking.status}
                    </Badge>
                    <Badge
                      bg=""
                      className={`px-3 py-2 ${
                        booking.darshanService?.category === 'VIP' ? 'badge-vip' : 'badge-saffron'
                      }`}
                    >
                      {booking.darshanService?.category} Darshan
                    </Badge>
                  </div>

                  <h4 className="font-display fw-bold mb-1">{booking.temple?.name}</h4>
                  <p className="text-muted small mb-3">
                    <i className="bi bi-geo-alt-fill text-danger me-1" />
                    {booking.temple?.location} • {booking.temple?.timings}
                  </p>

                  <Row className="g-2 small mb-3">
                    <Col sm={6}>
                      <div className="text-muted">Devotee Name</div>
                      <div className="fw-semibold">{booking.devoteeName}</div>
                    </Col>
                    <Col sm={6}>
                      <div className="text-muted">Visit Date</div>
                      <div className="fw-semibold">
                        {new Date(booking.visitDate).toLocaleDateString('en-IN', {
                          weekday: 'short',
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </div>
                    </Col>
                    <Col sm={6}>
                      <div className="text-muted">Phone</div>
                      <div className="fw-semibold">{booking.phone}</div>
                    </Col>
                    <Col sm={6}>
                      <div className="text-muted">Email</div>
                      <div className="fw-semibold">{booking.email}</div>
                    </Col>
                    <Col sm={6}>
                      <div className="text-muted">Tickets</div>
                      <div className="fw-semibold">{booking.quantity} ticket(s)</div>
                    </Col>
                    <Col sm={6}>
                      <div className="text-muted">Total Amount Paid</div>
                      <div className="fw-bold fs-5" style={{ color: '#6b1d1d' }}>
                        ₹{Number(booking.totalAmount).toFixed(2)}
                      </div>
                    </Col>
                  </Row>

                  <div className="de-summary-box p-3 small">
                    <div className="d-flex justify-content-between mb-1">
                      <span>
                        Base ({booking.quantity} × ₹{booking.pricePerTicket})
                      </span>
                      <span>₹{(booking.quantity * booking.pricePerTicket).toFixed(2)}</span>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span>Convenience Charges</span>
                      <span>₹{Number(booking.convenienceCharge).toFixed(2)}</span>
                    </div>
                    {booking.razorpayPaymentId && (
                      <div className="d-flex justify-content-between mt-1 pt-1 border-top border-warning-subtle text-success fw-semibold">
                        <span>{booking.paymentMethod || 'Razorpay'}</span>
                        <span>Ref: {booking.razorpayPaymentId}</span>
                      </div>
                    )}
                  </div>
                </Col>

                <Col md={4} className="text-center">
                  <div className="de-summary-box p-3 d-inline-block">
                    <QRCodeSVG
                      value={qrPayload}
                      size={156}
                      fgColor="#5c1616"
                      bgColor="#fdf4e3"
                    />
                    <div className="small fw-bold mt-2" style={{ color: '#6b1d1d' }}>
                      Entry Verification QR
                    </div>
                  </div>
                </Col>
              </Row>

              <hr className="my-4" />

              <div className="small text-muted mb-3">
                <i className="bi bi-telephone-fill text-warning me-1" /> Need help? Call{' '}
                <a href="tel:+919014760662" className="fw-semibold text-dark text-decoration-none">
                  +91 9014760662
                </a>{' '}
                or email{' '}
                <a
                  href="mailto:vaseemmohammad2104@gmail.com"
                  className="fw-semibold text-dark text-decoration-none"
                >
                  vaseemmohammad2104@gmail.com
                </a>
              </div>

              <div className="d-flex flex-wrap gap-3 justify-content-between align-items-center">
                <Button
                  onClick={handleDownloadPdf}
                  className="btn-saffron px-4 py-2"
                  disabled={downloading}
                >
                  {downloading ? (
                    <>
                      <Spinner size="sm" className="me-2" /> Generating PDF...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-file-earmark-pdf me-2" /> Download PDF Confirmation
                    </>
                  )}
                </Button>

                <div className="d-flex gap-2">
                  <Button as={Link} to="/my-bookings" className="btn-outline-maroon">
                    My Bookings
                  </Button>
                  <Button as={Link} to="/temples" variant="outline-secondary">
                    Browse More Temples
                  </Button>
                </div>
              </div>
            </Card.Body>
          </Card>

          <FeedbackFormCard
            bookingId={booking._id}
            templeName={booking.temple?.name}
            existingFeedback={existingFeedback}
            onSubmitted={(fb) => setExistingFeedback(fb)}
          />
        </Col>
      </Row>
    </Container>
  );
};

export default BookingSuccessPage;
