const mongoose = require('mongoose');
const Temple = require('../models/Temple');
const DarshanService = require('../models/DarshanService');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');
const { generateWithGemini } = require('../utils/geminiClient');

const HELPLINE_PHONE = '9014760662';
const HELPLINE_EMAIL = 'vaseemmohammad2104@gmail.com';

const ALLOWED_STATIC_ROUTES = new Set([
  '/',
  '/temples',
  '/my-bookings',
  '/login',
  '/register',
  '/organizer/dashboard',
  '/admin/dashboard',
]);

/**
 * Validates AI-suggested navigation/scroll actions to ensure only safe internal app routes run.
 */
const sanitizeAiAction = (rawAction) => {
  if (!rawAction || typeof rawAction !== 'object') return null;

  if (rawAction.type === 'scroll' && ['top', 'down'].includes(rawAction.direction)) {
    return {
      type: 'scroll',
      direction: rawAction.direction,
      label: String(rawAction.label || 'Scroll Page').slice(0, 60),
    };
  }

  if (rawAction.type === 'navigate' && typeof rawAction.path === 'string') {
    const cleanPath = rawAction.path.trim();
    const [pathname] = cleanPath.split('?');

    const isAllowed =
      ALLOWED_STATIC_ROUTES.has(pathname) ||
      /^\/temples\/[a-f0-9]{24}(\/book)?$/i.test(pathname);

    if (isAllowed) {
      return {
        type: 'navigate',
        path: cleanPath,
        label: String(rawAction.label || 'Open Page').slice(0, 60),
      };
    }
  }

  return null;
};

/**
 * Extracts optional trailing [[ACTION:{...}]] block from AI output.
 */
const extractReplyAndAction = (rawText) => {
  const match = rawText.match(/\[\[ACTION:(\{.*?\})\]\]\s*$/s);
  if (!match) {
    return { reply: rawText.trim(), action: null };
  }

  const cleanedReply = rawText.slice(0, match.index).trim();
  let parsedAction = null;
  try {
    parsedAction = sanitizeAiAction(JSON.parse(match[1]));
  } catch {
    parsedAction = null;
  }

  return {
    reply: cleanedReply || 'Taking you there now.',
    action: parsedAction,
  };
};

/**
 * @desc    Conversational & Voice-Action AI assistant ("DarshanSaathi") grounded in live DarshanEase data
 * @route   POST /api/ai/chat
 * @access  Public (personalized booking context added only when authenticated as devotee)
 */
/**
 * Grounded local fallback when external Gemini API experiences transient capacity/timeout spikes.
 */
const buildLocalFallbackReply = (message, temples, servicesByTemple, chargePercent, myBookings = []) => {
  const q = message.toLowerCase();

  if (q.includes('helpline') || q.includes('phone') || q.includes('contact') || q.includes('email')) {
    return {
      reply: `You can reach the 24/7 DarshanEase Pilgrim Helpline at +91 ${HELPLINE_PHONE} (${HELPLINE_PHONE}) or email ${HELPLINE_EMAIL}.`,
      action: null,
    };
  }

  if (q.includes('my booking') || q.includes('bookings') || q.includes('booking id')) {
    if (myBookings.length > 0) {
      const list = myBookings
        .slice(0, 3)
        .map(
          (b) =>
            `- ${b.bookingId}: ${b.temple?.name || 'Temple'} (${b.status}, Total INR ${b.totalAmount})`
        )
        .join('\n');
      return {
        reply: `Here are your recent bookings:\n${list}`,
        action: { type: 'navigate', path: '/my-bookings', label: 'Open My Bookings' },
      };
    }
    return {
      reply: 'Opening your bookings page now.',
      action: { type: 'navigate', path: '/my-bookings', label: 'Open My Bookings' },
    };
  }

  const matchedTemple = temples.find(
    (t) =>
      q.includes(t.name.toLowerCase()) ||
      t.name
        .toLowerCase()
        .split(/\s+/)
        .some((word) => word.length > 4 && q.includes(word))
  );

  if (matchedTemple) {
    const tSvcs = servicesByTemple.get(matchedTemple._id.toString()) || [];
    const svcInfo = tSvcs.map((s) => `${s.category}: INR ${s.price}`).join(', ');
    const wantsBook = q.includes('book');
    return {
      reply: `${matchedTemple.name} (${matchedTemple.location}) — Timings: ${matchedTemple.timings}. ${
        svcInfo ? `Darshan options: ${svcInfo}.` : ''
      } (+${chargePercent}% convenience fee).`,
      action: wantsBook
        ? { type: 'navigate', path: `/temples/${matchedTemple._id}/book`, label: `Book ${matchedTemple.name}` }
        : { type: 'navigate', path: `/temples/${matchedTemple._id}`, label: `Open ${matchedTemple.name}` },
    };
  }

  return {
    reply: `DarshanEase lists ${temples.length} sacred temples with Normal & VIP darshan passes (+${chargePercent}% convenience fee). For assistance, call +91 ${HELPLINE_PHONE} or email ${HELPLINE_EMAIL}.`,
    action: q.includes('temple') ? { type: 'navigate', path: '/temples', label: 'Explore Temples' } : null,
  };
};

const chatWithAssistant = async (req, res, next) => {
  try {
    const { message, history = [] } = req.body;
    const chargePercent = Number(process.env.CONVENIENCE_CHARGE_PERCENT || 5);

    const [temples, services] = await Promise.all([
      Temple.find().select('name location timings description').sort({ createdAt: -1 }).lean(),
      DarshanService.find({ isActive: true }).select('temple category price description').lean(),
    ]);

    const servicesByTemple = new Map();
    for (const svc of services) {
      const key = svc.temple.toString();
      if (!servicesByTemple.has(key)) servicesByTemple.set(key, []);
      servicesByTemple.get(key).push(svc);
    }

    const catalogText =
      temples.length === 0
        ? 'No temples are currently listed on the platform.'
        : temples
            .map((t) => {
              const tServices = servicesByTemple.get(t._id.toString()) || [];
              const svcLine =
                tServices.length > 0
                  ? tServices
                      .map(
                        (s) =>
                          `${s.category} (serviceId:${s._id}): INR ${s.price} - ${s.description}`
                      )
                      .join(' | ')
                  : 'No active darshan categories listed yet';
              return `- [templeId:${t._id}] ${t.name} | Location: ${t.location} | Timings: ${t.timings} | Services: ${svcLine}`;
            })
            .join('\n');

    let userContextText = 'User status: Guest visitor (not logged in).';
    let devoteeBookings = [];
    if (req.user) {
      userContextText = `Logged-in User: ${req.user.name} (Role: ${req.user.role}).`;
      // Privacy guard: only devotees receive their own booking summary; organizers never see devotee PII
      if (req.user.role === 'devotee') {
        devoteeBookings = await Booking.find({ devotee: req.user._id })
          .populate('temple', 'name location')
          .populate('darshanService', 'category')
          .sort({ createdAt: -1 })
          .limit(5)
          .lean();

        if (devoteeBookings.length > 0) {
          const bookingSummary = devoteeBookings
            .map(
              (b) =>
                `  * ${b.bookingId}: ${b.temple?.name || 'Temple'} (${
                  b.darshanService?.category || 'Darshan'
                }), Visit: ${new Date(b.visitDate).toISOString().split('T')[0]}, Qty: ${
                  b.quantity
                }, Total: INR ${b.totalAmount}, Status: ${b.status}`
            )
            .join('\n');
          userContextText += `\nDevotee Own Bookings:\n${bookingSummary}`;
        } else {
          userContextText += '\nDevotee has no bookings yet.';
        }
      } else if (req.user.role === 'organizer') {
        userContextText +=
          '\nNote: Booker personal identities are restricted to Administrators only.';
      }
    }

    const systemInstruction = `You are "DarshanSaathi", the helpful, respectful voice-and-text AI assistant for DarshanEase — a temple darshan booking platform.

Platform Contact & Rules:
- Official 24/7 Pilgrim Helpline Phone: +91 ${HELPLINE_PHONE} (${HELPLINE_PHONE})
- Official Support Email: ${HELPLINE_EMAIL}
- Platform convenience fee: ${chargePercent}% on top of base ticket total (Total = Price x Quantity + ${chargePercent}% convenience fee).
- Roles on DarshanEase: Devotee (browse temples, book Normal/VIP darshan, download QR-enabled PDF passes from My Bookings), Temple Organizer (manage temples, upload images, set Normal/VIP pricing, view temple ticket counts/revenue — without devotee personal details), Administrator (full platform analytics, user management, and access to who booked tickets).
- Ticket quantity limit per booking: 1 to 20 tickets.
- Privacy Rule: NEVER reveal who booked tickets to non-admin users. Only share a devotee's own bookings with that logged-in devotee.
- Never invent temple names, prices, timings, or IDs that are not in the catalog below.
- Keep responses concise and natural so they sound great when spoken aloud via text-to-speech.

Voice & App Action Commands:
If the user explicitly asks to open, go to, navigate to, search for, or book a page/temple (or scroll the page), append ONE single-line marker at the very end of your response in this exact format:
[[ACTION:{"type":"navigate","path":"<valid_path>","label":"<short button label>"}]]
Valid path examples using exact IDs from the catalog:
- Temple detail page: /temples/<templeId>
- Book a temple/category: /temples/<templeId>/book?service=<serviceId> (or /temples/<templeId>/book)
- Search temples: /temples?search=<keyword>
- All temples: /temples
- Devotee bookings: /my-bookings
- Login / Register / Home: /login, /register, /
- Organizer / Admin Dashboard: /organizer/dashboard, /admin/dashboard
- Scroll command: [[ACTION:{"type":"scroll","direction":"top","label":"Scroll to Top"}]] or direction "down"
Only append [[ACTION:...]] when the user asks to perform an action/navigation. Do NOT mention the [[ACTION:...]] syntax in your prose.

Current Live Temple Catalog:
${catalogText}

${userContextText}`;

    const sanitizedHistory = Array.isArray(history)
      ? history
          .slice(-8)
          .filter(
            (item) =>
              item &&
              typeof item.content === 'string' &&
              item.content.trim() &&
              ['user', 'assistant', 'model'].includes(item.role)
          )
          .map((item) => ({
            role: item.role === 'user' ? 'user' : 'model',
            parts: [{ text: item.content.trim().slice(0, 1200) }],
          }))
      : [];

    const contents = [
      ...sanitizedHistory,
      { role: 'user', parts: [{ text: message.trim() }] },
    ];

    try {
      const result = await generateWithGemini({
        systemInstruction,
        contents,
        temperature: 0.45,
        maxOutputTokens: 650,
      });

      const { reply, action } = extractReplyAndAction(result.text);

      return res.status(200).json({
        success: true,
        reply,
        action,
        model: result.model,
      });
    } catch {
      const fallback = buildLocalFallbackReply(
        message,
        temples,
        servicesByTemple,
        chargePercent,
        devoteeBookings
      );
      return res.status(200).json({
        success: true,
        reply: fallback.reply,
        action: fallback.action,
        model: 'darshanease-grounded-fallback',
      });
    }
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Generate AI temple description or darshan service inclusions for organizers
 * @route   POST /api/ai/generate-temple-content
 * @access  Private (Organizer)
 */
const generateTempleContent = async (req, res, next) => {
  try {
    const { type, name, location, timings, templeName, category, price } = req.body;

    let prompt = '';
    if (type === 'darshan_description') {
      prompt = `Write a clear, respectful 1 to 2 sentence description (20-40 words max) for a "${
        category || 'Normal'
      }" darshan ticket category priced at INR ${price ?? 100} at "${
        templeName || 'the temple'
      }". Focus on queue experience, convenience, and pilgrim clarity. Return only the description text without quotes or headings.`;
    } else {
      if (!name || !location) {
        return next(
          new AppError(
            'Temple name and location are required to draft a temple description.',
            400
          )
        );
      }
      prompt = `Write an inviting, respectful 2-paragraph temple profile description (around 80-120 words total) for "${name}" located in "${location}"${
        timings ? ` with operating timings "${timings}"` : ''
      }. Highlight spiritual heritage, peaceful darshan atmosphere, and helpful etiquette/guidance for devotees. Return only the description text without markdown headings or bullet lists.`;
    }

    try {
      const result = await generateWithGemini({
        systemInstruction:
          'You are a knowledgeable Indian temple heritage and pilgrimage content writer for DarshanEase.',
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        temperature: 0.7,
        maxOutputTokens: 320,
      });

      return res.status(200).json({
        success: true,
        content: result.text,
        model: result.model,
      });
    } catch {
      const fallbackContent =
        type === 'darshan_description'
          ? `${
              category === 'VIP' ? 'Priority corridor' : 'Regulated timed-slot'
            } darshan pass for ${templeName || 'the temple'} offering smooth sanctum entry.`
          : `${name} in ${location} welcomes devotees into a serene spiritual atmosphere${
              timings ? ` during ${timings}` : ''
            }. Known for sacred heritage and traditional worship, the shrine provides organized queue darshan and peaceful prayer experiences.\n\nPilgrims are encouraged to carry a valid photo ID, wear modest traditional attire, and book Normal or VIP passes online through DarshanEase for effortless QR-verified entry.`;

      return res.status(200).json({
        success: true,
        content: fallbackContent,
        model: 'darshanease-grounded-fallback',
      });
    }
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Generate a personalized AI pilgrim visit guide for a specific temple
 * @route   POST /api/ai/visit-guide
 * @access  Public
 */
const generateVisitGuide = async (req, res, next) => {
  try {
    const { templeId } = req.body;
    if (!templeId || !mongoose.Types.ObjectId.isValid(templeId)) {
      return next(new AppError('Valid templeId is required.', 400));
    }

    const temple = await Temple.findById(templeId).lean();
    if (!temple) {
      return next(new AppError('Temple not found.', 404));
    }

    const services = await DarshanService.find({
      temple: temple._id,
      isActive: true,
    }).lean();

    const serviceSummary =
      services.length > 0
        ? services.map((s) => `${s.category} (INR ${s.price}): ${s.description}`).join('; ')
        : 'Standard temple entry';

    const prompt = `Create a concise, practical Pilgrim Visit Guide for "${temple.name}" in "${
      temple.location
    }".
Operating timings: ${temple.timings}
Available darshan options: ${serviceSummary}
Temple overview: ${temple.description}

Structure the guide briefly using these 4 short sections:
1. Best Time to Visit (aligned with ${temple.timings})
2. Choosing Normal vs VIP Darshan
3. Dress Code & Temple Etiquette
4. Quick Packing Checklist (e.g., valid photo ID + QR e-ticket PDF)`;

    try {
      const result = await generateWithGemini({
        systemInstruction:
          'You are DarshanSaathi, an experienced pilgrimage planner for DarshanEase. Keep advice practical, respectful, and under 220 words.',
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        temperature: 0.6,
        maxOutputTokens: 500,
      });

      return res.status(200).json({
        success: true,
        guide: result.text,
        model: result.model,
      });
    } catch {
      const fallbackGuide = `1. Best Time to Visit: Arrive early within operating hours (${temple.timings}) for tranquil morning darshan.\n2. Choosing Normal vs VIP Darshan: ${serviceSummary}.\n3. Dress Code & Etiquette: Modest traditional attire is recommended; maintain silence inside the sanctum.\n4. Quick Packing Checklist: Carry your DarshanEase QR PDF ticket, original photo ID, and footwear bag. Helpline: 9014760662.`;
      return res.status(200).json({
        success: true,
        guide: fallbackGuide,
        model: 'darshanease-grounded-fallback',
      });
    }
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  chatWithAssistant,
  generateTempleContent,
  generateVisitGuide,
};
