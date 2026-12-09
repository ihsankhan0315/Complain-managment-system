export type UserRole = 'Administrator' | 'Department Manager' | 'Citizen';

export type ComplaintCategory =
  | 'Road Maintenance'
  | 'Water Supply'
  | 'Electricity'
  | 'Sanitation'
  | 'Streetlights'
  | 'Waste Management'
  | 'Public Infrastructure'
  | 'Other';

export type PriorityLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export type ComplaintStatus =
  | 'Pending'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved'
  | 'Rejected';

export type ServiceCategory =
  | 'Road Repair'
  | 'Water Supply'
  | 'Electricity Maintenance'
  | 'Streetlight Repair'
  | 'Garbage Collection'
  | 'Drainage Cleaning'
  | 'Public Infrastructure Maintenance';

export type ServiceStatus =
  | 'Requested'
  | 'Scheduled'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled';

export type EmploymentStatus = 'Active' | 'On Leave' | 'Inactive';

/**
 * Mirrors C++ OOP abstract base class `Person`.
 */
export interface Person {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string;
}

/**
 * Mirrors C++ `Citizen : public Person`.
 */
export interface Citizen extends Person {
  citizenId: string;
  residentialAddress: string;
  city: string;
  registrationDate: string;
}

/**
 * Mirrors C++ `Employee : public Person`.
 */
export interface Employee extends Person {
  employeeId: string;
  designation: string;
  departmentId: string;
  departmentName: string;
  joiningDate: string;
  employmentStatus: EmploymentStatus;
  assignedTasksCount: number;
  resolvedTasksCount: number;
  workHistory: string[];
}

export interface Department {
  departmentId: string;
  departmentName: string;
  departmentHead: string;
  contactNumber: string;
  email: string;
  officeAddress: string;
  totalEmployees: number;
  description: string;
}

export interface ComplaintTimelineStep {
  step:
    | 'Complaint Submitted'
    | 'Complaint Reviewed'
    | 'Department Assigned'
    | 'Work in Progress'
    | 'Complaint Resolved'
    | 'Complaint Rejected';
  timestamp: string;
  actor: string;
  note: string;
  completed: boolean;
}

export interface Complaint {
  complaintId: string;
  citizenId: string;
  citizenName: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  location: string;
  priority: PriorityLevel;
  submissionDate: string;
  status: ComplaintStatus;
  departmentId: string;
  departmentName: string;
  assignedEmployeeId?: string;
  assignedEmployeeName?: string;
  remarks: string;
  resolutionDetails?: string;
  timeline: ComplaintTimelineStep[];
}

export interface ServiceRequest {
  requestId: string;
  citizenId: string;
  citizenName: string;
  serviceCategory: ServiceCategory;
  title: string;
  description: string;
  location: string;
  departmentId: string;
  departmentName: string;
  requestDate: string;
  scheduledDate?: string;
  status: ServiceStatus;
  notes: string;
  history: {
    timestamp: string;
    status: ServiceStatus;
    note: string;
    actor: string;
  }[];
}

export type NotificationType =
  | 'complaint_registered'
  | 'complaint_assigned'
  | 'status_updated'
  | 'complaint_resolved'
  | 'employee_registered'
  | 'service_created';

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  targetModule?: NavModule;
  referenceId?: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  detail: string;
  actor: string;
  timestamp: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  title: string;
  departmentId?: string;
  departmentName?: string;
  citizenId?: string;
  phone: string;
  officeOrCity: string;
}

export interface SystemSettings {
  municipalityName: string;
  portalTagline: string;
  autoAssignByCategory: boolean;
  emailAlerts: boolean;
  escalationAlerts: boolean;
  dailyDigest: boolean;
  compactTables: boolean;
  defaultPriority: PriorityLevel;
}

export type NavModule =
  | 'overview'
  | 'citizens'
  | 'complaints'
  | 'register-complaint'
  | 'complaint-details'
  | 'departments'
  | 'staff'
  | 'public-services'
  | 'tracking'
  | 'reports'
  | 'notifications'
  | 'settings'
  | 'profile';
