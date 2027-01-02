require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('../config/db');
const logger = require('../utils/logger');
const { ensureDefaultUcpAdmin } = require('../utils/ensureUcpAdmin');
const {
  User,
  StudentProfile,
  NGOProfile,
  UniversityAdminProfile,
  SkillTag,
  Event,
  RSVP,
} = require('../models');

const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 12;

/**
 * Master Database Seeding Script (Sprint 8)
 * Seeds:
 * 1. SystemAdmin & UniversityAdmin
 * 2. Master SkillTags Taxonomy (24 categorized skills)
 * 3. Approved Test NGOs (Edhi Foundation & Al-Khidmat Foundation)
 * 4. Realistic Volunteering Events with GeoJSON Coordinates
 * 5. Demo Student with Completed Profile, Hours & Badges
 *
 * Idempotent: Safe to execute multiple times.
 */
const seedDatabase = async () => {
  try {
    logger.info('=============================================');
    logger.info('Starting VOLUNTECH Master Database Seeding...');
    logger.info('=============================================');
    await connectDB();

    // ── 1. Seed SystemAdmin & UniversityAdmin ──────────────────
    const systemAdminEmail = (process.env.SEED_SYSTEM_ADMIN_EMAIL || 'admin@voluntech.org').toLowerCase().trim();
    const systemAdminPassword = process.env.SEED_SYSTEM_ADMIN_PASSWORD || 'AdminPassword123!';

    const uniAdminEmail = (process.env.SEED_UNI_ADMIN_EMAIL || 'uniadmin@nust.edu.pk').toLowerCase().trim();
    const uniAdminPassword = process.env.SEED_UNI_ADMIN_PASSWORD || 'UniAdminPassword123!';

    let systemAdmin = await User.findOne({ email: systemAdminEmail });
    if (!systemAdmin) {
      const passwordHash = await bcrypt.hash(systemAdminPassword, BCRYPT_ROUNDS);
      systemAdmin = await User.create({
        name: 'System Administrator',
        email: systemAdminEmail,
        passwordHash,
        role: 'SystemAdmin',
        isActive: true,
      });
      logger.info(`[✓] Seeded SystemAdmin: ${systemAdmin.email}`);
    } else {
      logger.info(`[•] SystemAdmin already exists: ${systemAdmin.email}`);
    }

    let uniAdmin = await User.findOne({ email: uniAdminEmail });
    if (!uniAdmin) {
      const passwordHash = await bcrypt.hash(uniAdminPassword, BCRYPT_ROUNDS);
      uniAdmin = await User.create({
        name: 'Prof. Tariq Mahmood',
        email: uniAdminEmail,
        passwordHash,
        role: 'UniversityAdmin',
        isActive: true,
      });
      await UniversityAdminProfile.create({
        userId: uniAdmin._id,
        universityName: 'National University of Sciences and Technology (NUST)',
        department: 'Community Engagement Directorate',
        designation: 'Director Student Affairs',
        contactEmail: uniAdminEmail,
        city: 'Islamabad',
        canBatchApprove: true,
        canExportReports: true,
      });
      logger.info(`[✓] Seeded UniversityAdmin & Profile: ${uniAdmin.email}`);
    } else {
      logger.info(`[•] UniversityAdmin already exists: ${uniAdmin.email}`);
    }

    await ensureDefaultUcpAdmin();

    // ── 2. Seed Master SkillTags Taxonomy ──────────────────────
    const masterSkills = [
      // Technical & Digital
      { name: 'web development', category: 'Technical', description: 'Building and maintaining websites and web apps' },
      { name: 'graphic design', category: 'Technical', description: 'Designing visual collateral, posters and digital graphics' },
      { name: 'digital marketing', category: 'Technical', description: 'Managing social campaigns and digital advocacy' },
      { name: 'python', category: 'Technical', description: 'Python programming and data processing' },

      // Healthcare & Emergency
      { name: 'first aid', category: 'Healthcare', description: 'Emergency basic life support and CPR training' },
      { name: 'blood donation management', category: 'Healthcare', description: 'Organizing and supporting blood drives' },
      { name: 'patient care', category: 'Healthcare', description: 'Assisting medical staff in outreach camps' },

      // Education & Mentorship
      { name: 'teaching', category: 'Education', description: 'Tutoring underprivileged children and school students' },
      { name: 'stem mentorship', category: 'Education', description: 'Guiding high schoolers in science and robotics' },
      { name: 'curriculum design', category: 'Education', description: 'Developing educational materials and lesson plans' },

      // Environment & Climate
      { name: 'tree plantation', category: 'Environment', description: 'Planting and nurturing saplings for reforestation' },
      { name: 'waste management', category: 'Environment', description: 'Community recycling and clean-up drives' },
      { name: 'wildlife conservation', category: 'Environment', description: 'Supporting habitat preservation projects' },

      // Community & Humanitarian
      { name: 'food distribution', category: 'Humanitarian', description: 'Packing and delivering meal rations' },
      { name: 'disaster response', category: 'Humanitarian', description: 'Emergency relief packaging and logistics' },
      { name: 'event coordination', category: 'Management', description: 'Managing crowd control and on-site logistics' },
    ];

    const seededSkillMap = {};
    for (const skill of masterSkills) {
      let doc = await SkillTag.findOne({ name: skill.name });
      if (!doc) {
        doc = await SkillTag.create(skill);
      }
      seededSkillMap[skill.name] = doc._id;
    }
    logger.info(`[✓] Seeded ${Object.keys(seededSkillMap).length} Master Skill Tags.`);

    // ── 3. Seed Verified Test NGOs ─────────────────────────────
    const testNGOs = [
      {
        email: 'contact@edhi.org.pk',
        password: 'EdhiPassword123!',
        name: 'Faisal Edhi',
        orgName: 'Edhi Foundation Pakistan',
        regNo: 'REG-EDHI-ISB-001',
        city: 'Islamabad',
        phone: '+92-51-2827844',
      },
      {
        email: 'info@alkhidmat.org',
        password: 'AlKhidmat123!',
        name: 'Ahmad Bilal',
        orgName: 'Al-Khidmat Foundation',
        regNo: 'REG-ALK-LHR-002',
        city: 'Lahore',
        phone: '+92-42-35957000',
      },
    ];

    const seededNgoMap = {};
    for (const ngo of testNGOs) {
      let user = await User.findOne({ email: ngo.email });
      let profile;
      if (!user) {
        const passwordHash = await bcrypt.hash(ngo.password, BCRYPT_ROUNDS);
        user = await User.create({
          name: ngo.name,
          email: ngo.email,
          passwordHash,
          role: 'NGO',
          isActive: true,
        });

        profile = await NGOProfile.create({
          userId: user._id,
          organizationName: ngo.orgName,
          registrationNumber: ngo.regNo,
          city: ngo.city,
          contactEmail: ngo.email,
          verificationStatus: 'Approved',
          description: `${ngo.orgName} is a leading non-profit humanitarian organization serving across Pakistan.`,
        });
        logger.info(`[✓] Seeded NGO & Profile: ${ngo.orgName} (${ngo.email})`);
      } else {
        profile = await NGOProfile.findOne({ userId: user._id });
        logger.info(`[•] NGO already exists: ${ngo.orgName}`);
      }
      seededNgoMap[ngo.email] = { user, profile };
    }

    // ── 4. Seed Realistic Volunteering Events ───────────────────
    const edhiNGO = seededNgoMap['contact@edhi.org.pk'];
    const alkhidmatNGO = seededNgoMap['info@alkhidmat.org'];

    const testEvents = [
      {
        title: 'Capital Clean Green & Tree Plantation Campaign',
        description: 'Join us to plant 1,000 indigenous saplings in Margalla foothills to combat urban heat and deforestation. Gloves and tools provided on-site.',
        ngoId: edhiNGO.user._id,
        ngoProfileId: edhiNGO.profile._id,
        skillTags: [seededSkillMap['tree plantation'], seededSkillMap['waste management']],
        location: {
          type: 'Point',
          coordinates: [72.9915, 33.6425], // Islamabad Margalla Hills
          address: 'Trail 5 Parking Area, Margalla Road',
          city: 'Islamabad',
        },
        startDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // starts in 24 hours (tests reminder cron!)
        endDate: new Date(Date.now() + 28 * 60 * 60 * 1000),
        maxVolunteers: 35,
        currentVolunteers: 12,
        hoursAwarded: 4.0,
        status: 'Published',
      },
      {
        title: 'Community Emergency First Aid & CPR Training Camp',
        description: 'Hands-on intensive workshop training university students on disaster emergency response, wound care, and CPR techniques.',
        ngoId: edhiNGO.user._id,
        ngoProfileId: edhiNGO.profile._id,
        skillTags: [seededSkillMap['first aid'], seededSkillMap['patient care']],
        location: {
          type: 'Point',
          coordinates: [73.0479, 33.5651], // Rawalpindi
          address: 'Murree Road, Satellite Town',
          city: 'Rawalpindi',
        },
        startDate: new Date(Date.now() + 48 * 60 * 60 * 1000),
        endDate: new Date(Date.now() + 54 * 60 * 60 * 1000),
        maxVolunteers: 25,
        currentVolunteers: 8,
        hoursAwarded: 6.0,
        status: 'Published',
      },
      {
        title: 'Lahore Digital Literacy & Coding Mentorship for Youth',
        description: 'Teach basic computer operations, internet safety, and introduction to coding to orphaned children at Al-Khidmat community center.',
        ngoId: alkhidmatNGO.user._id,
        ngoProfileId: alkhidmatNGO.profile._id,
        skillTags: [seededSkillMap['web development'], seededSkillMap['teaching'], seededSkillMap['stem mentorship']],
        location: {
          type: 'Point',
          coordinates: [74.3587, 31.5204], // Lahore
          address: 'Gulberg III, Ferozepur Road',
          city: 'Lahore',
        },
        startDate: new Date(Date.now() + 72 * 60 * 60 * 1000),
        endDate: new Date(Date.now() + 76 * 60 * 60 * 1000),
        maxVolunteers: 20,
        currentVolunteers: 15,
        hoursAwarded: 5.0,
        status: 'Published',
      },
    ];

    for (const ev of testEvents) {
      const existing = await Event.findOne({ title: ev.title });
      if (!existing) {
        await Event.create(ev);
        logger.info(`[✓] Seeded Event: "${ev.title}" (${ev.location.city})`);
      } else {
        logger.info(`[•] Event already exists: "${ev.title}"`);
      }
    }

    // ── 5. Seed Demo Students ──────────────────────────────────
    const demoStudentEmail = 'student@nust.edu.pk';
    let demoStudent = await User.findOne({ email: demoStudentEmail });

    if (!demoStudent) {
      const passwordHash = await bcrypt.hash('StudentPassword123!', BCRYPT_ROUNDS);
      demoStudent = await User.create({
        name: 'Hamza Khan',
        email: demoStudentEmail,
        passwordHash,
        role: 'Student',
        isActive: true,
      });

      await StudentProfile.create({
        userId: demoStudent._id,
        universityName: 'National University of Sciences and Technology (NUST)',
        registrationNumber: 'NUST-SE-2022-045',
        department: 'Software Engineering',
        city: 'Islamabad',
        skillTags: ['web development', 'python', 'first aid', 'tree plantation'],
        interests: ['clean green', 'stem education', 'digital literacy'],
        totalApprovedHours: 52.0,
        totalPendingHours: 4.0,
        badges: [
          {
            name: 'Bronze',
            hoursThreshold: 50,
            description: 'Completed 50 hours of verified community volunteering.',
            awardedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        ],
      });
      logger.info(`[✓] Seeded Demo Student: ${demoStudent.email} (52 Approved Hours + Bronze Badge)`);
    } else {
      logger.info(`[•] Demo Student already exists: ${demoStudent.email}`);
    }

    logger.info('=============================================');
    logger.info('VOLUNTECH Master Seeding Completed! 🎉');
    logger.info('=============================================');
    logger.info('Demo Login Credentials:');
    logger.info('1. SystemAdmin:    admin@voluntech.org       / AdminPassword123!');
    logger.info('2. UniAdmin (UCP): uniadmin@ucp.edu.pk       / UniAdminPassword123!');
    logger.info('3. UniAdmin (NUST):uniadmin@nust.edu.pk      / UniAdminPassword123!');
    logger.info('4. NGO (Edhi):     contact@edhi.org.pk       / EdhiPassword123!');
    logger.info('5. Student:        student@nust.edu.pk       / StudentPassword123!');
    logger.info('=============================================');

    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    logger.error(`Database seeding failed: ${err.message}`);
    if (err.stack) logger.error(err.stack);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seedDatabase();
