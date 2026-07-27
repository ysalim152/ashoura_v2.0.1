import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface ParticipantForReport {
  id: number;
  first_name?: string;
  last_name?: string;
  email?: string;
  status?: string;
  registered_at?: string;
}

export interface SessionForReport {
  id: number;
  title: string;
  session_date: string;
  location?: string;
  activity_name?: string;
  coach_first_name?: string;
  coach_last_name?: string;
  coach_id?: number;
  max_participants?: number;
}

export const exportAttendancePdfReport = (
  session: SessionForReport,
  participants: ParticipantForReport[] = []
) => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const totalCount = participants.length;
  const presentCount = participants.filter((p) => p.status === 'present').length;
  const absentCount = participants.filter((p) => p.status === 'absent').length;
  const pendingCount = participants.filter((p) => !p.status || p.status === 'registered').length;
  const attendancePercentage = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

  const sessionDateFormatted = new Date(session.session_date).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const exportDateFormatted = new Date().toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const coachName = session.coach_first_name
    ? `${session.coach_first_name} ${session.coach_last_name || ''}`.trim()
    : 'Coach encadrant';

  // 1. TOP BRANDING BANNER
  doc.setFillColor(15, 118, 110); // Teal 700
  doc.rect(0, 0, 210, 30, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text("RAPPORT D'ÉMARGEMENT & PRÉSENCE", 14, 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Généré le : ${exportDateFormatted}`, 200, 18, { align: 'right' });

  // 2. SESSION METADATA CARD (INFO BOX)
  doc.setFillColor(248, 250, 252); // Slate 50
  doc.setDrawColor(226, 232, 240); // Slate 200
  doc.roundedRect(14, 36, 182, 32, 3, 3, 'FD');

  doc.setTextColor(15, 23, 42); // Slate 900
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(session.title, 18, 44);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105); // Slate 600

  doc.text(`Activité : ${session.activity_name || 'Sport / Entraînement'}`, 18, 51);
  doc.text(`Date & Heure : ${session.session_date ? sessionDateFormatted : 'Non précisée'}`, 18, 58);
  doc.text(`Lieu : ${session.location || 'Infrastructures du Club'}`, 18, 64);

  doc.text(`Encadrant / Coach : ${coachName}`, 120, 51);
  doc.text(`Capacité max : ${session.max_participants || 'Illimitée'}`, 120, 58);
  doc.text(`Rapport N° : REF-SES-${session.id}`, 120, 64);

  // 3. STATS / SUMMARY CARDS
  // Box 1: Total
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(14, 73, 42, 18, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(`${totalCount}`, 35, 82, { align: 'center' });
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('TOTAL INSCRITS', 35, 87, { align: 'center' });

  // Box 2: Présents
  doc.setFillColor(236, 253, 245);
  doc.roundedRect(60, 73, 42, 18, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(4, 120, 87);
  doc.text(`${presentCount} (${attendancePercentage}%)`, 81, 82, { align: 'center' });
  doc.setFontSize(7.5);
  doc.setTextColor(16, 185, 129);
  doc.text('PRÉSENTS', 81, 87, { align: 'center' });

  // Box 3: Absents
  doc.setFillColor(254, 242, 242);
  doc.roundedRect(106, 73, 42, 18, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(185, 28, 28);
  doc.text(`${absentCount}`, 127, 82, { align: 'center' });
  doc.setFontSize(7.5);
  doc.setTextColor(239, 68, 68);
  doc.text('ABSENTS', 127, 87, { align: 'center' });

  // Box 4: En attente
  doc.setFillColor(254, 252, 232);
  doc.roundedRect(152, 73, 44, 18, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(161, 98, 7);
  doc.text(`${pendingCount}`, 174, 82, { align: 'center' });
  doc.setFontSize(7.5);
  doc.setTextColor(202, 138, 4);
  doc.text('NON ÉMARGÉS', 174, 87, { align: 'center' });

  // 4. PARTICIPANTS TABLE
  const tableRows = participants.map((p, idx) => {
    let statusLabel = 'Inscrit (En attente)';
    if (p.status === 'present') statusLabel = 'PRÉSENT';
    if (p.status === 'absent') statusLabel = 'ABSENT';

    const fullName = `${p.first_name || ''} ${p.last_name || ''}`.trim() || 'Adhérent';

    return [
      String(idx + 1),
      fullName,
      p.email || '—',
      statusLabel,
      '', // Space for manual notes/signature
    ];
  });

  autoTable(doc, {
    startY: 97,
    head: [['N°', 'Nom & Prénom', 'Adresse E-mail', 'Statut Présence', 'Remarques / Émargement']],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: [15, 118, 110], // Teal 700
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
      halign: 'left',
    },
    bodyStyles: {
      fontSize: 8.5,
      textColor: [30, 41, 59],
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' },
      1: { cellWidth: 50, fontStyle: 'bold' },
      2: { cellWidth: 55 },
      3: { cellWidth: 35, fontStyle: 'bold', halign: 'center' },
      4: { cellWidth: 30 },
    },
    didParseCell: function (data) {
      if (data.section === 'body' && data.column.index === 3) {
        if (data.cell.raw === 'PRÉSENT') {
          data.cell.styles.textColor = [4, 120, 87]; // Emerald 700
          data.cell.styles.fillColor = [236, 253, 245];
        } else if (data.cell.raw === 'ABSENT') {
          data.cell.styles.textColor = [185, 28, 28]; // Red 700
          data.cell.styles.fillColor = [254, 242, 242];
        } else {
          data.cell.styles.textColor = [161, 98, 7]; // Amber 700
          data.cell.styles.fillColor = [254, 252, 232];
        }
      }
    },
  });

  // 5. SIGNATURE & FOOTER
  const finalY = (doc as any).lastAutoTable?.finalY || 180;
  const pageHeight = doc.internal.pageSize.getHeight();

  // If table finishes close to bottom, add new page for signature
  let sigY = finalY + 15;
  if (sigY > pageHeight - 35) {
    doc.addPage();
    sigY = 30;
  }

  doc.setDrawColor(203, 213, 225);
  doc.setLineDashPattern([2, 2], 0);

  // Signature Coach Box
  doc.rect(120, sigY, 76, 24);
  doc.setLineDashPattern([], 0);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('Visa & Signature du Coach :', 123, sigY + 5);

  // Certification note
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text("Ce document certifie le relevé de présence officiel pour la séance mentionnée ci-dessus.", 14, sigY + 10);

  // Footer page numbers
  const totalPages = (doc.internal as any).getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Page ${i} sur ${totalPages} — Club Omnisports • Document confidentiel`,
      105,
      pageHeight - 8,
      { align: 'center' }
    );
  }

  const sanitizedTitle = session.title.replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`Rapport_Presence_${sanitizedTitle}_${new Date().toISOString().split('T')[0]}.pdf`);
};
