export interface AdminNote {
  id: string;
  authorName: string;
  authorId: number;
  title: string;
  content: string;
  priority: 'Urgent' | 'Important' | 'Info';
  status: 'Actif' | 'Traité';
  pinned: boolean;
  createdAt: string;
}

export async function getAdminNotes(token: string): Promise<AdminNote[]> {
  const response = await fetch('/api/admin/notes', {
    headers: {
      'x-auth-token': token
    }
  });
  if (!response.ok) {
    throw new Error('Impossible de charger les rappels administrateurs');
  }
  return response.json();
}

export async function createAdminNote(token: string, noteData: { title?: string; content: string; priority?: string; pinned?: boolean }): Promise<AdminNote> {
  const response = await fetch('/api/admin/notes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token
    },
    body: JSON.stringify(noteData)
  });
  if (!response.ok) {
    throw new Error('Erreur lors de la création du rappel');
  }
  return response.json();
}

export async function updateAdminNote(token: string, id: string, updates: Partial<AdminNote>): Promise<AdminNote> {
  const response = await fetch(`/api/admin/notes/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token
    },
    body: JSON.stringify(updates)
  });
  if (!response.ok) {
    throw new Error('Erreur lors de la mise à jour du rappel');
  }
  return response.json();
}

export async function deleteAdminNote(token: string, id: string): Promise<{ success: boolean }> {
  const response = await fetch(`/api/admin/notes/${id}`, {
    method: 'DELETE',
    headers: {
      'x-auth-token': token
    }
  });
  if (!response.ok) {
    throw new Error('Erreur lors de la suppression du rappel');
  }
  return response.json();
}
