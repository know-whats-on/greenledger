import { projectId, publicAnonKey } from '/utils/supabase/info';

const BASE_URL = `https://${projectId}.supabase.co/functions/v1/make-server-a1694e80/api`;

const defaultHeaders = {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${publicAnonKey}`
};

export async function fetchEmissionFactors() {
  const res = await fetch(`${BASE_URL}/emission-factors`, { headers: defaultHeaders });
  if (!res.ok) throw new Error('Failed to fetch emission factors');
  return res.json();
}

export async function createCompany(data: any) {
  const res = await fetch(`${BASE_URL}/companies`, {
    method: 'POST',
    headers: defaultHeaders,
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to create company');
  }
  return res.json();
}

export async function updateCompany(id: string, data: any) {
  const res = await fetch(`${BASE_URL}/companies/${id}`, {
    method: 'PUT',
    headers: defaultHeaders,
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to update company');
  }
  return res.json();
}

export async function fetchCompanies() {
  const res = await fetch(`${BASE_URL}/companies`, { headers: defaultHeaders });
  if (!res.ok) throw new Error('Failed to fetch companies');
  return res.json();
}

export async function deleteCompany(id: string) {
  const res = await fetch(`${BASE_URL}/companies/${id}`, {
    method: 'DELETE',
    headers: defaultHeaders,
  });
  if (!res.ok) throw new Error('Failed to delete company');
  return res.json();
}

export async function addEmissions(companyId: string, data: any) {
  const res = await fetch(`${BASE_URL}/companies/${companyId}/emissions`, {
    method: 'POST',
    headers: defaultHeaders,
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to add emissions');
  return res.json();
}

export async function fetchEmissions(companyId: string) {
  const res = await fetch(`${BASE_URL}/companies/${companyId}/emissions`, { headers: defaultHeaders });
  if (!res.ok) throw new Error('Failed to fetch emissions');
  return res.json();
}

export async function deleteEmission(id: string) {
  const res = await fetch(`${BASE_URL}/emissions/${id}`, {
    method: 'DELETE',
    headers: defaultHeaders,
  });
  if (!res.ok) throw new Error('Failed to delete emission');
  return res.json();
}

export async function generateReport(companyId: string) {
  const res = await fetch(`${BASE_URL}/companies/${companyId}/reports/generate`, {
    method: 'POST',
    headers: defaultHeaders,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to generate report');
  }
  return res.json();
}

export async function fetchReports(companyId: string) {
  const res = await fetch(`${BASE_URL}/companies/${companyId}/reports`, { headers: defaultHeaders });
  if (!res.ok) throw new Error('Failed to fetch reports');
  return res.json();
}

export async function fetchReportDetails(id: string) {
  const res = await fetch(`${BASE_URL}/reports/${id}`, { headers: defaultHeaders });
  if (!res.ok) throw new Error('Failed to fetch report details');
  return res.json();
}

export async function deleteReport(id: string) {
  const res = await fetch(`${BASE_URL}/reports/${id}`, {
    method: 'DELETE',
    headers: defaultHeaders,
  });
  if (!res.ok) throw new Error('Failed to delete report');
  return res.json();
}

export function getReportHtmlUrl(id: string) {
  return `${BASE_URL}/reports/${id}/html`;
}
