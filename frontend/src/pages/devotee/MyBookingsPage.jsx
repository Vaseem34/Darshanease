import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Container,
  Form,
  Modal,
  Row,
  Spinner,
  Table,
} from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { bookingService } from '../../services/bookingService';
import { feedbackService } from '../../services/feedbackService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import FeedbackFormCard from '../../components/devotee/FeedbackFormCard';

const MyBookingsPage = () => {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [feedbackMap, setFeedbackMap] = useState(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [downloadingId, setDownloadingId] = useState('');
  const [cancellingId, setCancellingId] = useState('');
  const [feedbackBooking, setFeedbackBooking] = useState(null);

  const fetchBookingsAndFeedback = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [bookingsRes, fbRes] = await Promise.all([
        bookingService.getMyBookings(),
        feedbackService.getMyFeedback().catch(() => ({ feedbacks: [] })),
      ]);
      setBookings(bookingsRes.bookings || []);
      const map = new Map();
      for (const fb of fbRes.feedbacks || []) {
        map.set(fb.booking, fb);
      }
      setFeedbackMap(map);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookingsAndFeedback();
  }, [fetchBookingsAndFeedback]);

  const handleDownloadPdf = async (booking) => {
    setDownloadingId(booking._id);
    try {
      await bookingService.downloadBookingPdf(booking._id, booking.bookingId);
      showToast(`Downloaded ticket ${booking.bookingId}`, 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to download PDF'), 'danger');
    } finally {
      setDownloadingId('');
    }
  };

  const handleCancelBooking = async (booking) => {
    if (!window.confirm(`Cancel booking ${booking.bookingId} for ${booking.temple?.name}?`)) {
      return;
    }
    setCancellingId(booking._id);
    try {
      await bookingService.cancelBooking(booking._id);
      showToast(`Booking ${booking.bookingId} cancelled.`, 'info');
      await fetchBookingsAndFeedback();
    } catch (err) {
      showToast(extractErrorMessage(err), 'danger');
    } finally {
      setCancellingId('');
    }
  };

  const filteredBookings =
    statusFilter === 'ALL'
      ? bookings
      : bookings.filter((b) => b.status === statusFilter);

  const totalTickets = bookings.reduce((sum, b) => sum + (b.quantity || 0), 0);
  const totalSpent = bookings
    .filter((b) => b.status !== 'Cancelled')
    .reduce((sum, b) => sum + (b.totalAmount || 0), 0);

  return (
    <>
      <section className="de-page-header py-4">
        <Container className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
          <div>
            <h1 className="font-display fw-bold mb-1">My Darshan Bookings</h1>
            <p className="mb-0 opacity-90">
              View reservations, download QR PDF passes, cancel upcoming slots, or share feedback.
            </p>
          </div>
          <Button as={Link} to="/temples" className="btn-saffron px-4">
            <i className="bi bi-plus-circle me-2" /> Book New Darshan
          </Button>
        </Container>
      </section>

      <Container className="py-4 py-md-5">
        {error && <Alert variant="danger">{error}</Alert>}

        {loading ? (
          <LoadingSpinner message="Loading your booking history..." />
        ) : (
          <>
            <Row className="g-3 mb-4">
              <Col md={4}>
                <Card className="de-stat-card p-3">
                  <div className="small text-muted fw-semibold">Total Bookings</div>
                  <div className="fs-3 fw-bold">{bookings.length}</div>
                </Card>
              </Col>
              <Col md={4}>
                <Card className="de-stat-card maroon p-3">
                  <div className="small text-muted fw-semibold">Total Tickets Booked</div>
                  <div className="fs-3 fw-bold">{totalTickets}</div>
                </Card>
              </Col>
              <Col md={4}>
                <Card className="de-stat-card gold p-3">
                  <div className="small text-muted fw-semibold">Total Amount Paid</div>
                  <div className="fs-3 fw-bold">₹{totalSpent.toFixed(2)}</div>
                </Card>
              </Col>
            </Row>

            {bookings.length === 0 ? (
              <Card className="de-card p-5 text-center">
                <i className="bi bi-ticket-perforated fs-1 text-muted d-block mb-2" />
                <h5 className="font-display fw-bold">No Bookings Yet</h5>
                <p className="text-muted mb-3">
                  Explore temples and reserve your first darshan pass in seconds.
                </p>
                <div>
                  <Button as={Link} to="/temples" className="btn-saffron px-4">
                    Browse Temples
                  </Button>
                </div>
              </Card>
            ) : (
              <Card className="de-card p-3 p-md-4">
                <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
                  <h5 className="font-display fw-bold mb-0">Reservation History</h5>
                  <Form.Select
                    size="sm"
                    style={{ maxWidth: 200 }}
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </Form.Select>
                </div>

                <Table responsive hover className="de-table align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Booking ID</th>
                      <th>Temple</th>
                      <th>Category</th>
                      <th>Visit Date</th>
                      <th>Tickets</th>
                      <th>Total (₹)</th>
                      <th>Status</th>
                      <th>Feedback</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBookings.map((booking) => {
                      const fb = feedbackMap.get(booking._id);
                      return (
                        <tr key={booking._id}>
                          <td>
                            <Link
                              to={`/bookings/success/${booking._id}`}
                              state={{ booking }}
                              className="fw-bold text-decoration-none"
                              style={{ color: '#6b1d1d' }}
                            >
                              {booking.bookingId}
                            </Link>
                          </td>
                          <td>
                            <div className="fw-semibold">{booking.temple?.name}</div>
                            <div className="small text-muted">{booking.temple?.location}</div>
                          </td>
                          <td>
                            <Badge
                              bg=""
                              className={
                                booking.darshanService?.category === 'VIP'
                                  ? 'badge-vip'
                                  : 'badge-saffron'
                              }
                            >
                              {booking.darshanService?.category}
                            </Badge>
                          </td>
                          <td>
                            {new Date(booking.visitDate).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </td>
                          <td>{booking.quantity}</td>
                          <td className="fw-bold">₹{Number(booking.totalAmount).toFixed(2)}</td>
                          <td>
                            <Badge
                              bg={
                                booking.status === 'Cancelled'
                                  ? 'danger'
                                  : booking.status === 'Completed'
                                  ? 'primary'
                                  : 'success'
                              }
                            >
                              {booking.status}
                            </Badge>
                          </td>
                          <td>
                            {fb ? (
                              <Badge bg="warning" text="dark">
                                ★ {fb.rating}/5
                              </Badge>
                            ) : booking.status !== 'Cancelled' ? (
                              <Button
                                size="sm"
                                variant="outline-warning"
                                className="text-dark fw-semibold py-0 px-2"
                                onClick={() => setFeedbackBooking(booking)}
                              >
                                <i className="bi bi-star me-1" /> Rate
                              </Button>
                            ) : (
                              <span className="small text-muted">—</span>
                            )}
                          </td>
                          <td className="text-end text-nowrap">
                            <Button
                              size="sm"
                              className="btn-saffron me-1"
                              onClick={() => handleDownloadPdf(booking)}
                              disabled={downloadingId === booking._id}
                            >
                              {downloadingId === booking._id ? (
                                <Spinner size="sm" />
                              ) : (
                                <>
                                  <i className="bi bi-file-earmark-pdf me-1" /> PDF
                                </>
                              )}
                            </Button>
                            {booking.status === 'Confirmed' && (
                              <Button
                                size="sm"
                                variant="outline-danger"
                                onClick={() => handleCancelBooking(booking)}
                                disabled={cancellingId === booking._id}
                              >
                                {cancellingId === booking._id ? '...' : 'Cancel'}
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              </Card>
            )}
          </>
        )}
      </Container>

      <Modal
        show={Boolean(feedbackBooking)}
        onHide={() => setFeedbackBooking(null)}
        size="lg"
        centered
      >
        <Modal.Header closeButton className="bg-light">
          <Modal.Title className="font-display fw-bold">
            Feedback for {feedbackBooking?.bookingId}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="pt-0">
          {feedbackBooking && (
            <FeedbackFormCard
              bookingId={feedbackBooking._id}
              templeName={feedbackBooking.temple?.name}
              onSubmitted={() => {
                fetchBookingsAndFeedback();
                setFeedbackBooking(null);
              }}
            />
          )}
        </Modal.Body>
      </Modal>
    </>
  );
};

export default MyBookingsPage;
