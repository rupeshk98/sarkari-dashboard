export interface JobPost {
  id: string;
  title: string;
  slug: string;
  education: string;
  category: string;
  state: string;
  totalPosts: number;
  ageLimit: string;
  qualification: string;
  applicationFee: string;
  salary: string;
  lastDate: string;
  status: 'Apply Online' | 'Closing Soon' | 'NEW' | 'OUT' | 'PDF' | 'DATE' | 'ALERT' | 'SOON' | 'STARTED' | (string & {});
  notificationDate: string;
  onlineFormStart: string;
  admitCard: string;
  examDate: string;
  resultDate?: string;
  selectionProcess: string;
  howToApply: string;
  applyLink: string;
  notificationPdf: string;
  syllabusPdf: string;
  views: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdmitCard {
  id: string;
  title: string;
  slug: string;
  examDate: string;
  status: 'NEW' | 'OUT' | 'DATE' | 'SOON';
  downloadLink: string;
  views: number;
  createdAt: string;
  updatedAt: string;
}

export interface Result {
  id: string;
  title: string;
  slug: string;
  resultDate: string;
  status: 'OUT' | '';
  resultLink: string;
  cutOffMarks?: string;
  views: number;
  createdAt: string;
  updatedAt: string;
}

export interface Syllabus {
  id: string;
  title: string;
  slug: string;
  examType: string;
  status: 'PDF' | '';
  pdfLink: string;
  views: number;
  createdAt: string;
  updatedAt: string;
}

export interface AnswerKey {
  id: string;
  title: string;
  slug: string;
  examDate: string;
  status: 'OUT' | '';
  downloadLink: string;
  views: number;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string;
  jobCount: number;
  description: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface State {
  id: string;
  name: string;
  slug: string;
  code: string;
  jobCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Subscriber {
  id: string;
  email: string;
  name: string;
  phone: string;
  state: string;
  category: string;
  education: string;
  isActive: boolean;
  subscribedAt: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  details: string;
  performedBy: string;
  performedAt: string;
}

export const jobPosts: JobPost[] = [
  {
    id: '1',
    title: 'LIC HFL Junior Assistant Recruitment 2026',
    slug: 'lic-hfl-junior-assistant-recruitment-2026',
    education: 'Any Graduate',
    category: 'Bank',
    state: 'All India',
    totalPosts: 180,
    ageLimit: '21-28 Years',
    qualification: 'Graduate in any discipline from recognized University',
    applicationFee: 'Rs. 500/- + GST',
    salary: 'Rs. 28,000 - 35,000/- per month',
    lastDate: '2026-05-30',
    status: 'NEW',
    notificationDate: '2026-04-20',
    onlineFormStart: '2026-04-25',
    admitCard: 'June 2026',
    examDate: 'June 2026',
    selectionProcess: 'Online Examination followed by Interview',
    howToApply: 'Visit LIC HFL official website. Register with email and mobile. Fill application form, upload photo and documents. Pay fee online.',
    applyLink: '#',
    notificationPdf: '#',
    syllabusPdf: '#',
    views: 45230,
    createdAt: '2026-04-20T10:00:00Z',
    updatedAt: '2026-04-25T14:30:00Z',
  },
  {
    id: '2',
    title: 'RBI JE Recruitment 2026',
    slug: 'rbi-je-recruitment-2026',
    education: 'Diploma',
    category: 'Bank',
    state: 'All India',
    totalPosts: 45,
    ageLimit: '20-30 Years',
    qualification: 'B.Tech/B.E in Civil/Electrical Engineering',
    applicationFee: 'Rs. 600/-',
    salary: 'Rs. 35,000 - 65,000/- per month',
    lastDate: '2026-06-15',
    status: 'NEW',
    notificationDate: '2026-04-15',
    onlineFormStart: '2026-05-01',
    admitCard: 'July 2026',
    examDate: 'July 2026',
    selectionProcess: 'Online Test + Interview',
    howToApply: 'Apply online through RBI official website.',
    applyLink: '#',
    notificationPdf: '#',
    syllabusPdf: '#',
    views: 38560,
    createdAt: '2026-04-15T09:00:00Z',
    updatedAt: '2026-05-01T11:00:00Z',
  },
  {
    id: '3',
    title: 'SSC Selection Post Phase 14 Vacancy 2026',
    slug: 'ssc-selection-post-phase-14-vacancy-2026',
    education: '10th Pass',
    category: 'SSC',
    state: 'All India',
    totalPosts: 1500,
    ageLimit: '18-30 Years',
    qualification: '10th/12th/Graduate as per post',
    applicationFee: 'Rs. 100/-',
    salary: 'Rs. 18,000 - 63,000/- per month',
    lastDate: '2026-06-30',
    status: 'NEW',
    notificationDate: '2026-04-25',
    onlineFormStart: '2026-05-01',
    admitCard: 'August 2026',
    examDate: 'August-September 2026',
    selectionProcess: 'Computer Based Test + Skill Test',
    howToApply: 'Apply online through SSC official website.',
    applyLink: '#',
    notificationPdf: '#',
    syllabusPdf: '#',
    views: 125800,
    createdAt: '2026-04-25T08:00:00Z',
    updatedAt: '2026-05-01T09:30:00Z',
  },
  {
    id: '4',
    title: 'Patna High Court Computer Operator-cum-Typist Vacancy',
    slug: 'patna-high-court-computer-operator-cum-typist-vacancy',
    education: 'Any Graduate',
    category: 'UPSC',
    state: 'Bihar',
    totalPosts: 85,
    ageLimit: '18-37 Years',
    qualification: 'Graduate with Computer Diploma',
    applicationFee: 'Rs. 750/-',
    salary: 'Rs. 25,000 - 40,000/- per month',
    lastDate: '2026-05-20',
    status: 'NEW',
    notificationDate: '2026-04-28',
    onlineFormStart: '2026-05-01',
    admitCard: 'June 2026',
    examDate: 'July 2026',
    selectionProcess: 'Written Test + Typing Test',
    howToApply: 'Apply online through Patna High Court website.',
    applyLink: '#',
    notificationPdf: '#',
    syllabusPdf: '#',
    views: 28500,
    createdAt: '2026-04-28T10:00:00Z',
    updatedAt: '2026-05-01T12:00:00Z',
  },
  {
    id: '5',
    title: 'MPPCB AE Environment Recruitment 2026',
    slug: 'mppcb-ae-environment-recruitment-2026',
    education: 'B.Tech/B.E',
    category: 'Engineering',
    state: 'Madhya Pradesh',
    totalPosts: 32,
    ageLimit: '21-40 Years',
    qualification: 'B.Tech in Environmental Engineering',
    applicationFee: 'Rs. 500/-',
    salary: 'Rs. 56,100 - 1,77,500/- per month',
    lastDate: '2026-06-10',
    status: 'NEW',
    notificationDate: '2026-04-30',
    onlineFormStart: '2026-05-05',
    admitCard: 'July 2026',
    examDate: 'July 2026',
    selectionProcess: 'Online Exam + Interview',
    howToApply: 'Apply online through MPOnline portal.',
    applyLink: '#',
    notificationPdf: '#',
    syllabusPdf: '#',
    views: 15600,
    createdAt: '2026-04-30T09:00:00Z',
    updatedAt: '2026-05-05T10:00:00Z',
  },
  {
    id: '6',
    title: 'Chandigarh Clerk and Steno Recruitment 2026',
    slug: 'chandigarh-clerk-and-steno-recruitment-2026',
    education: 'Any Graduate',
    category: 'UPSC',
    state: 'Chandigarh',
    totalPosts: 120,
    ageLimit: '18-37 Years',
    qualification: 'Graduate with Typing Speed',
    applicationFee: 'Rs. 800/-',
    salary: 'Rs. 19,900 - 63,200/- per month',
    lastDate: '2026-06-05',
    status: 'NEW',
    notificationDate: '2026-05-01',
    onlineFormStart: '2026-05-10',
    admitCard: 'July 2026',
    examDate: 'August 2026',
    selectionProcess: 'Written Exam + Typing Test/Steno Test',
    howToApply: 'Apply online through Chandigarh Administration website.',
    applyLink: '#',
    notificationPdf: '#',
    syllabusPdf: '#',
    views: 22400,
    createdAt: '2026-05-01T08:00:00Z',
    updatedAt: '2026-05-10T09:00:00Z',
  },
  {
    id: '7',
    title: 'CRPF Constable Tradesman Recruitment 2026',
    slug: 'crpf-constable-tradesman-recruitment-2026',
    education: '10th Pass',
    category: 'Police/Defence',
    state: 'All India',
    totalPosts: 4000,
    ageLimit: '18-25 Years',
    qualification: '10th Pass with ITI in relevant trade',
    applicationFee: 'Rs. 100/-',
    salary: 'Rs. 21,700 - 69,100/- per month',
    lastDate: '2026-07-15',
    status: 'NEW',
    notificationDate: '2026-05-05',
    onlineFormStart: '2026-05-15',
    admitCard: 'August 2026',
    examDate: 'September 2026',
    selectionProcess: 'PET/PST + Written Exam + Trade Test + Medical',
    howToApply: 'Apply online through SSC official website.',
    applyLink: '#',
    notificationPdf: '#',
    syllabusPdf: '#',
    views: 256000,
    createdAt: '2026-05-05T10:00:00Z',
    updatedAt: '2026-05-15T11:00:00Z',
  },
  {
    id: '8',
    title: 'MPESB Nursing Officer and Sister Tutor Vacancy 2026',
    slug: 'mpesb-nursing-officer-and-sister-tutor-vacancy-2026',
    education: 'Any Graduate',
    category: 'Medical',
    state: 'Madhya Pradesh',
    totalPosts: 250,
    ageLimit: '21-40 Years',
    qualification: 'B.Sc Nursing with Registration',
    applicationFee: 'Rs. 500/-',
    salary: 'Rs. 25,300 - 80,500/- per month',
    lastDate: '2026-06-20',
    status: 'NEW',
    notificationDate: '2026-05-01',
    onlineFormStart: '2026-05-05',
    admitCard: 'July 2026',
    examDate: 'August 2026',
    selectionProcess: 'Online Exam + Interview',
    howToApply: 'Apply online through MPOnline portal.',
    applyLink: '#',
    notificationPdf: '#',
    syllabusPdf: '#',
    views: 32500,
    createdAt: '2026-05-01T09:00:00Z',
    updatedAt: '2026-05-05T10:30:00Z',
  },
  {
    id: '9',
    title: 'UPSSSC Excise Constable Recruitment 2026',
    slug: 'upsssc-excise-constable-recruitment-2026',
    education: '12th Pass',
    category: 'Police/Defence',
    state: 'Uttar Pradesh',
    totalPosts: 500,
    ageLimit: '18-25 Years',
    qualification: '12th Pass',
    applicationFee: 'Rs. 25/-',
    salary: 'Rs. 21,700 - 69,100/- per month',
    lastDate: '2026-07-01',
    status: 'NEW',
    notificationDate: '2026-05-10',
    onlineFormStart: '2026-05-15',
    admitCard: 'August 2026',
    examDate: 'September 2026',
    selectionProcess: 'PET + Written Exam + Medical',
    howToApply: 'Apply online through UPSSSC official website.',
    applyLink: '#',
    notificationPdf: '#',
    syllabusPdf: '#',
    views: 98500,
    createdAt: '2026-05-10T08:00:00Z',
    updatedAt: '2026-05-15T09:00:00Z',
  },
  {
    id: '10',
    title: 'BTSC Lab Assistant Recruitment 2026',
    slug: 'btsc-lab-assistant-recruitment-2026',
    education: 'Diploma',
    category: 'Medical',
    state: 'Bihar',
    totalPosts: 150,
    ageLimit: '18-37 Years',
    qualification: '12th with Science + Diploma in Lab Technology',
    applicationFee: 'Rs. 750/-',
    salary: 'Rs. 19,900 - 63,200/- per month',
    lastDate: '2026-06-15',
    status: 'NEW',
    notificationDate: '2026-05-01',
    onlineFormStart: '2026-05-10',
    admitCard: 'July 2026',
    examDate: 'August 2026',
    selectionProcess: 'Written Exam + Document Verification',
    howToApply: 'Apply online through BTSC official website.',
    applyLink: '#',
    notificationPdf: '#',
    syllabusPdf: '#',
    views: 18900,
    createdAt: '2026-05-01T10:00:00Z',
    updatedAt: '2026-05-10T11:00:00Z',
  },
  {
    id: '11',
    title: 'UPSC Scientist B Recruitment 2026',
    slug: 'upsc-scientist-b-recruitment-2026',
    education: 'Post Graduate',
    category: 'UPSC',
    state: 'All India',
    totalPosts: 46,
    ageLimit: 'Max 35 Years',
    qualification: 'Master\'s Degree in Science / Bachelor\'s Degree in Engineering',
    applicationFee: 'Rs. 25/-',
    salary: 'Rs. 56,100 - 1,77,500/- per month',
    lastDate: '2026-06-12',
    status: 'NEW',
    notificationDate: '2026-05-22',
    onlineFormStart: '2026-05-23',
    admitCard: 'To be announced',
    examDate: 'To be announced',
    selectionProcess: 'Shortlisting + Test/Interview',
    howToApply: 'Apply online through UPSC official website.',
    applyLink: 'https://upsconline.nic.in/',
    notificationPdf: 'https://upsc.gov.in/',
    syllabusPdf: 'https://upsc.gov.in/',
    views: 1250,
    createdAt: '2026-05-22T10:00:00Z',
    updatedAt: '2026-05-23T11:00:00Z',
  },
];

export const admitCards: AdmitCard[] = [
  {
    id: '11',
    title: 'UPSC CSE Prelims Admit Card 2026',
    slug: 'upsc-cse-prelims-admit-card-2026',
    examDate: '2026-06-25',
    status: 'OUT',
    downloadLink: 'https://upsconline.nic.in/',
    views: 1250,
    createdAt: '2026-05-28T10:00:00Z',
    updatedAt: '2026-05-28T10:00:00Z',
  },
  {
    id: '1',
    title: 'UP Home Guard Exam City 2026',
    slug: 'up-home-guard-exam-city-2026',
    examDate: '2026-05-25',
    status: 'OUT',
    downloadLink: '#',
    views: 45200,
    createdAt: '2026-05-10T10:00:00Z',
    updatedAt: '2026-05-10T10:00:00Z',
  },
  {
    id: '2',
    title: 'NCHM JEE 2026 Exam City',
    slug: 'nchm-jee-2026-exam-city',
    examDate: '2026-05-28',
    status: 'OUT',
    downloadLink: '#',
    views: 38500,
    createdAt: '2026-05-08T09:00:00Z',
    updatedAt: '2026-05-08T09:00:00Z',
  },
  {
    id: '3',
    title: 'Bihar Vidhan Parishad LDC, DEO Admit Card 2026',
    slug: 'bihar-vidhan-parishad-ldc-deo-admit-card-2026',
    examDate: '2026-06-05',
    status: 'OUT',
    downloadLink: '#',
    views: 18200,
    createdAt: '2026-05-05T10:00:00Z',
    updatedAt: '2026-05-05T10:00:00Z',
  },
  {
    id: '4',
    title: 'RMS Admission Joining Letters 2026',
    slug: 'rms-admission-joining-letters-2026',
    examDate: '2026-06-01',
    status: 'NEW',
    downloadLink: '#',
    views: 12800,
    createdAt: '2026-05-12T08:00:00Z',
    updatedAt: '2026-05-12T08:00:00Z',
  },
  {
    id: '5',
    title: 'JSSC Paramedical Staff Rejection List 2026',
    slug: 'jssc-paramedical-staff-rejection-list-2026',
    examDate: '2026-06-10',
    status: 'NEW',
    downloadLink: '#',
    views: 8900,
    createdAt: '2026-05-11T09:00:00Z',
    updatedAt: '2026-05-11T09:00:00Z',
  },
  {
    id: '6',
    title: 'BPSC 71st Mains Admit Card 2026',
    slug: 'bpsc-71st-mains-admit-card-2026',
    examDate: '2026-06-15',
    status: 'OUT',
    downloadLink: '#',
    views: 35600,
    createdAt: '2026-05-01T10:00:00Z',
    updatedAt: '2026-05-01T10:00:00Z',
  },
  {
    id: '7',
    title: 'MPPSC State Service Exam SSE Admit Card 2026',
    slug: 'mppsc-state-service-exam-sse-admit-card-2026',
    examDate: '2026-06-20',
    status: 'NEW',
    downloadLink: '#',
    views: 22400,
    createdAt: '2026-05-10T08:00:00Z',
    updatedAt: '2026-05-10T08:00:00Z',
  },
  {
    id: '8',
    title: 'MPPSC State Forest Service Exam SFS Admit Card 2026',
    slug: 'mppsc-state-forest-service-exam-sfs-admit-card-2026',
    examDate: '2026-06-20',
    status: 'NEW',
    downloadLink: '#',
    views: 15600,
    createdAt: '2026-05-10T09:00:00Z',
    updatedAt: '2026-05-10T09:00:00Z',
  },
  {
    id: '9',
    title: 'HSSC Constable & Forest Guard PMT Admit Card 2026',
    slug: 'hssc-constable-forest-guard-pmt-admit-card-2026',
    examDate: '2026-06-25',
    status: 'DATE',
    downloadLink: '#',
    views: 28900,
    createdAt: '2026-05-08T10:00:00Z',
    updatedAt: '2026-05-08T10:00:00Z',
  },
  {
    id: '10',
    title: 'Bihar Vidhan Parishad Security Guard Physical Admit Card 2026',
    slug: 'bihar-vidhan-parishad-security-guard-physical-admit-card-2026',
    examDate: '2026-06-08',
    status: 'NEW',
    downloadLink: '#',
    views: 11200,
    createdAt: '2026-05-12T09:00:00Z',
    updatedAt: '2026-05-12T09:00:00Z',
  },
];

export const results: Result[] = [
  {
    id: '1',
    title: 'BRLPS JEEVIKA Result & Cut Off 2026',
    slug: 'brlps-jeevika-result-cut-off-2026',
    resultDate: '2026-05-10',
    status: 'OUT',
    resultLink: '#',
    cutOffMarks: 'General: 65, OBC: 62, SC: 58, ST: 55',
    views: 32500,
    createdAt: '2026-05-10T10:00:00Z',
    updatedAt: '2026-05-10T10:00:00Z',
  },
  {
    id: '2',
    title: 'HSSC Constable Shortlisted Candidates List For PMT 2026',
    slug: 'hssc-constable-shortlisted-candidates-list-for-pmt-2026',
    resultDate: '2026-05-08',
    status: '',
    resultLink: '#',
    views: 28500,
    createdAt: '2026-05-08T09:00:00Z',
    updatedAt: '2026-05-08T09:00:00Z',
  },
  {
    id: '3',
    title: 'AIIMS NORCET 10th Result 2026',
    slug: 'aiims-norcet-10th-result-2026',
    resultDate: '2026-05-05',
    status: 'OUT',
    resultLink: '#',
    views: 42500,
    createdAt: '2026-05-05T10:00:00Z',
    updatedAt: '2026-05-05T10:00:00Z',
  },
  {
    id: '4',
    title: 'BHU School Admission E-Lottery Result 2026',
    slug: 'bhu-school-admission-e-lottery-result-2026',
    resultDate: '2026-05-12',
    status: '',
    resultLink: '#',
    views: 18200,
    createdAt: '2026-05-12T08:00:00Z',
    updatedAt: '2026-05-12T08:00:00Z',
  },
  {
    id: '5',
    title: 'CBSE Class 10th Results 2026',
    slug: 'cbse-class-10th-results-2026',
    resultDate: '2026-05-15',
    status: 'OUT',
    resultLink: '#',
    views: 156000,
    createdAt: '2026-05-15T10:00:00Z',
    updatedAt: '2026-05-15T10:00:00Z',
  },
  {
    id: '6',
    title: 'MP Board Class 10th and 12th Result 2026',
    slug: 'mp-board-class-10th-and-12th-result-2026',
    resultDate: '2026-05-15',
    status: 'OUT',
    resultLink: '#',
    views: 98500,
    createdAt: '2026-05-15T09:00:00Z',
    updatedAt: '2026-05-15T09:00:00Z',
  },
  {
    id: '7',
    title: 'Bihar Board 12th Result 2026',
    slug: 'bihar-board-12th-result-2026',
    resultDate: '2026-05-20',
    status: 'OUT',
    resultLink: '#',
    views: 125000,
    createdAt: '2026-05-20T10:00:00Z',
    updatedAt: '2026-05-20T10:00:00Z',
  },
  {
    id: '8',
    title: 'CG TET Result 2026',
    slug: 'cg-tet-result-2026',
    resultDate: '2026-05-18',
    status: '',
    resultLink: '#',
    views: 42500,
    createdAt: '2026-05-18T09:00:00Z',
    updatedAt: '2026-05-18T09:00:00Z',
  },
  {
    id: '9',
    title: 'UPSC Civil Services Main Result 2026',
    slug: 'upsc-civil-services-main-result-2026',
    resultDate: '2026-05-25',
    status: 'OUT',
    resultLink: '#',
    views: 86500,
    createdAt: '2026-05-25T10:00:00Z',
    updatedAt: '2026-05-25T10:00:00Z',
  },
  {
    id: '10',
    title: 'IBPS PO XII Mains Result 2026',
    slug: 'ibps-po-xii-mains-result-2026',
    resultDate: '2026-05-22',
    status: 'OUT',
    resultLink: '#',
    views: 52400,
    createdAt: '2026-05-22T09:00:00Z',
    updatedAt: '2026-05-22T09:00:00Z',
  },
];

export const syllabus: Syllabus[] = [
  {
    id: '1',
    title: 'CRPF Constable Tradesman Syllabus 2026',
    slug: 'crpf-constable-tradesman-syllabus-2026',
    examType: 'Written + Trade Test',
    status: 'PDF',
    pdfLink: '#',
    views: 85200,
    createdAt: '2026-05-05T10:00:00Z',
    updatedAt: '2026-05-05T10:00:00Z',
  },
  {
    id: '2',
    title: 'RRB ALP Syllabus 2026',
    slug: 'rrb-alp-syllabus-2026',
    examType: 'CBT Stage 1 + CBT Stage 2',
    status: 'PDF',
    pdfLink: '#',
    views: 125000,
    createdAt: '2026-04-20T09:00:00Z',
    updatedAt: '2026-04-20T09:00:00Z',
  },
  {
    id: '3',
    title: 'RBI Grade B Syllabus 2026',
    slug: 'rbi-grade-b-syllabus-2026',
    examType: 'Phase 1 + Phase 2 + Interview',
    status: '',
    pdfLink: '#',
    views: 42500,
    createdAt: '2026-05-01T10:00:00Z',
    updatedAt: '2026-05-01T10:00:00Z',
  },
  {
    id: '4',
    title: 'RSSB Forest Guard and Forester Syllabus 2026',
    slug: 'rssb-forest-guard-and-forester-syllabus-2026',
    examType: 'Written Exam',
    status: '',
    pdfLink: '#',
    views: 28500,
    createdAt: '2026-05-10T09:00:00Z',
    updatedAt: '2026-05-10T09:00:00Z',
  },
  {
    id: '5',
    title: 'UPSSSC Lower PCS Syllabus 2026',
    slug: 'upsssc-lower-pcs-syllabus-2026',
    examType: 'Written Exam + Interview',
    status: '',
    pdfLink: '#',
    views: 35600,
    createdAt: '2026-05-05T10:00:00Z',
    updatedAt: '2026-05-05T10:00:00Z',
  },
  {
    id: '6',
    title: 'MP PAT Syllabus 2026',
    slug: 'mp-pat-syllabus-2026',
    examType: 'Entrance Exam',
    status: '',
    pdfLink: '#',
    views: 15200,
    createdAt: '2026-04-25T09:00:00Z',
    updatedAt: '2026-04-25T09:00:00Z',
  },
  {
    id: '7',
    title: 'NABARD Development Assistant Syllabus 2026',
    slug: 'nabard-development-assistant-syllabus-2026',
    examType: 'Prelims + Mains',
    status: '',
    pdfLink: '#',
    views: 18500,
    createdAt: '2026-05-01T10:00:00Z',
    updatedAt: '2026-05-01T10:00:00Z',
  },
  {
    id: '8',
    title: 'UPTET Syllabus 2026',
    slug: 'uptet-syllabus-2026',
    examType: 'Paper 1 + Paper 2',
    status: '',
    pdfLink: '#',
    views: 42500,
    createdAt: '2026-05-10T09:00:00Z',
    updatedAt: '2026-05-10T09:00:00Z',
  },
  {
    id: '9',
    title: 'SSC CGL Tier 2 Syllabus 2026',
    slug: 'ssc-cgl-tier-2-syllabus-2026',
    examType: 'Tier 2 CBT',
    status: 'PDF',
    pdfLink: '#',
    views: 98500,
    createdAt: '2026-05-01T10:00:00Z',
    updatedAt: '2026-05-01T10:00:00Z',
  },
  {
    id: '10',
    title: 'BPSC 71st Combined Syllabus 2026',
    slug: 'bpsc-71st-combined-syllabus-2026',
    examType: 'Prelims + Mains + Interview',
    status: 'PDF',
    pdfLink: '#',
    views: 35200,
    createdAt: '2026-04-15T09:00:00Z',
    updatedAt: '2026-04-15T09:00:00Z',
  },
];

export const answerKeys: AnswerKey[] = [
  {
    id: '1',
    title: 'RRB NTPC Graduate Level Answer Key 2026',
    slug: 'rrb-ntpc-graduate-level-answer-key-2026',
    examDate: '2026-04-25',
    status: 'OUT',
    downloadLink: '#',
    views: 125000,
    createdAt: '2026-05-01T10:00:00Z',
    updatedAt: '2026-05-01T10:00:00Z',
  },
  {
    id: '2',
    title: 'Indian Air Force Agniveervayu Answer Key 2026',
    slug: 'indian-air-force-agniveervayu-answer-key-2026',
    examDate: '2026-04-20',
    status: '',
    downloadLink: '#',
    views: 45200,
    createdAt: '2026-04-25T09:00:00Z',
    updatedAt: '2026-04-25T09:00:00Z',
  },
  {
    id: '3',
    title: 'JSSC ANM Answer Key 2026',
    slug: 'jssc-anm-answer-key-2026',
    examDate: '2026-04-28',
    status: '',
    downloadLink: '#',
    views: 18200,
    createdAt: '2026-05-01T10:00:00Z',
    updatedAt: '2026-05-01T10:00:00Z',
  },
  {
    id: '4',
    title: 'UPSSSC Stenographer Revised Answer Key 2026',
    slug: 'upsssc-stenographer-revised-answer-key-2026',
    examDate: '2026-04-15',
    status: '',
    downloadLink: '#',
    views: 22400,
    createdAt: '2026-04-20T09:00:00Z',
    updatedAt: '2026-04-20T09:00:00Z',
  },
  {
    id: '5',
    title: 'RRB Technician Grade 1 Answer Key 2026',
    slug: 'rrb-technician-grade-1-answer-key-2026',
    examDate: '2026-04-18',
    status: '',
    downloadLink: '#',
    views: 68500,
    createdAt: '2026-04-22T10:00:00Z',
    updatedAt: '2026-04-22T10:00:00Z',
  },
  {
    id: '6',
    title: 'CG Vyapam Lab Assistant Answer Key 2026',
    slug: 'cg-vyapam-lab-assistant-answer-key-2026',
    examDate: '2026-04-22',
    status: '',
    downloadLink: '#',
    views: 15200,
    createdAt: '2026-04-25T09:00:00Z',
    updatedAt: '2026-04-25T09:00:00Z',
  },
  {
    id: '7',
    title: 'MPESB ASI & HC Computer Answer Key 2026',
    slug: 'mpesb-asi-hc-computer-answer-key-2026',
    examDate: '2026-04-20',
    status: '',
    downloadLink: '#',
    views: 18900,
    createdAt: '2026-04-25T09:00:00Z',
    updatedAt: '2026-04-25T09:00:00Z',
  },
  {
    id: '8',
    title: 'DRDO CEPTAM 11 Answer Key 2026',
    slug: 'drdo-ceptam-11-answer-key-2026',
    examDate: '2026-04-30',
    status: '',
    downloadLink: '#',
    views: 42500,
    createdAt: '2026-05-05T10:00:00Z',
    updatedAt: '2026-05-05T10:00:00Z',
  },
  {
    id: '9',
    title: 'SSC MTS Final Answer Key 2026',
    slug: 'ssc-mts-final-answer-key-2026',
    examDate: '2026-04-10',
    status: 'OUT',
    downloadLink: '#',
    views: 98500,
    createdAt: '2026-04-15T10:00:00Z',
    updatedAt: '2026-04-15T10:00:00Z',
  },
  {
    id: '10',
    title: 'UPSC IES Prelims Answer Key 2026',
    slug: 'upsc-ies-prelims-answer-key-2026',
    examDate: '2026-04-15',
    status: 'OUT',
    downloadLink: '#',
    views: 42500,
    createdAt: '2026-04-20T09:00:00Z',
    updatedAt: '2026-04-20T09:00:00Z',
  },
];

export const categories: Category[] = [
  { id: '1', name: 'Latest Jobs', slug: 'latest-jobs', icon: 'Building2', jobCount: 0, description: 'All India Central and State government recruitment notifications', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '2', name: 'Bank Jobs', slug: 'bank', icon: 'Landmark', jobCount: 0, description: 'Banking and financial sector recruitment (IBPS, SBI, RBI, NABARD)', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '3', name: 'Teaching Jobs', slug: 'teaching', icon: 'BookOpen', jobCount: 0, description: 'Teaching faculty, professor, lecturer, and TET vacancies', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '4', name: 'Railway Jobs', slug: 'railway', icon: 'Train', jobCount: 0, description: 'Indian Railways RRB & RRC recruitment notifications', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '5', name: 'Police & Defence Jobs', slug: 'police-defence', icon: 'Shield', jobCount: 0, description: 'Police and Defence forces recruitment across India', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '6', name: 'Defence Jobs', slug: 'defence', icon: 'Shield', jobCount: 0, description: 'Indian Army, Navy, Air Force, and Coast Guard recruitment', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '7', name: 'Post Office (GDS)', slug: 'post-office', icon: 'Mail', jobCount: 0, description: 'India Post Gramin Dak Sevak (GDS) and Postal Department vacancies', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '8', name: 'Insurance Jobs', slug: 'insurance', icon: 'Coins', jobCount: 0, description: 'LIC, NIACL, GIC, UIIC, and general insurance recruitment', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '9', name: 'PSU Jobs', slug: 'psu', icon: 'Building2', jobCount: 0, description: 'Maharatna & Navratna Public Sector Undertakings recruitment', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '10', name: 'Apprentice Jobs', slug: 'apprentice', icon: 'Wrench', jobCount: 0, description: 'Trade Apprentice, Graduate Apprentice, and ITI/Diploma training', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '11', name: 'Engineering Jobs', slug: 'engineering', icon: 'Briefcase', jobCount: 0, description: 'Engineering and technical government vacancies', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '12', name: 'Medical Jobs', slug: 'medical', icon: 'Stethoscope', jobCount: 0, description: 'Medical officer, doctor, and healthcare professional jobs', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '13', name: 'Nursing Jobs', slug: 'nursing', icon: 'HeartPulse', jobCount: 0, description: 'Staff Nurse, Nursing Officer, CHO, ANM, and GNM positions', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '14', name: 'SSC Jobs', slug: 'ssc', icon: 'FileText', jobCount: 0, description: 'Staff Selection Commission examinations and recruitment', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '15', name: 'UPSC Jobs', slug: 'upsc', icon: 'Globe', jobCount: 0, description: 'UPSC Civil Services, Engineering, and central recruitment', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '16', name: 'Court Jobs', slug: 'court', icon: 'Scale', jobCount: 0, description: 'Supreme Court, High Court, and District Court recruitment', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '17', name: 'Clerk & Steno Jobs', slug: 'clerk', icon: 'FileText', jobCount: 0, description: 'LDC, UDC, Office Assistant, DEO, and Stenographer recruitment', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '18', name: 'Forest Jobs', slug: 'forest', icon: 'Trees', jobCount: 0, description: 'Van Vibhag recruitment for Forest Guard, Forester, and Ranger', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '19', name: 'Agriculture Jobs', slug: 'agriculture', icon: 'Sprout', jobCount: 0, description: 'Krishi Vibhag, ADO, ICAR, and Agriculture Officer vacancies', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '20', name: 'Finance & Accounts', slug: 'finance', icon: 'Coins', jobCount: 0, description: 'Income Tax, GST Inspector, CAG Auditor, and Treasury Officer jobs', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '21', name: 'State PSC Jobs', slug: 'state-psc', icon: 'Landmark', jobCount: 0, description: 'State Public Service Commission exams across 28 states', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '22', name: 'Education', slug: 'education', icon: 'GraduationCap', jobCount: 0, description: 'Education department notifications and entrance exams', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '23', name: 'Indian Army', slug: 'army', icon: 'Award', jobCount: 0, description: 'Indian Army Agniveer Rally and Officer entries', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '24', name: 'Indian Navy', slug: 'navy', icon: 'Anchor', jobCount: 0, description: 'Indian Navy Agniveer and Officer entries', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '25', name: 'Indian Air Force', slug: 'air-force', icon: 'Plane', jobCount: 0, description: 'Indian Air Force Agniveer Vayu and AFCAT recruitment', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '26', name: 'Paramilitary Forces', slug: 'paramilitary', icon: 'Shield', jobCount: 0, description: 'CRPF, BSF, CISF, ITBP, SSB Constable GD and Sub-Inspector recruitment', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
];

export const states: State[] = [
  { id: '1', name: 'Andhra Pradesh', slug: 'andhra-pradesh', code: 'AP', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '2', name: 'Arunachal Pradesh', slug: 'arunachal-pradesh', code: 'AR', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '3', name: 'Assam', slug: 'assam', code: 'AS', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '4', name: 'Bihar', slug: 'bihar', code: 'BR', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '5', name: 'Chhattisgarh', slug: 'chhattisgarh', code: 'CG', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '6', name: 'Goa', slug: 'goa', code: 'GA', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '7', name: 'Gujarat', slug: 'gujarat', code: 'GJ', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '8', name: 'Haryana', slug: 'haryana', code: 'HR', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '9', name: 'Himachal Pradesh', slug: 'himachal-pradesh', code: 'HP', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '10', name: 'Jharkhand', slug: 'jharkhand', code: 'JH', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '11', name: 'Karnataka', slug: 'karnataka', code: 'KA', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '12', name: 'Kerala', slug: 'kerala', code: 'KL', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '13', name: 'Madhya Pradesh', slug: 'madhya-pradesh', code: 'MP', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '14', name: 'Maharashtra', slug: 'maharashtra', code: 'MH', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '15', name: 'Manipur', slug: 'manipur', code: 'MN', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '16', name: 'Meghalaya', slug: 'meghalaya', code: 'ML', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '17', name: 'Mizoram', slug: 'mizoram', code: 'MZ', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '18', name: 'Nagaland', slug: 'nagaland', code: 'NL', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '19', name: 'Odisha', slug: 'odisha', code: 'OD', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '20', name: 'Punjab', slug: 'punjab', code: 'PB', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '21', name: 'Rajasthan', slug: 'rajasthan', code: 'RJ', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '22', name: 'Sikkim', slug: 'sikkim', code: 'SK', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '23', name: 'Tamil Nadu', slug: 'tamil-nadu', code: 'TN', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '24', name: 'Telangana', slug: 'telangana', code: 'TS', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '25', name: 'Tripura', slug: 'tripura', code: 'TR', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '26', name: 'Uttar Pradesh', slug: 'uttar-pradesh', code: 'UP', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '27', name: 'Uttarakhand', slug: 'uttarakhand', code: 'UK', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '28', name: 'West Bengal', slug: 'west-bengal', code: 'WB', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '29', name: 'Andaman & Nicobar Islands', slug: 'andaman-nicobar', code: 'AN', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '30', name: 'Chandigarh', slug: 'chandigarh', code: 'CH', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '31', name: 'Dadra & Nagar Haveli & Daman & Diu', slug: 'dadra-nagar-haveli-daman-diu', code: 'DN', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '32', name: 'Delhi', slug: 'delhi', code: 'DL', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '33', name: 'Jammu & Kashmir', slug: 'jammu-kashmir', code: 'JK', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '34', name: 'Ladakh', slug: 'ladakh', code: 'LA', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '35', name: 'Lakshadweep', slug: 'lakshadweep', code: 'LD', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '36', name: 'Puducherry', slug: 'puducherry', code: 'PY', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' },
  { id: '37', name: 'All India', slug: 'all-india', code: 'IN', jobCount: 0, isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-05-13T00:00:00Z' }
];

export const subscribers: Subscriber[] = [
  { id: '1', email: 'rajesh.kumar@email.com', name: 'Rajesh Kumar', phone: '+91 98765 43210', state: 'Uttar Pradesh', category: 'SSC', education: 'Graduate', isActive: true, subscribedAt: '2026-01-15T10:00:00Z' },
  { id: '2', email: 'priya.singh@email.com', name: 'Priya Singh', phone: '+91 98765 43211', state: 'Bihar', category: 'Bank', education: 'Graduate', isActive: true, subscribedAt: '2026-01-20T09:00:00Z' },
  { id: '3', email: 'amit.sharma@email.com', name: 'Amit Sharma', phone: '+91 98765 43212', state: 'Delhi', category: 'UPSC', education: 'Post Graduate', isActive: true, subscribedAt: '2026-02-01T11:00:00Z' },
  { id: '4', email: 'sneha.gupta@email.com', name: 'Sneha Gupta', phone: '+91 98765 43213', state: 'Madhya Pradesh', category: 'Teaching', education: 'B.Ed', isActive: true, subscribedAt: '2026-02-10T10:00:00Z' },
  { id: '5', email: 'vikram.patel@email.com', name: 'Vikram Patel', phone: '+91 98765 43214', state: 'Gujarat', category: 'Engineering', education: 'B.Tech', isActive: true, subscribedAt: '2026-02-15T09:00:00Z' },
  { id: '6', email: 'neha.verma@email.com', name: 'Neha Verma', phone: '+91 98765 43215', state: 'Uttar Pradesh', category: 'Medical', education: 'B.Sc Nursing', isActive: true, subscribedAt: '2026-03-01T10:00:00Z' },
  { id: '7', email: 'rahul.yadav@email.com', name: 'Rahul Yadav', phone: '+91 98765 43216', state: 'Bihar', category: 'Police/Defence', education: '12th Pass', isActive: true, subscribedAt: '2026-03-05T09:00:00Z' },
  { id: '8', email: 'anita.devi@email.com', name: 'Anita Devi', phone: '+91 98765 43217', state: 'Rajasthan', category: 'Teaching', education: 'B.Ed', isActive: true, subscribedAt: '2026-03-10T11:00:00Z' },
  { id: '9', email: 'suresh.kumar@email.com', name: 'Suresh Kumar', phone: '+91 98765 43218', state: 'Haryana', category: 'Railway', education: 'ITI', isActive: true, subscribedAt: '2026-03-15T10:00:00Z' },
  { id: '10', email: 'pooja.sharma@email.com', name: 'Pooja Sharma', phone: '+91 98765 43219', state: 'Delhi', category: 'Bank', education: 'B.Com', isActive: true, subscribedAt: '2026-03-20T09:00:00Z' },
  { id: '11', email: 'deepak.mishra@email.com', name: 'Deepak Mishra', phone: '+91 98765 43220', state: 'Uttar Pradesh', category: 'SSC', education: 'Graduate', isActive: false, subscribedAt: '2026-01-10T10:00:00Z' },
  { id: '12', email: 'meena.patel@email.com', name: 'Meena Patel', phone: '+91 98765 43221', state: 'Maharashtra', category: 'Medical', education: 'MBBS', isActive: true, subscribedAt: '2026-04-01T09:00:00Z' },
];

export const activityLogs: ActivityLog[] = [
  { id: '1', action: 'CREATE', entity: 'Job', entityId: '1', details: 'Created LIC HFL Junior Assistant Recruitment 2026', performedBy: 'Admin', performedAt: '2026-04-20T10:00:00Z' },
  { id: '2', action: 'CREATE', entity: 'AdmitCard', entityId: '1', details: 'Added UP Home Guard Exam City 2026', performedBy: 'Admin', performedAt: '2026-05-10T10:00:00Z' },
  { id: '3', action: 'UPDATE', entity: 'Job', entityId: '3', details: 'Updated SSC Selection Post Phase 14 last date', performedBy: 'Admin', performedAt: '2026-05-01T11:00:00Z' },
  { id: '4', action: 'CREATE', entity: 'Result', entityId: '5', details: 'Published CBSE Class 10th Results 2026', performedBy: 'Admin', performedAt: '2026-05-15T10:00:00Z' },
  { id: '5', action: 'CREATE', entity: 'Subscriber', entityId: '12', details: 'New subscriber: meena.patel@email.com', performedBy: 'System', performedAt: '2026-04-01T09:00:00Z' },
  { id: '6', action: 'UPDATE', entity: 'Syllabus', entityId: '1', details: 'Updated CRPF Constable Tradesman Syllabus PDF', performedBy: 'Admin', performedAt: '2026-05-05T14:00:00Z' },
  { id: '7', action: 'DELETE', entity: 'Job', entityId: '11', details: 'Removed expired job posting', performedBy: 'Admin', performedAt: '2026-04-10T10:00:00Z' },
  { id: '8', action: 'CREATE', entity: 'AnswerKey', entityId: '8', details: 'Added DRDO CEPTAM 11 Answer Key', performedBy: 'Admin', performedAt: '2026-05-05T10:00:00Z' },
  { id: '9', action: 'UPDATE', entity: 'Category', entityId: '2', description: 'Updated Bank Jobs description', performedBy: 'Admin', performedAt: '2026-04-15T11:00:00Z' } as any,
  { id: '10', action: 'CREATE', entity: 'State', entityId: '28', details: 'Added new state: Mizoram', performedBy: 'Admin', performedAt: '2026-03-01T10:00:00Z' },
];

export const monthlyStats = [
  { month: 'Jan', jobs: 145, admitCards: 32, results: 28, subscribers: 520 },
  { month: 'Feb', jobs: 168, admitCards: 45, results: 35, subscribers: 680 },
  { month: 'Mar', jobs: 195, admitCards: 38, results: 42, subscribers: 850 },
  { month: 'Apr', jobs: 220, admitCards: 55, results: 38, subscribers: 720 },
  { month: 'May', jobs: 185, admitCards: 48, results: 55, subscribers: 910 },
  { month: 'Jun', jobs: 210, admitCards: 62, results: 48, subscribers: 1050 },
];

export const categoryStats = [
  { name: 'Bank', jobs: 85, views: 450000 },
  { name: 'SSC', jobs: 42, views: 380000 },
  { name: 'UPSC', jobs: 35, views: 290000 },
  { name: 'Railway', jobs: 65, views: 520000 },
  { name: 'Teaching', jobs: 120, views: 380000 },
  { name: 'Police/Defence', jobs: 95, views: 650000 },
  { name: 'Engineering', jobs: 55, views: 220000 },
  { name: 'Medical', jobs: 78, views: 350000 },
];

export const stateStats = [
  { name: 'UP', jobs: 92 },
  { name: 'Delhi', jobs: 85 },
  { name: 'Maharashtra', jobs: 75 },
  { name: 'Bihar', jobs: 68 },
  { name: 'Tamil Nadu', jobs: 58 },
  { name: 'Karnataka', jobs: 55 },
  { name: 'MP', jobs: 52 },
  { name: 'Rajasthan', jobs: 48 },
  { name: 'AP', jobs: 45 },
  { name: 'Gujarat', jobs: 42 },
];

export const statusColors: Record<string, string> = {
  NEW: 'bg-emerald-500 text-white',
  OUT: 'bg-blue-500 text-white',
  PDF: 'bg-amber-500 text-white',
  DATE: 'bg-violet-500 text-white',
  ALERT: 'bg-red-500 text-white',
  SOON: 'bg-orange-500 text-white',
  STARTED: 'bg-teal-500 text-white',
  REVISED: 'bg-pink-500 text-white',
  ONLINE: 'bg-blue-600 text-white',
  REOPEN: 'bg-indigo-500 text-white',
  START: 'bg-sky-500 text-white',
  ADMIT: 'bg-violet-500 text-white',
  RESULT: 'bg-fuchsia-500 text-white',
  ANSWER_KEY: 'bg-pink-500 text-white',
  SYLLABUS: 'bg-amber-500 text-white',
  EXTEND: 'bg-indigo-500 text-white',
};

export const statusLabels: Record<string, string> = {
  NEW: 'New',
  OUT: 'Out',
  PDF: 'PDF Available',
  DATE: 'Date Announced',
  ALERT: 'Apply Last Date Alert',
  SOON: 'Coming Soon',
  STARTED: 'Started',
  REVISED: 'Revised',
  ONLINE: 'Online',
  REOPEN: 'Re-open',
  START: 'Start',
  ADMIT: 'Admit Card',
  RESULT: 'Result',
  ANSWER_KEY: 'Answer Key',
  SYLLABUS: 'Syllabus',
  EXTEND: 'Extend',
};

export const jobStatusOptions = [
  { value: 'NEW', label: 'New' },
  { value: 'SOON', label: 'Coming Soon' },
  { value: 'REOPEN', label: 'Re-open' },
  { value: 'ALERT', label: 'Apply Last Date Alert' },
  { value: 'REVISED', label: 'Revised' },
];

