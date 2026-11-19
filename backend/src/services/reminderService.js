const cron = require('node-cron');
const Event = require('../models/Event');
const RSVP = require('../models/RSVP');
const { sendEmail } = require('../utils/emailHelper');
const logger = require('../utils/logger');

/**
 * Checks for upcoming events starting in 24 hours and dispatches email reminders to registered students.
 * Runs on an hourly interval.
 *
 * @param {import('express').Application} [app] - Optional Express app to access Socket.io instance
 */
async function send24HourReminders(app) {
  try {
    const now = new Date();
    const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const in25Hours = new Date(now.getTime() + 25 * 60 * 60 * 1000);

    // Find published events starting within the next 24 to 25 hour window
    const upcomingEvents = await Event.find({
      status: 'Published',
      startDate: { $gte: in24Hours, $lt: in25Hours },
    }).populate('ngoProfileId', 'organizationName');

    if (upcomingEvents.length === 0) {
      return;
    }

    logger.info(`Cron Reminder: Found ${upcomingEvents.length} event(s) starting in 24 hours.`);

    for (const event of upcomingEvents) {
      // Find all students with accepted RSVPs
      const acceptedRsvps = await RSVP.find({
        eventId: event._id,
        status: 'Accepted',
      }).populate('studentId', 'name email');

      for (const rsvp of acceptedRsvps) {
        const student = rsvp.studentId;
        if (student && student.email) {
          const orgName = event.ngoProfileId?.organizationName || 'Our Partner NGO';
          const eventCity = event.location?.city || '';
          const eventAddress = event.location?.address || '';

          const emailHtml = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
              <h2 style="color: #2b6cb0;">Volunteer Event Reminder - 24 Hours Away!</h2>
              <p>Dear <strong>${student.name}</strong>,</p>
              <p>This is a friendly reminder that you are scheduled to volunteer for <strong>${event.title}</strong> organized by <strong>${orgName}</strong> tomorrow.</p>
              
              <div style="background-color: #f7fafc; padding: 15px; border-radius: 6px; margin: 20px 0;">
                <p style="margin: 5px 0;"><strong>📅 Start Time:</strong> ${new Date(event.startDate).toLocaleString()}</p>
                <p style="margin: 5px 0;"><strong>📍 Location:</strong> ${eventAddress ? `${eventAddress}, ` : ''}${eventCity}</p>
                <p style="margin: 5px 0;"><strong>⏱️ Awarded Hours:</strong> ${event.hoursAwarded || 'As scheduled'}</p>
              </div>

              <p><strong>⚠️ Attendance Checklist:</strong></p>
              <ul>
                <li>Please arrive at the venue on time.</li>
                <li>Make sure your mobile GPS location is enabled (attendance enforces a 50m geofence).</li>
                <li>Have your VolunTech app ready to scan the live 30-second rotating QR code for check-in.</li>
              </ul>

              <p style="color: #718096; font-size: 12px; margin-top: 30px;">This is an automated notification from the VolunTech Volunteer Management Platform.</p>
            </div>
          `;

          await sendEmail({
            to: student.email,
            subject: `Reminder: Upcoming Volunteering Event tomorrow - ${event.title}`,
            html: emailHtml,
          }).catch((err) => logger.error(`Failed to send reminder email to ${student.email}:`, err));
        }
      }

      // If Socket.io is available, notify the event room
      const io = app?.get('io');
      if (io) {
        io.to(`event:${event._id}`).emit('event:reminder', {
          eventId: event._id,
          title: event.title,
          message: 'This event starts in approximately 24 hours.',
          startDate: event.startDate,
        });
      }
    }
  } catch (err) {
    logger.error('Error executing 24-hour reminder cron job:', err);
  }
}

/**
 * Broadcasts an instant event cancellation alert via Socket.io and emails all accepted attendees.
 *
 * @param {string} eventId
 * @param {Object} eventDetails
 * @param {import('express').Application} [app]
 */
async function broadcastEventCancellation(eventId, eventDetails, app) {
  try {
    // 1. Emit instant WebSockets broadcast to event room
    const io = app?.get('io');
    if (io) {
      io.to(`event:${eventId}`).emit('event:cancelled', {
        eventId,
        title: eventDetails.title,
        message: 'This event has been cancelled by the organizing NGO.',
        cancelledAt: new Date(),
      });
      logger.info(`Socket.io broadcast sent for cancelled event ${eventId}`);
    }

    // 2. Query all accepted student RSVPs to send cancellation emails
    const acceptedRsvps = await RSVP.find({
      eventId,
      status: 'Accepted',
    }).populate('studentId', 'name email');

    for (const rsvp of acceptedRsvps) {
      const student = rsvp.studentId;
      if (student && student.email) {
        const emailHtml = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #feb2b2; border-radius: 8px;">
            <h2 style="color: #c53030;">Important Notice: Event Cancelled</h2>
            <p>Dear <strong>${student.name}</strong>,</p>
            <p>We regret to inform you that the volunteering event <strong>${eventDetails.title}</strong> has been cancelled by the organizer.</p>
            <p>No volunteer hours will be deducted, and your application status has been closed.</p>
            <p>You can discover and apply for other volunteering events directly from your VolunTech dashboard.</p>
            <p style="color: #718096; font-size: 12px; margin-top: 30px;">VolunTech Community Management System</p>
          </div>
        `;

        sendEmail({
          to: student.email,
          subject: `Cancelled: ${eventDetails.title}`,
          html: emailHtml,
        }).catch((err) => logger.error(`Failed to send cancellation email to ${student.email}:`, err));
      }
    }
  } catch (err) {
    logger.error(`Error in broadcastEventCancellation for event ${eventId}:`, err);
  }
}

/**
 * Initializes the node-cron scheduler.
 * Runs hourly at minute 0: `0 * * * *`.
 *
 * @param {import('express').Application} app
 */
function startReminderCronJob(app) {
  // Run every hour
  cron.schedule('0 * * * *', () => {
    logger.info('Executing hourly 24h event reminder cron job...');
    send24HourReminders(app);
  });

  logger.info('Node-cron 24h event reminder service scheduled (hourly).');
}

module.exports = {
  startReminderCronJob,
  send24HourReminders,
  broadcastEventCancellation,
};
