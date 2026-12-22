const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');

/**
 * Generates a formatted DarshanEase e-ticket PDF containing booking details and an embedded QR code,
 * streaming it directly to the Express HTTP response.
 */
const generateBookingPdf = async (booking, res) => {
  const templeName = booking.temple?.name || 'Temple';
  const templeLocation = booking.temple?.location || '';
  const templeTimings = booking.temple?.timings || '';
  const category = booking.darshanService?.category || 'Normal';
  const formattedDate = new Date(booking.visitDate).toLocaleDateString('en-IN', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const qrPayload = JSON.stringify({
    bookingId: booking.bookingId,
    temple: templeName,
    category,
    devoteeName: booking.devoteeName,
    visitDate: new Date(booking.visitDate).toISOString().split('T')[0],
    quantity: booking.quantity,
    totalAmount: booking.totalAmount,
    status: booking.status,
  });

  const qrBuffer = await QRCode.toBuffer(qrPayload, {
    type: 'png',
    width: 170,
    margin: 1,
    color: {
      dark: '#5C1616',
      light: '#FFFDF7',
    },
  });

  const doc = new PDFDocument({ size: 'A4', margin: 45 });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="DarshanEase-${booking.bookingId}.pdf"`
  );

  doc.pipe(res);

  const pageWidth = doc.page.width;
  const contentWidth = pageWidth - 90;

  // Warm cream background card framing
  doc.rect(35, 35, pageWidth - 70, doc.page.height - 70).fill('#FFFDF7');
  doc.lineWidth(1.5).strokeColor('#D4AF37').rect(35, 35, pageWidth - 70, doc.page.height - 70).stroke();

  // Maroon & Saffron Header Banner
  doc.rect(35, 35, pageWidth - 70, 92).fill('#6B1D1D');
  doc.rect(35, 121, pageWidth - 70, 6).fill('#E65100');

  doc
    .fillColor('#FFF8E7')
    .font('Helvetica-Bold')
    .fontSize(24)
    .text('DarshanEase', 55, 56);

  doc
    .fillColor('#FFD580')
    .font('Helvetica')
    .fontSize(11)
    .text('OFFICIAL TEMPLE DARSHAN E-TICKET', 55, 88);

  // Booking Reference Pill on Top Right
  doc
    .roundedRect(pageWidth - 235, 54, 180, 48, 6)
    .fill('#8B2626');
  doc
    .fillColor('#FFD580')
    .font('Helvetica')
    .fontSize(8.5)
    .text('BOOKING REFERENCE', pageWidth - 225, 62, { width: 160, align: 'center' });
  doc
    .fillColor('#FFFFFF')
    .font('Helvetica-Bold')
    .fontSize(12)
    .text(booking.bookingId, pageWidth - 225, 77, { width: 160, align: 'center' });

  // Temple Summary Section
  let currentY = 150;
  doc
    .fillColor('#6B1D1D')
    .font('Helvetica-Bold')
    .fontSize(18)
    .text(templeName, 55, currentY, { width: contentWidth - 190 });

  currentY = doc.y + 4;
  doc
    .fillColor('#4A3728')
    .font('Helvetica')
    .fontSize(10.5)
    .text(`Location: ${templeLocation}`, 55, currentY, { width: contentWidth - 190 });

  currentY = doc.y + 3;
  doc.text(`Temple Timings: ${templeTimings}`, 55, currentY, { width: contentWidth - 190 });

  // Status Badge
  currentY = doc.y + 10;
  const badgeColor = booking.status === 'Cancelled' ? '#B71C1C' : '#1B5E20';
  doc.roundedRect(55, currentY, 130, 24, 4).fill(badgeColor);
  doc
    .fillColor('#FFFFFF')
    .font('Helvetica-Bold')
    .fontSize(10)
    .text(`STATUS: ${booking.status.toUpperCase()}`, 55, currentY + 7, {
      width: 130,
      align: 'center',
    });

  // Category Badge next to status
  const catColor = category === 'VIP' ? '#E65100' : '#5D4037';
  doc.roundedRect(195, currentY, 130, 24, 4).fill(catColor);
  doc
    .fillColor('#FFFFFF')
    .font('Helvetica-Bold')
    .fontSize(10)
    .text(`${category.toUpperCase()} DARSHAN`, 195, currentY + 7, {
      width: 130,
      align: 'center',
    });

  // QR Code Box on Right Side
  const qrX = pageWidth - 210;
  const qrY = 148;
  doc
    .roundedRect(qrX - 10, qrY - 8, 165, 185, 8)
    .fill('#FFF6E5')
    .lineWidth(1)
    .strokeColor('#E0C088')
    .stroke();
  doc.image(qrBuffer, qrX, qrY, { width: 145 });
  doc
    .fillColor('#5C1616')
    .font('Helvetica-Bold')
    .fontSize(8.5)
    .text('SCAN AT ENTRY GATE', qrX - 6, qrY + 152, { width: 157, align: 'center' });

  // Horizontal Divider
  const detailsTop = Math.max(currentY + 46, qrY + 195);
  doc
    .moveTo(55, detailsTop)
    .lineTo(pageWidth - 55, detailsTop)
    .lineWidth(1)
    .strokeColor('#E6D5B8')
    .stroke();

  // Two-column Details: Devotee & Visit Details
  const sectionY = detailsTop + 18;
  doc
    .fillColor('#6B1D1D')
    .font('Helvetica-Bold')
    .fontSize(12)
    .text('DEVOTEE INFORMATION', 55, sectionY);

  doc
    .fillColor('#6B1D1D')
    .font('Helvetica-Bold')
    .fontSize(12)
    .text('VISIT DETAILS', 310, sectionY);

  const drawLabelValue = (x, y, label, value) => {
    doc.fillColor('#7B6454').font('Helvetica').fontSize(9.5).text(label, x, y);
    doc.fillColor('#2C1B12').font('Helvetica-Bold').fontSize(10.5).text(String(value), x, y + 12);
  };

  drawLabelValue(55, sectionY + 24, 'Devotee Name', booking.devoteeName);
  drawLabelValue(55, sectionY + 60, 'Phone Number', booking.phone);
  drawLabelValue(55, sectionY + 96, 'Email Address', booking.email);

  drawLabelValue(310, sectionY + 24, 'Visit Date', formattedDate);
  drawLabelValue(310, sectionY + 60, 'Darshan Category', `${category} Darshan`);
  drawLabelValue(310, sectionY + 96, 'Number of Tickets', `${booking.quantity} Ticket(s)`);

  // Payment Breakdown Box
  const payBoxY = sectionY + 145;
  doc
    .roundedRect(55, payBoxY, contentWidth - 20, 125, 8)
    .fill('#FFF6E5')
    .lineWidth(1)
    .strokeColor('#E0C088')
    .stroke();

  doc
    .fillColor('#6B1D1D')
    .font('Helvetica-Bold')
    .fontSize(12)
    .text('PAYMENT SUMMARY', 72, payBoxY + 14);

  const baseSubtotal = (booking.pricePerTicket * booking.quantity).toFixed(2);
  const convCharge = Number(booking.convenienceCharge).toFixed(2);
  const grandTotal = Number(booking.totalAmount).toFixed(2);

  const drawRow = (y, label, amount, bold = false) => {
    doc
      .fillColor(bold ? '#6B1D1D' : '#3E2723')
      .font(bold ? 'Helvetica-Bold' : 'Helvetica')
      .fontSize(bold ? 12 : 10.5)
      .text(label, 72, y);
    doc
      .fillColor(bold ? '#6B1D1D' : '#3E2723')
      .font(bold ? 'Helvetica-Bold' : 'Helvetica')
      .fontSize(bold ? 12 : 10.5)
      .text(`INR ${amount}`, 320, y, { width: contentWidth - 285, align: 'right' });
  };

  drawRow(
    payBoxY + 40,
    `Darshan Tickets (${booking.quantity} x INR ${Number(booking.pricePerTicket).toFixed(2)})`,
    baseSubtotal
  );
  drawRow(payBoxY + 62, 'Platform Convenience Charges', convCharge);

  doc
    .moveTo(72, payBoxY + 86)
    .lineTo(pageWidth - 72, payBoxY + 86)
    .lineWidth(1)
    .strokeColor('#D4AF37')
    .stroke();

  drawRow(payBoxY + 96, 'Total Amount Paid', grandTotal, true);

  if (booking.razorpayPaymentId) {
    doc
      .fillColor('#1B5E20')
      .font('Helvetica')
      .fontSize(8.5)
      .text(
        `Paid via ${booking.paymentMethod || 'Razorpay'} • Payment ID: ${booking.razorpayPaymentId}`,
        72,
        payBoxY + 114
      );
  }

  // Temple Guidelines & Footer
  const notesY = payBoxY + 145;
  doc
    .fillColor('#6B1D1D')
    .font('Helvetica-Bold')
    .fontSize(10)
    .text('IMPORTANT PILGRIM GUIDELINES', 55, notesY);

  doc
    .fillColor('#5D4037')
    .font('Helvetica')
    .fontSize(9)
    .text(
      '1. Please carry a valid government-issued photo ID along with this e-ticket.\n' +
        '2. Arrive at the temple darshan entry gate at least 30 minutes before your scheduled visit.\n' +
        '3. Traditional and modest attire is recommended in accordance with temple customs.\n' +
        '4. 24/7 Pilgrim Helpline: +91 9014760662 | Email: vaseemmohammad2104@gmail.com',
      55,
      notesY + 16,
      { width: contentWidth - 20, lineGap: 4 }
    );

  doc
    .fillColor('#8D7B6D')
    .font('Helvetica')
    .fontSize(8.5)
    .text(
      `DarshanEase Helpline: +91 9014760662 • vaseemmohammad2104@gmail.com • Booked: ${new Date(booking.createdAt).toLocaleString('en-IN')}`,
      55,
      doc.page.height - 62,
      { width: contentWidth - 20, align: 'center' }
    );

  doc.end();
};

module.exports = generateBookingPdf;
