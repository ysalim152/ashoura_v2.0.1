import { useAuth } from '../../hooks/useAuth';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAppSettings } from './settingsApi';
import { getMyActivityRegistrations, getActivities, ActivityRegistration } from './activityApi';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { jsPDF } from 'jspdf';
import {
  Mail,
  FileText,
  CreditCard,
  UserCheck,
  AlertTriangle,
  Save,
  Check,
  Loader,
  User,
  Camera,
  Upload,
  Trash2,
  Sliders,
  Phone,
  HeartPulse,
  MapPin,
  Shirt,
  Download,
  PenTool,
  Receipt,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  Printer,
  ArrowRight,
  ShieldCheck,
  History,
  FileCheck,
  X
} from 'lucide-react';

export function Profile() {
  const { user, token, updateUser } = useAuth();
  const isAdmin = user?.role === 'admin';
  const isCoach = user?.role === 'coach';
  const isStaffOrAdmin = isAdmin || isCoach;
  const [activeTab, setActiveTab] = useState<'profile' | 'medical' | 'membership' | 'payments'>('profile');
  const [previewProofModalUrl, setPreviewProofModalUrl] = useState<string | null>(null);

  // Queries for member's payment history
  const { data: myRegistrations = [], isLoading: loadingRegistrations } = useQuery({
    queryKey: ['my-activity-registrations'],
    queryFn: () => getMyActivityRegistrations(token || ''),
    enabled: !!token,
  });

  const { data: activities = [] } = useQuery({
    queryKey: ['activities'],
    queryFn: () => getActivities(token || ''),
    enabled: !!token,
  });

  const getActivityName = (id: number) => activities.find(a => a.id === id)?.name || `Activité #${id}`;

  // User profile edit fields
  const [profileFirstName, setProfileFirstName] = useState(user?.first_name || '');
  const [profileLastName, setProfileLastName] = useState(user?.last_name || '');
  const [profileEmail, setProfileEmail] = useState(user?.email || '');
  const [profileBirthDate, setProfileBirthDate] = useState(user?.birth_date || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [profileGender, setProfileGender] = useState(user?.gender || '');
  const [profileTshirtSize, setProfileTshirtSize] = useState(user?.tshirt_size || '');
  const [profileAddress, setProfileAddress] = useState(user?.address || '');
  const [profilePostalCode, setProfilePostalCode] = useState(user?.postal_code || '');
  const [profileCity, setProfileCity] = useState(user?.city || '');
  const [profileEmergencyName, setProfileEmergencyName] = useState(user?.emergency_name || '');
  const [profileEmergencyPhone, setProfileEmergencyPhone] = useState(user?.emergency_phone || '');
  const [profileMedicalNotes, setProfileMedicalNotes] = useState(user?.medical_notes || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Profile Avatar uploading & camera states
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [videoStream, setVideoStream] = useState<MediaStream | null>(null);

  // Membership & Documents state
  const [medicalCertFile, setMedicalCertFile] = useState<string | null>(() => {
    return localStorage.getItem(`medical_certificate_${user?.id}`) || null;
  });
  const [medicalCertName, setMedicalCertName] = useState(() => {
    return localStorage.getItem(`medical_certificate_name_${user?.id}`) || '';
  });
  const [uploadingCert, setUploadingCert] = useState(false);

  // Additional documents states
  const [registrationFormFile, setRegistrationFormFile] = useState<string | null>(() => {
    return localStorage.getItem(`registration_form_${user?.id}`) || null;
  });
  const [registrationFormName, setRegistrationFormName] = useState(() => {
    return localStorage.getItem(`registration_form_name_${user?.id}`) || '';
  });
  const [uploadingRegForm, setUploadingRegForm] = useState(false);

  const [parentalAuthFile, setParentalAuthFile] = useState<string | null>(() => {
    return localStorage.getItem(`parental_auth_${user?.id}`) || null;
  });
  const [parentalAuthName, setParentalAuthName] = useState(() => {
    return localStorage.getItem(`parental_auth_name_${user?.id}`) || '';
  });
  const [uploadingParental, setUploadingParental] = useState(false);

  const [paymentReceiptFile, setPaymentReceiptFile] = useState<string | null>(() => {
    return localStorage.getItem(`payment_receipt_${user?.id}`) || null;
  });
  const [paymentReceiptName, setPaymentReceiptName] = useState(() => {
    return localStorage.getItem(`payment_receipt_name_${user?.id}`) || '';
  });
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  // Blood type card states
  const [bloodTypeCardFile, setBloodTypeCardFile] = useState<string | null>(() => {
    return localStorage.getItem(`blood_type_card_${user?.id}`) || null;
  });
  const [bloodTypeCardName, setBloodTypeCardName] = useState(() => {
    return localStorage.getItem(`blood_type_card_name_${user?.id}`) || '';
  });
  const [uploadingBloodType, setUploadingBloodType] = useState(false);

  // Coach diplomas & certifications states
  const [diplomaFile, setDiplomaFile] = useState<string | null>(() => {
    return localStorage.getItem(`diploma_${user?.id}`) || null;
  });
  const [diplomaName, setDiplomaName] = useState(() => {
    return localStorage.getItem(`diploma_name_${user?.id}`) || '';
  });
  const [uploadingDiploma, setUploadingDiploma] = useState(false);

  // Charter signature states
  const [charterSigned, setCharterSigned] = useState<boolean>(() => {
    return localStorage.getItem(`charter_signed_${user?.id}`) === 'true';
  });
  const [charterSignedDate, setCharterSignedDate] = useState<string>(() => {
    return localStorage.getItem(`charter_signed_date_${user?.id}`) || '';
  });
  const [charterSignatureImage, setCharterSignatureImage] = useState<string | null>(() => {
    return localStorage.getItem(`charter_signature_image_${user?.id}`) || null;
  });
  const [charterAccepted, setCharterAccepted] = useState(false);

  // Canvas drawing ref and state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileFirstName(user.first_name || '');
      setProfileLastName(user.last_name || '');
      setProfileEmail(user.email || '');
      setProfileBirthDate(user.birth_date || '');
      setProfilePhone(user.phone || '');
      setProfileGender(user.gender || '');
      setProfileTshirtSize(user.tshirt_size || '');
      setProfileAddress(user.address || '');
      setProfilePostalCode(user.postal_code || '');
      setProfileCity(user.city || '');
      setProfileEmergencyName(user.emergency_name || '');
      setProfileEmergencyPhone(user.emergency_phone || '');
      setProfileMedicalNotes(user.medical_notes || '');
    }
  }, [user]);

  useEffect(() => {
    return () => {
      if (videoStream) {
        videoStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [videoStream]);

  useEffect(() => {
    const video = document.getElementById('webcam-video') as HTMLVideoElement;
    if (video && videoStream) {
      video.srcObject = videoStream;
    }
  }, [videoStream, cameraActive]);

  const handleUpdateProfile = async () => {
    if (!profileFirstName.trim() || !profileLastName.trim() || !profileEmail.trim()) {
      toast.error("Veuillez remplir tous les champs obligatoires (Prénom, Nom, Email).");
      return;
    }

    setSavingProfile(true);
    try {
      const response = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': token || ''
        },
        body: JSON.stringify({
          first_name: profileFirstName,
          last_name: profileLastName,
          email: profileEmail,
          birth_date: profileBirthDate || null,
          phone: profilePhone || null,
          gender: profileGender || null,
          tshirt_size: profileTshirtSize || null,
          address: profileAddress || null,
          postal_code: profilePostalCode || null,
          city: profileCity || null,
          emergency_name: profileEmergencyName || null,
          emergency_phone: profileEmergencyPhone || null,
          medical_notes: profileMedicalNotes || null
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        updateUser(data.user);
        toast.success("Profil mis à jour avec succès !");
      } else {
        throw new Error(data.error || "Erreur lors de la mise à jour du profil.");
      }
    } catch (err: any) {
      toast.error(err.message || "Impossible de sauvegarder votre profil.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveAvatar = async (avatarUrl: string | null) => {
    setSavingAvatar(true);
    try {
      const response = await fetch('/api/users/profile/avatar', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': token || ''
        },
        body: JSON.stringify({ avatarUrl })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        updateUser(data.user);
        toast.success('Photo de profil mise à jour avec succès !');
      } else {
        throw new Error(data.error || 'Erreur lors de la mise à jour de l\'avatar');
      }
    } catch (err: any) {
      toast.error(err.message || 'Impossible d\'enregistrer la photo de profil.');
    } finally {
      setSavingAvatar(false);
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 400, height: 400 } });
      setVideoStream(stream);
      setCameraActive(true);
    } catch (err) {
      console.error("Camera access error:", err);
      toast.error("Impossible d'accéder à la caméra. Vérifiez les autorisations de votre navigateur.");
    }
  };

  const stopCamera = () => {
    if (videoStream) {
      videoStream.getTracks().forEach(track => track.stop());
      setVideoStream(null);
    }
    setCameraActive(false);
  };

  const capturePhoto = () => {
    const video = document.getElementById('webcam-video') as HTMLVideoElement;
    const canvas = document.createElement('canvas');
    if (video) {
      canvas.width = video.videoWidth || 400;
      canvas.height = video.videoHeight || 400;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        handleSaveAvatar(dataUrl);
      }
    }
    stopCamera();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error("L'image est trop volumineuse (maximum 2 Mo)");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          handleSaveAvatar(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCertUpload = (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Le fichier est trop volumineux (maximum 5 Mo)");
      return;
    }

    setUploadingCert(true);
    const reader = new FileReader();
    reader.onload = () => {
      setTimeout(() => {
        if (typeof reader.result === 'string') {
          setMedicalCertFile(reader.result);
          setMedicalCertName(file.name);
          localStorage.setItem(`medical_certificate_${user?.id}`, reader.result);
          localStorage.setItem(`medical_certificate_name_${user?.id}`, file.name);
          toast.success("Certificat médical téléversé avec succès !");
        }
        setUploadingCert(false);
      }, 1200);
    };
    reader.readAsDataURL(file);
  };

  const handleRegFormUpload = (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Le fichier est trop volumineux (maximum 5 Mo)");
      return;
    }
    setUploadingRegForm(true);
    const reader = new FileReader();
    reader.onload = () => {
      setTimeout(() => {
        if (typeof reader.result === 'string') {
          setRegistrationFormFile(reader.result);
          setRegistrationFormName(file.name);
          localStorage.setItem(`registration_form_${user?.id}`, reader.result);
          localStorage.setItem(`registration_form_name_${user?.id}`, file.name);
          toast.success("Formulaire d'inscription téléversé avec succès !");
        }
        setUploadingRegForm(false);
      }, 1200);
    };
    reader.readAsDataURL(file);
  };

  const handleParentalUpload = (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Le fichier est trop volumineux (maximum 5 Mo)");
      return;
    }
    setUploadingParental(true);
    const reader = new FileReader();
    reader.onload = () => {
      setTimeout(() => {
        if (typeof reader.result === 'string') {
          setParentalAuthFile(reader.result);
          setParentalAuthName(file.name);
          localStorage.setItem(`parental_auth_${user?.id}`, reader.result);
          localStorage.setItem(`parental_auth_name_${user?.id}`, file.name);
          toast.success("Autorisation parentale téléversée avec succès !");
        }
        setUploadingParental(false);
      }, 1200);
    };
    reader.readAsDataURL(file);
  };

  const handleReceiptUpload = (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Le fichier est trop volumineux (maximum 5 Mo)");
      return;
    }
    setUploadingReceipt(true);
    const reader = new FileReader();
    reader.onload = () => {
      setTimeout(() => {
        if (typeof reader.result === 'string') {
          setPaymentReceiptFile(reader.result);
          setPaymentReceiptName(file.name);
          localStorage.setItem(`payment_receipt_${user?.id}`, reader.result);
          localStorage.setItem(`payment_receipt_name_${user?.id}`, file.name);
          toast.success("Reçu de paiement téléversé avec succès !");
        }
        setUploadingReceipt(false);
      }, 1200);
    };
    reader.readAsDataURL(file);
  };

  const handleBloodTypeCardUpload = (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Le fichier est trop volumineux (maximum 5 Mo)");
      return;
    }
    setUploadingBloodType(true);
    const reader = new FileReader();
    reader.onload = () => {
      setTimeout(() => {
        if (typeof reader.result === 'string') {
          setBloodTypeCardFile(reader.result);
          setBloodTypeCardName(file.name);
          localStorage.setItem(`blood_type_card_${user?.id}`, reader.result);
          localStorage.setItem(`blood_type_card_name_${user?.id}`, file.name);
          toast.success("Carte de groupe sanguin téléversée avec succès !");
        }
        setUploadingBloodType(false);
      }, 1200);
    };
    reader.readAsDataURL(file);
  };

  const handleDiplomaUpload = (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Le fichier est trop volumineux (maximum 5 Mo)");
      return;
    }
    setUploadingDiploma(true);
    const reader = new FileReader();
    reader.onload = () => {
      setTimeout(() => {
        if (typeof reader.result === 'string') {
          setDiplomaFile(reader.result);
          setDiplomaName(file.name);
          localStorage.setItem(`diploma_${user?.id}`, reader.result);
          localStorage.setItem(`diploma_name_${user?.id}`, file.name);
          toast.success("Diplômes & Attestations téléversés avec succès !");
        }
        setUploadingDiploma(false);
      }, 1200);
    };
    reader.readAsDataURL(file);
  };

  // Canvas Drawing Pad functions
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    ctx.strokeStyle = '#1d4ed8'; // blue-700
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    const rect = canvas.getBoundingClientRect();
    let x = 0;
    let y = 0;
    
    if ('touches' in e) {
      if (e.touches.length === 0) return;
      x = e.touches[0].clientX - rect.left;
      y = e.touches[0].clientY - rect.top;
    } else {
      x = e.clientX - rect.left;
      y = e.clientY - rect.top;
    }
    
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const rect = canvas.getBoundingClientRect();
    let x = 0;
    let y = 0;
    
    if ('touches' in e) {
      if (e.touches.length === 0) return;
      x = e.touches[0].clientX - rect.left;
      y = e.touches[0].clientY - rect.top;
    } else {
      x = e.clientX - rect.left;
      y = e.clientY - rect.top;
    }
    
    ctx.lineTo(x, y);
    ctx.stroke();
    e.preventDefault();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const saveSignature = () => {
    if (!charterAccepted) {
      toast.error("Veuillez d'abord accepter les termes de la charte en cochant la case d'engagement.");
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const dataUrl = canvas.toDataURL('image/png');
    const now = new Date().toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    
    setCharterSignatureImage(dataUrl);
    setCharterSigned(true);
    setCharterSignedDate(now);
    
    localStorage.setItem(`charter_signed_${user?.id}`, 'true');
    localStorage.setItem(`charter_signed_date_${user?.id}`, now);
    localStorage.setItem(`charter_signature_image_${user?.id}`, dataUrl);
    
    toast.success("Votre charte d'adhésion a été signée et validée avec succès !");
  };

  const handleDownloadPDF = (type: 'medical' | 'registration' | 'parental' | 'receipt') => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const today = new Date().toLocaleDateString('fr-FR');
      const userName = `${profileFirstName} ${profileLastName}` || "Adhérent non configuré";
      const userBirthStr = profileBirthDate ? new Date(profileBirthDate).toLocaleDateString('fr-FR') : "Non renseignée";
      const userEmailStr = profileEmail || "Non renseignée";
      const userPhoneStr = profilePhone || "Non renseigné";
      const userAddressStr = profileAddress || "Non renseignée";
      const userCityStr = `${profilePostalCode || ''} ${profileCity || ''}`.trim() || "Non renseignée";
      const userTshirtStr = profileTshirtSize || "Non spécifiée";
      const userGenderStr = profileGender || "Non spécifié";
      const userRoleStr = user?.role === 'admin' ? 'Administrateur' : user?.role === 'coach' ? 'Coach / Encadrant' : 'Adhérent';
      const userEmergencyNameStr = profileEmergencyName || "Non renseigné";
      const userEmergencyPhoneStr = profileEmergencyPhone || "Non renseigné";
      const userMedicalNotesStr = profileMedicalNotes || "Aucune observation particulière";

      // Design styling helpers
      const addHeader = (title: string) => {
        // Draw elegant blue bar at top
        doc.setFillColor(37, 99, 235); // bg-blue-600
        doc.rect(0, 0, 210, 15, 'F');
        
        // Add association name in header
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.text("ASSOCIATION SPORTIVE MULTISPORTS", 15, 10);
        
        // Title
        doc.setTextColor(31, 41, 55); // Gray-800
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(15);
        doc.text(title, 15, 28);
        
        // Subtle divider
        doc.setDrawColor(229, 231, 235); // Gray-200
        doc.setLineWidth(0.5);
        doc.line(15, 32, 195, 32);
      };

      const addFooter = () => {
        doc.setDrawColor(229, 231, 235); // Gray-200
        doc.setLineWidth(0.5);
        doc.line(15, 280, 195, 280);
        
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8);
        doc.setTextColor(156, 163, 175); // Gray-400
        doc.text(`Document généré automatiquement le ${today} par l'Espace Adhérent de l'Association.`, 15, 285);
        doc.text("Page 1 sur 1", 185, 285);
      };

      if (type === 'medical') {
        addHeader("MODELE : CERTIFICAT MEDICAL DE PRATIQUE SPORTIVE");
        
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(75, 85, 99); // Gray-600
        
        doc.text("Ce modèle de certificat médical pré-rempli est fourni à titre indicatif pour votre médecin traitant.", 15, 40);
        doc.text("Il certifie la non-contre-indication à la pratique des activités physiques et sportives au sein du club.", 15, 45);
        
        // Doctor section
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(31, 41, 55);
        doc.text("Déclaration du Médecin Praticien :", 15, 58);
        
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(55, 65, 81);
        
        let y = 68;
        doc.text("Je soussigné, Dr. ............................................................................................", 15, y); y += 8;
        doc.text("docteur en médecine, certifie avoir examiné ce jour le membre désigné ci-dessous :", 15, y); y += 12;
        
        // User Info Box
        doc.setFillColor(249, 250, 251); // Gray-50
        doc.rect(15, y, 180, 50, 'F');
        doc.setDrawColor(229, 231, 235);
        doc.rect(15, y, 180, 50, 'S');
        
        doc.setFont('helvetica', 'bold');
        doc.text("Nom & Prénom de l'Adhérent :", 20, y + 8);
        doc.setFont('helvetica', 'normal');
        doc.text(userName, 80, y + 8);
        
        doc.setFont('helvetica', 'bold');
        doc.text("Date de Naissance :", 20, y + 16);
        doc.setFont('helvetica', 'normal');
        doc.text(userBirthStr, 80, y + 16);
        
        doc.setFont('helvetica', 'bold');
        doc.text("Adresse de Domicile :", 20, y + 24);
        doc.setFont('helvetica', 'normal');
        doc.text(`${userAddressStr}, ${userCityStr}`, 80, y + 24);
        
        doc.setFont('helvetica', 'bold');
        doc.text("Adresse Email :", 20, y + 32);
        doc.setFont('helvetica', 'normal');
        doc.text(userEmailStr, 80, y + 32);

        doc.setFont('helvetica', 'bold');
        doc.text("Téléphone :", 20, y + 40);
        doc.setFont('helvetica', 'normal');
        doc.text(userPhoneStr, 80, y + 40);
        
        y += 62;
        doc.setFont('helvetica', 'normal');
        doc.text("Et n'avoir constaté à ce jour aucune contre-indication clinique à la pratique du sport en loisir", 15, y); y += 8;
        doc.text("et de l'entraînement physique général au sein de l'Association Multisports.", 15, y); y += 16;
        
        doc.text("Fait à : ..........................................................., le : ..../..../2026", 15, y); y += 15;
        
        doc.setFont('helvetica', 'bold');
        doc.text("Signature et Cachet Professionnel du Médecin :", 15, y);
        
        // Draw doctor signature box placeholder
        doc.setDrawColor(209, 213, 219);
        doc.rect(15, y + 5, 80, 30, 'S');
        
        addFooter();
        doc.save(`Modele_Certificat_Medical_${profileLastName}.pdf`);
      } 
      else if (type === 'registration') {
        addHeader("FICHE D'INSCRIPTION PRE-REMPLIE - SAISON 2026/2027");
        
        let y = 40;
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(9);
        doc.setTextColor(107, 114, 128);
        doc.text("Veuillez vérifier et signer cette fiche d'inscription générée d'après vos saisies de profil.", 15, y); y += 10;
        
        // SECTION 1 : Identité
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(37, 99, 235);
        doc.text("1. État Civil & Identité de l'Adhérent", 15, y); y += 3;
        doc.setDrawColor(37, 99, 235);
        doc.line(15, y, 195, y); y += 6;
        
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(55, 65, 81);
        
        doc.text(`Nom de l'adhérent : ${profileLastName.toUpperCase()}`, 15, y);
        doc.text(`Prénom de l'adhérent : ${profileFirstName}`, 110, y); y += 8;
        
        doc.text(`Date de naissance : ${userBirthStr}`, 15, y);
        doc.text(`Genre / Civilité : ${userGenderStr}`, 110, y); y += 8;
        
        doc.text(`Adresse Email : ${userEmailStr}`, 15, y);
        doc.text(`Téléphone : ${userPhoneStr}`, 110, y); y += 8;
        
        doc.text(`Taille de T-shirt (Club) : ${userTshirtStr}`, 15, y);
        doc.text(`Rôle demandé : ${userRoleStr}`, 110, y); y += 10;
        
        // SECTION 2 : Adresse
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(37, 99, 235);
        doc.text("2. Adresse Postale & Facturation", 15, y); y += 3;
        doc.line(15, y, 195, y); y += 6;
        
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(55, 65, 81);
        doc.text(`Adresse : ${userAddressStr}`, 15, y); y += 8;
        doc.text(`Ville & Code Postal : ${userCityStr}`, 15, y); y += 10;
        
        // SECTION 3 : Urgences & Santé
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(37, 99, 235);
        doc.text("3. Contacts d'Urgence & Sécurité Médicale", 15, y); y += 3;
        doc.line(15, y, 195, y); y += 6;
        
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(55, 65, 81);
        doc.text(`Contact d'Urgence : ${userEmergencyNameStr}`, 15, y);
        doc.text(`Téléphone Contact d'Urgence : ${userEmergencyPhoneStr}`, 110, y); y += 8;
        
        doc.text(`Observations ou allergies signalées :`, 15, y); y += 5;
        doc.setFont('helvetica', 'italic');
        doc.text(userMedicalNotesStr, 15, y); y += 10;
        
        // SECTION 4 : Engagement
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(37, 99, 235);
        doc.text("4. Déclaration sur l'honneur", 15, y); y += 3;
        doc.line(15, y, 195, y); y += 6;
        
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(75, 85, 99);
        doc.text("Je certifie sur l'honneur l'exactitude des informations ci-dessus et demande mon adhésion.", 15, y + 4);
        doc.text("Je m'engage à respecter les statuts et règlements intérieurs de l'association sportive.", 15, y + 8);
        
        y += 15;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(31, 41, 55);
        doc.text(`Fait à ${profileCity || '........................'}, le ${today}`, 15, y);
        
        y += 8;
        doc.setFont('helvetica', 'bold');
        doc.text("Signature de l'Adhérent (ou représentant légal) :", 15, y);
        
        // Add nice signature box
        doc.setDrawColor(209, 213, 219);
        doc.rect(15, y + 3, 70, 22, 'S');

        // Draw charter signature image inside if signed
        if (charterSignatureImage) {
          try {
            doc.addImage(charterSignatureImage, 'PNG', 18, y + 4, 60, 20);
          } catch(e) {}
        }
        
        addFooter();
        doc.save(`Formulaire_Inscription_${profileLastName}.pdf`);
      } 
      else if (type === 'parental') {
        addHeader("AUTORISATION PARENTALE DE PRATIQUE SPORTIVE");
        
        let y = 40;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(107, 114, 128);
        doc.text("Obligatoire pour l'inscription de tous les adhérents mineurs de moins de 18 ans.", 15, y); y += 12;
        
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(31, 41, 55);
        doc.text("Déclaration du Représentant Légal (Père, Mère, Tuteur) :", 15, y); y += 8;
        
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(55, 65, 81);
        
        doc.text("Je soussigné(e) M. / Mme : ..................................................................................................", 15, y); y += 8;
        doc.text("agissant en qualité de représentant légal de l'adhérent(e) désigné(e) ci-après :", 15, y); y += 12;
        
        // Minor Info Box
        doc.setFillColor(249, 250, 251);
        doc.rect(15, y, 180, 42, 'F');
        doc.setDrawColor(229, 231, 235);
        doc.rect(15, y, 180, 42, 'S');
        
        doc.setFont('helvetica', 'bold');
        doc.text("Nom & Prénom de l'Adhérent :", 20, y + 8);
        doc.setFont('helvetica', 'normal');
        doc.text(userName, 85, y + 8);
        
        doc.setFont('helvetica', 'bold');
        doc.text("Date de Naissance :", 20, y + 16);
        doc.setFont('helvetica', 'normal');
        doc.text(userBirthStr, 85, y + 16);
        
        doc.setFont('helvetica', 'bold');
        doc.text("Adresse complète :", 20, y + 24);
        doc.setFont('helvetica', 'normal');
        doc.text(`${userAddressStr}, ${userCityStr}`, 85, y + 24);

        doc.setFont('helvetica', 'bold');
        doc.text("Téléphone de Contact :", 20, y + 32);
        doc.setFont('helvetica', 'normal');
        doc.text(userPhoneStr, 85, y + 32);
        
        y += 54;
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(31, 41, 55);
        doc.text("Déclarations & Autorisations :", 15, y); y += 8;
        
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(75, 85, 99);
        
        doc.text("- AUTORISE mon enfant à participer à l'ensemble des activités, entraînements et rencontres", 15, y); y += 6;
        doc.text("  sportives officiellement encadrés par l'Association au titre de la saison 2026/2027.", 15, y); y += 8;
        
        doc.text("- AUTORISE l'équipe d'encadrement sportive à prendre toute mesure d'urgence requise,", 15, y); y += 6;
        doc.text("  y compris l'hospitalisation ou les soins chirurgicaux en cas de blessure ou accident.", 15, y); y += 8;
        
        doc.text("- CERTIFIE que l'enfant est couvert par une assurance responsabilité civile et sportive.", 15, y); y += 16;
        
        doc.setTextColor(31, 41, 55);
        doc.text("Fait à : ..........................................................., le : ..../..../2026", 15, y); y += 14;
        
        doc.setFont('helvetica', 'bold');
        doc.text("Signature du Représentant Légal :", 15, y);
        
        // Draw signature frame
        doc.setDrawColor(209, 213, 219);
        doc.rect(15, y + 4, 80, 26, 'S');
        
        addFooter();
        doc.save(`Autorisation_Parentale_${profileLastName}.pdf`);
      } 
      else if (type === 'receipt') {
        addHeader("REÇU DE REGLEMENT DE COTISATION ANNUELLE");
        
        let y = 40;
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(9.5);
        doc.setTextColor(107, 114, 128);
        doc.text("Ce reçu de paiement fait office de facture acquittée pour votre comité d'entreprise (CE) ou mutuelle.", 15, y); y += 12;
        
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10.5);
        doc.setTextColor(55, 65, 81);
        
        doc.text("Le Bureau Exécutif et le Trésorier Général de l'Association certifient avoir reçu le paiement", 15, y); y += 6;
        doc.text(`du montant de la cotisation de saison correspondant aux détails ci-dessous :`, 15, y); y += 12;
        
        // Details Grid Box
        doc.setFillColor(249, 250, 251);
        doc.rect(15, y, 180, 72, 'F');
        doc.setDrawColor(229, 231, 235);
        doc.rect(15, y, 180, 72, 'S');
        
        doc.setFont('helvetica', 'bold');
        doc.text("Numéro de transaction / reçu :", 20, y + 10);
        doc.setFont('helvetica', 'normal');
        doc.text(`RC-2026-${1234 + (user?.id || 0)}-01`, 85, y + 10);
        
        doc.setFont('helvetica', 'bold');
        doc.text("Titulaire du Compte / Adhérent :", 20, y + 20);
        doc.setFont('helvetica', 'normal');
        doc.text(userName, 85, y + 20);
        
        doc.setFont('helvetica', 'bold');
        doc.text("Objet de la Facturation :", 20, y + 30);
        doc.setFont('helvetica', 'normal');
        doc.text("Adhésion annuelle club & Licence Fédérale 2026/2027", 85, y + 30);
        
        doc.setFont('helvetica', 'bold');
        doc.text("Date de réception du paiement :", 20, y + 40);
        doc.setFont('helvetica', 'normal');
        doc.text("12 Septembre 2025", 85, y + 40);

        doc.setFont('helvetica', 'bold');
        doc.text("Mode de paiement utilisé :", 20, y + 50);
        doc.setFont('helvetica', 'normal');
        doc.text("Carte Bancaire (Passerelle Stripe sécurisée)", 85, y + 50);

        doc.setFont('helvetica', 'bold');
        doc.text("Montant total acquitté :", 20, y + 60);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(22, 101, 52); // Green-800
        doc.text(`${annualFee} EUR (SOLDE)`, 85, y + 60);
        
        y += 86;
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(75, 85, 99);
        doc.text("Ce règlement couvre l'intégralité des frais de fonctionnement, l'accès illimité aux installations", 15, y); y += 6;
        doc.text("selon le planning de votre groupe, et l'assurance obligatoire liée à la licence sportive.", 15, y); y += 14;
        
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(31, 41, 55);
        doc.text(`Fait le ${today}, pour faire valoir ce que de droit.`, 15, y); y += 12;
        
        doc.text("Le Bureau Administratif de l'Association :", 15, y);
        
        // Draw Stamp Circle
        doc.setDrawColor(37, 99, 235);
        doc.setLineWidth(1);
        doc.circle(150, y + 10, 15, 'S');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(37, 99, 235);
        doc.text("ASSOCIATION", 140, y + 7);
        doc.text("SPORTIVE", 141, y + 11);
        doc.text("TRESORERIE", 140, y + 15);
        
        addFooter();
        doc.save(`Recu_Paiement_Cotisation_${profileLastName}.pdf`);
      }
    } catch(err) {
      console.error(err);
      toast.error("Erreur lors de la génération du PDF.");
    }
  };

  const handleDownloadPaymentReceipt = (reg: ActivityRegistration, actName: string) => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const today = new Date().toLocaleDateString('fr-FR');
      const paymentDateStr = reg.payment_date 
        ? new Date(reg.payment_date).toLocaleDateString('fr-FR')
        : (reg.registered_at ? new Date(reg.registered_at).toLocaleDateString('fr-FR') : today);
        
      const userName = `${profileFirstName || user?.first_name || ''} ${profileLastName || user?.last_name || ''}`.trim() || "Adhérent";
      const userEmailStr = profileEmail || user?.email || "Non renseignée";
      const userPhoneStr = profilePhone || user?.phone || "Non renseigné";
      const amountStr = reg.payment_amount ? `${reg.payment_amount.toLocaleString('fr-FR')} DZD` : "5 000 DZD";

      const isApproved = reg.status === 'approved' || reg.payment_status === 'validated';
      const isRejected = reg.status === 'rejected' || reg.payment_status === 'rejected';
      const statusLabel = isApproved ? 'VALIDÉ & APPROUVÉ' : isRejected ? 'REJETÉ / À CORRIGER' : 'EN ATTENTE DE VALIDATION';

      // Top Brand Bar
      doc.setFillColor(6, 78, 59); // Emerald-900
      doc.rect(0, 0, 210, 22, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text("APPASS SPORT CLUB - DIRECTION DES FINANCES & COMPTABILITÉ", 15, 14);

      // Title & Reference
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(15);
      doc.text("REÇU OFFICIEL DE RÈGLEMENT DE COTISATION", 15, 35);
      
      doc.setFillColor(241, 245, 249);
      doc.rect(138, 28, 57, 10, 'F');
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(51, 65, 85);
      doc.text(`Réf: REC-REG-${reg.id}`, 143, 34.5);

      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.5);
      doc.line(15, 40, 195, 40);

      let y = 50;

      // Status Banner Box
      if (isApproved) {
        doc.setFillColor(236, 253, 245);
        doc.setDrawColor(16, 185, 129);
        doc.setTextColor(6, 95, 70);
      } else if (isRejected) {
        doc.setFillColor(255, 241, 242);
        doc.setDrawColor(244, 63, 94);
        doc.setTextColor(159, 18, 57);
      } else {
        doc.setFillColor(254, 243, 199);
        doc.setDrawColor(245, 158, 11);
        doc.setTextColor(146, 64, 14);
      }
      doc.rect(15, y, 180, 16, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(`STATUT DU RÈGLEMENT : ${statusLabel}`, 20, y + 10.5);

      y += 26;

      // Section 1: Member Info
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text("1. Identité de l'Adhérent", 15, y); y += 4;
      doc.setDrawColor(203, 213, 225);
      doc.line(15, y, 195, y); y += 8;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(51, 65, 85);

      doc.text(`Nom & Prénom : ${userName}`, 15, y);
      doc.text(`Téléphone : ${userPhoneStr}`, 115, y); y += 7;

      doc.text(`Adresse Email : ${userEmailStr}`, 15, y);
      doc.text(`Matricule Membre : MEM-#${user?.id || reg.user_id}`, 115, y); y += 12;

      // Section 2: Payment Details Box
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text("2. Détails de l'Activité & Cotisation", 15, y); y += 4;
      doc.line(15, y, 195, y); y += 8;

      doc.setFillColor(248, 250, 252);
      doc.rect(15, y, 180, 52, 'F');
      doc.rect(15, y, 180, 52, 'S');

      let boxY = y + 8;
      doc.setFont('helvetica', 'bold');
      doc.text("Activité Sportive :", 20, boxY);
      doc.setFont('helvetica', 'normal');
      doc.text(actName, 75, boxY); boxY += 8;

      doc.setFont('helvetica', 'bold');
      doc.text("Niveau d'Inscription :", 20, boxY);
      doc.setFont('helvetica', 'normal');
      doc.text(reg.level || "Pratique libre / Tous niveaux", 75, boxY); boxY += 8;

      doc.setFont('helvetica', 'bold');
      doc.text("Mode de Paiement :", 20, boxY);
      doc.setFont('helvetica', 'normal');
      const methodFormatted = reg.payment_method === 'baridimob' ? 'CCP / BaridiMob' : (reg.payment_method === 'card' ? 'Carte bancaire (CIB/Edahabia)' : 'Espèces au guichet');
      doc.text(methodFormatted, 75, boxY); boxY += 8;

      doc.setFont('helvetica', 'bold');
      doc.text("Date de Soumission :", 20, boxY);
      doc.setFont('helvetica', 'normal');
      doc.text(paymentDateStr, 75, boxY); boxY += 8;

      doc.setFont('helvetica', 'bold');
      doc.text("Montant Cotisation :", 20, boxY);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(5, 150, 105);
      doc.text(amountStr, 75, boxY);

      y += 62;

      // Section 3: Admin Notes if available
      if (reg.admin_notes) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(180, 83, 9);
        doc.text("Note de l'Administration du Club :", 15, y); y += 6;

        doc.setFillColor(254, 243, 199);
        doc.rect(15, y, 180, 18, 'F');
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(9);
        doc.setTextColor(120, 53, 15);
        doc.text(reg.admin_notes, 20, y + 10);
        y += 24;
      }

      // Official Stamp Box
      y = Math.max(y + 10, 220);
      doc.setDrawColor(226, 232, 240);
      doc.line(15, y, 195, y); y += 8;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text("AppAss Sport Club - Cachet Officiel du Secrétariat", 115, y); y += 5;

      doc.setDrawColor(5, 150, 105);
      doc.rect(115, y, 75, 25, 'S');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(5, 150, 105);
      doc.text("CONFORME & VALIDE", 120, y + 10);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.text(`Bouzeguene, le ${today}`, 120, y + 17);

      // Footer
      doc.setDrawColor(226, 232, 240);
      doc.line(15, 280, 195, 280);
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(`Document officiel généré numériquement le ${today}. Fait foi d'attestation de cotisation.`, 15, 285);

      doc.save(`Recu_Paiement_AppAss_REG_${reg.id}.pdf`);
      toast.success("Reçu de paiement téléchargé au format PDF !");
    } catch (err: any) {
      console.error("PDF generation error:", err);
      toast.error("Erreur lors de la génération du reçu PDF.");
    }
  };

  // Load settings via React Query to get the active Annual Fee
  const { data: dbSettings } = useQuery({
    queryKey: ['app-settings'],
    queryFn: () => {
      if (!token) throw new Error("Authentification requise");
      return getAppSettings(token);
    },
    enabled: !!token
  });

  const annualFee = dbSettings?.annualFee ?? 150;

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-gray-950 tracking-tight">
              Mon Profil
            </h1>
            <p className="text-xs text-gray-500 font-semibold mt-0.5">
              Gérez vos informations personnelles, votre photo de profil et votre dossier d'adhésion.
            </p>
          </div>
        </div>
        <div className="p-2.5 bg-blue-50 text-blue-700 rounded-xl text-xs font-semibold border border-blue-100 flex items-center gap-1.5">
          <UserCheck size={14} /> Espace Profil Personnel
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Navigation panel */}
        <div className="w-full lg:w-64 shrink-0 space-y-2">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`w-full text-left p-3.5 rounded-xl border font-bold text-sm flex items-center gap-3 transition-all ${
              activeTab === 'profile'
                ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
            }`}
          >
            <User size={16} />
            Profil & Coordonnées
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('medical')}
            className={`w-full text-left p-3.5 rounded-xl border font-bold text-sm flex items-center gap-3 transition-all ${
              activeTab === 'medical'
                ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
            }`}
          >
            <HeartPulse size={16} />
            Santé & Contacts d'Urgence
          </button>

          {!isAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab('membership')}
              className={`w-full text-left p-3.5 rounded-xl border font-bold text-sm flex items-center gap-3 transition-all ${
                activeTab === 'membership'
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                  : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
              }`}
            >
              <CreditCard size={16} />
              Mon Adhésion & Dossier
            </button>
          )}

          {!isStaffOrAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab('payments')}
              className={`w-full text-left p-3.5 rounded-xl border font-bold text-sm flex items-center gap-3 transition-all ${
                activeTab === 'payments'
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                  : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
              }`}
            >
              <Receipt size={16} />
              Historique des Paiements
            </button>
          )}
        </div>

        {/* Dynamic tabs */}
        <div className="flex-1 space-y-6">
          {activeTab === 'profile' && (
            <Card className="rounded-2xl border border-gray-150 shadow-xs overflow-hidden bg-white">
              <div className="p-6 border-b border-gray-100 bg-gray-50/50">
                <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <User className="text-blue-600" size={18} />
                  Mon Profil & Photo d'Avatar
                </h2>
                <p className="text-xs text-gray-400 font-semibold mt-1">
                  Gérez votre photo d'avatar (via webcam ou fichier) et visualisez vos informations personnelles enregistrées.
                </p>
              </div>
              <CardContent className="p-6 space-y-6">
                <div className="flex flex-col md:flex-row items-center gap-6">
                  {/* Avatar Display Section */}
                  <div className="relative">
                    {user?.avatar_url ? (
                      <img
                        src={user.avatar_url}
                        alt="Profile"
                        referrerPolicy="no-referrer"
                        className="w-32 h-32 rounded-full object-cover border-4 border-blue-50 shadow-md"
                      />
                    ) : (
                      <div className="w-32 h-32 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center font-extrabold text-3xl uppercase border-4 border-blue-50 shadow-md">
                        {user?.first_name?.[0]}{user?.last_name?.[0] || ''}
                      </div>
                    )}
                    {savingAvatar && (
                      <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center">
                        <Loader className="animate-spin text-white" size={24} />
                      </div>
                    )}
                  </div>

                  {/* Actions Area */}
                  <div className="flex-1 space-y-3 text-center md:text-left">
                    <h3 className="text-base font-bold text-gray-900">Photo d'avatar</h3>
                    <p className="text-xs text-gray-500 max-w-md">
                      Ajoutez une photo pour être identifié plus facilement par vos coachs et camarades de l'association. 
                      Format JPG/PNG, max 2Mo.
                    </p>
                    <div className="flex flex-wrap justify-center md:justify-start gap-2.5 pt-1">
                      {/* Upload button */}
                      <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors h-9.5">
                        <Upload size={14} />
                        Importer une photo
                        <input
                           type="file"
                           accept="image/*"
                           className="hidden"
                           onChange={handleFileUpload}
                           disabled={savingAvatar || cameraActive}
                        />
                      </label>

                      {/* Camera capture trigger */}
                      {!cameraActive ? (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={startCamera}
                          disabled={savingAvatar}
                          className="border-gray-200 hover:bg-gray-50 hover:border-gray-300 font-bold text-xs h-9.5 px-3.5 rounded-xl flex items-center gap-1.5"
                        >
                          <Camera size={14} />
                          Prendre une photo
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="destructive"
                          onClick={stopCamera}
                          disabled={savingAvatar}
                          className="font-bold text-xs h-9.5 px-3.5 rounded-xl flex items-center gap-1.5"
                        >
                          Annuler la caméra
                        </Button>
                      )}

                      {/* Delete button if avatar exists */}
                      {user?.avatar_url && (
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => {
                            if (window.confirm("Êtes-vous sûr de vouloir supprimer votre photo de profil ?")) {
                              handleSaveAvatar(null);
                            }
                          }}
                          disabled={savingAvatar}
                          className="text-red-500 hover:text-red-600 hover:bg-red-50 font-bold text-xs h-9.5 px-3.5 rounded-xl flex items-center gap-1.5"
                        >
                          <Trash2 size={14} />
                          Supprimer
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Webcam Live Capture Area */}
                {cameraActive && (
                  <div className="border border-blue-100 bg-blue-50/10 p-5 rounded-2xl flex flex-col items-center gap-4 animate-fadeIn">
                    <div className="relative w-64 h-64 rounded-full overflow-hidden border-4 border-blue-500 bg-black shadow-inner">
                      <video
                        id="webcam-video"
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover transform -scale-x-100"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        onClick={capturePhoto}
                        className="bg-green-600 hover:bg-green-700 text-white font-bold text-xs h-9.5 px-4 rounded-xl flex items-center gap-1.5 shadow-xs"
                      >
                        <Camera size={14} />
                        Capturer & Enregistrer
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={stopCamera}
                        className="border-gray-200 hover:bg-gray-50 font-bold text-xs h-9.5 px-4 rounded-xl"
                      >
                        Annuler
                      </Button>
                    </div>
                  </div>
                )}

                {/* General Info Display Area */}
                <div className="border-t border-gray-100 pt-6 space-y-6">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                      <User size={16} className="text-blue-500" />
                      Informations Personnelles
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">Vos coordonnées d'identité de base.</p>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="profileFirstName" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                        Prénom
                      </Label>
                      <Input
                        id="profileFirstName"
                        value={profileFirstName}
                        onChange={(e) => setProfileFirstName(e.target.value)}
                        className="rounded-xl border-gray-200"
                        required
                      />
                    </div>
                    
                    <div className="space-y-1.5">
                      <Label htmlFor="profileLastName" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                        Nom
                      </Label>
                      <Input
                        id="profileLastName"
                        value={profileLastName}
                        onChange={(e) => setProfileLastName(e.target.value)}
                        className="rounded-xl border-gray-200"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="profileEmail" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                        Adresse Email
                      </Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                        <Input
                          id="profileEmail"
                          type="email"
                          value={profileEmail}
                          onChange={(e) => setProfileEmail(e.target.value)}
                          className="pl-9 rounded-xl border-gray-200"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="profilePhone" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                        Numéro de téléphone
                      </Label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                        <Input
                          id="profilePhone"
                          type="tel"
                          placeholder="06 12 34 56 78"
                          value={profilePhone}
                          onChange={(e) => setProfilePhone(e.target.value)}
                          className="pl-9 rounded-xl border-gray-200"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="profileBirthDate" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                        Date de Naissance
                      </Label>
                      <Input
                        id="profileBirthDate"
                        type="date"
                        value={profileBirthDate ? profileBirthDate.substring(0, 10) : ''}
                        onChange={(e) => setProfileBirthDate(e.target.value)}
                        className="rounded-xl border-gray-200"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="profileGender" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                        Civilité / Genre
                      </Label>
                      <select
                        id="profileGender"
                        value={profileGender}
                        onChange={(e) => setProfileGender(e.target.value)}
                        className="flex h-10 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      >
                        <option value="">Non précisé</option>
                        <option value="Homme">Homme</option>
                        <option value="Femme">Femme</option>
                        <option value="Autre">Autre</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="profileTshirtSize" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                        Taille de T-shirt (Uniforme d'association)
                      </Label>
                      <div className="relative flex items-center">
                        <Shirt className="absolute left-3 text-gray-400" size={16} />
                        <select
                          id="profileTshirtSize"
                          value={profileTshirtSize}
                          onChange={(e) => setProfileTshirtSize(e.target.value)}
                          className="flex h-10 w-full pl-9 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        >
                          <option value="">Non précisé</option>
                          <option value="XS">XS</option>
                          <option value="S">S</option>
                          <option value="M">M</option>
                          <option value="L">L</option>
                          <option value="XL">XL</option>
                          <option value="XXL">XXL</option>
                          <option value="XXXL">XXXL</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                        Rôle sur la plateforme
                      </Label>
                      <p className="text-sm font-bold text-blue-800 bg-blue-50/50 p-2.5 rounded-xl border border-blue-100/50 flex items-center gap-2 capitalize">
                        <UserCheck size={14} className="text-blue-500" />
                        {user?.role === 'admin' ? 'Administrateur' : user?.role === 'coach' ? 'Coach / Encadrant' : 'Adhérent'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Coordonnées / Adresse */}
                <div className="border-t border-gray-100 pt-6 space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                      <MapPin size={16} className="text-blue-500" />
                      Adresse & Localisation
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">Votre adresse postale pour la facturation et les licences.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1.5 md:col-span-3">
                      <Label htmlFor="profileAddress" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                        Adresse de domicile
                      </Label>
                      <Input
                        id="profileAddress"
                        placeholder="12 rue de la Paix"
                        value={profileAddress}
                        onChange={(e) => setProfileAddress(e.target.value)}
                        className="rounded-xl border-gray-200"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="profilePostalCode" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                        Code Postal
                      </Label>
                      <Input
                        id="profilePostalCode"
                        placeholder="75000"
                        value={profilePostalCode}
                        onChange={(e) => setProfilePostalCode(e.target.value)}
                        className="rounded-xl border-gray-200"
                      />
                    </div>

                    <div className="space-y-1.5 md:col-span-2">
                      <Label htmlFor="profileCity" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                        Ville
                      </Label>
                      <Input
                        id="profileCity"
                        placeholder="Paris"
                        value={profileCity}
                        onChange={(e) => setProfileCity(e.target.value)}
                        className="rounded-xl border-gray-200"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button
                      type="button"
                      onClick={handleUpdateProfile}
                      disabled={savingProfile}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs h-9.5 px-4 rounded-xl flex items-center gap-1.5 shadow-xs transition-colors"
                    >
                      {savingProfile ? (
                        <>
                          <Loader className="animate-spin w-3.5 h-3.5" />
                          Enregistrement...
                        </>
                      ) : (
                        <>
                          <Save size={14} />
                          Enregistrer les informations
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === 'medical' && (
            <Card className="rounded-2xl border border-gray-150 shadow-xs overflow-hidden bg-white">
              <div className="p-6 border-b border-gray-100 bg-gray-50/50">
                <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <HeartPulse className="text-red-500" size={18} />
                  Santé, Sécurité & Contacts d'Urgence
                </h2>
                <p className="text-xs text-gray-400 font-semibold mt-1">
                  Renseignez les données indispensables à votre sécurité pendant les entraînements physiques et compétitions.
                </p>
              </div>
              <CardContent className="p-6 space-y-6">
                <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-100 text-amber-950 text-xs leading-relaxed space-y-2">
                  <p className="font-bold flex items-center gap-1.5 text-amber-800">
                    <AlertTriangle size={14} />
                    Note importante de sécurité
                  </p>
                  <p>
                    Ces informations médicales et de contact d'urgence sont exclusivement destinées aux entraîneurs et membres du bureau de l'association. Elles permettent d'agir vite en cas d'accident sur le terrain ou de malaise. Elles sont stockées de façon sécurisée et privée.
                  </p>
                </div>

                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">
                    Contact d'urgence de référence
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="profileEmergencyName" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                        Nom et prénom du contact d'urgence
                      </Label>
                      <Input
                        id="profileEmergencyName"
                        placeholder="Ex: Sophie Dupont (Épouse) ou Jean Martin (Père)"
                        value={profileEmergencyName}
                        onChange={(e) => setProfileEmergencyName(e.target.value)}
                        className="rounded-xl border-gray-200"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="profileEmergencyPhone" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                        Téléphone du contact d'urgence
                      </Label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                        <Input
                          id="profileEmergencyPhone"
                          type="tel"
                          placeholder="Ex: 06 99 88 77 66"
                          value={profileEmergencyPhone}
                          onChange={(e) => setProfileEmergencyPhone(e.target.value)}
                          className="pl-9 rounded-xl border-gray-200"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 border-t border-gray-100 pt-6">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">
                      Informations médicales et santé
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">Indiquez toute particularité physique ou traitement devant être connu de l'encadrement.</p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="profileMedicalNotes" className="font-bold text-gray-800 text-xs uppercase tracking-wider">
                      Remarques médicales, allergies, restrictions ou fragilités
                    </Label>
                    <textarea
                      id="profileMedicalNotes"
                      rows={4}
                      placeholder="Ex: Diabète de type 1, Asthme d'effort (garder ventoline dans le sac), Prothèse de hanche, Fragilité au tendon d'Achille droit, Allergie aux piqûres de guêpes..."
                      value={profileMedicalNotes}
                      onChange={(e) => setProfileMedicalNotes(e.target.value)}
                      className="flex w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    />
                  </div>

                  <div className="space-y-3 pt-4 border-t border-gray-100">
                    <div>
                      <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                        Carte de groupe sanguin (Optionnel)
                      </h4>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Transmettez votre carte de groupe sanguin pour faciliter une éventuelle prise en charge médicale d'urgence.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                      <div className="p-4 rounded-xl border border-gray-100 bg-gray-50/40 space-y-3">
                        <h5 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">État de votre carte</h5>
                        
                        {bloodTypeCardFile ? (
                          <div className="space-y-2">
                            <div className="p-2.5 bg-green-50 text-green-700 border border-green-100 rounded-xl flex items-center gap-2 text-xs font-bold">
                              <Check className="w-4 h-4 text-green-600" />
                              Carte enregistrée
                            </div>
                            <div className="text-xs text-gray-500 font-mono flex items-center justify-between p-2 bg-white rounded-lg border border-gray-100">
                              <span className="truncate max-w-[150px]">{bloodTypeCardName || "carte_groupe_sanguin.pdf"}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm("Voulez-vous supprimer cette carte de groupe sanguin de votre profil ?")) {
                                    setBloodTypeCardFile(null);
                                    setBloodTypeCardName('');
                                    localStorage.removeItem(`blood_type_card_${user?.id}`);
                                    localStorage.removeItem(`blood_type_card_name_${user?.id}`);
                                    toast.success("Document supprimé !");
                                  }
                                }}
                                className="text-red-500 hover:text-red-600 font-bold hover:underline"
                              >
                                Supprimer
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="p-2.5 bg-gray-100 text-gray-600 border border-gray-200 rounded-xl flex items-center gap-2 text-xs font-bold">
                              <AlertTriangle className="w-4 h-4 text-gray-500" />
                              Aucun document téléversé
                            </div>
                            <p className="text-[10px] text-gray-400 leading-relaxed">
                              Veuillez téléverser un fichier valide (PDF, PNG, JPG de max 5Mo).
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <h5 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Sélectionner un fichier</h5>
                        
                        <div
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const file = e.dataTransfer.files?.[0];
                            if (file) {
                              handleBloodTypeCardUpload(file);
                            }
                          }}
                          className="border border-dashed border-gray-300 hover:border-blue-400 hover:bg-blue-50/5 rounded-xl p-4 flex flex-col items-center justify-center text-center cursor-pointer transition-colors"
                          onClick={() => {
                            document.getElementById('blood-type-card-input')?.click();
                          }}
                        >
                          <input
                            id="blood-type-card-input"
                            type="file"
                            accept=".pdf,image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                handleBloodTypeCardUpload(file);
                              }
                            }}
                          />
                          <Upload className="w-6 h-6 text-gray-400 mb-1" />
                          <p className="text-xs font-bold text-gray-700">Glissez-déposez le document ici</p>
                          <p className="text-[9px] text-gray-400">Ou cliquez pour sélectionner</p>
                        </div>
                        
                        {uploadingBloodType && (
                          <div className="space-y-1 animate-pulse">
                            <div className="flex justify-between text-[10px] font-bold text-blue-600">
                              <span>Téléchargement...</span>
                              <span>100%</span>
                            </div>
                            <div className="w-full bg-gray-100 h-1 rounded-full overflow-hidden">
                              <div className="bg-blue-600 h-full rounded-full" style={{ width: '100%' }}></div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button
                      type="button"
                      onClick={handleUpdateProfile}
                      disabled={savingProfile}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs h-9.5 px-4 rounded-xl flex items-center gap-1.5 shadow-xs transition-colors"
                    >
                      {savingProfile ? (
                        <>
                          <Loader className="animate-spin w-3.5 h-3.5" />
                          Enregistrement...
                        </>
                      ) : (
                        <>
                          <Save size={14} />
                          Enregistrer la fiche santé
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === 'membership' && !isAdmin && (
            <Card className="rounded-2xl border border-gray-150 shadow-xs overflow-hidden bg-white">
              <div className="p-6 border-b border-gray-100 bg-gray-50/50">
                <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <CreditCard className="text-blue-600" size={18} />
                  Mon Adhésion & Dossier d'Inscription
                </h2>
                <p className="text-xs text-gray-400 font-semibold mt-1">
                  Suivez la situation financière de votre adhésion et transmettez vos documents de santé obligatoires.
                </p>
              </div>
              <CardContent className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="border border-gray-150 p-4 rounded-2xl bg-gray-50/30 space-y-2">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Cotisation de saison</span>
                    <p className="text-3xl font-extrabold text-gray-900">{annualFee} €</p>
                    <p className="text-[11px] text-gray-400 font-medium">Tarif annuel standard voté par le bureau d'administration.</p>
                  </div>
                  
                  <div className="border border-gray-150 p-4 rounded-2xl bg-green-50/10 border-green-100 space-y-2">
                    <span className="text-[10px] font-bold text-green-600 uppercase tracking-wider block">Statut du Paiement</span>
                    <div className="flex items-center gap-1.5 text-green-700">
                      <Check className="w-5 h-5 p-0.5 bg-green-100 rounded-full" />
                      <span className="text-base font-extrabold">Cotisation Payée</span>
                    </div>
                    <p className="text-[11px] text-gray-400 font-medium">Règlement reçu le 12/09/2025. Facture disponible en préfecture.</p>
                  </div>

                  <div className="border border-gray-150 p-4 rounded-2xl bg-gray-50/30 space-y-2">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Licence Fédérale</span>
                    <p className="text-base font-extrabold text-blue-600">N° {user?.id ? `LIC-2026-${1000 + user.id}` : "LIC-2026-X"}</p>
                    <p className="text-[11px] text-gray-400 font-medium">Validité : Saison en cours (jusqu'au 31 Août 2026).</p>
                  </div>
                </div>

                <div className="border-t border-gray-100 pt-6 space-y-4">
                  <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                    <FileText className="text-blue-500" size={16} />
                    Certificat Médical de Non-Contre-Indication
                  </h3>
                  
                  <p className="text-xs text-gray-500 leading-relaxed max-w-3xl">
                    Conformément aux directives légales du Ministère des Sports et de nos règlements internes, 
                    un certificat médical datant de moins de 3 ans autorisant la pratique sportive est 
                    <strong> obligatoire</strong> pour assister aux séances physiques.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                    <div className="p-4 rounded-2xl border border-gray-100 bg-gray-50/40 space-y-3">
                      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">État de votre document</h4>
                      
                      {medicalCertFile ? (
                        <div className="space-y-2">
                          <div className="p-3 bg-green-50 text-green-700 border border-green-100 rounded-xl flex items-center gap-2 text-xs font-bold">
                            <Check className="w-4 h-4 text-green-600" />
                            Certificat médical enregistré et approuvé
                          </div>
                          <div className="text-xs text-gray-500 font-mono flex items-center justify-between p-2 bg-white rounded-lg border border-gray-100">
                            <span className="truncate max-w-[200px]">{medicalCertName || "certificat_medical.pdf"}</span>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm("Voulez-vous supprimer ce certificat médical de votre dossier ?")) {
                                  setMedicalCertFile(null);
                                  setMedicalCertName('');
                                  localStorage.removeItem(`medical_certificate_${user?.id}`);
                                  localStorage.removeItem(`medical_certificate_name_${user?.id}`);
                                  toast.success("Document supprimé !");
                                }
                              }}
                              className="text-red-500 hover:text-red-600 font-bold hover:underline"
                            >
                              Supprimer
                            </button>
                          </div>
                          <p className="text-[10px] text-gray-400 leading-relaxed">
                            Ce document certifié est valide jusqu'au 15 Septembre 2028. Vous n'avez aucune action requise.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="p-3 bg-amber-50 text-amber-700 border border-amber-100 rounded-xl flex items-center gap-2 text-xs font-bold">
                            <AlertTriangle className="w-4 h-4 text-amber-600" />
                            Certificat médical manquant ou expiré
                          </div>
                          <p className="text-[11px] text-gray-500 leading-relaxed">
                            Veuillez téléverser un certificat valide au format PDF, JPG ou PNG (max 5Mo) pour régulariser votre dossier auprès des entraîneurs.
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Téléverser le nouveau document</h4>
                      
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          const file = e.dataTransfer.files?.[0];
                          if (file) {
                            handleCertUpload(file);
                          }
                        }}
                        className="border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50/5 rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-colors"
                        onClick={() => {
                          document.getElementById('medical-cert-input')?.click();
                        }}
                      >
                        <input
                          id="medical-cert-input"
                          type="file"
                          accept=".pdf,image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleCertUpload(file);
                            }
                          }}
                        />
                        <Upload className="w-8 h-8 text-gray-400 mb-2" />
                        <p className="text-xs font-bold text-gray-700">Glissez-déposez votre certificat ici</p>
                        <p className="text-[10px] text-gray-400 mt-1">Ou cliquez pour sélectionner un fichier (PDF, PNG, JPG)</p>
                      </div>
                      
                      {uploadingCert && (
                        <div className="space-y-1 animate-pulse">
                          <div className="flex justify-between text-[10px] font-bold text-blue-600">
                            <span>Téléchargement et analyse antivirus...</span>
                            <span>85%</span>
                          </div>
                          <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-blue-600 h-full rounded-full" style={{ width: '85%' }}></div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Formulaire d'Inscription Pré-rempli (Saison 2026/2027) */}
                {!isCoach && (
                <div className="border-t border-gray-100 pt-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                      <FileText className="text-blue-500" size={16} />
                      Formulaire d'Inscription Pré-rempli (Saison 2026/2027)
                    </h3>
                    <Button
                      type="button"
                      onClick={() => handleDownloadPDF('registration')}
                      className="bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold text-xs h-9 px-3 rounded-xl flex items-center gap-1.5 shadow-none transition-colors self-start sm:self-auto"
                    >
                      <Download size={14} />
                      Générer & Télécharger le PDF
                    </Button>
                  </div>
                  
                  <p className="text-xs text-gray-500 leading-relaxed max-w-3xl">
                    Ce document PDF est automatiquement généré à partir des informations de votre profil. 
                    Téléchargez-le, datez-le et signez-le, puis téléversez-le signé ci-dessous pour finaliser votre inscription administrative.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                    <div className="p-4 rounded-2xl border border-gray-100 bg-gray-50/40 space-y-3">
                      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">État de votre document</h4>
                      
                      {registrationFormFile ? (
                        <div className="space-y-2">
                          <div className="p-3 bg-green-50 text-green-700 border border-green-100 rounded-xl flex items-center gap-2 text-xs font-bold">
                            <Check className="w-4 h-4 text-green-600" />
                            Formulaire d'inscription téléversé
                          </div>
                          <div className="text-xs text-gray-500 font-mono flex items-center justify-between p-2 bg-white rounded-lg border border-gray-100">
                            <span className="truncate max-w-[200px]">{registrationFormName || "formulaire_inscription_signe.pdf"}</span>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm("Voulez-vous supprimer ce formulaire d'inscription de votre dossier ?")) {
                                  setRegistrationFormFile(null);
                                  setRegistrationFormName('');
                                  localStorage.removeItem(`registration_form_${user?.id}`);
                                  localStorage.removeItem(`registration_form_name_${user?.id}`);
                                  toast.success("Document supprimé !");
                                }
                              }}
                              className="text-red-500 hover:text-red-600 font-bold hover:underline"
                            >
                              Supprimer
                            </button>
                          </div>
                          <p className="text-[10px] text-gray-400 leading-relaxed">
                            Votre formulaire d'inscription signé est enregistré. Nos équipes administratives vont procéder à sa vérification.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="p-3 bg-amber-50 text-amber-700 border border-amber-100 rounded-xl flex items-center gap-2 text-xs font-bold">
                            <AlertTriangle className="w-4 h-4 text-amber-600" />
                            Formulaire d'inscription signé manquant
                          </div>
                          <p className="text-[11px] text-gray-500 leading-relaxed">
                            Téléchargez la fiche pré-remplie à l'aide du bouton ci-dessus, apposez votre signature, puis déposez le fichier signé ici.
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Téléverser le formulaire signé</h4>
                      
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          const file = e.dataTransfer.files?.[0];
                          if (file) {
                            handleRegFormUpload(file);
                          }
                        }}
                        className="border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50/5 rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-colors"
                        onClick={() => {
                          document.getElementById('reg-form-input')?.click();
                        }}
                      >
                        <input
                          id="reg-form-input"
                          type="file"
                          accept=".pdf,image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleRegFormUpload(file);
                            }
                          }}
                        />
                        <Upload className="w-8 h-8 text-gray-400 mb-2" />
                        <p className="text-xs font-bold text-gray-700">Glissez-déposez le formulaire signé ici</p>
                        <p className="text-[10px] text-gray-400 mt-1">Ou cliquez pour sélectionner un fichier (PDF, PNG, JPG)</p>
                      </div>
                      
                      {uploadingRegForm && (
                        <div className="space-y-1 animate-pulse">
                          <div className="flex justify-between text-[10px] font-bold text-blue-600">
                            <span>Téléchargement...</span>
                            <span>100%</span>
                          </div>
                          <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-blue-600 h-full rounded-full" style={{ width: '100%' }}></div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                )}

                {/* Autorisation parentale (Obligatoire pour les mineurs) */}
                {!isCoach && (
                <div className="border-t border-gray-100 pt-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                      <FileText className="text-blue-500" size={16} />
                      Autorisation Parentale de Pratique Sportive
                    </h3>
                    <Button
                      type="button"
                      onClick={() => handleDownloadPDF('parental')}
                      className="bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold text-xs h-9 px-3 rounded-xl flex items-center gap-1.5 shadow-none transition-colors self-start sm:self-auto"
                    >
                      <Download size={14} />
                      Générer & Télécharger le PDF
                    </Button>
                  </div>
                  
                  <p className="text-xs text-gray-500 leading-relaxed max-w-3xl">
                    Obligatoire pour l'inscription de tous les adhérents mineurs (moins de 18 ans). 
                    Téléchargez le document pré-rempli, faites-le signer par un parent ou tuteur légal, puis déposez-le ci-dessous.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                    <div className="p-4 rounded-2xl border border-gray-100 bg-gray-50/40 space-y-3">
                      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">État de votre document</h4>
                      
                      {parentalAuthFile ? (
                        <div className="space-y-2">
                          <div className="p-3 bg-green-50 text-green-700 border border-green-100 rounded-xl flex items-center gap-2 text-xs font-bold">
                            <Check className="w-4 h-4 text-green-600" />
                            Autorisation parentale téléversée
                          </div>
                          <div className="text-xs text-gray-500 font-mono flex items-center justify-between p-2 bg-white rounded-lg border border-gray-100">
                            <span className="truncate max-w-[200px]">{parentalAuthName || "autorisation_parentale_signee.pdf"}</span>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm("Voulez-vous supprimer cette autorisation parentale de votre dossier ?")) {
                                  setParentalAuthFile(null);
                                  setParentalAuthName('');
                                  localStorage.removeItem(`parental_auth_${user?.id}`);
                                  localStorage.removeItem(`parental_auth_name_${user?.id}`);
                                  toast.success("Document supprimé !");
                                }
                              }}
                              className="text-red-500 hover:text-red-600 font-bold hover:underline"
                            >
                              Supprimer
                            </button>
                          </div>
                          <p className="text-[10px] text-gray-400 leading-relaxed">
                            L'autorisation parentale signée a été enregistrée avec succès pour votre dossier d'adhésion.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="p-3 bg-amber-50 text-amber-700 border border-amber-100 rounded-xl flex items-center gap-2 text-xs font-bold">
                            <AlertTriangle className="w-4 h-4 text-amber-600" />
                            Autorisation parentale manquante
                          </div>
                          <p className="text-[11px] text-gray-500 leading-relaxed">
                            Ce document est requis uniquement pour les adhérents mineurs. S'il s'applique à votre situation, veuillez téléverser la version signée.
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Téléverser l'autorisation signée</h4>
                      
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          const file = e.dataTransfer.files?.[0];
                          if (file) {
                            handleParentalUpload(file);
                          }
                        }}
                        className="border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50/5 rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-colors"
                        onClick={() => {
                          document.getElementById('parental-auth-input')?.click();
                        }}
                      >
                        <input
                          id="parental-auth-input"
                          type="file"
                          accept=".pdf,image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleParentalUpload(file);
                            }
                          }}
                        />
                        <Upload className="w-8 h-8 text-gray-400 mb-2" />
                        <p className="text-xs font-bold text-gray-700">Glissez-déposez l'autorisation signée ici</p>
                        <p className="text-[10px] text-gray-400 mt-1">Ou cliquez pour sélectionner un fichier (PDF, PNG, JPG)</p>
                      </div>
                      
                      {uploadingParental && (
                        <div className="space-y-1 animate-pulse">
                          <div className="flex justify-between text-[10px] font-bold text-blue-600">
                            <span>Téléchargement...</span>
                            <span>100%</span>
                          </div>
                          <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-blue-600 h-full rounded-full" style={{ width: '100%' }}></div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                )}

                {/* Reçu de paiement */}
                {!isCoach && (
                <div className="border-t border-gray-100 pt-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                      <FileText className="text-blue-500" size={16} />
                      Reçu de Paiement de Cotisation
                    </h3>
                    <Button
                      type="button"
                      onClick={() => handleDownloadPDF('receipt')}
                      className="bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold text-xs h-9 px-3 rounded-xl flex items-center gap-1.5 shadow-none transition-colors self-start sm:self-auto"
                    >
                      <Download size={14} />
                      Générer & Télécharger le Reçu PDF
                    </Button>
                  </div>
                  
                  <p className="text-xs text-gray-500 leading-relaxed max-w-3xl">
                    Téléchargez votre reçu officiel de cotisation annuelle généré par le club pour votre comité d'entreprise (CE) ou votre mutuelle. 
                    Vous pouvez également téléverser ici votre justificatif de paiement ou virement pour validation par notre trésorier.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                    <div className="p-4 rounded-2xl border border-gray-100 bg-gray-50/40 space-y-3">
                      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">État de votre justificatif</h4>
                      
                      {paymentReceiptFile ? (
                        <div className="space-y-2">
                          <div className="p-3 bg-green-50 text-green-700 border border-green-100 rounded-xl flex items-center gap-2 text-xs font-bold">
                            <Check className="w-4 h-4 text-green-600" />
                            Justificatif de paiement enregistré
                          </div>
                          <div className="text-xs text-gray-500 font-mono flex items-center justify-between p-2 bg-white rounded-lg border border-gray-100">
                            <span className="truncate max-w-[200px]">{paymentReceiptName || "recu_paiement.pdf"}</span>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm("Voulez-vous supprimer ce reçu de paiement de votre dossier ?")) {
                                  setPaymentReceiptFile(null);
                                  setPaymentReceiptName('');
                                  localStorage.removeItem(`payment_receipt_${user?.id}`);
                                  localStorage.removeItem(`payment_receipt_name_${user?.id}`);
                                  toast.success("Document supprimé !");
                                }
                              }}
                              className="text-red-500 hover:text-red-600 font-bold hover:underline"
                            >
                              Supprimer
                            </button>
                          </div>
                          <p className="text-[10px] text-gray-400 leading-relaxed">
                            Votre reçu de paiement est bien enregistré et rattaché à votre compte d'adhérent.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="p-3 bg-amber-50 text-amber-700 border border-amber-100 rounded-xl flex items-center gap-2 text-xs font-bold">
                            <AlertTriangle className="w-4 h-4 text-amber-600" />
                            Aucun justificatif téléversé
                          </div>
                          <p className="text-[11px] text-gray-500 leading-relaxed">
                            Si vous avez effectué un paiement par un autre biais (virement, chèque), veuillez déposer votre justificatif ici pour validation manuelle.
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Téléverser un justificatif</h4>
                      
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          const file = e.dataTransfer.files?.[0];
                          if (file) {
                            handleReceiptUpload(file);
                          }
                        }}
                        className="border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50/5 rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-colors"
                        onClick={() => {
                          document.getElementById('receipt-upload-input')?.click();
                        }}
                      >
                        <input
                          id="receipt-upload-input"
                          type="file"
                          accept=".pdf,image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                                handleReceiptUpload(file);
                            }
                          }}
                        />
                        <Upload className="w-8 h-8 text-gray-400 mb-2" />
                        <p className="text-xs font-bold text-gray-700">Glissez-déposez le reçu ou justificatif ici</p>
                        <p className="text-[10px] text-gray-400 mt-1">Ou cliquez pour sélectionner un fichier (PDF, PNG, JPG)</p>
                      </div>
                      
                      {uploadingReceipt && (
                        <div className="space-y-1 animate-pulse">
                          <div className="flex justify-between text-[10px] font-bold text-blue-600">
                            <span>Téléchargement...</span>
                            <span>100%</span>
                          </div>
                          <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-blue-600 h-full rounded-full" style={{ width: '100%' }}></div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                )}

                {/* Diplômes & Attestations (Visible uniquement pour les coachs) */}
                {isCoach && (
                <div className="border-t border-gray-100 pt-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                      <FileText className="text-blue-500" size={16} />
                      Diplômes & Attestations Professionnels
                    </h3>
                  </div>
                  
                  <p className="text-xs text-gray-500 leading-relaxed max-w-3xl">
                    Veuillez téléverser vos diplômes d'État (BPJEPS, DEJEPS, Licence STAPS, etc.) ou attestations de formation requis pour encadrer les séances au sein du club.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                    <div className="p-4 rounded-2xl border border-gray-100 bg-gray-50/40 space-y-3">
                      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">État de votre document</h4>
                      
                      {diplomaFile ? (
                        <div className="space-y-2">
                          <div className="p-3 bg-green-50 text-green-700 border border-green-100 rounded-xl flex items-center gap-2 text-xs font-bold">
                            <Check className="w-4 h-4 text-green-600" />
                            Diplôme ou Attestation téléversé
                          </div>
                          <div className="text-xs text-gray-500 font-mono flex items-center justify-between p-2 bg-white rounded-lg border border-gray-100">
                            <span className="truncate max-w-[200px]">{diplomaName || "diplome_attestation.pdf"}</span>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm("Voulez-vous supprimer ce document de votre dossier ?")) {
                                  setDiplomaFile(null);
                                  setDiplomaName('');
                                  localStorage.removeItem(`diploma_${user?.id}`);
                                  localStorage.removeItem(`diploma_name_${user?.id}`);
                                  toast.success("Document supprimé !");
                                }
                              }}
                              className="text-red-500 hover:text-red-600 font-bold hover:underline"
                            >
                              Supprimer
                            </button>
                          </div>
                          <p className="text-[10px] text-gray-400 leading-relaxed">
                            Votre diplôme ou attestation a bien été enregistré. Nos équipes administratives vont procéder à sa validation.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="p-3 bg-amber-50 text-amber-700 border border-amber-100 rounded-xl flex items-center gap-2 text-xs font-bold">
                            <AlertTriangle className="w-4 h-4 text-amber-600" />
                            Aucun document téléversé
                          </div>
                          <p className="text-[11px] text-gray-500 leading-relaxed">
                            Vous devez fournir au moins un diplôme ou une attestation professionnelle valide pour pouvoir encadrer les cours au sein du club.
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Téléverser le document</h4>
                      
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          const file = e.dataTransfer.files?.[0];
                          if (file) {
                            handleDiplomaUpload(file);
                          }
                        }}
                        className="border-2 border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50/5 rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-colors"
                        onClick={() => {
                          document.getElementById('diploma-upload-input')?.click();
                        }}
                      >
                        <input
                          id="diploma-upload-input"
                          type="file"
                          accept=".pdf,image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleDiplomaUpload(file);
                            }
                          }}
                        />
                        <Upload className="w-8 h-8 text-gray-400 mb-2" />
                        <p className="text-xs font-bold text-gray-700">Glissez-déposez le diplôme ici</p>
                        <p className="text-[10px] text-gray-400 mt-1">Ou cliquez pour sélectionner un fichier (PDF, PNG, JPG)</p>
                      </div>
                      
                      {uploadingDiploma && (
                        <div className="space-y-1 animate-pulse">
                          <div className="flex justify-between text-[10px] font-bold text-blue-600">
                            <span>Téléchargement...</span>
                            <span>100%</span>
                          </div>
                          <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-blue-600 h-full rounded-full" style={{ width: '100%' }}></div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* PAYMENT HISTORY TAB */}
          {activeTab === 'payments' && !isStaffOrAdmin && (
            <Card className="rounded-2xl border border-gray-150 shadow-xs overflow-hidden bg-white space-y-6">
              {/* Header Banner */}
              <div className="p-6 border-b border-gray-100 bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 text-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 text-xs font-semibold border border-emerald-400/30 mb-2">
                    <History className="w-3.5 h-3.5" /> Historique Financier
                  </div>
                  <h2 className="text-xl font-black flex items-center gap-2 text-white">
                    <Receipt className="text-emerald-300" size={22} />
                    Historique des Paiements & Reçus
                  </h2>
                  <p className="text-xs text-emerald-100/80 font-medium mt-1">
                    Consultez vos cotisations passées, le statut de validation de vos reçus et téléchargez vos pièces justificatives officielles au format PDF.
                  </p>
                </div>

                <Link to="/dashboard/payment">
                  <Button className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs shadow-md flex items-center gap-1.5 shrink-0">
                    <CreditCard size={14} />
                    Effectuer un règlement
                    <ArrowRight size={14} />
                  </Button>
                </Link>
              </div>

              <CardContent className="p-6 space-y-6">
                {/* Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 bg-emerald-50/60 border border-emerald-100 rounded-2xl flex items-center gap-4">
                    <div className="p-3 bg-emerald-600 text-white rounded-xl shadow-xs">
                      <FileCheck size={20} />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">Total Cotisations</p>
                      <p className="text-xl font-black text-emerald-950">{myRegistrations.length}</p>
                    </div>
                  </div>

                  <div className="p-4 bg-blue-50/60 border border-blue-100 rounded-2xl flex items-center gap-4">
                    <div className="p-3 bg-blue-600 text-white rounded-xl shadow-xs">
                      <CheckCircle2 size={20} />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-blue-800 uppercase tracking-wider">Montant Validé</p>
                      <p className="text-xl font-black text-blue-950">
                        {myRegistrations
                          .filter(r => r.status === 'approved' || r.payment_status === 'validated')
                          .reduce((acc, r) => acc + (r.payment_amount || 5000), 0)
                          .toLocaleString('fr-FR')}{' '}
                        DZD
                      </p>
                    </div>
                  </div>

                  <div className="p-4 bg-amber-50/60 border border-amber-100 rounded-2xl flex items-center gap-4">
                    <div className="p-3 bg-amber-500 text-white rounded-xl shadow-xs">
                      <Clock size={20} />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">En Attente</p>
                      <p className="text-xl font-black text-amber-950">
                        {myRegistrations.filter(r => (r.status === 'pending' || r.payment_status === 'submitted') && r.payment_status !== 'validated' && r.status !== 'rejected').length}
                      </p>
                    </div>
                  </div>
                </div>

                {/* List of Payments */}
                {loadingRegistrations ? (
                  <div className="p-12 text-center text-gray-400 space-y-3">
                    <Loader className="animate-spin w-8 h-8 mx-auto text-emerald-600" />
                    <p className="text-xs font-bold">Chargement de votre historique de paiement...</p>
                  </div>
                ) : myRegistrations.length === 0 ? (
                  <div className="p-10 border-2 border-dashed border-gray-200 rounded-2xl text-center space-y-4 max-w-lg mx-auto bg-gray-50/50">
                    <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
                      <Receipt className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-extrabold text-gray-900">Aucun paiement enregistré</h3>
                      <p className="text-xs text-gray-500">
                        Vous n'avez pas encore effectué de demande d'inscription ou de règlement de cotisation pour la saison en cours.
                      </p>
                    </div>
                    <Link to="/dashboard/activity-signup">
                      <Button className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-sm">
                        S'inscrire à une activité sportive
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b pb-3 border-gray-100">
                      <h3 className="text-sm font-extrabold text-gray-900 flex items-center gap-2">
                        <History size={16} className="text-emerald-600" />
                        Détails des Règlements & Attestations ({myRegistrations.length})
                      </h3>
                    </div>

                    <div className="space-y-3">
                      {myRegistrations.map((reg) => {
                        const actName = getActivityName(reg.activity_id);
                        const isApproved = reg.status === 'approved' || reg.payment_status === 'validated';
                        const isRejected = reg.status === 'rejected' || reg.payment_status === 'rejected';
                        const isPending = !isApproved && !isRejected;

                        const dateStr = reg.payment_date 
                          ? new Date(reg.payment_date).toLocaleDateString('fr-FR')
                          : (reg.registered_at ? new Date(reg.registered_at).toLocaleDateString('fr-FR') : 'Récemment');

                        const methodFormatted = reg.payment_method === 'baridimob' 
                          ? 'BaridiMob / CCP' 
                          : (reg.payment_method === 'card' ? 'Carte bancaire (CIB/Edahabia)' : 'Espèces (Guichet)');

                        return (
                          <div
                            key={reg.id}
                            className="p-5 border border-gray-200 rounded-2xl bg-white hover:border-emerald-300 transition-all shadow-2xs space-y-3"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-3">
                              <div>
                                <div className="flex items-center gap-2">
                                  <h4 className="text-base font-extrabold text-gray-900">{actName}</h4>
                                  <span className="text-[10px] font-bold uppercase bg-gray-100 text-gray-700 px-2 py-0.5 rounded-md">
                                    Niveau : {reg.level}
                                  </span>
                                </div>
                                <p className="text-xs text-gray-400 font-medium mt-0.5">
                                  Dossier N° REG-#{reg.id} &bull; Soumis le {dateStr}
                                </p>
                              </div>

                              {/* Status Badge */}
                              <div className="shrink-0">
                                {isApproved && (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                                    <CheckCircle2 size={14} className="text-emerald-600" /> Validé & Approuvé
                                  </span>
                                )}
                                {isRejected && (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-800 border border-rose-300">
                                    <XCircle size={14} className="text-rose-600" /> Refusé / À Corriger
                                  </span>
                                )}
                                {isPending && (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-800 border border-amber-300">
                                    <Clock size={14} className="text-amber-600" /> En Attente de Validation
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-gray-50/80 p-3 rounded-xl border border-gray-100">
                              <div>
                                <span className="text-[10px] uppercase font-bold text-gray-400 block">Montant Cotisation</span>
                                <span className="font-extrabold text-emerald-900 text-sm">
                                  {reg.payment_amount ? reg.payment_amount.toLocaleString('fr-FR') : '5 000'} DZD
                                </span>
                              </div>

                              <div>
                                <span className="text-[10px] uppercase font-bold text-gray-400 block">Mode de Règlement</span>
                                <span className="font-bold text-gray-800">{methodFormatted}</span>
                              </div>

                              <div>
                                <span className="text-[10px] uppercase font-bold text-gray-400 block">Certificat Médical</span>
                                <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[11px]">
                                  {reg.medical_certificate}
                                </span>
                              </div>
                            </div>

                            {/* Admin Notes if rejected or annotated */}
                            {reg.admin_notes && (
                              <div className="bg-amber-50 border-l-4 border-amber-500 p-3 rounded-r-xl text-xs text-amber-900 space-y-0.5">
                                <span className="font-bold flex items-center gap-1">
                                  <AlertTriangle size={13} className="text-amber-600" /> Remarque de l'administrateur :
                                </span>
                                <p className="italic pl-4 text-amber-800">{reg.admin_notes}</p>
                              </div>
                            )}

                            {/* Actions / Buttons */}
                            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100 mt-2">
                              <div>
                                {reg.payment_proof && (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPreviewProofModalUrl(reg.payment_proof!)}
                                    className="text-xs h-8 text-indigo-700 border-indigo-200 hover:bg-indigo-50 font-bold rounded-xl"
                                  >
                                    <Eye size={13} className="mr-1.5" />
                                    Aperçu du reçu téléversé
                                  </Button>
                                )}
                              </div>

                              <div className="flex items-center gap-2">
                                {isApproved && (
                                  <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2.5 py-1 rounded-lg">
                                    <ShieldCheck size={13} className="text-emerald-600" /> Reçu Officiel Généré
                                  </span>
                                )}
                                <Button
                                  type="button"
                                  onClick={() => handleDownloadPaymentReceipt(reg, actName)}
                                  className={`${
                                    isApproved 
                                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm' 
                                      : 'bg-gray-800 hover:bg-gray-900 text-white'
                                  } font-bold text-xs h-8.5 px-3.5 rounded-xl flex items-center gap-1.5 transition-all`}
                                >
                                  <Download size={14} />
                                  {isApproved ? 'Télécharger le Reçu Officiel PDF' : 'Télécharger l\'Attestation PDF'}
                                </Button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Proof Preview Modal */}
          {previewProofModalUrl && (
            <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 relative">
                <div className="flex justify-between items-center border-b pb-3">
                  <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2">
                    <Eye className="w-4 h-4 text-emerald-600" /> Aperçu de votre preuve de paiement
                  </h3>
                  <button
                    onClick={() => setPreviewProofModalUrl(null)}
                    className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="max-h-[70vh] overflow-auto rounded-xl bg-gray-100 p-3 flex items-center justify-center">
                  {previewProofModalUrl.startsWith('data:image') || previewProofModalUrl.startsWith('http') ? (
                    <img src={previewProofModalUrl} alt="Preuve de paiement" className="max-w-full h-auto rounded-lg shadow-sm" />
                  ) : (
                    <div className="p-8 text-center text-gray-600 font-bold text-xs">
                      Document PDF ou pièce jointe
                    </div>
                  )}
                </div>

                <div className="text-right">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewProofModalUrl(null)}
                    className="text-xs font-bold rounded-xl"
                  >
                    Fermer
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
