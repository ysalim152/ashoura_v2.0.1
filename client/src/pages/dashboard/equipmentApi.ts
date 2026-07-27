import { HttpError } from "./HttpError";

export interface Equipment {
  id: number;
  name: string;
  description: string | null;
  quantity: number;
  status: string;
  category?: string | null;
  location?: string | null;
  brand?: string | null;
  purchase_date?: string | null;
  last_inspection_date?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface NewEquipmentData {
  name: string;
  description: string | null;
  quantity: number;
  status: string;
  category?: string | null;
  location?: string | null;
  brand?: string | null;
  purchase_date?: string | null;
  last_inspection_date?: string | null;
}

/**
 * Fetches all equipments.
 */
export const getEquipments = async (token: string): Promise<Equipment[]> => {
  const response = await fetch('/api/equipments', {
    headers: { 'x-auth-token': token },
  });
  if (!response.ok) {
    throw new HttpError('Failed to fetch equipments', response.status);
  }
  return response.json();
};

/**
 * Creates a new equipment.
 */
export const createEquipment = async ({ equipmentData, token }: { equipmentData: NewEquipmentData; token: string }): Promise<Equipment> => {
  const response = await fetch('/api/equipments', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify(equipmentData),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to create equipment.', response.status, errorData);
  }
  return response.json();
};

/**
 * Updates an existing equipment.
 */
export const updateEquipment = async ({ equipmentId, equipmentData, token }: { equipmentId: number; equipmentData: NewEquipmentData; token: string }): Promise<Equipment> => {
  const response = await fetch(`/api/equipments/${equipmentId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify(equipmentData),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to update equipment.', response.status, errorData);
  }
  return response.json();
};

/**
 * Deletes an equipment.
 */
export const deleteEquipment = async ({ equipmentId, token }: { equipmentId: number; token: string }): Promise<void> => {
  const response = await fetch(`/api/equipments/${equipmentId}`, {
    method: 'DELETE',
    headers: {
      'x-auth-token': token,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to delete equipment.', response.status, errorData);
  }
};

export interface EquipmentItemRequest {
  equipment_id: number;
  equipment_name: string;
  requested_quantity: number;
  allocated_quantity?: number;
  returned_quantity?: number;
  condition_on_return?: 'ok' | 'missing' | 'damaged' | 'broken';
  item_notes?: string;
}

export interface EquipmentRequest {
  id: number;
  coach_id: number;
  coach_name: string;
  session_id: number | null;
  session_title: string | null;
  items: string | EquipmentItemRequest[];
  status: 'pending' | 'approved' | 'rejected' | 'returned_pending' | 'completed' | 'issue_reported';
  notes: string | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface NewEquipmentRequestData {
  session_id?: number | null;
  session_title?: string | null;
  items: EquipmentItemRequest[];
  notes?: string | null;
}

/**
 * Fetches equipment requests.
 */
export const getEquipmentRequests = async (token: string): Promise<EquipmentRequest[]> => {
  const response = await fetch('/api/equipment-requests', {
    headers: { 'x-auth-token': token },
  });
  if (!response.ok) {
    throw new HttpError('Failed to fetch equipment requests', response.status);
  }
  return response.json();
};

/**
 * Creates a new equipment request (Coach).
 */
export const createEquipmentRequest = async ({ requestData, token }: { requestData: NewEquipmentRequestData; token: string }): Promise<EquipmentRequest> => {
  const response = await fetch('/api/equipment-requests', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify(requestData),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to create equipment request.', response.status, errorData);
  }
  return response.json();
};

/**
 * Updates an equipment request status/data (Admin or Coach).
 */
export const updateEquipmentRequest = async ({ requestId, data, token }: { requestId: number; data: { status?: string; items?: EquipmentItemRequest[]; notes?: string | null; admin_notes?: string | null }; token: string }): Promise<EquipmentRequest> => {
  const response = await fetch(`/api/equipment-requests/${requestId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to update equipment request.', response.status, errorData);
  }
  return response.json();
};

/**
 * Deletes an equipment request.
 */
export const deleteEquipmentRequest = async ({ requestId, token }: { requestId: number; token: string }): Promise<void> => {
  const response = await fetch(`/api/equipment-requests/${requestId}`, {
    method: 'DELETE',
    headers: {
      'x-auth-token': token,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new HttpError(errorData?.error || 'Failed to delete equipment request.', response.status, errorData);
  }
};
