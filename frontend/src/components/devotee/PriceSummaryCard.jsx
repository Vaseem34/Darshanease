import React from 'react';
import { Badge, Card } from 'react-bootstrap';

const PriceSummaryCard = ({ selectedService, quantity, convenienceChargePercent }) => {
  const unitPrice = selectedService ? Number(selectedService.price) : 0;
  const qty = Math.max(1, Number(quantity) || 1);
  const subtotal = unitPrice * qty;
  const chargePercent = Number(convenienceChargePercent) || 5;
  const convenienceCharge = Number(((subtotal * chargePercent) / 100).toFixed(2));
  const totalAmount = Number((subtotal + convenienceCharge).toFixed(2));

  return (
    <Card className="de-summary-box p-4 sticky-lg-top" style={{ top: '90px' }}>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h5 className="font-display fw-bold mb-0 text-dark">Booking Summary</h5>
        {selectedService && (
          <Badge bg="" className={selectedService.category === 'VIP' ? 'badge-vip' : 'badge-saffron'}>
            {selectedService.category} Darshan
          </Badge>
        )}
      </div>

      {!selectedService ? (
        <p className="text-muted small mb-0">
          Select a darshan category to preview the live price breakdown.
        </p>
      ) : (
        <>
          <div className="d-flex justify-content-between mb-2 small">
            <span className="text-muted">Ticket Price</span>
            <span className="fw-semibold">₹{unitPrice.toFixed(2)}</span>
          </div>
          <div className="d-flex justify-content-between mb-2 small">
            <span className="text-muted">Quantity</span>
            <span className="fw-semibold">{qty} ticket(s)</span>
          </div>
          <div className="d-flex justify-content-between mb-2 small">
            <span className="text-muted">Base Darshan Amount</span>
            <span className="fw-semibold">₹{subtotal.toFixed(2)}</span>
          </div>
          <div className="d-flex justify-content-between mb-3 small">
            <span className="text-muted">
              Convenience Charges ({chargePercent}%)
            </span>
            <span className="fw-semibold">₹{convenienceCharge.toFixed(2)}</span>
          </div>
          <hr className="my-2 border-warning-subtle" />
          <div className="d-flex justify-content-between align-items-center mt-2">
            <span className="fw-bold fs-6 text-dark">Total Payable</span>
            <span className="fw-bold fs-4" style={{ color: '#6b1d1d' }}>
              ₹{totalAmount.toFixed(2)}
            </span>
          </div>
          <p className="small text-muted mt-3 mb-0">
            <i className="bi bi-shield-check text-success me-1" />
            Instant confirmation &amp; QR-enabled PDF pass generated upon booking.
          </p>
        </>
      )}
    </Card>
  );
};

export default PriceSummaryCard;
