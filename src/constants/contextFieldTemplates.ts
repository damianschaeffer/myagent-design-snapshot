// Context field templates organized by category and priority
// Based on analysis of 56 agents' actual usage patterns

export interface ContextFieldTemplate {
  key: string;
  label: string;
  category: string;
  priority: number; // Lower = higher priority
}

export const CONTEXT_FIELD_TEMPLATES: ContextFieldTemplate[] = [
  // === CONTACT INFORMATION (Highest Priority) ===
  { key: 'customer_name', label: 'Full Name', category: 'Contact', priority: 1 },
  { key: 'customer_phone', label: 'Phone', category: 'Contact', priority: 2 },
  { key: 'customer_email', label: 'Email', category: 'Contact', priority: 3 },
  { key: 'company_name', label: 'Company Name', category: 'Contact', priority: 4 },
  { key: 'customer_address', label: 'Address', category: 'Contact', priority: 5 },
  { key: 'city', label: 'City', category: 'Contact', priority: 6 },
  { key: 'state', label: 'State', category: 'Contact', priority: 7 },
  { key: 'zip_code', label: 'Zip Code', category: 'Contact', priority: 8 },
  { key: 'preferred_contact', label: 'Preferred Contact Method', category: 'Contact', priority: 9 },

  // === SCHEDULING ===
  { key: 'appointment_datetime', label: 'Appointment Date/Time', category: 'Scheduling', priority: 10 },
  { key: 'consultation_datetime', label: 'Consultation Date/Time', category: 'Scheduling', priority: 11 },
  { key: 'callback_time', label: 'Callback Time', category: 'Scheduling', priority: 12 },
  { key: 'preferred_datetime', label: 'Preferred Date/Time', category: 'Scheduling', priority: 13 },
  { key: 'availability', label: 'Availability', category: 'Scheduling', priority: 14 },
  { key: 'time_zone', label: 'Time Zone', category: 'Scheduling', priority: 15 },
  { key: 'event_date', label: 'Event Date', category: 'Scheduling', priority: 16 },
  { key: 'checkin_date', label: 'Check-in Date', category: 'Scheduling', priority: 17 },
  { key: 'checkout_date', label: 'Check-out Date', category: 'Scheduling', priority: 18 },

  // === SERVICE DETAILS ===
  { key: 'service_type', label: 'Service Type', category: 'Service', priority: 20 },
  { key: 'issue_type', label: 'Issue Type', category: 'Service', priority: 21 },
  { key: 'issue_description', label: 'Issue Description', category: 'Service', priority: 22 },
  { key: 'project_type', label: 'Project Type', category: 'Service', priority: 23 },
  { key: 'service_address', label: 'Service Address', category: 'Service', priority: 24 },
  { key: 'property_address', label: 'Property Address', category: 'Service', priority: 25 },
  { key: 'urgency_level', label: 'Urgency Level', category: 'Service', priority: 26 },
  { key: 'special_requests', label: 'Special Requests', category: 'Service', priority: 27 },
  { key: 'special_notes', label: 'Special Notes', category: 'Service', priority: 28 },

  // === BUSINESS / ACCOUNT ===
  { key: 'business_type', label: 'Business Type', category: 'Business', priority: 30 },
  { key: 'account_number', label: 'Account Number', category: 'Business', priority: 31 },
  { key: 'account_type', label: 'Account Type', category: 'Business', priority: 32 },
  { key: 'budget_range', label: 'Budget Range', category: 'Business', priority: 33 },
  { key: 'referral_source', label: 'How Did You Hear About Us', category: 'Business', priority: 34 },
  { key: 'website_url', label: 'Website URL', category: 'Business', priority: 35 },

  // === EVENT / HOSPITALITY ===
  { key: 'event_type', label: 'Event Type', category: 'Event', priority: 40 },
  { key: 'guest_count', label: 'Number of Guests', category: 'Event', priority: 41 },
  { key: 'party_size', label: 'Party Size', category: 'Event', priority: 42 },
  { key: 'venue_preference', label: 'Venue Preference', category: 'Event', priority: 43 },
  { key: 'catering_needs', label: 'Catering Needs', category: 'Event', priority: 44 },
  { key: 'confirmation_number', label: 'Confirmation Number', category: 'Event', priority: 45 },

  // === HEALTHCARE / PATIENT ===
  { key: 'patient_name', label: 'Patient Name', category: 'Healthcare', priority: 50 },
  { key: 'patient_phone', label: 'Patient Phone', category: 'Healthcare', priority: 51 },
  { key: 'patient_email', label: 'Patient Email', category: 'Healthcare', priority: 52 },
  { key: 'date_of_birth', label: 'Date of Birth', category: 'Healthcare', priority: 53 },
  { key: 'insurance_provider', label: 'Insurance Provider', category: 'Healthcare', priority: 54 },
  { key: 'policy_number', label: 'Policy Number', category: 'Healthcare', priority: 55 },
  { key: 'symptoms', label: 'Symptoms', category: 'Healthcare', priority: 56 },
  { key: 'condition_area', label: 'Area of Concern', category: 'Healthcare', priority: 57 },
  { key: 'medical_history', label: 'Medical History', category: 'Healthcare', priority: 58 },

  // === AUTOMOTIVE ===
  { key: 'vehicle_make', label: 'Vehicle Make', category: 'Automotive', priority: 60 },
  { key: 'vehicle_model', label: 'Vehicle Model', category: 'Automotive', priority: 61 },
  { key: 'vehicle_year', label: 'Vehicle Year', category: 'Automotive', priority: 62 },
  { key: 'vin_number', label: 'VIN Number', category: 'Automotive', priority: 63 },
  { key: 'license_plate', label: 'License Plate', category: 'Automotive', priority: 64 },
  { key: 'mileage', label: 'Current Mileage', category: 'Automotive', priority: 65 },

  // === REAL ESTATE ===
  { key: 'property_type', label: 'Property Type', category: 'Real Estate', priority: 70 },
  { key: 'bedrooms', label: 'Number of Bedrooms', category: 'Real Estate', priority: 71 },
  { key: 'bathrooms', label: 'Number of Bathrooms', category: 'Real Estate', priority: 72 },
  { key: 'square_footage', label: 'Square Footage', category: 'Real Estate', priority: 73 },
  { key: 'price_range', label: 'Price Range', category: 'Real Estate', priority: 74 },
  { key: 'move_in_date', label: 'Move-in Date', category: 'Real Estate', priority: 75 },
  { key: 'listing_id', label: 'Listing ID', category: 'Real Estate', priority: 76 },

  // === LEGAL / INSURANCE ===
  { key: 'case_type', label: 'Case Type', category: 'Legal', priority: 80 },
  { key: 'case_summary', label: 'Case Summary', category: 'Legal', priority: 81 },
  { key: 'incident_date', label: 'Date of Incident', category: 'Legal', priority: 82 },
  { key: 'claim_number', label: 'Claim Number', category: 'Legal', priority: 83 },
  { key: 'coverage_needs', label: 'Coverage Needs', category: 'Legal', priority: 84 },
  { key: 'amount_involved', label: 'Amount Involved', category: 'Legal', priority: 85 },

  // === EDUCATION ===
  { key: 'student_name', label: 'Student Name', category: 'Education', priority: 90 },
  { key: 'student_email', label: 'Student Email', category: 'Education', priority: 91 },
  { key: 'academic_level', label: 'Academic Level', category: 'Education', priority: 92 },
  { key: 'subject_interest', label: 'Subject Interest', category: 'Education', priority: 93 },
  { key: 'proficiency_level', label: 'Current Level', category: 'Education', priority: 94 },
  { key: 'learning_goals', label: 'Learning Goals', category: 'Education', priority: 95 },

  // === TRAVEL ===
  { key: 'traveler_name', label: 'Traveler Name', category: 'Travel', priority: 100 },
  { key: 'traveler_email', label: 'Traveler Email', category: 'Travel', priority: 101 },
  { key: 'traveler_phone', label: 'Traveler Phone', category: 'Travel', priority: 102 },
  { key: 'destination', label: 'Destination', category: 'Travel', priority: 103 },
  { key: 'departure_date', label: 'Departure Date', category: 'Travel', priority: 104 },
  { key: 'return_date', label: 'Return Date', category: 'Travel', priority: 105 },
  { key: 'cabin_preference', label: 'Cabin Preference', category: 'Travel', priority: 106 },
  { key: 'passport_number', label: 'Passport Number', category: 'Travel', priority: 107 },

  // === PERSONAL / LIFESTYLE ===
  { key: 'style_preference', label: 'Style Preference', category: 'Personal', priority: 110 },
  { key: 'dietary_restrictions', label: 'Dietary Restrictions', category: 'Personal', priority: 111 },
  { key: 'allergies', label: 'Allergies', category: 'Personal', priority: 112 },
  { key: 'coaching_focus', label: 'Coaching Focus', category: 'Personal', priority: 113 },
  { key: 'fitness_goals', label: 'Fitness Goals', category: 'Personal', priority: 114 },
  { key: 'language_preference', label: 'Language Preference', category: 'Personal', priority: 115 },

  // === TECH / IT ===
  { key: 'device_type', label: 'Device Type', category: 'Tech', priority: 120 },
  { key: 'operating_system', label: 'Operating System', category: 'Tech', priority: 121 },
  { key: 'software_version', label: 'Software Version', category: 'Tech', priority: 122 },
  { key: 'error_message', label: 'Error Message', category: 'Tech', priority: 123 },
  { key: 'ticket_number', label: 'Ticket Number', category: 'Tech', priority: 124 },
  { key: 'tech_appointment', label: 'Tech Visit Date/Time', category: 'Tech', priority: 125 },

  // === SYSTEM (Auto-captured) ===
  { key: 'engagement_sentiment', label: 'Sentiment', category: 'System', priority: 200 },
];

// Get unique categories
export const CONTEXT_FIELD_CATEGORIES = [...new Set(CONTEXT_FIELD_TEMPLATES.map(t => t.category))];

// Get templates by category
export const getTemplatesByCategory = (category: string) => 
  CONTEXT_FIELD_TEMPLATES.filter(t => t.category === category).sort((a, b) => a.priority - b.priority);

// Get most common fields (top 15)
export const COMMON_CONTEXT_FIELDS = CONTEXT_FIELD_TEMPLATES
  .filter(t => t.priority <= 28)
  .sort((a, b) => a.priority - b.priority);
