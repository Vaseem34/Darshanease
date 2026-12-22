import React, { useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Modal, Nav, Row, Spinner } from 'react-bootstrap';
import { QRCodeSVG } from 'qrcode.react';

const RazorpayCheckoutModal = ({ show, onHide, orderData, devoteeInfo, onConfirmPayment }) => {
  const [method, setMethod] = useState('upi');
  const [upiId, setUpiId] = useState('devotee@upi');
  const [bank, setBank] = useState('State Bank of India');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  if (!orderData) return null;

  const totalAmount = Number(orderData.breakdown?.totalAmount || 0).toFixed(2);
  const upiUri = `upi://pay?pa=darshanease@icici&pn=DarshanEase&am=${totalAmount}&tn=${encodeURIComponent(
    orderData.orderId
  )}&cu=INR`;

  const methodLabel =
    method === 'upi'
      ? `Razorpay UPI (${upiId || 'QR Scan'})`
      : method === 'card'
      ? 'Razorpay Card (•••• 1111)'
      : `Razorpay NetBanking (${bank})`;

  const handlePayNow = async () => {
    setError('');
    setProcessing(true);
    try {
      const randomHex = Array.from(crypto.getRandomValues(new Uint8Array(6)))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      const simulatedPaymentId = `pay_rzp_${randomHex}`;
      await onConfirmPayment({
        razorpayOrderId: orderData.orderId,
        razorpayPaymentId: simulatedPaymentId,
        razorpaySignature: `sig_sandbox_${randomHex}`,
        paymentMethod: methodLabel,
      });
    } catch (err) {
      setError(err?.message || 'Payment verification failed. Please retry.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Modal show={show} onHide={processing ? undefined : onHide} centered backdrop="static">
      <div
        className="text-white p-3 px-4 d-flex justify-content-between align-items-center rounded-top"
        style={{ background: 'linear-gradient(135deg, #072654 0%, #15438a 100%)' }}
      >
        <div>
          <div className="d-flex align-items-center gap-2">
            <span className="fw-bold fs-5">Razorpay</span>
            <Badge bg="info" text="dark" style={{ fontSize: '0.68rem' }}>
              Test Mode
            </Badge>
          </div>
          <div className="small opacity-75">
            {orderData.templeName} • {orderData.category} Darshan
          </div>
        </div>
        <div className="text-end">
          <div className="small opacity-75">Payable</div>
          <div className="fw-bold fs-4">₹{totalAmount}</div>
        </div>
      </div>

      <Modal.Body className="p-4">
        {error && <Alert variant="danger">{error}</Alert>}

        <div className="d-flex justify-content-between small text-muted mb-3 bg-light p-2 rounded">
          <span>Order: {orderData.orderId}</span>
          <span>{devoteeInfo?.email}</span>
        </div>

        <Nav variant="pills" className="gap-2 mb-3">
          <Nav.Item>
            <Nav.Link
              active={method === 'upi'}
              onClick={() => setMethod('upi')}
              className="py-1 px-3 small"
            >
              <i className="bi bi-qr-code me-1" /> UPI / QR
            </Nav.Link>
          </Nav.Item>
          <Nav.Item>
            <Nav.Link
              active={method === 'card'}
              onClick={() => setMethod('card')}
              className="py-1 px-3 small"
            >
              <i className="bi bi-credit-card me-1" /> Card
            </Nav.Link>
          </Nav.Item>
          <Nav.Item>
            <Nav.Link
              active={method === 'netbanking'}
              onClick={() => setMethod('netbanking')}
              className="py-1 px-3 small"
            >
              <i className="bi bi-bank me-1" /> NetBanking
            </Nav.Link>
          </Nav.Item>
        </Nav>

        {method === 'upi' && (
          <Card className="p-3 border bg-light-subtle text-center">
            <div className="small fw-bold mb-2">Scan with any UPI App (GPay / PhonePe / Paytm)</div>
            <div className="d-inline-block bg-white p-2 rounded border mx-auto mb-2">
              <QRCodeSVG value={upiUri} size={136} fgColor="#072654" />
            </div>
            <Form.Group className="text-start mt-2" controlId="rzpUpiId">
              <Form.Label className="small fw-semibold mb-1">Or enter UPI ID</Form.Label>
              <Form.Control
                size="sm"
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="name@upi"
              />
            </Form.Group>
          </Card>
        )}

        {method === 'card' && (
          <Card className="p-3 border bg-light-subtle">
            <Form.Group className="mb-2">
              <Form.Label className="small fw-semibold mb-1">Test Card Number</Form.Label>
              <Form.Control size="sm" type="text" defaultValue="4111 1111 1111 1111" />
            </Form.Group>
            <Row className="g-2">
              <Col xs={6}>
                <Form.Label className="small fw-semibold mb-1">Expiry</Form.Label>
                <Form.Control size="sm" type="text" defaultValue="12/29" />
              </Col>
              <Col xs={6}>
                <Form.Label className="small fw-semibold mb-1">CVV</Form.Label>
                <Form.Control size="sm" type="password" defaultValue="123" />
              </Col>
            </Row>
          </Card>
        )}

        {method === 'netbanking' && (
          <Card className="p-3 border bg-light-subtle">
            <Form.Label className="small fw-semibold mb-1">Select Bank</Form.Label>
            <Form.Select size="sm" value={bank} onChange={(e) => setBank(e.target.value)}>
              <option>State Bank of India</option>
              <option>HDFC Bank</option>
              <option>ICICI Bank</option>
              <option>Axis Bank</option>
              <option>Kotak Mahindra Bank</option>
            </Form.Select>
          </Card>
        )}

        <div className="small text-muted mt-3">
          <i className="bi bi-shield-lock-fill text-success me-1" />
          Secured by Razorpay Checkout. Add live keys in <code>backend/.env</code> to use live
          merchant gateway.
        </div>
      </Modal.Body>

      <Modal.Footer className="d-flex justify-content-between">
        <Button variant="outline-secondary" onClick={onHide} disabled={processing}>
          Cancel
        </Button>
        <Button
          onClick={handlePayNow}
          disabled={processing}
          className="px-4 fw-semibold text-white border-0"
          style={{ backgroundColor: '#15438a' }}
        >
          {processing ? (
            <>
              <Spinner size="sm" className="me-2" /> Authorizing...
            </>
          ) : (
            <>
              <i className="bi bi-lock-fill me-2" /> Pay ₹{totalAmount}
            </>
          )}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default RazorpayCheckoutModal;
