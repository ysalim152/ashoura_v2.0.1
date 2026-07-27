import nodemailer from 'nodemailer';

interface SendPaymentEmailParams {
  recipientEmail: string;
  recipientName: string;
  activityName: string;
  status: 'approved' | 'rejected';
  adminNotes?: string | null;
  paymentMethod?: string | null;
  paymentAmount?: number | null;
  registrationId: number;
}

export interface EmailNotificationResult {
  success: boolean;
  emailSent: boolean;
  recipient: string;
  subject: string;
  previewUrl?: string;
  message: string;
}

/**
 * Creates nodemailer transporter if SMTP configured, or dummy fallback
 */
function createTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (host && user && pass) {
    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
  }

  return null;
}

export async function sendPaymentNotificationEmail(
  params: SendPaymentEmailParams
): Promise<EmailNotificationResult> {
  const {
    recipientEmail,
    recipientName,
    activityName,
    status,
    adminNotes,
    paymentMethod,
    paymentAmount,
    registrationId,
  } = params;

  const isApproved = status === 'approved';
  const statusTitle = isApproved ? 'Paiement & Inscription Validés' : 'Règlement Non Valide / Refusé';
  const statusColor = isApproved ? '#10b981' : '#f43f5e';
  const statusBg = isApproved ? '#ecfdf5' : '#fff1f2';

  const subject = `[AppAss Sport Club] ${isApproved ? '✅ Confirmation de votre paiement' : '⚠️ Mise à jour concernant votre règlement'} - ${activityName}`;

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #f8fafc; color: #1e293b; margin: 0; padding: 20px; }
        .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.05); border: 1px solid #e2e8f0; }
        .header { background: linear-gradient(135deg, #064e3b 0%, #022c22 100%); padding: 30px 24px; text-align: center; color: #ffffff; }
        .header h1 { margin: 0; font-size: 22px; font-weight: 800; letter-spacing: 0.5px; }
        .header p { margin: 6px 0 0; font-size: 12px; color: #a7f3d0; text-transform: uppercase; letter-spacing: 1px; }
        .body { padding: 32px 24px; }
        .badge { display: inline-block; background-color: ${statusBg}; color: ${statusColor}; border: 1px solid ${statusColor}40; padding: 8px 16px; border-radius: 9999px; font-weight: 800; font-size: 13px; margin-bottom: 20px; }
        .greeting { font-size: 16px; font-weight: 700; color: #0f172a; margin-bottom: 12px; }
        .text { font-size: 14px; line-height: 1.6; color: #475569; margin-bottom: 20px; }
        .details-box { background: #f1f5f9; border-radius: 12px; padding: 18px; margin-bottom: 24px; border: 1px solid #e2e8f0; }
        .details-row { display: flex; justify-content: space-between; font-size: 13px; padding: 6px 0; border-bottom: 1px border-dashed #cbd5e1; }
        .details-row:last-child { border-bottom: none; }
        .label { font-weight: 600; color: #64748b; }
        .value { font-weight: 700; color: #0f172a; }
        .admin-note { background: #fffbe2; border-left: 4px solid #f59e0b; padding: 12px 16px; border-radius: 6px; font-size: 13px; color: #78350f; margin-bottom: 24px; }
        .button { display: block; width: fit-content; margin: 24px auto 0; background: #059669; color: #ffffff !important; text-decoration: none; padding: 12px 28px; border-radius: 10px; font-weight: 700; font-size: 14px; text-align: center; }
        .footer { background: #f8fafc; padding: 20px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>AppAss Sport Club</h1>
          <p>Notification Officielle de Règlement</p>
        </div>
        <div class="body">
          <div style="text-align: center;">
            <div class="badge">${statusTitle}</div>
          </div>
          
          <div class="greeting">Bonjour ${recipientName},</div>
          
          <div class="text">
            ${
              isApproved
                ? `Nous avons le plaisir de vous informer que votre règlement concernant l'activité <strong>${activityName}</strong> a été validé par l'administration du club.`
                : `Votre dossier de règlement concernant l'activité <strong>${activityName}</strong> n'a pas pu être validé en l'état par l'administration du club.`
            }
          </div>

          <div class="details-box">
            <div style="font-weight: 800; font-size: 12px; text-transform: uppercase; color: #0f172a; margin-bottom: 10px;">Récapitulatif de l'Inscription</div>
            <div class="details-row">
              <span class="label">N° Dossier :</span>
              <span class="value">REG-#${registrationId}</span>
            </div>
            <div class="details-row">
              <span class="label">Activité :</span>
              <span class="value">${activityName}</span>
            </div>
            <div class="details-row">
              <span class="label">Mode de paiement :</span>
              <span class="value">${paymentMethod || 'Non spécifié'}</span>
            </div>
            <div class="details-row">
              <span class="label">Montant :</span>
              <span class="value">${paymentAmount ? `${paymentAmount} DZD` : '5 000 DZD'}</span>
            </div>
            <div class="details-row">
              <span class="label">Statut du paiement :</span>
              <span class="value" style="color: ${statusColor}">${isApproved ? 'VALIDÉ' : 'REFUSÉ'}</span>
            </div>
          </div>

          ${
            adminNotes
              ? `<div class="admin-note">
                  <strong>💬 Remarque de l'administrateur :</strong><br/>
                  ${adminNotes}
                </div>`
              : ''
          }

          <div class="text">
            ${
              isApproved
                ? 'Votre pass sportif est désormais actif. Vous pouvez accéder directement à votre espace membre pour consulter vos séances et votre reçu officiel.'
                : 'Veuillez vous connecter à votre espace adhérent pour consulter les details, corriger votre reçu de virement ou transmettre les pièces complémentaires demandées.'
            }
          </div>

          <a href="${process.env.APP_URL || 'https://ais-dev-upo2ln7jmqpt3eicxz6snc-552948600778.europe-west2.run.app'}/dashboard/payment" class="button">
            ${isApproved ? 'Voir mon pass & reçu' : 'Accéder à mon espace paiement'}
          </a>
        </div>

        <div class="footer">
          AppAss Sport Club &bull; Secrétariat & Direction des Activités<br/>
          Complexe Sportif Municipal, Bouzeguene / Tizi-Ouzou<br/>
          Ceci est un e-mail automatique, merci de ne pas y répondre directement.
        </div>
      </div>
    </body>
    </html>
  `;

  // Print console logger for dev verification
  console.log('\n==================================================');
  console.log(`📧 AUTOMATED EMAIL NOTIFICATION TRIGGERED`);
  console.log(`To: ${recipientName} <${recipientEmail}>`);
  console.log(`Subject: ${subject}`);
  console.log(`Status: ${status.toUpperCase()} (Registration #${registrationId})`);
  if (adminNotes) console.log(`Notes: ${adminNotes}`);
  console.log('==================================================\n');

  try {
    const transporter = createTransporter();
    if (transporter) {
      const from = process.env.SMTP_FROM || '"AppAss Sport Club" <notifications@appass-sport.dz>';
      await transporter.sendMail({
        from,
        to: recipientEmail,
        subject,
        html: htmlContent,
      });

      return {
        success: true,
        emailSent: true,
        recipient: recipientEmail,
        subject,
        message: `Email d'alerte envoyé avec succès à ${recipientEmail}`,
      };
    } else {
      return {
        success: true,
        emailSent: false,
        recipient: recipientEmail,
        subject,
        message: `Alerte simulée avec succès (transmetteur SMTP non configuré) pour ${recipientEmail}`,
      };
    }
  } catch (err: any) {
    console.error('❌ Failed to send email via SMTP transporter:', err);
    return {
      success: false,
      emailSent: false,
      recipient: recipientEmail,
      subject,
      message: `Erreur SMTP: ${err.message}`,
    };
  }
}

interface SendPaymentReminderParams {
  recipientEmail: string;
  recipientName: string;
  activityName: string;
  registrationId: number;
  paymentAmount?: number | null;
  customNote?: string | null;
}

export async function sendPaymentReminderEmail(
  params: SendPaymentReminderParams
): Promise<EmailNotificationResult> {
  const {
    recipientEmail,
    recipientName,
    activityName,
    registrationId,
    paymentAmount,
    customNote,
  } = params;

  const subject = `[AppAss Sport Club] 🔔 Rappel : Reçu de virement / Paiement en attente - ${activityName}`;

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #f8fafc; color: #1e293b; margin: 0; padding: 20px; }
        .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.05); border: 1px solid #e2e8f0; }
        .header { background: linear-gradient(135deg, #1e3a8a 0%, #0f172a 100%); padding: 30px 24px; text-align: center; color: #ffffff; }
        .header h1 { margin: 0; font-size: 22px; font-weight: 800; letter-spacing: 0.5px; }
        .header p { margin: 6px 0 0; font-size: 12px; color: #93c5fd; text-transform: uppercase; letter-spacing: 1px; }
        .body { padding: 32px 24px; }
        .badge { display: inline-block; background-color: #eff6ff; color: #1d4ed8; border: 1px solid #93c5fd; padding: 8px 16px; border-radius: 9999px; font-weight: 800; font-size: 13px; margin-bottom: 20px; }
        .greeting { font-size: 16px; font-weight: 700; color: #0f172a; margin-bottom: 12px; }
        .text { font-size: 14px; line-height: 1.6; color: #475569; margin-bottom: 20px; }
        .details-box { background: #f8fafc; border-radius: 12px; padding: 18px; margin-bottom: 24px; border: 1px solid #e2e8f0; }
        .details-row { display: flex; justify-content: space-between; font-size: 13px; padding: 6px 0; border-bottom: 1px border-dashed #cbd5e1; }
        .details-row:last-child { border-bottom: none; }
        .label { font-weight: 600; color: #64748b; }
        .value { font-weight: 700; color: #0f172a; }
        .note-box { background: #fffbe2; border-left: 4px solid #f59e0b; padding: 12px 16px; border-radius: 6px; font-size: 13px; color: #78350f; margin-bottom: 24px; }
        .button { display: block; width: fit-content; margin: 24px auto 0; background: #2563eb; color: #ffffff !important; text-decoration: none; padding: 12px 28px; border-radius: 10px; font-weight: 700; font-size: 14px; text-align: center; }
        .footer { background: #f8fafc; padding: 20px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>AppAss Sport Club</h1>
          <p>Rappel Officiel du Secrétariat</p>
        </div>
        <div class="body">
          <div style="text-align: center;">
            <div class="badge">🔔 Reçu de Paiement Manquant / En Attente</div>
          </div>
          
          <div class="greeting">Bonjour ${recipientName},</div>
          
          <div class="text">
            Sauf erreur de notre part, votre inscription pour l'activité <strong>${activityName}</strong> est toujours en attente de la transmission de votre justificatif de paiement ou virement.
          </div>

          <div class="details-box">
            <div style="font-weight: 800; font-size: 12px; text-transform: uppercase; color: #0f172a; margin-bottom: 10px;">Dossier d'Inscription</div>
            <div class="details-row">
              <span class="label">N° Inscription :</span>
              <span class="value">REG-#${registrationId}</span>
            </div>
            <div class="details-row">
              <span class="label">Activité concernée :</span>
              <span class="value">${activityName}</span>
            </div>
            <div class="details-row">
              <span class="label">Montant de la cotisation :</span>
              <span class="value">${paymentAmount ? `${paymentAmount} DZD` : '5 000 DZD'}</span>
            </div>
            <div class="details-row">
              <span class="label">Statut actuel :</span>
              <span class="value" style="color: #d97706;">EN ATTENTE DE REÇU</span>
            </div>
          </div>

          ${
            customNote
              ? `<div class="note-box">
                  <strong>💬 Note du secrétariat :</strong><br/>
                  ${customNote}
                </div>`
              : ''
          }

          <div class="text">
            Afin de valider définitivement votre pass sportif et réserver votre place pour les créneaux d'entraînement, merci de vous connecter à votre espace membre pour déposer votre reçu de virement CCP / BaridiMob ou effectuer votre paiement en ligne.
          </div>

          <a href="${process.env.APP_URL || 'https://ais-dev-upo2ln7jmqpt3eicxz6snc-552948600778.europe-west2.run.app'}/dashboard/payment" class="button">
            Téléverser mon reçu de paiement
          </a>
        </div>

        <div class="footer">
          AppAss Sport Club &bull; Secrétariat & Direction des Activités<br/>
          Complexe Sportif Municipal, Bouzeguene / Tizi-Ouzou<br/>
          Ceci est un e-mail automatique de rappel.
        </div>
      </div>
    </body>
    </html>
  `;

  console.log('\n==================================================');
  console.log(`📧 AUTOMATED PAYMENT REMINDER EMAIL TRIGGERED`);
  console.log(`To: ${recipientName} <${recipientEmail}>`);
  console.log(`Subject: ${subject}`);
  console.log(`Registration ID: #${registrationId}`);
  if (customNote) console.log(`Note: ${customNote}`);
  console.log('==================================================\n');

  try {
    const transporter = createTransporter();
    if (transporter) {
      const from = process.env.SMTP_FROM || '"AppAss Sport Club" <notifications@appass-sport.dz>';
      await transporter.sendMail({
        from,
        to: recipientEmail,
        subject,
        html: htmlContent,
      });

      return {
        success: true,
        emailSent: true,
        recipient: recipientEmail,
        subject,
        message: `Rappel par e-mail envoyé avec succès à ${recipientEmail}`,
      };
    } else {
      return {
        success: true,
        emailSent: false,
        recipient: recipientEmail,
        subject,
        message: `Rappel simulé avec succès (transmetteur SMTP non configuré) pour ${recipientEmail}`,
      };
    }
  } catch (err: any) {
    console.error('❌ Failed to send reminder email via SMTP transporter:', err);
    return {
      success: false,
      emailSent: false,
      recipient: recipientEmail,
      subject,
      message: `Erreur SMTP: ${err.message}`,
    };
  }
}
