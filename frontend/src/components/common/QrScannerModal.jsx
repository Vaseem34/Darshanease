import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Badge, Button, Card, Form, Modal, Nav, Spinner } from 'react-bootstrap';
import { Html5Qrcode } from 'html5-qrcode';
import { bookingService } from '../../services/bookingService';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

const READER_ELEMENT_ID = 'de-qr-scanner-region';

const extractBookingIdFromQr = (rawText) => {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed?.bookingId) return String(parsed.bookingId).trim();
  } catch {
    // Not JSON — check plain reference string
  }
  const match = trimmed.match(/DE-\d{8}-[A-F0-9]{6}/i);
  return match ? match[0].toUpperCase() : trimmed;
};

const QrScannerModal = ({ show, onHide }) => {
  const { showToast } = useToast();
  const [scanTab, setScanTab] = useState('camera');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState('');
  const [verifiedPass, setVerifiedPass] = useState(null);
  const [lastRawQr, setLastRawQr] = useState('');

  const scannerRef = useRef(null);

  const stopCamera = useCallback(async () => {
    const instance = scannerRef.current;
    if (!instance) return;
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
      await instance.clear();
    } catch {
      // Ignore cleanup errors when modal closes
    } finally {
      scannerRef.current = null;
      setCameraActive(false);
    }
  }, []);

  const handleDecodedCode = useCallback(
    async (decodedText) => {
      setLastRawQr(decodedText);
      const bookingRef = extractBookingIdFromQr(decodedText);
      if (!bookingRef) {
        setVerifyError('QR code does not contain a valid DarshanEase booking reference.');
        return;
      }

      await stopCamera();
      setVerifying(true);
      setVerifyError('');
      setVerifiedPass(null);
      try {
        const res = await bookingService.verifyPass(bookingRef);
        setVerifiedPass(res.pass);
        showToast(`Scanned & Verified ${res.pass.bookingId}`, 'success');
      } catch (err) {
        setVerifyError(extractErrorMessage(err));
      } finally {
        setVerifying(false);
      }
    },
    [stopCamera, showToast]
  );

  const startCamera = useCallback(async () => {
    setCameraError('');
    setVerifyError('');
    setVerifiedPass(null);
    await stopCamera();

    try {
      const html5QrCode = new Html5Qrcode(READER_ELEMENT_ID);
      scannerRef.current = html5QrCode;
      await html5QrCode.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          handleDecodedCode(decodedText);
        },
        () => {
          // Per-frame scan misses are expected until QR aligns
        }
      );
      setCameraActive(true);
    } catch (err) {
      scannerRef.current = null;
      setCameraActive(false);
      setCameraError(
        err?.message ||
          'Camera unavailable or permission denied. Switch to "Upload QR Image" to scan a ticket file.'
      );
    }
  }, [handleDecodedCode, stopCamera]);

  useEffect(() => {
    if (!show) {
      stopCamera();
      setVerifiedPass(null);
      setVerifyError('');
      setCameraError('');
      setLastRawQr('');
    }
  }, [show, stopCamera]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await stopCamera();
    setVerifyError('');
    setVerifiedPass(null);
    setVerifying(true);

    try {
      const fileScanner = new Html5Qrcode('de-qr-file-temp');
      const decodedText = await fileScanner.scanFile(file, true);
      fileScanner.clear();
      await handleDecodedCode(decodedText);
    } catch {
      setVerifying(false);
      setVerifyError('Could not detect a QR code in the uploaded image. Try a clearer crop.');
    }
  };

  return (
    <Modal show={show} onHide={onHide} centered size="lg">
      <Modal.Header closeButton className="bg-light">
        <Modal.Title className="font-display fw-bold">
          <i className="bi bi-qr-code-scan text-warning me-2" />
          Darshan Pass QR Scanner
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="p-4">
        <Nav variant="pills" className="de-pills gap-2 mb-3">
          <Nav.Item>
            <Nav.Link
              active={scanTab === 'camera'}
              onClick={() => setScanTab('camera')}
            >
              <i className="bi bi-camera-video me-1" /> Live Camera Scan
            </Nav.Link>
          </Nav.Item>
          <Nav.Item>
            <Nav.Link
              active={scanTab === 'upload'}
              onClick={() => {
                stopCamera();
                setScanTab('upload');
              }}
            >
              <i className="bi bi-image me-1" /> Scan QR Image File
            </Nav.Link>
          </Nav.Item>
        </Nav>

        {scanTab === 'camera' && (
          <Card className="p-3 border text-center bg-light-subtle mb-3">
            <div
              id={READER_ELEMENT_ID}
              className="mx-auto overflow-hidden rounded border bg-dark"
              style={{ width: '100%', maxWidth: 380, minHeight: cameraActive ? 260 : 120 }}
            />
            {cameraError && (
              <Alert variant="warning" className="mt-3 mb-2 small text-start">
                {cameraError}
              </Alert>
            )}
            <div className="mt-3 d-flex justify-content-center gap-2">
              {!cameraActive ? (
                <Button className="btn-saffron px-4" onClick={startCamera}>
                  <i className="bi bi-camera-fill me-2" /> Start Camera Scanner
                </Button>
              ) : (
                <Button variant="outline-danger" onClick={stopCamera}>
                  <i className="bi bi-stop-circle me-2" /> Stop Camera
                </Button>
              )}
            </div>
          </Card>
        )}

        {scanTab === 'upload' && (
          <Card className="p-4 border bg-light-subtle mb-3">
            <div id="de-qr-file-temp" style={{ display: 'none' }} />
            <Form.Group controlId="qrImageFile">
              <Form.Label className="fw-semibold">
                Upload Ticket QR Screenshot (PNG / JPG / WEBP)
              </Form.Label>
              <Form.Control type="file" accept="image/*" onChange={handleFileUpload} />
              <div className="small text-muted mt-2">
                Tip: Capture or export the QR code from the devotee&apos;s Booking Confirmation or
                PDF pass.
              </div>
            </Form.Group>
          </Card>
        )}

        {verifying && (
          <div className="text-center py-3">
            <Spinner size="sm" className="me-2" /> Verifying pass against database...
          </div>
        )}

        {verifyError && <Alert variant="danger">{verifyError}</Alert>}

        {verifiedPass && (
          <Card className="de-summary-box p-3 border-success">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h5 className="font-display fw-bold mb-0 text-success">
                <i className="bi bi-patch-check-fill me-2" />
                {verifiedPass.valid ? 'VALID DARSHAN PASS' : `PASS ${verifiedPass.status.toUpperCase()}`}
              </h5>
              <Badge bg={verifiedPass.valid ? 'success' : 'danger'}>
                {verifiedPass.status}
              </Badge>
            </div>
            <div className="small">
              <div>
                <strong>Booking ID:</strong> {verifiedPass.bookingId}
              </div>
              <div>
                <strong>Temple:</strong> {verifiedPass.templeName} ({verifiedPass.templeLocation})
              </div>
              <div>
                <strong>Category &amp; Tickets:</strong> {verifiedPass.category} Darshan •{' '}
                {verifiedPass.quantity} ticket(s)
              </div>
              <div>
                <strong>Visit Date:</strong>{' '}
                {new Date(verifiedPass.visitDate).toLocaleDateString('en-IN')}
              </div>
              {verifiedPass.devoteeName && (
                <div className="mt-1 pt-1 border-top">
                  <strong>Devotee (Admin View):</strong> {verifiedPass.devoteeName} (
                  {verifiedPass.phone} • {verifiedPass.email})
                </div>
              )}
            </div>
          </Card>
        )}

        {lastRawQr && (
          <div className="small text-muted mt-2 text-truncate">
            Scanned Payload: <code>{lastRawQr}</code>
          </div>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="outline-secondary" onClick={onHide}>
          Close
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default QrScannerModal;
