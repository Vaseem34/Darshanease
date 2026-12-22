const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const connectDB = require('../config/db');
const User = require('../models/User');
const Temple = require('../models/Temple');
const DarshanService = require('../models/DarshanService');
const Booking = require('../models/Booking');
const Feedback = require('../models/Feedback');
const Message = require('../models/Message');
const generateBookingId = require('../utils/generateBookingId');

const seedDatabase = async ({ skipConnect = false, exitOnFinish = true } = {}) => {
  try {
    if (!skipConnect) {
      await connectDB();
    }

    console.log('Clearing existing DarshanEase collections...');
    await Promise.all([
      Feedback.deleteMany({}),
      Message.deleteMany({}),
      Booking.deleteMany({}),
      DarshanService.deleteMany({}),
      Temple.deleteMany({}),
      User.deleteMany({}),
    ]);

    console.log('Creating 3 Admins, 6 Organizers, and 8 Devotees...');
    const [
      _adminMain,
      _adminOps,
      _adminSupport,
      orgKashi,
      orgSouth,
      orgHimalaya,
      orgCoastal,
      orgDakshin,
      orgShakti,
      devAarav,
      devMeera,
      devRohan,
      devAnanya,
      devVikram,
      devKabir,
      devPriya,
      devSiddharth,
    ] = await User.create([
      {
        name: 'Platform Administrator',
        email: 'admin@darshanease.com',
        password: 'Admin@123',
        phone: '+91 90000 00001',
        role: 'admin',
      },
      {
        name: 'Trust Operations Admin',
        email: 'ops.admin@darshanease.com',
        password: 'Admin@123',
        phone: '+91 90000 00002',
        role: 'admin',
      },
      {
        name: 'Devotee Support Admin',
        email: 'support.admin@darshanease.com',
        password: 'Admin@123',
        phone: '+91 90000 00003',
        role: 'admin',
      },
      {
        name: 'Sri Kashi Temple Trust',
        email: 'organizer@darshanease.com',
        password: 'Organizer@123',
        phone: '+91 98111 22334',
        role: 'organizer',
      },
      {
        name: 'Devasthanam Heritage Board',
        email: 'devasthanam@darshanease.com',
        password: 'Organizer@123',
        phone: '+91 98222 33445',
        role: 'organizer',
      },
      {
        name: 'Himalayan & Char Dham Board',
        email: 'himalayandham@darshanease.com',
        password: 'Organizer@123',
        phone: '+91 98333 44556',
        role: 'organizer',
      },
      {
        name: 'Paschim & Coastal Shrine Trust',
        email: 'coastalshrines@darshanease.com',
        password: 'Organizer@123',
        phone: '+91 98444 55667',
        role: 'organizer',
      },
      {
        name: 'Dakshin Sacred Mandirs Trust',
        email: 'dakshin@darshanease.com',
        password: 'Organizer@123',
        phone: '+91 98555 66778',
        role: 'organizer',
      },
      {
        name: 'Purva & Shakti Peeth Board',
        email: 'shaktipeeth@darshanease.com',
        password: 'Organizer@123',
        phone: '+91 98666 77889',
        role: 'organizer',
      },
      {
        name: 'Aarav Sharma',
        email: 'devotee@darshanease.com',
        password: 'Devotee@123',
        phone: '+91 98765 43210',
        role: 'devotee',
      },
      {
        name: 'Meera Nair',
        email: 'meera@darshanease.com',
        password: 'Devotee@123',
        phone: '+91 98765 11223',
        role: 'devotee',
      },
      {
        name: 'Rohan Deshmukh',
        email: 'rohan@darshanease.com',
        password: 'Devotee@123',
        phone: '+91 98765 22334',
        role: 'devotee',
      },
      {
        name: 'Ananya Iyer',
        email: 'ananya@darshanease.com',
        password: 'Devotee@123',
        phone: '+91 98765 33445',
        role: 'devotee',
      },
      {
        name: 'Vikramaditya Rao',
        email: 'vikram@darshanease.com',
        password: 'Devotee@123',
        phone: '+91 98765 44556',
        role: 'devotee',
      },
      {
        name: 'Kabir Malhotra',
        email: 'kabir@darshanease.com',
        password: 'Devotee@123',
        phone: '+91 98765 55667',
        role: 'devotee',
      },
      {
        name: 'Priya Kulkarni',
        email: 'priya@darshanease.com',
        password: 'Devotee@123',
        phone: '+91 98765 66778',
        role: 'devotee',
      },
      {
        name: 'Siddharth Menon',
        email: 'siddharth@darshanease.com',
        password: 'Devotee@123',
        phone: '+91 98765 77889',
        role: 'devotee',
      },
    ]);

    console.log('Creating 15 sacred temples with multi-image galleries...');
    const templeConfigs = [
      {
        name: 'Sri Kashi Vishwanath Temple',
        location: 'Varanasi, Uttar Pradesh',
        timings: '03:00 AM - 11:00 PM (Daily)',
        description:
          'One of the twelve sacred Jyotirlingas dedicated to Lord Shiva along the western bank of the holy river Ganga in Varanasi. Experience Mangala Aarti, Sugam Darshan, and the tranquil Kashi Vishwanath Dham corridor.',
        images: ['/uploads/temples/seed-kashi.jpg', '/uploads/temples/seed-mahakaleshwar.jpg'],
        organizer: orgKashi._id,
        normalPrice: 50,
        normalDesc: 'Regulated general queue entry for peaceful sanctum darshan.',
        vipPrice: 300,
        vipDesc: 'Sugam priority darshan entry via dedicated corridor with prasad.',
      },
      {
        name: 'Sri Venkateswara Swamy Temple',
        location: 'Tirumala, Andhra Pradesh',
        timings: '04:30 AM - 10:30 PM (Daily)',
        description:
          'Perched atop the sacred Tirumala hills, this grand Dravidian temple welcomes millions of pilgrims seeking the blessings of Lord Venkateswara. Reserve timed Sarva or Special Entry VIP Darshan smoothly.',
        images: ['/uploads/temples/seed-tirumala.jpg', '/uploads/temples/seed-meenakshi.jpg'],
        organizer: orgSouth._id,
        normalPrice: 100,
        normalDesc: 'Standard timed-slot Sarva Darshan pass with queue assistance.',
        vipPrice: 500,
        vipDesc: 'Special Entry VIP Break Darshan with Tirupati Laddu Prasadam voucher.',
      },
      {
        name: 'Shree Somnath Jyotirlinga Temple',
        location: 'Prabhas Patan, Veraval, Gujarat',
        timings: '06:00 AM - 10:00 PM (Daily)',
        description:
          'Revered as the first Adi Jyotirlinga shrine of Lord Shiva overlooking the Arabian Sea. Built in traditional Chalukya stone architecture, offering serene coastal sunset darshan and evening aarti.',
        images: ['/uploads/temples/seed-somnath.jpg', '/uploads/temples/seed-dwarkadhish.jpg'],
        organizer: orgKashi._id,
        normalPrice: 40,
        normalDesc: 'Standard coastal shrine entry for morning or evening darshan.',
        vipPrice: 250,
        vipDesc: 'Priority Aarti & sanctum darshan access with guided assistance.',
      },
      {
        name: 'Sri Meenakshi Amman Temple',
        location: 'Madurai, Tamil Nadu',
        timings: '05:00 AM - 09:30 PM (Daily)',
        description:
          'Historic architectural jewel along the Vaigai River famed for its soaring sculpted gopurams, Golden Lotus Tank, and sacred Hall of Thousand Pillars dedicated to Goddess Meenakshi and Lord Sundareswarar.',
        images: ['/uploads/temples/seed-meenakshi.jpg', '/uploads/temples/seed-rameswaram.jpg'],
        organizer: orgSouth._id,
        normalPrice: 50,
        normalDesc: 'General entry across the primary Amman and Sundareswarar shrines.',
        vipPrice: 250,
        vipDesc: 'Special priority darshan pass with sacred temple tour assistance.',
      },
      {
        name: 'Shree Mahakaleshwar Jyotirlinga',
        location: 'Ujjain, Madhya Pradesh',
        timings: '04:00 AM - 11:00 PM (Daily)',
        description:
          'The only south-facing (Dakshinamukhi) Jyotirlinga shrine located beside the sacred Rudra Sagar lake in Ujjain. Renowned for divine Bhasma Aarti traditions and the Mahakal Lok corridor.',
        images: ['/uploads/temples/seed-mahakaleshwar.jpg', '/uploads/temples/seed-kashi.jpg'],
        organizer: orgKashi._id,
        normalPrice: 80,
        normalDesc: 'Regulated Mukh Darshan & queue pass via Mahakal Lok entry.',
        vipPrice: 350,
        vipDesc: 'Shighra VIP priority sanctum corridor entry with prasad.',
      },
      {
        name: 'Shree Jagannath Temple',
        location: 'Puri, Odisha',
        timings: '05:30 AM - 10:30 PM (Daily)',
        description:
          'One of the four cardinal Char Dham pilgrimage destinations along the Bay of Bengal coast, famous for its towering Kalinga shikhara, Patitapabana banner, and sacred Mahaprasad traditions.',
        images: ['/uploads/temples/seed-jagannath.jpg', '/uploads/temples/seed-somnath.jpg'],
        organizer: orgCoastal._id,
        normalPrice: 50,
        normalDesc: 'Standard Singhadwara pilgrim entry for sanctum darshan.',
        vipPrice: 300,
        vipDesc: 'Guided priority darshan pass with Ananda Bazar Mahaprasad coupon.',
      },
      {
        name: 'Shree Siddhivinayak Temple',
        location: 'Prabhadevi, Mumbai, Maharashtra',
        timings: '05:30 AM - 10:00 PM (Daily)',
        description:
          'Beloved gold-domed urban sanctuary dedicated to Lord Ganesha in the heart of Mumbai. Millions of devotees visit every Tuesday and on Sankashti Chaturthi seeking auspicious blessings.',
        images: ['/uploads/temples/seed-siddhivinayak.jpg', '/uploads/temples/seed-tirumala.jpg'],
        organizer: orgCoastal._id,
        normalPrice: 50,
        normalDesc: 'Timed-slot Mukh Darshan queue entry for serene prayer.',
        vipPrice: 280,
        vipDesc: 'Expedited Gabhara sanctum darshan pass with Modak prasad.',
      },
      {
        name: 'Shri Kedarnath Dham',
        location: 'Rudraprayag, Uttarakhand',
        timings: '04:00 AM - 09:00 PM (Seasonal)',
        description:
          'Nestled amid majestic snow-clad Himalayan peaks beside the Mandakini River, this ancient stone Jyotirlinga temple offers deeply spiritual high-altitude darshan and evening Sandhya Aarti.',
        images: ['/uploads/temples/seed-kedarnath.jpg', '/uploads/temples/seed-kashi.jpg'],
        organizer: orgHimalaya._id,
        normalPrice: 120,
        normalDesc: 'Regulated Himalayan pilgrim token for general sanctum queue.',
        vipPrice: 600,
        vipDesc: 'Priority Rudrabhishek & VIP sanctum darshan pass with warm shelter.',
      },
      {
        name: 'Shri Badrinath Temple',
        location: 'Chamoli, Uttarakhand',
        timings: '04:30 AM - 09:00 PM (Seasonal)',
        description:
          'Situated between the Nar and Narayan mountain ranges along the Alaknanda River, Badrinath Dham is a revered Char Dham shrine dedicated to Lord Vishnu with sacred Tapt Kund hot springs nearby.',
        images: ['/uploads/temples/seed-kedarnath.jpg', '/uploads/temples/seed-tirumala.jpg'],
        organizer: orgHimalaya._id,
        normalPrice: 100,
        normalDesc: 'Standard timed pilgrim pass for Badrivishal main sanctum.',
        vipPrice: 550,
        vipDesc: 'Special Vishwakarma VIP darshan with Tulsi & Chana Amrit prasad.',
      },
      {
        name: 'Sri Ramanathaswamy Temple',
        location: 'Rameswaram, Tamil Nadu',
        timings: '05:00 AM - 09:00 PM (Daily)',
        description:
          'Celebrated Char Dham and Jyotirlinga temple on Rameswaram island renowned for having the longest magnificently sculpted stone-pillared corridors in the world and 22 sacred Theerthams.',
        images: ['/uploads/temples/seed-rameswaram.jpg', '/uploads/temples/seed-meenakshi.jpg'],
        organizer: orgDakshin._id,
        normalPrice: 60,
        normalDesc: 'General sanctum entry and corridor pilgrimage pass.',
        vipPrice: 320,
        vipDesc: 'Special Abhishekam & priority Jyotirlinga darshan access.',
      },
      {
        name: 'Maa Vaishno Devi Bhawan',
        location: 'Katra, Trikuta Hills, Jammu & Kashmir',
        timings: '05:00 AM - 10:00 PM (Daily)',
        description:
          'Revered holy cave shrine of Mata Vaishno Devi nestled inside the Trikuta mountains. Pre-booked darshan passes ensure smooth pilgrim flow after the scenic hill trek or battery car ride.',
        images: ['/uploads/temples/seed-mahakaleshwar.jpg', '/uploads/temples/seed-kedarnath.jpg'],
        organizer: orgHimalaya._id,
        normalPrice: 75,
        normalDesc: 'Standard Yatra Parchi & regulated Bhawan cave darshan pass.',
        vipPrice: 450,
        vipDesc: 'Priority Atka Aarti & express cave darshan slot with prasad.',
      },
      {
        name: 'Shree Dwarkadhish Temple',
        location: 'Dwarka, Gujarat',
        timings: '06:30 AM - 09:30 PM (Daily)',
        description:
          'Ancient five-storied limestone Jagat Mandir rising gracefully above the Gomti River confluence with the Arabian Sea. Part of the sacred Char Dham and revered as Lord Krishna’s kingdom.',
        images: ['/uploads/temples/seed-dwarkadhish.jpg', '/uploads/temples/seed-somnath.jpg'],
        organizer: orgCoastal._id,
        normalPrice: 45,
        normalDesc: 'General Moksha Dwara entry for Shringar and Sandhya darshan.',
        vipPrice: 260,
        vipDesc: 'Priority Mangala & Shringar VIP darshan pass with Tulsi prasad.',
      },
      {
        name: 'Sri Brihadeeswarar Temple',
        location: 'Thanjavur, Tamil Nadu',
        timings: '06:00 AM - 08:30 PM (Daily)',
        description:
          'UNESCO World Heritage Chola granite masterpiece famed for its towering Vimana, monolithic Nandi shrine, and timeless bronze and fresco artistry dedicated to Lord Shiva.',
        images: ['/uploads/temples/seed-rameswaram.jpg', '/uploads/temples/seed-tirumala.jpg'],
        organizer: orgDakshin._id,
        normalPrice: 40,
        normalDesc: 'Standard Big Temple sanctum and courtyard darshan pass.',
        vipPrice: 220,
        vipDesc: 'Priority Pradosham & sanctum darshan pass with heritage booklet.',
      },
      {
        name: 'Maa Kamakhya Shakti Peeth',
        location: 'Nilachal Hill, Guwahati, Assam',
        timings: '05:30 AM - 09:00 PM (Daily)',
        description:
          'One of the oldest and most revered Shakti Peethas overlooking the Brahmaputra River atop Nilachal Hill, known for sacred tantric traditions and serene hilltop vistas.',
        images: ['/uploads/temples/seed-jagannath.jpg', '/uploads/temples/seed-siddhivinayak.jpg'],
        organizer: orgShakti._id,
        normalPrice: 60,
        normalDesc: 'Regulated general sanctum queue pass for Maa Kamakhya darshan.',
        vipPrice: 500,
        vipDesc: 'Special direct priority entry pass with Devi prasad.',
      },
      {
        name: 'Dakshineswar Kali Temple',
        location: 'Kolkata, West Bengal',
        timings: '06:00 AM - 08:30 PM (Daily)',
        description:
          'Iconic nine-spired Navaratna temple on the eastern bank of the Hooghly River consecrated to Goddess Bhavatarini Kali and closely associated with Sri Ramakrishna Paramahamsa.',
        images: ['/uploads/temples/seed-siddhivinayak.jpg', '/uploads/temples/seed-kashi.jpg'],
        organizer: orgShakti._id,
        normalPrice: 30,
        normalDesc: 'General Bhavatarini Kali sanctum and Panchavati darshan pass.',
        vipPrice: 200,
        vipDesc: 'Priority Sandhya Aarti darshan pass with Bhog prasad token.',
      },
    ];

    const temples = await Temple.create(
      templeConfigs.map(({ name, location, timings, description, images, organizer }) => ({
        name,
        location,
        timings,
        description,
        images,
        organizer,
      }))
    );

    console.log('Creating 30 Normal & VIP darshan services...');
    const darshanPayload = [];
    temples.forEach((temple, idx) => {
      const cfg = templeConfigs[idx];
      darshanPayload.push(
        {
          temple: temple._id,
          category: 'Normal',
          price: cfg.normalPrice,
          description: cfg.normalDesc,
          isActive: true,
        },
        {
          temple: temple._id,
          category: 'VIP',
          price: cfg.vipPrice,
          description: cfg.vipDesc,
          isActive: true,
        }
      );
    });
    const services = await DarshanService.create(darshanPayload);

    const chargePercent = Number(process.env.CONVENIENCE_CHARGE_PERCENT || 5);
    const calcAmounts = (price, qty) => {
      const subtotal = price * qty;
      const convenienceCharge = Number(((subtotal * chargePercent) / 100).toFixed(2));
      const totalAmount = Number((subtotal + convenienceCharge).toFixed(2));
      return { convenienceCharge, totalAmount };
    };

    const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    const svcAt = (templeIndex, cat) =>
      services[templeIndex * 2 + (cat === 'VIP' ? 1 : 0)];

    const bookingSpecs = [
      { dev: devAarav, tIdx: 0, cat: 'VIP', qty: 2, offset: 5, status: 'Confirmed' },
      { dev: devAarav, tIdx: 1, cat: 'Normal', qty: 4, offset: 9, status: 'Confirmed' },
      { dev: devAarav, tIdx: 4, cat: 'VIP', qty: 2, offset: 15, status: 'Confirmed' },
      { dev: devAarav, tIdx: 6, cat: 'Normal', qty: 3, offset: -5, status: 'Completed' },
      { dev: devAarav, tIdx: 2, cat: 'VIP', qty: 1, offset: 12, status: 'Cancelled' },
      { dev: devMeera, tIdx: 3, cat: 'VIP', qty: 2, offset: 6, status: 'Confirmed' },
      { dev: devMeera, tIdx: 9, cat: 'Normal', qty: 5, offset: 11, status: 'Confirmed' },
      { dev: devMeera, tIdx: 2, cat: 'VIP', qty: 2, offset: -3, status: 'Completed' },
      { dev: devRohan, tIdx: 7, cat: 'VIP', qty: 2, offset: 18, status: 'Confirmed' },
      { dev: devRohan, tIdx: 8, cat: 'Normal', qty: 3, offset: 20, status: 'Confirmed' },
      { dev: devRohan, tIdx: 5, cat: 'VIP', qty: 4, offset: -8, status: 'Completed' },
      { dev: devAnanya, tIdx: 10, cat: 'VIP', qty: 3, offset: 7, status: 'Confirmed' },
      { dev: devAnanya, tIdx: 11, cat: 'Normal', qty: 2, offset: 14, status: 'Confirmed' },
      { dev: devVikram, tIdx: 1, cat: 'VIP', qty: 3, offset: 4, status: 'Confirmed' },
      { dev: devVikram, tIdx: 0, cat: 'Normal', qty: 6, offset: -2, status: 'Completed' },
      { dev: devKabir, tIdx: 12, cat: 'VIP', qty: 2, offset: 8, status: 'Confirmed' },
      { dev: devKabir, tIdx: 13, cat: 'VIP', qty: 2, offset: 13, status: 'Confirmed' },
      { dev: devPriya, tIdx: 14, cat: 'Normal', qty: 4, offset: 6, status: 'Confirmed' },
      { dev: devPriya, tIdx: 6, cat: 'VIP', qty: 2, offset: -4, status: 'Completed' },
      { dev: devSiddharth, tIdx: 13, cat: 'Normal', qty: 3, offset: 16, status: 'Confirmed' },
      { dev: devSiddharth, tIdx: 14, cat: 'VIP', qty: 2, offset: 10, status: 'Confirmed' },
      { dev: devSiddharth, tIdx: 12, cat: 'Normal', qty: 5, offset: -6, status: 'Completed' },
    ];

    console.log('Creating 22 sample bookings across temples...');
    const createdBookings = await Booking.create(
      bookingSpecs.map((spec) => {
        const temple = temples[spec.tIdx];
        const svc = svcAt(spec.tIdx, spec.cat);
        return {
          devotee: spec.dev._id,
          temple: temple._id,
          darshanService: svc._id,
          devoteeName: spec.dev.name,
          phone: spec.dev.phone,
          email: spec.dev.email,
          visitDate: daysFromNow(spec.offset),
          quantity: spec.qty,
          pricePerTicket: svc.price,
          ...calcAmounts(svc.price, spec.qty),
          bookingId: generateBookingId(),
          status: spec.status,
        };
      })
    );

    console.log('Creating sample verified pilgrim feedback on completed bookings...');
    const completedBookings = createdBookings.filter((b) => b.status === 'Completed');
    const feedbackComments = [
      'Peaceful sanctum darshan and super smooth QR ticket scanning at the gate.',
      'Well organized queue management and helpful temple staff throughout the visit.',
      'VIP entry saved us almost two hours. Clean premises and blessed prasadam counter.',
      'Seamless booking PDF pass and tranquil morning aarti ambiance.',
      'Very respectful volunteer guidance for senior citizens in our family.',
    ];
    await Feedback.create(
      completedBookings.map((b, idx) => {
        const parts = b.devoteeName.split(/\s+/);
        const label = `${parts[0]}${parts[1] ? ` ${parts[1][0]}.` : ''} (Verified Pilgrim)`;
        return {
          booking: b._id,
          temple: b.temple,
          devotee: b.devotee,
          reviewerLabel: label,
          rating: idx % 2 === 0 ? 5 : 4,
          queueExperience: 5,
          comment: feedbackComments[idx % feedbackComments.length],
        };
      })
    );

    console.log('Seeding initial real-time pilgrim lounge messages...');
    await Message.create([
      {
        room: 'general',
        sender: _adminSupport._id,
        senderName: 'Devotee Support Admin',
        senderRole: 'admin',
        text: 'Namaste pilgrims! Welcome to the DarshanEase Live Pilgrim Lounge. Share temple travel updates or reach our 24/7 helpline at 9014760662.',
      },
      {
        room: 'general',
        sender: devAarav._id,
        senderName: 'Aarav Sharma',
        senderRole: 'devotee',
        text: 'Visited Shree Siddhivinayak Temple this morning — QR pass verification took less than a minute!',
      },
      {
        room: 'support',
        sender: _adminSupport._id,
        senderName: 'Devotee Support Admin',
        senderRole: 'admin',
        text: 'Welcome to Live Support Desk! Post your question here or call +91 9014760662 / email vaseemmohammad2104@gmail.com.',
      },
    ]);

    console.log('\nSeed completed successfully!');
    console.log('Summary: 3 Admins, 6 Organizers, 8 Devotees, 15 Temples, 30 Darshan Services, 22 Bookings');
    console.log('-------------------------------------------');
    console.log('Demo Accounts:');
    console.log('  Admins:     admin@darshanease.com / ops.admin@darshanease.com / support.admin@darshanease.com (Admin@123)');
    console.log('  Organizers: organizer@ / devasthanam@ / himalayandham@ / coastalshrines@ / dakshin@ / shaktipeeth@darshanease.com (Organizer@123)');
    console.log('  Devotees:   devotee@ / meera@ / rohan@ / ananya@ / vikram@ / kabir@ / priya@ / siddharth@darshanease.com (Devotee@123)');
    console.log('-------------------------------------------');

    if (exitOnFinish) {
      await mongoose.connection.close();
      process.exit(0);
    }
  } catch (error) {
    console.error('Database seed failed:', error);
    if (exitOnFinish) {
      await mongoose.connection.close();
      process.exit(1);
    }
    throw error;
  }
};

if (require.main === module) {
  seedDatabase();
}

module.exports = seedDatabase;
