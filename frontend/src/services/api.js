const rawApiUrl = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1'
).replace(/\/+$/, '');

export const API_BASE_URL = rawApiUrl.endsWith('/api/v1')
  ? rawApiUrl
  : `${rawApiUrl}/api/v1`;

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const headers = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message =
      payload?.message ||
      (Array.isArray(payload?.errors) ? payload.errors.join(', ') : null) ||
      `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, payload);
  }

  return payload;
}

export async function loginUser(credentials) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: credentials,
  });
}

export async function registerUser(userData) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: userData,
  });
}

export async function fetchDoctors() {
  const payload = await apiRequest('/doctors');
  if (Array.isArray(payload)) return payload;
  return payload?.data || payload?.doctors || [];
}

export async function updateDoctorAvailability(doctorId, isAvailable, token) {
  const payload = await apiRequest(`/doctors/${doctorId}`, {
    method: 'PATCH',
    body: typeof isAvailable === 'boolean' ? { isAvailable } : {},
    token,
  });
  return payload?.data || payload;
}

export async function fetchMyAppointments(token) {
  const payload = await apiRequest('/appointments/my', { token });
  if (Array.isArray(payload)) return payload;
  return payload?.data || payload?.appointments || [];
}

export async function fetchDoctorAppointments(token) {
  const payload = await apiRequest('/appointments/doctor', { token });
  return {
    doctor: payload?.doctor || null,
    appointments: Array.isArray(payload?.data) ? payload.data : [],
  };
}

export async function createAppointment(appointmentData, token) {
  const payload = await apiRequest('/appointments', {
    method: 'POST',
    body: appointmentData,
    token,
  });
  return payload?.data || payload?.appointment || payload;
}

export async function cancelAppointment(appointmentId, token) {
  const payload = await apiRequest(`/appointments/${appointmentId}/cancel`, {
    method: 'PATCH',
    token,
  });
  return payload?.data || payload?.appointment || payload;
}

export async function updateAppointmentStatus(appointmentId, status, token) {
  const payload = await apiRequest(`/appointments/${appointmentId}/status`, {
    method: 'PATCH',
    body: status ? { status } : {},
    token,
  });
  return payload?.data || payload?.appointment || payload;
}

export async function fetchAdminOverview(token) {
  const payload = await apiRequest('/admin/overview', { token });
  return payload?.data || { users: [], doctors: [], appointments: [] };
}
