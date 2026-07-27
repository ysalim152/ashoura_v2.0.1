import { dbAdapter } from './db-adapter.js';
import { sendPaymentReminderEmail } from './email-service.js';

export async function checkAndNotifyOverduePayments(): Promise<{
  success: boolean;
  checkedCount: number;
  overdueCount: number;
  emailsSent: number;
  details: any[];
}> {
  console.log('⏰ Running recurring background check for overdue pending payments...');

  try {
    const registrations = await dbAdapter.getAllActivityRegistrations();
    const now = new Date();
    const OVERDUE_THRESHOLD_DAYS = 3; // Registrations pending for > 3 days without validated payment
    const REMINDER_COOLDOWN_HOURS = 24; // Do not resend more than once every 24h

    let checkedCount = 0;
    let overdueCount = 0;
    let emailsSent = 0;
    const details: any[] = [];

    for (const reg of registrations) {
      checkedCount++;

      const isApproved = reg.status === 'approved' || reg.payment_status === 'validated';
      const isRejected = reg.status === 'rejected' || reg.payment_status === 'rejected';

      // Ignore already approved or rejected registrations
      if (isApproved || isRejected) continue;

      const registeredAt = reg.registered_at ? new Date(reg.registered_at) : null;
      if (!registeredAt || isNaN(registeredAt.getTime())) continue;

      const diffInDays = (now.getTime() - registeredAt.getTime()) / (1000 * 60 * 60 * 24);

      // Check if registration is overdue (> 3 days)
      if (diffInDays >= OVERDUE_THRESHOLD_DAYS) {
        overdueCount++;

        // Check last reminder timestamp
        const lastSentAt = reg.last_reminder_sent_at ? new Date(reg.last_reminder_sent_at) : null;
        let shouldSend = true;
        if (lastSentAt && !isNaN(lastSentAt.getTime())) {
          const hoursSinceLastSent = (now.getTime() - lastSentAt.getTime()) / (1000 * 60 * 60);
          if (hoursSinceLastSent < REMINDER_COOLDOWN_HOURS) {
            shouldSend = false;
          }
        }

        if (shouldSend) {
          const member = await dbAdapter.getMemberById(reg.user_id);
          const activity = await dbAdapter.getActivityById(reg.activity_id);

          if (member && member.email) {
            const recipientName = `${member.first_name || ''} ${member.last_name || ''}`.trim() || member.email;
            const activityName = activity ? activity.name : `Activité #${reg.activity_id}`;

            const emailRes = await sendPaymentReminderEmail({
              recipientEmail: member.email,
              recipientName,
              activityName,
              registrationId: reg.id,
              paymentAmount: reg.payment_amount || 5000,
              customNote: `[Rappel Automatique] Votre dossier d'inscription date de ${Math.floor(diffInDays)} jours. Merci de régulariser votre cotisation sportive afin de réserver votre place.`,
            });

            const newReminderCount = (reg.overdue_reminder_count || 0) + 1;
            const updatedTimestamp = now.toISOString();

            // Update registration with reminder metadata
            await dbAdapter.updateActivityRegistrationReminderInfo(reg.id, {
              last_reminder_sent_at: updatedTimestamp,
              overdue_reminder_count: newReminderCount,
            });

            // Log in audit logs
            try {
              await dbAdapter.createAuditLog({
                userId: reg.user_id,
                actionType: 'AUTO_OVERDUE_PAYMENT_REMINDER_SENT',
                targetType: 'User',
                targetId: reg.user_id,
                targetDescriptor: `Rappel automatique d'impayé (${Math.floor(diffInDays)}j de retard) envoyé par e-mail à ${member.email} pour l'inscription #${reg.id}`,
              });
            } catch (e) {}

            emailsSent++;
            details.push({
              registrationId: reg.id,
              memberEmail: member.email,
              activityName,
              daysOverdue: Math.floor(diffInDays),
              status: 'Email Sent',
              emailNotification: emailRes,
            });
          }
        } else {
          details.push({
            registrationId: reg.id,
            daysOverdue: Math.floor(diffInDays),
            status: 'Skipped (Recently Notified)',
          });
        }
      }
    }

    console.log(`✅ Recurring overdue check finished: ${emailsSent} reminder emails sent out of ${overdueCount} overdue registrations.`);

    return {
      success: true,
      checkedCount,
      overdueCount,
      emailsSent,
      details,
    };
  } catch (err: any) {
    console.error('❌ Error in recurring overdue payment background job:', err);
    return {
      success: false,
      checkedCount: 0,
      overdueCount: 0,
      emailsSent: 0,
      details: [{ error: err.message }],
    };
  }
}

let cronInterval: NodeJS.Timeout | null = null;

export function startOverduePaymentCronJob() {
  console.log('🚀 Initializing recurring background worker for overdue pending payments...');

  // Run initial check 15 seconds after server startup
  setTimeout(() => {
    checkAndNotifyOverduePayments().catch((e) => console.error('Initial overdue check failed:', e));
  }, 15000);

  // Set recurring interval: every 1 hour (3,600,000 ms)
  const ONE_HOUR = 60 * 60 * 1000;
  cronInterval = setInterval(() => {
    checkAndNotifyOverduePayments().catch((e) => console.error('Scheduled overdue check failed:', e));
  }, ONE_HOUR);
}
