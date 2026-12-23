import React, { useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Modal, Nav, Row, Spinner } from 'react-bootstrap';
import { QRCodeSVG } from 'qrcode.react';
import { extractErrorMessage } from '../../services/api';

const GPAY_SUFFIXES = ['@okicici', '@oksbi', '@okaxis', '@okhdfcbank'];

const buildUpiQuery = ({ payeeAddress, amount, orderId }) =>
  `pa=${encodeURIComponent(payeeAddress)}&pn=${encodeURIComponent('DarshanEase')}&am=${encodeURIComponent(
    amount
  )}&tn=${encodeURIComponent(orderId)}&cu=INR`;

const RazorpayCheckoutModal = ({ show, onHide, orderData, devoteeInfo, onConfirmPayment }) => {
  const [method, setMethod] = useState('gpay');
  const [gpayUpiId, setGpayUpiId] = useState('devotee@okicici');
  const [upiId, setUpiId] = useState('devotee@upi');
  const [bank, setBank] = useState('State Bank of India');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  if (!orderData) return null;

  const totalAmount = Number(orderData.breakdown?.totalAmount || 0).toFixed(2);
  const gpayQuery = buildUpiQuery({
    payeeAddress: 'darshanease@okicici',
    amount: totalAmount,
    orderId: orderData.orderId,
  });
  const gpayDeepLink = `tez://upi/pay?${gpayQuery}`;
  const upiUri = `upi://pay?${buildUpiQuery({
    payeeAddress: 'darshanease@icici',
    amount: totalAmount,
    orderId: orderData.orderId,
  })}`;

  const methodLabel =
    method === 'gpay'
      ? `Google Pay (${gpayUpiId.trim() || 'GPay QR'})`
      : method === 'upi'
      ? `Razorpay UPI (${upiId.trim() || 'QR Scan'})`
      : method === 'card'
      ? 'Razorpay Card (•••• 1111)'
      : `Razorpay NetBanking (${bank})`;

  const applyGpaySuffix = (suffix) => {
    const localPart = (gpayUpiId.split('@')[0] || 'devotee').trim() || 'devotee';
    setGpayUpiId(`${localPart}${suffix}`);
  };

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
      setError(extractErrorMessage(err) || 'Payment verification failed. Please retry.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Modal show={show} onHide={processing ? undefined : onHide} centered backdrop="static">
      <div
        className="text-white p-3 px-4 d-flex justify-content-between align-items-center rounded-top"
        style={{
          background:
            method === 'gpay'
              ? 'linear-gradient(135deg, #1a73e8 0%, #0d47a1 100%)'
              : 'linear-gradient(135deg, #072654 0%, #15438a 100%)',
        }}
      >
        <div>
          <div className="d-flex align-items-center gap-2">
            <span className="fw-bold fs-5">
              {method === 'gpay' ? 'Google Pay • Razorpay' : 'Razorpay'}
            </span>
            <Badge bg="light" text="dark" style={{ fontSize: '0.68rem' }}>
              {method === 'gpay' ? 'GPay UPI' : 'Instant Checkout'}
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

        <Nav variant="pills" className="gap-2 mb-3 flex-wrap">
          <Nav.Item>
            <Nav.Link
              active={method === 'gpay'}
              onClick={() => setMethod('gpay')}
              className="py-1 px-3 small fw-semibold"
            >
              <i className="bi bi-google me-1" /> Google Pay
            </Nav.Link>
          </Nav.Item>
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

        {method === 'gpay' && (
          <Card className="p-3 border bg-light-subtle text-center">
            <div className="d-flex align-items-center justify-content-center gap-2 mb-2">
              <span
                className="d-inline-flex align-items-center justify-content-center rounded-circle bg-white border fw-bold"
                style={{ width: 26, height: 26, color: '#1a73e8', fontSize: '0.85rem' }}
              >
                G
              </span>
              <span className="small fw-bold">Scan QR in Google Pay (GPay) or Pay via UPI ID</span>
            </div>

            <div className="d-inline-block bg-white p-2 rounded border mx-auto mb-2">
              <QRCodeSVG value={`upi://pay?${gpayQuery}`} size={136} fgColor="#1a73e8" />
            </div>

            <div className="mb-2">
              <Button
                as="a"
                href={gpayDeepLink}
                variant="outline-primary"
                size="sm"
                className="rounded-pill px-3"
              >
                <i className="bi bi-phone me-1" /> Open Google Pay App (Mobile)
              </Button>
            </div>

            <Form.Group className="text-start mt-2" controlId="rzpGpayUpiId">
              <Form.Label className="small fw-semibold mb-1">Google Pay UPI ID</Form.Label>
              <Form.Control
                size="sm"
                type="text"
                value={gpayUpiId}
                onChange={(e) => setGpayUpiId(e.target.value)}
                placeholder="yourname@okicici"
              />
              <div className="d-flex flex-wrap gap-1 mt-2">
                {GPAY_SUFFIXES.map((suffix) => (
                  <Button
                    key={suffix}
                    type="button"
                    size="sm"
                    variant="outline-secondary"
                    className="py-0 px-2"
                    style={{ fontSize: '0.72rem' }}
                    onClick={() => applyGpaySuffix(suffix)}
                  >
                    {suffix}
                  </Button>
                ))}
              </div>
            </Form.Group>
          </Card>
        )}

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
              <Form.Label className="small fw-semibold mb-1">Card Number</Form.Label>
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
          Secured by Google Pay UPI &amp; Razorpay Checkout.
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
          style={{ backgroundColor: method === 'gpay' ? '#1a73e8' : '#15438a' }}
        >
          {processing ? (
            <>
              <Spinner size="sm" className="me-2" /> Authorizing...
            </>
          ) : (
            <>
              <i className="bi bi-lock-fill me-2" />
              {method === 'gpay' ? `Pay ₹${totalAmount} with Google Pay` : `Pay ₹${totalAmount}`}
            </>
          )}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default RazorpayCheckoutModal;
