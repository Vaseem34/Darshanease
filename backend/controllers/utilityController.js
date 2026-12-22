const NAKSHATRA_LIST = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
  'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha',
  'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
];

const SPECIAL_NOTES = [
  'Auspicious day for Shiva & Surya prayers; early morning Mangala Aarti recommended.',
  'Favorable Nakshatra for family Sankalpa and Vishnu Sahasranama recitation.',
  'Ideal evening Sandhya Aarti alignment; VIP slots recommended during peak hours.',
  'Peaceful Muhurat for Shakti & Devi temple visits and Prasadam seva.',
];

/**
 * @desc    Returns daily Hindu Panchang & Muhurat darshan guidance + official helpline
 * @route   GET /api/panchang
 * @access  Public
 */
const getDailyPanchang = (req, res) => {
  const dateStr = req.query.date || new Date().toISOString().split('T')[0];
  const target = new Date(dateStr);
  const validDate = Number.isNaN(target.getTime()) ? new Date() : target;

  const dayOfYear = Math.floor(
    (validDate - new Date(validDate.getUTCFullYear(), 0, 0)) / (1000 * 60 * 60 * 24)
  );

  const weekday = validDate.toLocaleDateString('en-IN', { weekday: 'long' });
  const nakshatra = NAKSHATRA_LIST[dayOfYear % NAKSHATRA_LIST.length];
  const lunarDay = ((dayOfYear % 30) + 1);
  const paksha = lunarDay <= 15 ? 'Shukla Paksha' : 'Krishna Paksha';
  const tithiNum = lunarDay <= 15 ? lunarDay : lunarDay - 15;
  const note = SPECIAL_NOTES[dayOfYear % SPECIAL_NOTES.length];

  return res.status(200).json({
    success: true,
    panchang: {
      date: validDate.toISOString().split('T')[0],
      weekday,
      paksha,
      tithiDay: tithiNum,
      nakshatra,
      brahmaMuhurat: '04:42 AM - 05:30 AM',
      abhijitMuhurat: '11:54 AM - 12:42 PM',
      sandhyaAartiWindow: '06:15 PM - 07:10 PM',
      guidance: note,
      helplinePhone: '9014760662',
      helplineEmail: 'vaseemmohammad2104@gmail.com',
    },
  });
};

module.exports = { getDailyPanchang };
