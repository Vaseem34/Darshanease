import React, { useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Row, Spinner } from 'react-bootstrap';
import { feedbackService } from '../../services/feedbackService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

const FeedbackFormCard = ({ bookingId, templeName, existingFeedback, onSubmitted }) => {
  const { showToast } = useToast();
  const [submitted, setSubmitted] = useState(existingFeedback || null);
  const [rating, setRating] = useState(5);
  const [queueExperience, setQueueExperience] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (submitted) {
    return (
      <Card className="de-summary-box p-4 mt-4 de-fade-up">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h5 className="font-display fw-bold mb-0">
            <i className="bi bi-patch-check-fill text-success me-2" />
            Thank You for Your Feedback!
          </h5>
          <Badge bg="warning" text="dark" className="px-3 py-2">
            ★ {submitted.rating}/5
          </Badge>
        </div>
        <p className="small text-muted mb-1">
          Queue &amp; Booking Experience: <strong>{submitted.queueExperience || 5}/5</strong>
        </p>
        <p className="mb-0 fst-italic text-dark">&ldquo;{submitted.comment}&rdquo;</p>
      </Card>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!comment.trim() || comment.trim().length < 3) {
      setError('Please write a short comment (at least 3 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const data = await feedbackService.submitFeedback({
        bookingId,
        rating,
        queueExperience,
        comment: comment.trim(),
      });
      setSubmitted(data.feedback);
      showToast('Thank you! Your feedback has been recorded.', 'success');
      if (onSubmitted) onSubmitted(data.feedback);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="de-summary-box p-4 mt-4 de-fade-up">
      <div className="mb-3">
        <h5 className="font-display fw-bold mb-1">
          <i className="bi bi-star-fill text-warning me-2" />
          Share Your Booking &amp; Darshan Feedback
        </h5>
        <p className="small text-muted mb-0">
          Rate your reservation experience for <strong>{templeName}</strong> to help fellow pilgrims.
        </p>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <Form onSubmit={handleSubmit}>
        <Row className="g-3 mb-3">
          <Col sm={6}>
            <Form.Label className="small fw-semibold d-block">Overall Rating</Form.Label>
            <div className="d-flex gap-2 align-items-center">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="btn btn-sm p-1 border-0 bg-transparent"
                  aria-label={`Rate ${star} star`}
                >
                  <i
                    className={`bi ${
                      star <= rating ? 'bi-star-fill text-warning' : 'bi-star text-muted'
                    } fs-4`}
                  />
                </button>
              ))}
              <span className="small fw-bold ms-1">{rating}/5</span>
            </div>
          </Col>

          <Col sm={6}>
            <Form.Group controlId="queueRating">
              <Form.Label className="small fw-semibold">
                Booking &amp; Pass Experience (1–5)
              </Form.Label>
              <Form.Select
                size="sm"
                value={queueExperience}
                onChange={(e) => setQueueExperience(Number(e.target.value))}
              >
                <option value={5}>5 — Effortless &amp; Smooth</option>
                <option value={4}>4 — Very Good</option>
                <option value={3}>3 — Satisfactory</option>
                <option value={2}>2 — Needs Improvement</option>
                <option value={1}>1 — Poor</option>
              </Form.Select>
            </Form.Group>
          </Col>
        </Row>

        <Form.Group className="mb-3" controlId="feedbackComment">
          <Form.Label className="small fw-semibold">Your Review *</Form.Label>
          <Form.Control
            as="textarea"
            rows={2}
            placeholder="How was the booking flow, pricing transparency, or temple visit?"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={800}
          />
        </Form.Group>

        <Button type="submit" className="btn-maroon px-4" disabled={submitting}>
          {submitting ? (
            <>
              <Spinner size="sm" className="me-2" /> Submitting...
            </>
          ) : (
            <>
              Submit Feedback <i className="bi bi-send ms-1" />
            </>
          )}
        </Button>
      </Form>
    </Card>
  );
};

export default FeedbackFormCard;
