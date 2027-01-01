export async function call(action: string, data: object = {}) {
  const response = await fetch('/api/admin', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({action, ...data})});
  if (!response.ok) throw Object.assign(new Error('Request failed'), {status: response.status});
  return response.json();
}
