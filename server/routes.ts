import express from 'express';
import { dbAdapter } from './db-adapter.js';
import { createSession, getSession, updateSessionUser, deleteSession, registerUser, loginUser, generateToken, hashPassword, seedAdminUser, seedDemoUser, seedCoachUser } from './auth.js';
import { sendPaymentNotificationEmail, sendPaymentReminderEmail } from './email-service.js';
import { checkAndNotifyOverduePayments } from './overdue-payment-job.js';

const passwordResetCodes = new Map<string, { code: string; expires: number }>();

export function setupRoutes(app: express.Application) {
  // Ensure seed users exist on startup
  seedAdminUser().catch(console.error);
  seedDemoUser().catch(console.error);
  seedCoachUser().catch(console.error);


  // Auth middleware
  app.use((req: any, res, next) => {
    const token = req.headers['x-auth-token'];
    if (token) {
      req.user = getSession(token);
    }
    next();
  });

  // Auth Routes
  app.post('/api/auth/register', async (req: express.Request, res: express.Response) => {
    const { email, password, firstName, lastName, birthDate, role, registrationCode } = req.body;

    if (!email || !password || !firstName || !lastName || !birthDate || !role) {
      res.status(400).json({ success: false, message: 'Tous les champs sont requis (nom, prénom, e-mail, mot de passe, date de naissance, et rôle).' });
      return;
    }

    let dbRole = 'member';
    const normalizedRole = String(role).trim().toLowerCase();

    // Load settings to check registration codes
    try {
      const dbSettings = await dbAdapter.getSettings();
      const defaultSettings = {
        openRegistration: true,
        memberRegistrationCode: "",
        adminRegistrationCode: "ADMIN123",
        coachRegistrationCode: "COACH123"
      };
      const settings = { ...defaultSettings, ...dbSettings };

      const submittedCode = String(registrationCode || '').trim();
      const memberCode = String(settings.memberRegistrationCode || '').trim();
      const coachCode = String(settings.coachRegistrationCode || 'COACH123').trim();
      const adminCode = String(settings.adminRegistrationCode || 'ADMIN123').trim();
      const isOpen = settings.openRegistration;

      if (normalizedRole === 'admin') {
        if (submittedCode === adminCode) {
          dbRole = 'admin';
        } else {
          res.status(400).json({
            success: false,
            message: "La création d'un compte Administrateur requiert un code d'invitation administrateur valide."
          });
          return;
        }
      } else if (normalizedRole === 'coach') {
        if (submittedCode === coachCode) {
          dbRole = 'coach';
        } else {
          res.status(400).json({
            success: false,
            message: "La création d'un compte Coach / Éducateur requiert un code d'invitation coach valide."
          });
          return;
        }
      } else {
        // Default to member role
        dbRole = 'member';
        if (!isOpen) {
          if (memberCode && submittedCode === memberCode) {
            // Permitted bypass with member code
          } else {
            res.status(400).json({ 
              success: false, 
              message: memberCode 
                ? "Les inscriptions publiques d'adhérents sont actuellement fermées. Un code d'invitation adhérent valide est requis." 
                : "Les inscriptions publiques d'adhérents sont actuellement fermées. Veuillez contacter l'administrateur de l'association." 
            });
            return;
          }
        } else {
          // Open registration, but can still be protected by a code if set
          if (memberCode && submittedCode !== memberCode) {
            res.status(400).json({ success: false, message: "Un code d'invitation adhérent valide est requis pour s'inscrire." });
            return;
          }
        }
      }
    } catch (err: any) {
      console.error("Error checking registration codes in settings:", err);
      res.status(500).json({ success: false, message: "Une erreur interne est survenue lors de la vérification des restrictions." });
      return;
    }

    const result = await registerUser(email, password, firstName, lastName, birthDate, dbRole);
    if (result.success) {
      const token = await createSession(result.user!);
      res.json({ ...result, token });
      return;
    }

    res.status(400).json(result);
  });

  app.post('/api/auth/login', async (req: express.Request, res: express.Response) => {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ success: false, message: 'Email and password required' });
      return;
    }

    const result = await loginUser(email, password);
    if (result.success) {
      const token = await createSession(result.user!);
      res.json({ ...result, token });
      return;
    }

    res.status(401).json(result);
  });

  app.post('/api/auth/logout', (req: any, res: express.Response) => {
    const token = req.headers['x-auth-token'];
    if (token) {
      deleteSession(token);
    }
    res.json({ success: true });
  });

  app.get('/api/auth/me', (req: any, res: express.Response) => {
    if (!req.user) {
      res.status(401).json({ user: null });
      return;
    }
    res.json({ user: req.user });
  });

  app.post('/api/auth/forgot-password', async (req: express.Request, res: express.Response) => {
    const { email } = req.body;

    if (!email) {
      res.status(400).json({ success: false, message: 'L\'adresse e-mail est requise.' });
      return;
    }

    try {
      const user = await dbAdapter.getUserByEmail(email);
      if (!user) {
        res.status(404).json({ success: false, message: 'Aucun compte n\'est associé à cet e-mail.' });
        return;
      }

      // Generate a 6-digit random verification code
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      // Code expires in 15 minutes
      const expires = Date.now() + 15 * 60 * 1000;

      passwordResetCodes.set(email.toLowerCase(), { code, expires });

      res.json({
        success: true,
        message: 'Un code de réinitialisation de mot de passe a été généré.',
        code // We send the code so the UI simulator can display it!
      });
    } catch (error) {
      console.error('Forgot password error:', error);
      res.status(500).json({ success: false, message: 'Une erreur est survenue lors de la demande.' });
    }
  });

  app.post('/api/auth/reset-password', async (req: express.Request, res: express.Response) => {
    const { email, code, newPassword } = req.body;

    if (!email || !code || !newPassword) {
      res.status(400).json({ success: false, message: 'Tous les champs sont requis (email, code, nouveau mot de passe).' });
      return;
    }

    try {
      const resetData = passwordResetCodes.get(email.toLowerCase());

      if (!resetData) {
        res.status(400).json({ success: false, message: 'Aucun code de réinitialisation n\'a été demandé pour cet e-mail ou code expiré.' });
        return;
      }

      if (Date.now() > resetData.expires) {
        passwordResetCodes.delete(email.toLowerCase());
        res.status(400).json({ success: false, message: 'Le code de réinitialisation a expiré (validité de 15 minutes).' });
        return;
      }

      if (resetData.code !== code) {
        res.status(400).json({ success: false, message: 'Le code de réinitialisation est incorrect.' });
        return;
      }

      const user = await dbAdapter.getUserByEmail(email);
      if (!user) {
        res.status(404).json({ success: false, message: 'Utilisateur introuvable.' });
        return;
      }

      // Hash password
      const hashedPassword = hashPassword(newPassword);
      await dbAdapter.updateUserPassword(email, hashedPassword);

      // Clean up the code
      passwordResetCodes.delete(email.toLowerCase());

      // Log audit trail
      try {
        await dbAdapter.createAuditLog({
          userId: user.id,
          actionType: 'RESET_PASSWORD',
          targetType: 'Member',
          targetId: user.id,
          targetDescriptor: `Mot de passe réinitialisé pour ${user.first_name} ${user.last_name} (${email})`
        });
      } catch (err) {
        console.error('Audit log failed for password reset:', err);
      }

      res.json({ success: true, message: 'Votre mot de passe a été réinitialisé avec succès.' });
    } catch (error) {
      console.error('Reset password error:', error);
      res.status(500).json({ success: false, message: 'Une erreur est survenue lors de la réinitialisation du mot de passe.' });
    }
  });

  // Activities Routes
  app.get('/api/activities', async (req: express.Request, res: express.Response) => {
    const activities = await dbAdapter.getActivities();
    res.json(activities);
  });

  app.get('/api/activities/:id', async (req: express.Request, res: express.Response) => {
    const activity = await dbAdapter.getActivityById(Number(req.params.id));
    
    if (!activity) {
      res.status(404).json({ error: 'Activity not found' });
      return;
    }
    res.json(activity);
  });

  app.post('/api/activities', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }

    const { 
      name, 
      description, 
      color, 
      category, 
      duration_minutes, 
      max_participants, 
      location, 
      requirements, 
      price_info, 
      status 
    } = req.body;

    const activity = await dbAdapter.createActivity({ 
      name, 
      description, 
      color: color || '#3b82f6',
      category: category || null,
      duration_minutes: duration_minutes ? Number(duration_minutes) : null,
      max_participants: max_participants ? Number(max_participants) : null,
      location: location || null,
      requirements: requirements || null,
      price_info: price_info || null,
      status: status || 'Actif'
    });
    
    // Log audit trail
    try {
      await dbAdapter.createAuditLog({
        userId: req.user.id,
        actionType: 'CREATE_ACTIVITY',
        targetType: 'Activity',
        targetId: activity.id,
        targetDescriptor: name
      });
    } catch (err) {
      console.error('Audit log failed for create activity:', err);
    }

    res.status(201).json(activity);
  });

  // Activity Registrations Endpoints
  app.post('/api/activities/:id/register', async (req: any, res: express.Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Vous devez être connecté pour vous inscrire.' });
      return;
    }
    const activityId = Number(req.params.id);
    const activity = await dbAdapter.getActivityById(activityId);
    if (!activity) {
      res.status(404).json({ error: 'Activité introuvable.' });
      return;
    }

    const { level, medicalCertificate, extraInsurance, emergencyContact, comments } = req.body;
    if (!level || !medicalCertificate) {
      res.status(400).json({ error: 'Le niveau et le certificat médical sont obligatoires.' });
      return;
    }

    try {
      const registration = await dbAdapter.registerForActivity(
        activityId,
        req.user.id,
        level,
        medicalCertificate,
        Boolean(extraInsurance),
        emergencyContact || '',
        comments || ''
      );

      // Log audit trail
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'REGISTER_ACTIVITY',
          targetType: 'Activity',
          targetId: activityId,
          targetDescriptor: `Inscription à l'activité ${activity.name}`
        });
      } catch (err) {
        console.error('Audit log failed for register activity:', err);
      }

      res.status(201).json(registration);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.get('/api/activities/registrations/my', async (req: any, res: express.Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Non autorisé.' });
      return;
    }
    try {
      const registrations = await dbAdapter.getActivityRegistrationsForUser(req.user.id);
      res.json(registrations);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/activities/registrations/all', async (req: any, res: express.Response) => {
    if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'coach')) {
      res.status(403).json({ error: 'Accès interdit.' });
      return;
    }
    try {
      const registrations = await dbAdapter.getAllActivityRegistrations();
      res.json(registrations);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/activities/registrations/:id/status', async (req: any, res: express.Response) => {
    if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'coach')) {
      res.status(403).json({ error: 'Accès interdit.' });
      return;
    }
    const { status } = req.body;
    if (!status) {
      res.status(400).json({ error: 'Statut requis.' });
      return;
    }
    try {
      const registrationId = Number(req.params.id);
      const updated = await dbAdapter.updateActivityRegistrationStatus(registrationId, status);
      
      // Log audit trail
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'UPDATE_ACTIVITY_REGISTRATION',
          targetType: 'ActivityRegistration',
          targetId: registrationId,
          targetDescriptor: `Statut de l'inscription ${registrationId} modifié à : ${status}`
        });
      } catch (err) {
        console.error('Audit log failed for registration status update:', err);
      }

      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Submit payment for activity registration (Adhérent or Admin)
  app.post('/api/activities/registrations/:id/payment', async (req: any, res: express.Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Vous devez être connecté.' });
      return;
    }

    const registrationId = Number(req.params.id);
    const { payment_method, payment_proof, payment_amount, payment_reference } = req.body;

    if (!payment_method) {
      res.status(400).json({ error: 'Le mode de paiement est obligatoire (Cash, BaridiMob, Carte bancaire).' });
      return;
    }

    try {
      const registration = await dbAdapter.getActivityRegistrationById(registrationId);
      if (!registration) {
        res.status(404).json({ error: 'Inscription introuvable.' });
        return;
      }

      // Check permissions: member can only submit for own registration
      if (req.user.role !== 'admin' && req.user.role !== 'coach' && registration.user_id !== req.user.id) {
        res.status(403).json({ error: 'Non autorisé à modifier cette inscription.' });
        return;
      }

      // If online card payment, auto-set payment_status = 'validated' or 'submitted'
      const isAutoValidatedCard = payment_method === 'card';
      const initialPaymentStatus = isAutoValidatedCard ? 'validated' : 'submitted';

      const updated = await dbAdapter.submitActivityRegistrationPayment(registrationId, {
        payment_method,
        payment_proof,
        payment_amount: payment_amount ? Number(payment_amount) : 0,
        payment_reference: payment_reference || `REF-${Date.now()}`,
        payment_status: initialPaymentStatus
      });

      // Audit log
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'SUBMIT_PAYMENT',
          targetType: 'ActivityRegistration',
          targetId: registrationId,
          targetDescriptor: `Paiement soumis (${payment_method}) pour l'inscription #${registrationId}`
        });
      } catch (err) {
        console.error('Audit log failed for payment submission:', err);
      }

      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Validate activity registration & payment (Admin / Coach)
  app.put('/api/activities/registrations/:id/validate-payment', async (req: any, res: express.Response) => {
    if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'coach')) {
      res.status(403).json({ error: 'Accès réservé aux administrateurs.' });
      return;
    }

    const registrationId = Number(req.params.id);
    const { status, payment_status, admin_notes } = req.body;

    try {
      const registration = await dbAdapter.getActivityRegistrationById(registrationId);
      if (!registration) {
        res.status(404).json({ error: 'Inscription introuvable.' });
        return;
      }

      const updated = await dbAdapter.validateActivityRegistrationAndPayment(registrationId, {
        status: status || registration.status,
        payment_status: payment_status || registration.payment_status || 'validated',
        admin_notes: admin_notes || null
      });

      // If approved & payment_status === 'validated', automatically record in finances table
      if ((status === 'approved' || updated.status === 'approved') && (payment_status === 'validated' || updated.payment_status === 'validated')) {
        try {
          const activity = await dbAdapter.getActivityById(registration.activity_id);
          const member = await dbAdapter.getMemberById(registration.user_id);
          const memberName = member ? `${member.first_name} ${member.last_name}` : `Membre #${registration.user_id}`;
          const activityName = activity ? activity.name : `Activité #${registration.activity_id}`;

          await dbAdapter.createFinance({
            type: 'recette',
            title: `Cotisation : ${activityName}`,
            category: 'Cotisation Membre',
            amount: registration.payment_amount || 0,
            date: new Date().toISOString().split('T')[0],
            payment_method: registration.payment_method === 'baridimob' ? 'Virement/CCP' : (registration.payment_method === 'card' ? 'Carte BTP' : 'Espèces'),
            status: 'Payé',
            reference: registration.payment_reference || `REG-${registrationId}`,
            payer_payee: memberName,
            member_id: registration.user_id,
            notes: `Validation automatique par l'admin (${req.user.first_name} ${req.user.last_name})`
          });
        } catch (finErr) {
          console.error('Failed to auto-create finance entry:', finErr);
        }
      }

      // Audit log
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'VALIDATE_REGISTRATION_PAYMENT',
          targetType: 'ActivityRegistration',
          targetId: registrationId,
          targetDescriptor: `Validation inscription #${registrationId} - Statut: ${status}, Paiement: ${payment_status}`
        });
      } catch (err) {
        console.error('Audit log failed for registration validation:', err);
      }

      // Trigger automated email alert notification to member
      let emailNotificationResult = null;
      try {
        const member = await dbAdapter.getMemberById(registration.user_id);
        const activity = await dbAdapter.getActivityById(registration.activity_id);
        const recipientEmail = member?.email;

        if (recipientEmail) {
          const recipientName = member ? `${member.first_name || ''} ${member.last_name || ''}`.trim() : recipientEmail;
          const activityName = activity ? activity.name : `Activité #${registration.activity_id}`;
          const isApproved = (status === 'approved' || updated.status === 'approved') && (payment_status === 'validated' || updated.payment_status === 'validated');
          const notificationStatus = isApproved ? 'approved' : 'rejected';

          emailNotificationResult = await sendPaymentNotificationEmail({
            recipientEmail,
            recipientName,
            activityName,
            status: notificationStatus,
            adminNotes: admin_notes || updated.admin_notes || null,
            paymentMethod: registration.payment_method === 'baridimob' ? 'CCP / BaridiMob' : (registration.payment_method === 'card' ? 'Carte bancaire' : 'Espèces'),
            paymentAmount: registration.payment_amount || 0,
            registrationId,
          });

          // Also record notification in audit trail
          await dbAdapter.createAuditLog({
            userId: req.user.id,
            actionType: 'SEND_PAYMENT_EMAIL_ALERT',
            targetType: 'User',
            targetId: registration.user_id,
            targetDescriptor: `Email d'alerte paiement (${notificationStatus.toUpperCase()}) envoyé à ${recipientEmail}`
          });
        }
      } catch (emailErr) {
        console.error('Failed to send payment notification email:', emailErr);
      }

      res.json({
        ...updated,
        emailNotification: emailNotificationResult
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Route to send payment reminder email to member
  app.post('/api/activity-registrations/:id/send-reminder', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Accès non autorisé' });
      return;
    }

    try {
      const registrationId = Number(req.params.id);
      const { customNote } = req.body;

      const registration = await dbAdapter.getActivityRegistrationById(registrationId);
      if (!registration) {
        res.status(404).json({ error: 'Inscription non trouvée' });
        return;
      }

      const member = await dbAdapter.getMemberById(registration.user_id);
      const activity = await dbAdapter.getActivityById(registration.activity_id);

      if (!member || !member.email) {
        res.status(400).json({ error: 'Impossible de trouver l\'adresse e-mail de cet adhérent' });
        return;
      }

      const recipientEmail = member.email;
      const recipientName = `${member.first_name || ''} ${member.last_name || ''}`.trim() || recipientEmail;
      const activityName = activity ? activity.name : `Activité #${registration.activity_id}`;

      const emailResult = await sendPaymentReminderEmail({
        recipientEmail,
        recipientName,
        activityName,
        registrationId,
        paymentAmount: registration.payment_amount || 5000,
        customNote: customNote || null,
      });

      // Audit Log
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'SEND_PAYMENT_REMINDER_EMAIL',
          targetType: 'User',
          targetId: registration.user_id,
          targetDescriptor: `Rappel de paiement e-mail transmis à ${recipientEmail} pour l'inscription #${registrationId}`
        });
      } catch (logErr) {}

      res.json({
        success: true,
        emailNotification: emailResult
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Route to manually trigger background job checking overdue pending payments
  app.post('/api/admin/trigger-overdue-check', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Accès réservé aux administrateurs' });
      return;
    }

    try {
      const jobResult = await checkAndNotifyOverduePayments();

      // Audit Log
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'TRIGGER_OVERDUE_PAYMENTS_JOB',
          targetType: 'System',
          targetId: null,
          targetDescriptor: `Vérification manuelle des impayés exécutée par l'admin (${jobResult.emailsSent} rappels e-mail envoyés sur ${jobResult.overdueCount} dossiers en retard)`
        });
      } catch (logErr) {}

      res.json(jobResult);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Tournament Routes
  app.get('/api/tournaments', async (req: express.Request, res: express.Response) => {
    try {
      const tournaments = await dbAdapter.getTournaments();
      res.json(tournaments);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/tournaments', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    try {
      const tournament = await dbAdapter.createTournament(req.body);
      
      // Audit log
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'CREATE_TOURNAMENT',
          targetType: 'Tournament',
          targetId: tournament.id,
          targetDescriptor: tournament.name
        });
      } catch (logErr) {}

      res.status(201).json(tournament);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/tournaments/:id', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    try {
      const id = Number(req.params.id);
      const tournament = await dbAdapter.updateTournament(id, req.body);

      // Audit log
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'UPDATE_TOURNAMENT',
          targetType: 'Tournament',
          targetId: id,
          targetDescriptor: tournament.name
        });
      } catch (logErr) {}

      res.json(tournament);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/tournaments/:id', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    try {
      const id = Number(req.params.id);
      await dbAdapter.deleteTournament(id);

      // Audit log
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'DELETE_TOURNAMENT',
          targetType: 'Tournament',
          targetId: id,
          targetDescriptor: `Tournament #${id}`
        });
      } catch (logErr) {}

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Tournament Participants Routes
  app.get('/api/tournaments/all-participants', async (req: express.Request, res: express.Response) => {
    try {
      const participants = await dbAdapter.getAllTournamentParticipants();
      res.json(participants);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/tournaments/all-matches', async (req: express.Request, res: express.Response) => {
    try {
      const matches = await dbAdapter.getAllTournamentMatches();
      res.json(matches);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/tournaments/:id/send-reminders', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    try {
      const id = Number(req.params.id);
      const tournaments = await dbAdapter.getTournaments();
      const tournament = tournaments.find((t: any) => t.id === id);
      if (!tournament) {
        res.status(404).json({ error: 'Tournament not found' });
        return;
      }

      const { alertType, targetAudience, channels, customMessage } = req.body;

      // 1. Get recipients
      const allMembers = await dbAdapter.getMembers();
      let recipients: any[] = [];

      if (targetAudience === 'participants') {
        const participants = await dbAdapter.getTournamentParticipants(id);
        recipients = allMembers.filter((m: any) => 
          participants.some((p: any) => p.user_id === m.id || (p.player_name && p.player_name.toLowerCase() === `${m.first_name} ${m.last_name}`.toLowerCase()))
        );
      } else {
        recipients = allMembers;
      }

      // If no members found, return success but 0 notifications
      if (recipients.length === 0) {
        res.json({ success: true, count: 0, notifiedUsers: [] });
        return;
      }

      // 2. Perform mock dispatch details
      const notificationLogs = recipients.map((user: any) => {
        const channelDetails = [];
        if (channels.includes('email')) {
          channelDetails.push(`Email envoyé à ${user.email}`);
        }
        if (channels.includes('push')) {
          channelDetails.push(`Notification push envoyée`);
        }
        return {
          user_id: user.id,
          name: `${user.first_name} ${user.last_name}`,
          email: user.email,
          dispatched: channelDetails
        };
      });

      // Log in Audit Logs
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'SEND_TOURNAMENT_REMINDER',
          targetType: 'Tournament',
          targetId: id,
          targetDescriptor: `Rappel (${alertType === 'match_date' ? 'Date Match' : 'Limite Inscription'}) envoyé par ${channels.join('/')} à ${recipients.length} membres pour: ${tournament.name}`
        });
      } catch (logErr) {
        console.error('Failed to log audit log:', logErr);
      }

      res.json({
        success: true,
        count: recipients.length,
        alertType,
        targetAudience,
        channels,
        notifiedUsers: notificationLogs
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/tournaments/:id/bulk-invite', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    try {
      const id = Number(req.params.id);
      const tournaments = await dbAdapter.getTournaments();
      const tournament = tournaments.find((t: any) => t.id === id);
      if (!tournament) {
        res.status(404).json({ error: 'Tournament not found' });
        return;
      }

      const { leaderIds, customMessage, channels } = req.body;

      if (!leaderIds || !Array.isArray(leaderIds) || leaderIds.length === 0) {
        res.status(400).json({ error: 'Veuillez spécifier au moins un responsable d\'équipe.' });
        return;
      }

      const allMembers = await dbAdapter.getAllMembers();
      const targetLeaders = allMembers.filter((m: any) => leaderIds.includes(m.id));

      if (targetLeaders.length === 0) {
        res.json({ success: true, count: 0, notifiedLeaders: [] });
        return;
      }

      const notificationLogs = targetLeaders.map((user: any) => {
        const channelDetails = [];
        if (channels.includes('email')) {
          channelDetails.push(`Email d'invitation envoyé à ${user.email}`);
        }
        if (channels.includes('push')) {
          channelDetails.push(`Notification push d'invitation envoyée`);
        }
        return {
          user_id: user.id,
          name: `${user.first_name} ${user.last_name}`,
          email: user.email,
          dispatched: channelDetails
        };
      });

      // Log in Audit Logs
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'BULK_INVITE_TEAM_LEADERS',
          targetType: 'Tournament',
          targetId: id,
          targetDescriptor: `Invitation groupée envoyée à ${targetLeaders.length} responsable(s) d'équipe pour le tournoi : ${tournament.name}`
        });
      } catch (logErr) {
        console.error('Failed to log audit log for bulk invite:', logErr);
      }

      res.json({
        success: true,
        count: targetLeaders.length,
        channels,
        notifiedLeaders: notificationLogs
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/tournaments/:id/participants', async (req: express.Request, res: express.Response) => {
    try {
      const id = Number(req.params.id);
      const participants = await dbAdapter.getTournamentParticipants(id);
      res.json(participants);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/tournaments/:id/participants', async (req: any, res: express.Response) => {
    try {
      const id = Number(req.params.id);
      const { user_id, player_name } = req.body;

      // Determine who is registering
      let finalUserId = user_id ? Number(user_id) : null;
      let finalPlayerName = player_name;

      if (!req.user && !player_name) {
        res.status(401).json({ error: 'Authentication required or provide a participant name.' });
        return;
      }

      if (req.user && !req.body.player_name) {
        // Self-registration
        finalUserId = req.user.id;
        finalPlayerName = `${req.user.first_name} ${req.user.last_name}`;
      }

      // Check duplicate registration
      const existingParticipants = await dbAdapter.getTournamentParticipants(id);
      const isRegistered = existingParticipants.some(p => 
        (finalUserId && p.user_id === finalUserId) || 
        (p.player_name.toLowerCase() === finalPlayerName.toLowerCase())
      );

      if (isRegistered) {
        res.status(400).json({ error: 'Ce participant est déjà inscrit à ce tournoi.' });
        return;
      }

      const participant = await dbAdapter.registerParticipant(id, finalUserId, finalPlayerName);
      res.status(201).json(participant);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/tournaments/participants/:participantId', async (req: any, res: express.Response) => {
    try {
      const participantId = Number(req.params.participantId);
      
      // Verify authorization if needed, or if admin
      if (!req.user) {
        res.status(401).json({ error: 'Non authentifié' });
        return;
      }

      await dbAdapter.unregisterParticipant(participantId);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Tournament Matches Routes
  app.get('/api/tournaments/:id/matches', async (req: express.Request, res: express.Response) => {
    try {
      const id = Number(req.params.id);
      const matches = await dbAdapter.getTournamentMatches(id);
      res.json(matches);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/tournaments/:id/generate-matches', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    try {
      const tournamentId = Number(req.params.id);
      const tournaments = await dbAdapter.getTournaments();
      const tournament = tournaments.find(t => t.id === tournamentId);
      if (!tournament) {
        res.status(404).json({ error: 'Tournament not found' });
        return;
      }

      const participants = await dbAdapter.getTournamentParticipants(tournamentId);
      if (participants.length < 2) {
        res.status(400).json({ error: "Il faut au moins 2 participants pour générer des matchs." });
        return;
      }

      await dbAdapter.clearTournamentMatches(tournamentId);

      if (tournament.format === 'Championnat (Round Robin)') {
        // Round Robin Scheduling (Circle Method)
        const list = [...participants];
        if (list.length % 2 !== 0) {
          list.push({ id: -1, player_name: 'BYE (Exempté)', tournament_id: tournamentId, user_id: null, registered_at: '' });
        }

        const numPlayers = list.length;
        const numRounds = numPlayers - 1;
        const matchesPerRound = numPlayers / 2;

        for (let round = 1; round <= numRounds; round++) {
          for (let match = 0; match < matchesPerRound; match++) {
            const homeIdx = (round + match) % (numPlayers - 1);
            let awayIdx = (round - match + numPlayers - 1) % (numPlayers - 1);
            
            if (match === 0) {
              awayIdx = numPlayers - 1;
            }

            const p1 = list[homeIdx];
            const p2 = list[awayIdx];

            if (p1.id === -1 || p2.id === -1) {
              continue; // Skip BYEs in saved list
            }

            await dbAdapter.createTournamentMatch({
              tournament_id: tournamentId,
              round,
              match_index: match + 1,
              player1_id: p1.id,
              player2_id: p2.id,
              player1_name: p1.player_name,
              player2_name: p2.player_name,
              score1: null,
              score2: null,
              winner_id: null,
              status: 'A venir',
              scheduled_at: null
            });
          }
        }
      } else {
        // Elimination Directe (First Round)
        const shuffled = [...participants].sort(() => Math.random() - 0.5);
        const round = 1;
        let matchIndex = 1;
        for (let i = 0; i < shuffled.length; i += 2) {
          const player1 = shuffled[i];
          const player2 = shuffled[i + 1] || null;

          await dbAdapter.createTournamentMatch({
            tournament_id: tournamentId,
            round,
            match_index: matchIndex++,
            player1_id: player1.id,
            player2_id: player2 ? player2.id : null,
            player1_name: player1.player_name,
            player2_name: player2 ? player2.player_name : 'BYE (Exempté)',
            score1: null,
            score2: null,
            winner_id: player2 ? null : player1.id,
            status: player2 ? 'A venir' : 'Terminé',
            scheduled_at: null
          });
        }
      }

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/tournaments/:id/generate-next-round', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    try {
      const tournamentId = Number(req.params.id);
      const matches = await dbAdapter.getTournamentMatches(tournamentId);
      if (matches.length === 0) {
        res.status(400).json({ error: "Aucun match n'a encore été généré." });
        return;
      }

      const currentRound = Math.max(...matches.map(m => m.round));
      const currentRoundMatches = matches.filter(m => m.round === currentRound);

      const incomplete = currentRoundMatches.some(m => m.status !== 'Terminé');
      if (incomplete) {
        res.status(400).json({ error: "Toutes les rencontres du round actuel doivent être terminées." });
        return;
      }

      const winners = currentRoundMatches.map(m => m.winner_id).filter(Boolean);
      if (winners.length < 2) {
        res.status(400).json({ error: "Le tournoi est terminé, il y a déjà un vainqueur final." });
        return;
      }

      const participants = await dbAdapter.getTournamentParticipants(tournamentId);
      const getParticipantName = (id: number) => participants.find(p => p.id === id)?.player_name || 'Inconnu';

      const nextRound = currentRound + 1;
      let matchIndex = 1;
      for (let i = 0; i < winners.length; i += 2) {
        const w1 = winners[i];
        const w2 = winners[i + 1] || null;

        await dbAdapter.createTournamentMatch({
          tournament_id: tournamentId,
          round: nextRound,
          match_index: matchIndex++,
          player1_id: w1,
          player2_id: w2,
          player1_name: getParticipantName(w1!),
          player2_name: w2 ? getParticipantName(w2) : 'BYE (Exempté)',
          score1: null,
          score2: null,
          winner_id: w2 ? null : w1,
          status: w2 ? 'A venir' : 'Terminé',
          scheduled_at: null
        });
      }

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/tournaments/:id/matches/:matchId', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    try {
      const matchId = Number(req.params.matchId);
      const { score1, score2, status } = req.body;

      let winner_id: number | null = null;
      const s1 = score1 !== null && score1 !== undefined ? Number(score1) : null;
      const s2 = score2 !== null && score2 !== undefined ? Number(score2) : null;

      if (s1 !== null && s2 !== null) {
        const matches = await dbAdapter.getTournamentMatches(Number(req.params.id));
        const match = matches.find(m => m.id === matchId);
        if (match) {
          if (s1 > s2) {
            winner_id = match.player1_id;
          } else if (s2 > s1) {
            winner_id = match.player2_id;
          }
        }
      }

      const updated = await dbAdapter.updateTournamentMatch(matchId, {
        score1: s1,
        score2: s2,
        winner_id,
        status: status || 'Terminé'
      });

      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Sessions Routes
  app.get('/api/sessions', async (req: express.Request, res: express.Response) => {
    try {
      const includePast = req.query.includePast === 'true';
      const sessions = await dbAdapter.getSessions(includePast);
      res.json(sessions);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/sessions/:id', async (req: express.Request, res: express.Response) => {
    try {
      const session = await dbAdapter.getSessionById(Number(req.params.id));
      
      if (!session) {
        res.status(404).json({ error: 'Session not found' });
        return;
      }
      res.json(session);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/sessions', async (req: any, res: express.Response) => {
    if (!req.user || !['admin', 'coach'].includes(req.user.role)) {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }

    try {
      const { 
        activityId, 
        title, 
        description, 
        sessionDate, 
        durationMinutes, 
        location, 
        maxParticipants,
        coachId,
        level,
        status,
        recurrenceWeeks // Support generating weekly sessions (1 to 12 weeks)
      } = req.body;
      
      const targetCoachId = coachId ? Number(coachId) : req.user.id;
      const numWeeks = recurrenceWeeks ? Math.min(Math.max(Number(recurrenceWeeks), 1), 12) : 1;
      
      const createdSessions = [];
      const baseDate = new Date(sessionDate);

      for (let i = 0; i < numWeeks; i++) {
        const currentDate = new Date(baseDate.getTime() + i * 7 * 24 * 60 * 60 * 1000);
        
        const session = await dbAdapter.createSession({
          activityId: Number(activityId),
          coach_id: targetCoachId,
          title: numWeeks > 1 ? `${title} (${i + 1}/${numWeeks})` : title,
          description,
          sessionDate: currentDate.toISOString(),
          durationMinutes: durationMinutes ? Number(durationMinutes) : null,
          location,
          maxParticipants: maxParticipants ? Number(maxParticipants) : null,
          level: level || 'Tous niveaux',
          status: status || 'Planifiée'
        });

        // Log the audit event
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'CREATE_SESSION',
          targetType: 'SESSION',
          targetId: session.id,
          targetDescriptor: session.title
        });

        createdSessions.push(session);
      }
      
      res.status(201).json(numWeeks > 1 ? createdSessions : createdSessions[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/sessions/:id', async (req: any, res: express.Response) => {
    if (!req.user || !['admin', 'coach'].includes(req.user.role)) {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }

    try {
      const sessionId = Number(req.params.id);
      const { 
        activityId, 
        title, 
        description, 
        sessionDate, 
        durationMinutes, 
        location, 
        maxParticipants,
        coachId,
        level,
        status
      } = req.body;

      const updated = await dbAdapter.updateSession(sessionId, {
        activityId: activityId ? Number(activityId) : undefined,
        coach_id: coachId !== undefined ? (coachId ? Number(coachId) : null) : undefined,
        title,
        description,
        sessionDate,
        durationMinutes: durationMinutes !== undefined ? (durationMinutes ? Number(durationMinutes) : null) : undefined,
        location,
        maxParticipants: maxParticipants !== undefined ? (maxParticipants ? Number(maxParticipants) : null) : undefined,
        level,
        status
      });

      // Log the audit event
      await dbAdapter.createAuditLog({
        userId: req.user.id,
        actionType: 'UPDATE_SESSION',
        targetType: 'SESSION',
        targetId: sessionId,
        targetDescriptor: title || 'Session modifiée'
      });

      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/sessions/:id', async (req: any, res: express.Response) => {
    if (!req.user || !['admin', 'coach'].includes(req.user.role)) {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }

    try {
      const sessionId = Number(req.params.id);
      const session = await dbAdapter.getSessionById(sessionId);
      
      if (!session) {
        res.status(404).json({ error: 'Session not found' });
        return;
      }

      await dbAdapter.deleteSession(sessionId);

      // Log the audit event
      await dbAdapter.createAuditLog({
        userId: req.user.id,
        actionType: 'DELETE_SESSION',
        targetType: 'SESSION',
        targetId: sessionId,
        targetDescriptor: session.title
      });

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/sessions/bulk-delete', async (req: any, res: express.Response) => {
    if (!req.user || !['admin', 'coach'].includes(req.user.role)) {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }

    try {
      const { sessionIds } = req.body;
      if (!Array.isArray(sessionIds) || sessionIds.length === 0) {
        res.status(400).json({ error: 'sessionIds must be a non-empty array' });
        return;
      }

      const deletedTitles: string[] = [];
      for (const id of sessionIds) {
        const sessionId = Number(id);
        const session = await dbAdapter.getSessionById(sessionId);
        if (session) {
          await dbAdapter.deleteSession(sessionId);
          deletedTitles.push(session.title);

          // Log the audit event
          try {
            await dbAdapter.createAuditLog({
              userId: req.user.id,
              actionType: 'DELETE_SESSION',
              targetType: 'SESSION',
              targetId: sessionId,
              targetDescriptor: `${session.title} (Suppression groupée)`
            });
          } catch (auditErr) {
            console.error('Failed to log audit for bulk delete', auditErr);
          }
        }
      }

      res.json({ success: true, count: deletedTitles.length, titles: deletedTitles });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Session Registration Routes
  app.post('/api/sessions/:id/register', async (req: any, res: express.Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const sessionId = Number(req.params.id);
    
    try {
      const registration = await dbAdapter.registerForSession(sessionId, req.user.id);
      res.status(201).json(registration);
    } catch (error: any) {
      if (error.message.includes('UNIQUE constraint failed')) {
        res.status(400).json({ error: 'Already registered for this session' });
        return;
      }
      res.status(500).json({ error: 'Registration failed' });
    }
  });

  app.delete('/api/sessions/:id/register', async (req: any, res: express.Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const sessionId = Number(req.params.id);
    await dbAdapter.cancelRegistration(sessionId, req.user.id);
    
    res.json({ success: true });
  });

  app.get('/api/sessions/:id/participants', async (req: express.Request, res: express.Response) => {
    const participants = await dbAdapter.getSessionParticipants(Number(req.params.id));
    res.json(participants);
  });

  // Manual Session Registration Routes
  app.post('/api/sessions/:id/register-member', async (req: any, res: express.Response) => {
    if (!req.user || !['admin', 'coach'].includes(req.user.role)) {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }

    try {
      const sessionId = Number(req.params.id);
      const { userId } = req.body;
      
      if (!userId) {
        res.status(400).json({ error: 'Missing userId' });
        return;
      }

      const registration = await dbAdapter.registerForSession(sessionId, Number(userId));
      res.status(201).json(registration);
    } catch (error: any) {
      if (error.message.includes('UNIQUE constraint failed')) {
        res.status(400).json({ error: 'Ce membre est déjà inscrit à cette séance.' });
        return;
      }
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/sessions/:id/unregister-member', async (req: any, res: express.Response) => {
    if (!req.user || !['admin', 'coach'].includes(req.user.role)) {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }

    try {
      const sessionId = Number(req.params.id);
      const { userId } = req.body;

      if (!userId) {
        res.status(400).json({ error: 'Missing userId' });
        return;
      }

      await dbAdapter.cancelRegistration(sessionId, Number(userId));
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/sessions/:id/attendance', async (req: any, res: express.Response) => {
    if (!req.user || !['admin', 'coach'].includes(req.user.role)) {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }

    try {
      const sessionId = Number(req.params.id);
      const { userId, status } = req.body;

      if (!userId || !status) {
        res.status(400).json({ error: 'Missing userId or status' });
        return;
      }

      await dbAdapter.updateAttendance(sessionId, Number(userId), status);
      
      // Log the audit event
      await dbAdapter.createAuditLog({
        userId: req.user.id,
        actionType: 'UPDATE_ATTENDANCE',
        targetType: 'SESSION_REGISTRATION',
        targetId: sessionId,
        targetDescriptor: `Émargement de la séance ${sessionId} : Adhérent ${userId} marqué comme ${status}`
      });

      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/members/:userId/attendance-history', async (req: any, res: express.Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    try {
      const targetUserId = Number(req.params.userId);
      // Members can view their own history, coaches and admins can view any member's history
      if (req.user.role === 'member' && req.user.id !== targetUserId) {
        res.status(403).json({ error: 'Accès non autorisé' });
        return;
      }

      const history = await dbAdapter.getMemberAttendanceHistory(targetUserId);
      res.json(history);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Session Feedback Routes
  app.post('/api/sessions/:id/feedback', async (req: any, res: express.Response) => {
    if (!req.user || !['admin', 'coach'].includes(req.user.role)) {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }

    try {
      const sessionId = Number(req.params.id);
      const { userId, feedback } = req.body;

      if (!userId || feedback === undefined) {
        res.status(400).json({ error: 'Missing userId or feedback' });
        return;
      }

      const saved = await dbAdapter.saveSessionFeedback(sessionId, Number(userId), req.user.id, feedback);

      // Log the audit event
      await dbAdapter.createAuditLog({
        userId: req.user.id,
        actionType: 'CREATE_FEEDBACK',
        targetType: 'SESSION_FEEDBACK',
        targetId: sessionId,
        targetDescriptor: `Notes de séance privées créées/mises à jour pour l'adhérent ${userId} dans la séance ${sessionId}`
      });

      res.json({ success: true, feedback: saved });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/sessions/:id/feedback', async (req: any, res: express.Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    try {
      const sessionId = Number(req.params.id);

      if (['admin', 'coach'].includes(req.user.role)) {
        // Return all feedbacks for this session
        const feedbacks = await dbAdapter.getSessionFeedbackList(sessionId);
        res.json(feedbacks);
      } else {
        // Members can only see their own feedback
        const feedback = await dbAdapter.getSessionFeedback(sessionId, req.user.id);
        res.json(feedback ? [feedback] : []);
      }
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/members/feedback', async (req: any, res: express.Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    try {
      let userId = req.user.id;
      if (['admin', 'coach'].includes(req.user.role) && req.query.userId) {
        userId = Number(req.query.userId);
      }
      const feedbacks = await dbAdapter.getFeedbackForAttendee(userId);
      res.json(feedbacks);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });


  // Contact Routes
  app.post('/api/contact', async (req: express.Request, res: express.Response) => {
    const { name, email, message } = req.body;

    if (!name || !email || !message) {
      res.status(400).json({ error: 'Missing required fields' });
      return;
    }

    const contact = await dbAdapter.createContact({ name, email, message });
    res.status(201).json(contact);
  });

  // Members Routes
  app.get('/api/members', async (req: any, res: express.Response) => {
    if (!req.user || !['admin', 'coach'].includes(req.user.role)) {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const search = String(req.query.search || '');
    const sortBy = String(req.query.sortBy || 'created_at');
    const sortOrder = String(req.query.sortOrder) === 'asc' ? 'asc' : 'desc';

    const result = await dbAdapter.getMembersPaginated(page, limit, search, sortBy, sortOrder);
    res.json(result);
  });

  app.get('/api/members/all', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }

    const members = await dbAdapter.getAllMembers();
    res.json(members);
  });

  app.post('/api/members', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }

    const { email, password, first_name, last_name, role } = req.body;

    if (!email || !password || !first_name || !last_name || !role) {
      res.status(400).json({ error: 'Tous les champs sont requis.' });
      return;
    }

    try {
      const existingUser = await dbAdapter.getUserByEmail(email);
      if (existingUser) {
        res.status(400).json({ error: 'Un membre avec cet e-mail existe déjà.' });
        return;
      }

      const hashedPassword = hashPassword(password);
      const newMember = await dbAdapter.createUser({
        email,
        password: hashedPassword,
        first_name,
        last_name,
        role
      });

      // Log audit trail
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'CREATE_MEMBER',
          targetType: 'Member',
          targetId: newMember.id,
          targetDescriptor: `Membre créé : ${first_name} ${last_name} (${email})`
        });
      } catch (err) {
        console.error('Audit log failed for create member:', err);
      }

      res.status(201).json(newMember);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/members/:id', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }

    const memberId = Number(req.params.id);
    const { email, first_name, last_name, role } = req.body;

    if (!email || !first_name || !last_name || !role) {
      res.status(400).json({ error: 'Tous les champs sont requis.' });
      return;
    }

    if (memberId === req.user.id && role !== req.user.role) {
      res.status(400).json({ error: 'Vous ne pouvez pas modifier votre propre rôle.' });
      return;
    }

    try {
      // Check if email is used by another user
      const existingUser = await dbAdapter.getUserByEmail(email);
      if (existingUser && existingUser.id !== memberId) {
        res.status(400).json({ error: 'Cet e-mail est déjà utilisé par un autre membre.' });
        return;
      }

      const updatedMember = await dbAdapter.updateMember(memberId, {
        email,
        first_name,
        last_name,
        role
      });

      // Log audit trail
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'UPDATE_MEMBER',
          targetType: 'Member',
          targetId: memberId,
          targetDescriptor: `Membre mis à jour : ${first_name} ${last_name} (${email}) avec le rôle ${role}`
        });
      } catch (err) {
        console.error('Audit log failed for update member:', err);
      }

      res.json(updatedMember);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/members/:id/role', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }

    const memberId = Number(req.params.id);
    const { role } = req.body;

    if (memberId === req.user.id) {
      res.status(400).json({ error: 'Vous ne pouvez pas modifier votre propre rôle.' });
      return;
    }

    const updatedMember = await dbAdapter.updateMemberRole(memberId, role);

    // Log audit trail
    try {
      await dbAdapter.createAuditLog({
        userId: req.user.id,
        actionType: 'UPDATE_MEMBER_ROLE',
        targetType: 'Member',
        targetId: memberId,
        targetDescriptor: `Rôle mis à jour à "${role}" pour l'utilisateur ID ${memberId}`
      });
    } catch (err) {
      console.error('Audit log failed for update member role:', err);
    }

    res.json(updatedMember);
  });

  app.put('/api/users/profile/avatar', async (req: any, res: express.Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { avatarUrl } = req.body;
    try {
      await dbAdapter.updateUserAvatar(req.user.id, avatarUrl);

      // Update current session user data
      const token = req.headers['x-auth-token'];
      const updatedUser = { ...req.user, avatar_url: avatarUrl };
      if (token) {
        updateSessionUser(token, updatedUser);
      }

      // Log audit trail
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'UPDATE_AVATAR',
          targetType: 'Member',
          targetId: req.user.id,
          targetDescriptor: `Photo de profil mise à jour`
        });
      } catch (err) {
        console.error('Audit log failed for update avatar:', err);
      }

      res.json({ success: true, user: updatedUser });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/users/profile', async (req: any, res: express.Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const {
      first_name,
      last_name,
      email,
      birth_date,
      phone,
      emergency_name,
      emergency_phone,
      medical_notes,
      tshirt_size,
      address,
      postal_code,
      city,
      gender
    } = req.body;

    if (!first_name || !last_name || !email) {
      res.status(400).json({ error: 'Le prénom, le nom et l\'adresse e-mail sont obligatoires.' });
      return;
    }

    try {
      // Check email uniqueness
      const existingUser = await dbAdapter.getUserByEmail(email);
      if (existingUser && existingUser.id !== req.user.id) {
        res.status(400).json({ error: 'Cette adresse e-mail est déjà utilisée par un autre membre.' });
        return;
      }

      const updated = await dbAdapter.updateUserProfile(req.user.id, {
        first_name,
        last_name,
        email,
        birth_date: birth_date || null,
        phone: phone || null,
        emergency_name: emergency_name || null,
        emergency_phone: emergency_phone || null,
        medical_notes: medical_notes || null,
        tshirt_size: tshirt_size || null,
        address: address || null,
        postal_code: postal_code || null,
        city: city || null,
        gender: gender || null
      });

      // Update session cache
      const token = req.headers['x-auth-token'];
      const updatedUser = { 
        ...req.user, 
        first_name, 
        last_name, 
        email, 
        birth_date: birth_date || null,
        phone: phone || null,
        emergency_name: emergency_name || null,
        emergency_phone: emergency_phone || null,
        medical_notes: medical_notes || null,
        tshirt_size: tshirt_size || null,
        address: address || null,
        postal_code: postal_code || null,
        city: city || null,
        gender: gender || null
      };
      if (token) {
        updateSessionUser(token, updatedUser);
      }

      // Log audit
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'UPDATE_PROFILE',
          targetType: 'Member',
          targetId: req.user.id,
          targetDescriptor: `Profil mis à jour : Nom=${first_name} ${last_name}, Email=${email}`
        });
      } catch (logErr) {
        console.error('Audit log failed for profile update:', logErr);
      }

      res.json({ success: true, user: updatedUser });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/users/profile/password', async (req: any, res: express.Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) {
      res.status(400).json({ error: 'L\'ancien mot de passe et le nouveau mot de passe sont obligatoires.' });
      return;
    }

    try {
      // Fetch full user record to check current password hash
      const user = await dbAdapter.getMemberById(req.user.id);
      if (!user) {
        res.status(404).json({ error: 'Utilisateur introuvable.' });
        return;
      }

      // Check current password
      const oldHashed = hashPassword(oldPassword);
      if (user.password !== oldHashed) {
        res.status(400).json({ error: 'L\'ancien mot de passe est incorrect.' });
        return;
      }

      // Hash and update new password
      const newHashed = hashPassword(newPassword);
      await dbAdapter.updateUserPassword(user.email, newHashed);

      // Log audit
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'UPDATE_PASSWORD',
          targetType: 'Member',
          targetId: req.user.id,
          targetDescriptor: `Mot de passe mis à jour par l'utilisateur`
        });
      } catch (logErr) {
        console.error('Audit log failed for password update:', logErr);
      }

      res.json({ success: true, message: 'Votre mot de passe a été mis à jour avec succès.' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/members/:id', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }

    const memberId = Number(req.params.id);

    if (memberId === req.user.id) {
      res.status(400).json({ error: 'Vous ne pouvez pas vous supprimer vous-même.' });
      return;
    }

    const member = await dbAdapter.getMemberById(memberId);
    const descriptor = member ? `${member.first_name} ${member.last_name} (${member.email})` : `User ID ${memberId}`;

    await dbAdapter.deleteMember(memberId);

    // Log audit trail
    try {
      await dbAdapter.createAuditLog({
        userId: req.user.id,
        actionType: 'DELETE_MEMBER',
        targetType: 'Member',
        targetId: memberId,
        targetDescriptor: descriptor
      });
    } catch (err) {
      console.error('Audit log failed for delete member:', err);
    }

    res.json({ success: true });
  });

  // Admin Activity Routes
  app.put('/api/activities/:id', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }

    const activityId = Number(req.params.id);
    const { 
      name, 
      description, 
      color,
      category,
      duration_minutes,
      max_participants,
      location,
      requirements,
      price_info,
      status
    } = req.body;

    const updatedActivity = await dbAdapter.updateActivity(activityId, { 
      name, 
      description, 
      color,
      category: category || null,
      duration_minutes: duration_minutes ? Number(duration_minutes) : null,
      max_participants: max_participants ? Number(max_participants) : null,
      location: location || null,
      requirements: requirements || null,
      price_info: price_info || null,
      status: status || 'Actif'
    });

    // Log audit trail
    try {
      await dbAdapter.createAuditLog({
        userId: req.user.id,
        actionType: 'UPDATE_ACTIVITY',
        targetType: 'Activity',
        targetId: activityId,
        targetDescriptor: name
      });
    } catch (err) {
      console.error('Audit log failed for update activity:', err);
    }

    res.json(updatedActivity);
  });

  app.delete('/api/activities/:id', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }

    const activityId = Number(req.params.id);

    const activity = await dbAdapter.getActivityById(activityId);
    const descriptor = activity ? activity.name : `Activity ID ${activityId}`;

    await dbAdapter.deleteActivity(activityId);

    // Log audit trail
    try {
      await dbAdapter.createAuditLog({
        userId: req.user.id,
        actionType: 'DELETE_ACTIVITY',
        targetType: 'Activity',
        targetId: activityId,
        targetDescriptor: descriptor
      });
    } catch (err) {
      console.error('Audit log failed for delete activity:', err);
    }

    res.json({ success: true });
  });

  // Audit Logs Routes
  app.get('/api/audit-logs', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 15;
    const sortBy = String(req.query.sortBy || 'created_at');
    const sortOrder = String(req.query.sortOrder) === 'asc' ? 'asc' : 'desc';

    const search = req.query.search ? String(req.query.search) : undefined;
    const actionType = req.query.actionType ? String(req.query.actionType) : undefined;
    const targetType = req.query.targetType ? String(req.query.targetType) : undefined;
    const startDate = req.query.startDate ? String(req.query.startDate) : undefined;
    const endDate = req.query.endDate ? String(req.query.endDate) : undefined;
    const isExport = req.query.export === 'true';

    try {
      const result = await dbAdapter.getAuditLogs(
        isExport ? 1 : page,
        isExport ? 100000 : limit,
        sortBy,
        sortOrder,
        { search, actionType, targetType, startDate, endDate }
      );
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Teams Routes
  app.get('/api/teams', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    try {
      const result = await dbAdapter.getTeams();
      res.json(result || []);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/teams/:id', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    try {
      const result = await dbAdapter.getTeamById(Number(req.params.id));
      if (!result) {
        res.status(404).json({ error: 'Team not found' });
        return;
      }
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/teams', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    const { name, description, category, coach_name, schedule, division, max_members, gender } = req.body;
    if (!name) {
      res.status(400).json({ error: 'Name is required' });
      return;
    }

    try {
      const newTeam = await dbAdapter.createTeam({ 
        name, 
        description,
        category,
        coach_name,
        schedule,
        division,
        max_members: max_members ? Number(max_members) : null,
        gender
      });

      // Log audit trail
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'CREATE_TEAM',
          targetType: 'Team',
          targetId: newTeam.id,
          targetDescriptor: name
        });
      } catch (err) {
        console.error('Audit log failed for create team:', err);
      }

      res.status(201).json(newTeam);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/teams/:id', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    const teamId = Number(req.params.id);
    const { name, description, category, coach_name, schedule, division, max_members, gender } = req.body;
    if (!name) {
      res.status(400).json({ error: 'Name is required' });
      return;
    }

    try {
      const updatedTeam = await dbAdapter.updateTeam(teamId, { 
        name, 
        description,
        category,
        coach_name,
        schedule,
        division,
        max_members: max_members ? Number(max_members) : null,
        gender
      });

      // Log audit trail
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'UPDATE_TEAM',
          targetType: 'Team',
          targetId: teamId,
          targetDescriptor: name
        });
      } catch (err) {
        console.error('Audit log failed for update team:', err);
      }

      res.json(updatedTeam);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/teams/:id', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    const teamId = Number(req.params.id);

    try {
      const team = await dbAdapter.getTeamById(teamId);
      const descriptor = team ? team.name : `Team ID ${teamId}`;

      await dbAdapter.deleteTeam(teamId);

      // Log audit trail
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'DELETE_TEAM',
          targetType: 'Team',
          targetId: teamId,
          targetDescriptor: descriptor
        });
      } catch (err) {
        console.error('Audit log failed for delete team:', err);
      }

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Equipments Routes
  app.get('/api/equipments', async (req: any, res: express.Response) => {
    if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'coach')) {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    try {
      const result = await dbAdapter.getEquipments();
      res.json(result || []);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/equipments/:id', async (req: any, res: express.Response) => {
    if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'coach')) {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    try {
      const result = await dbAdapter.getEquipmentById(Number(req.params.id));
      if (!result) {
        res.status(404).json({ error: 'Equipment not found' });
        return;
      }
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Equipment Requests Routes (Workflow Coach <-> Admin)
  app.get('/api/equipment-requests', async (req: any, res: express.Response) => {
    if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'coach')) {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    try {
      const coachIdFilter = req.user.role === 'coach' ? req.user.id : undefined;
      const requests = await dbAdapter.getEquipmentRequests(coachIdFilter);
      res.json(requests || []);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/equipment-requests', async (req: any, res: express.Response) => {
    if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'coach')) {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    const { session_id, session_title, items, notes } = req.body;
    if (!items || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Une liste d\'équipements au moins est requise.' });
      return;
    }

    try {
      const coachName = `${req.user.first_name || ''} ${req.user.last_name || ''}`.trim() || 'Coach Club';
      const newRequest = await dbAdapter.createEquipmentRequest({
        coach_id: req.user.id,
        coach_name: coachName,
        session_id: session_id ? Number(session_id) : null,
        session_title: session_title || null,
        items,
        notes: notes || null
      });

      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'CREATE_EQUIPMENT_REQUEST',
          targetType: 'EquipmentRequest',
          targetId: newRequest.id,
          targetDescriptor: `Demande d'équipements par ${coachName}`
        });
      } catch (e) {}

      res.status(201).json(newRequest);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/equipment-requests/:id', async (req: any, res: express.Response) => {
    if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'coach')) {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    const requestId = Number(req.params.id);
    const { status, items, notes, admin_notes } = req.body;

    try {
      const existing = await dbAdapter.getEquipmentRequestById(requestId);
      if (!existing) {
        res.status(404).json({ error: 'Demande non trouvée.' });
        return;
      }

      if (req.user.role === 'coach' && existing.coach_id !== req.user.id) {
        res.status(403).json({ error: 'Non autorisé' });
        return;
      }

      const updated = await dbAdapter.updateEquipmentRequest(requestId, {
        status,
        items,
        notes,
        admin_notes
      });

      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'UPDATE_EQUIPMENT_REQUEST',
          targetType: 'EquipmentRequest',
          targetId: requestId,
          targetDescriptor: `Mise à jour statut: ${status}`
        });
      } catch (e) {}

      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/equipment-requests/:id', async (req: any, res: express.Response) => {
    if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'coach')) {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    const requestId = Number(req.params.id);

    try {
      const existing = await dbAdapter.getEquipmentRequestById(requestId);
      if (!existing) {
        res.status(404).json({ error: 'Demande non trouvée.' });
        return;
      }

      if (req.user.role === 'coach' && existing.coach_id !== req.user.id) {
        res.status(403).json({ error: 'Non autorisé' });
        return;
      }

      await dbAdapter.deleteEquipmentRequest(requestId);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/equipments', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    const { name, description, quantity, status, category, location, brand, purchase_date, last_inspection_date } = req.body;
    if (!name) {
      res.status(400).json({ error: 'Name is required' });
      return;
    }

    try {
      const newEquipment = await dbAdapter.createEquipment({
        name,
        description,
        quantity: Number(quantity) || 1,
        status: status || 'Disponible',
        category: category || null,
        location: location || null,
        brand: brand || null,
        purchase_date: purchase_date || null,
        last_inspection_date: last_inspection_date || null
      });

      // Log audit trail
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'CREATE_EQUIPMENT',
          targetType: 'Equipment',
          targetId: newEquipment.id,
          targetDescriptor: name
        });
      } catch (err) {
        console.error('Audit log failed for create equipment:', err);
      }

      res.status(201).json(newEquipment);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/equipments/:id', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    const equipmentId = Number(req.params.id);
    const { name, description, quantity, status, category, location, brand, purchase_date, last_inspection_date } = req.body;
    if (!name) {
      res.status(400).json({ error: 'Name is required' });
      return;
    }

    try {
      const updatedEquipment = await dbAdapter.updateEquipment(equipmentId, {
        name,
        description,
        quantity: Number(quantity) || 1,
        status: status || 'Disponible',
        category: category || null,
        location: location || null,
        brand: brand || null,
        purchase_date: purchase_date || null,
        last_inspection_date: last_inspection_date || null
      });

      // Log audit trail
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'UPDATE_EQUIPMENT',
          targetType: 'Equipment',
          targetId: equipmentId,
          targetDescriptor: name
        });
      } catch (err) {
        console.error('Audit log failed for update equipment:', err);
      }

      res.json(updatedEquipment);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/equipments/:id', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    const equipmentId = Number(req.params.id);

    try {
      const equipment = await dbAdapter.getEquipmentById(equipmentId);
      const descriptor = equipment ? equipment.name : `Equipment ID ${equipmentId}`;

      await dbAdapter.deleteEquipment(equipmentId);

      // Log audit trail
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'DELETE_EQUIPMENT',
          targetType: 'Equipment',
          targetId: equipmentId,
          targetDescriptor: descriptor
        });
      } catch (err) {
        console.error('Audit log failed for delete equipment:', err);
      }

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Settings Routes
  app.get('/api/settings', async (req: express.Request, res: express.Response) => {
    try {
      const dbSettings = await dbAdapter.getSettings();
      const defaultSettings = {
        associationName: "AppAss - Association Sportive",
        supportEmail: "contact@appass.fr",
        phone: "+33 1 23 45 67 89",
        address: "12 Rue de la Paix, 75002 Paris",
        website: "https://www.appass.fr",
        siret: "12345678900012",
        maxSessionsPerUser: 5,
        cancellationWindow: 24,
        allowGuests: true,
        annualFee: 150,
        enableTournaments: true,
        enableEquipments: true,
        enableEmailNotifications: true,
        publicSchedule: true,
        maintenanceMode: false,
        maintenanceMessage: "Le site est actuellement en maintenance pour mise à jour.",
        openRegistration: true,
        logRetentionDays: 90,
        adminRegistrationCode: "ADMIN123",
        coachRegistrationCode: "COACH123",
        memberRegistrationCode: ""
      };

      const settings = { ...defaultSettings, ...dbSettings };
      const userObj = (req as any).user;

      if (!userObj || userObj.role !== 'admin') {
        const publicSettings = { ...settings };
        delete publicSettings.adminRegistrationCode;
        delete publicSettings.coachRegistrationCode;
        delete publicSettings.memberRegistrationCode;
        (publicSettings as any).isMemberCodeRequired = !!settings.memberRegistrationCode;
        res.json(publicSettings);
      } else {
        res.json(settings);
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/settings', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }

    try {
      const updatedSettings = await dbAdapter.saveSettings(req.body);

      // Log audit trail
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'UPDATE_SETTINGS',
          targetType: 'System',
          targetId: null,
          targetDescriptor: `Configuration globale mise à jour. Nom: ${updatedSettings.associationName || 'N/A'}`
        });
      } catch (err) {
        console.error('Audit log failed for settings update:', err);
      }

      res.json(updatedSettings);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Finances (Recettes & Dépenses) Routes
  app.get('/api/finances', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    try {
      const items = await dbAdapter.getFinances();
      res.json(items || []);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/finances', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    const { type, title, category, amount, date, payment_method, status, reference, payer_payee, member_id, notes } = req.body;
    if (!title || amount === undefined) {
      res.status(400).json({ error: 'Le libellé et le montant sont requis.' });
      return;
    }

    try {
      const newItem = await dbAdapter.createFinance({
        type: type || 'recette',
        title,
        category: category || 'Autres',
        amount: Number(amount) || 0,
        date: date || new Date().toISOString().split('T')[0],
        payment_method: payment_method || 'Espèces',
        status: status || 'Payé',
        reference: reference || null,
        payer_payee: payer_payee || null,
        member_id: member_id ? Number(member_id) : null,
        notes: notes || null
      });

      // Audit log
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: type === 'recette' ? 'CREATE_RECETTE' : 'CREATE_DEPENSE',
          targetType: 'Finance',
          targetId: newItem.id,
          targetDescriptor: `${type === 'recette' ? 'Recette' : 'Dépense'} : ${title} (${amount} DZD)`
        });
      } catch (err) {
        console.error('Audit log failed for create finance:', err);
      }

      res.status(201).json(newItem);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/finances/:id', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    const id = Number(req.params.id);
    const { type, title, category, amount, date, payment_method, status, reference, payer_payee, member_id, notes } = req.body;

    try {
      const updatedItem = await dbAdapter.updateFinance(id, {
        type,
        title,
        category,
        amount: amount !== undefined ? Number(amount) : undefined,
        date,
        payment_method,
        status,
        reference,
        payer_payee,
        member_id,
        notes
      });

      // Audit log
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'UPDATE_FINANCE',
          targetType: 'Finance',
          targetId: id,
          targetDescriptor: `Mise à jour transaction #${id} : ${title || ''}`
        });
      } catch (err) {
        console.error('Audit log failed for update finance:', err);
      }

      res.json(updatedItem);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/finances/:id', async (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    const id = Number(req.params.id);

    try {
      const item = await dbAdapter.getFinanceById(id);
      const descriptor = item ? `${item.type.toUpperCase()} : ${item.title} (${item.amount} DZD)` : `Transaction ID ${id}`;

      await dbAdapter.deleteFinance(id);

      // Audit log
      try {
        await dbAdapter.createAuditLog({
          userId: req.user.id,
          actionType: 'DELETE_FINANCE',
          targetType: 'Finance',
          targetId: id,
          targetDescriptor: descriptor
        });
      } catch (err) {
        console.error('Audit log failed for delete finance:', err);
      }

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- ADMIN QUICK NOTES / BLOC-NOTES ADMIN ---
  let adminNotesStore: Array<{
    id: string;
    authorName: string;
    authorId: number;
    title: string;
    content: string;
    priority: 'Urgent' | 'Important' | 'Info';
    status: 'Actif' | 'Traité';
    pinned: boolean;
    createdAt: string;
  }> = [
    {
      id: 'note-1',
      authorName: 'Hocine AKLI',
      authorId: 1,
      title: 'Dossier de subvention DJS',
      content: 'Penser à joindre le relevé bancaire et le bilan financier validé pour la commission de jeudi.',
      priority: 'Urgent',
      status: 'Actif',
      pinned: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'note-2',
      authorName: 'Karim BENALI',
      authorId: 2,
      title: 'Inventaire ballons U15',
      content: 'Vérifier la pression et le stock de ballons homologués au vestiaire principal.',
      priority: 'Important',
      status: 'Actif',
      pinned: false,
      createdAt: new Date(Date.now() - 3600000 * 5).toISOString()
    }
  ];

  app.get('/api/admin/notes', (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Accès réservé aux administrateurs' });
      return;
    }
    res.json(adminNotesStore);
  });

  app.post('/api/admin/notes', (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Accès réservé aux administrateurs' });
      return;
    }

    const { title, content, priority, pinned } = req.body;
    if (!content) {
      res.status(400).json({ error: 'Le contenu du rappel est requis' });
      return;
    }

    const newNote = {
      id: `note-${Date.now()}`,
      authorName: `${req.user.first_name || 'Admin'} ${req.user.last_name || ''}`.trim(),
      authorId: req.user.id,
      title: title || 'Rappel Administrateur',
      content,
      priority: (priority || 'Info') as 'Urgent' | 'Important' | 'Info',
      status: 'Actif' as 'Actif' | 'Traité',
      pinned: !!pinned,
      createdAt: new Date().toISOString()
    };

    adminNotesStore.unshift(newNote);
    res.status(201).json(newNote);
  });

  app.put('/api/admin/notes/:id', (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Accès réservé aux administrateurs' });
      return;
    }

    const noteId = req.params.id;
    const noteIndex = adminNotesStore.findIndex(n => n.id === noteId);

    if (noteIndex === -1) {
      res.status(404).json({ error: 'Note non trouvée' });
      return;
    }

    const { title, content, priority, status, pinned } = req.body;
    adminNotesStore[noteIndex] = {
      ...adminNotesStore[noteIndex],
      title: title !== undefined ? title : adminNotesStore[noteIndex].title,
      content: content !== undefined ? content : adminNotesStore[noteIndex].content,
      priority: priority !== undefined ? priority : adminNotesStore[noteIndex].priority,
      status: status !== undefined ? status : adminNotesStore[noteIndex].status,
      pinned: pinned !== undefined ? pinned : adminNotesStore[noteIndex].pinned
    };

    res.json(adminNotesStore[noteIndex]);
  });

  app.delete('/api/admin/notes/:id', (req: any, res: express.Response) => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Accès réservé aux administrateurs' });
      return;
    }

    const noteId = req.params.id;
    adminNotesStore = adminNotesStore.filter(n => n.id !== noteId);
    res.json({ success: true });
  });
}
