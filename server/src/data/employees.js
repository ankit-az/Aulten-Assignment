// Stand-in for the company's employee directory (an HR system). The CRM and
// the Helpdesk both identify people by work email, so email is the join key.
export const employees = [
  { id: 'emp-101', name: 'Priya Sharma', email: 'priya.sharma@example.com', team: 'Sales' },
  { id: 'emp-102', name: 'Daniel Brooks', email: 'daniel.brooks@example.com', team: 'Sales' },
  { id: 'emp-103', name: 'Arjun Mehta', email: 'arjun.mehta@example.com', team: 'Support' },
  { id: 'emp-104', name: 'Sara Khan', email: 'sara.khan@example.com', team: 'Customer success' },
  { id: 'emp-105', name: 'Meera Iyer', email: 'meera.iyer@example.com', team: 'Account management' },
]

const byEmail = new Map(employees.map((employee) => [employee.email, employee]))

export function findEmployeeByEmail(email) {
  return byEmail.get(String(email).trim().toLowerCase()) ?? null
}
