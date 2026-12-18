export const SPEC_TARGET = 4;
export const THESIS_ID = 'DEMO-490';
export const INTERNSHIP_ID = 'DEMO-495';

export const termOf = semester => semester % 2 === 1 ? 'ΧΕ' : 'ΕΕ';
export const homeSemester = course => course.semester ?? course.defaultSemester ?? null;
export const courseTerm = course => {
  const semester = homeSemester(course);
  return semester ? termOf(semester) : null;
};
export const canDeclareIn = (course, semester) => courseTerm(course) === termOf(semester);

export const specializations = [
  { id: 'S1', name: 'Interactive Systems', short: 'IS', color: '#3b82f6' },
  { id: 'S2', name: 'Data Practice', short: 'DP', color: '#10b981' },
  { id: 'S3', name: 'Reliable Software', short: 'RS', color: '#f59e0b' },
  { id: 'S4', name: 'Connected Devices', short: 'CD', color: '#a78bfa' },
  { id: 'S5', name: 'Computational Models', short: 'CM', color: '#ec4899' },
  { id: 'S6', name: 'Creative Technology', short: 'CT', color: '#ef4444' }
];

// An invented curriculum for demonstrating the planner.
const coreBySemester = [
  [['Interface Sketching', 'Programming'], ['Patterns and Proof', 'Math'], ['Small Program Studio', 'Programming'], ['Technical Storytelling', 'Theory']],
  [['Data Collection Workshop', 'Data'], ['Discrete Models Lab', 'Theory'], ['Readable Code', 'Programming'], ['Accessible Forms', 'Programming']],
  [['Signals in Motion', 'Signals'], ['Testing by Example', 'Programming'], ['Device Interfaces', 'Hardware'], ['Relational Design Studio', 'Data']],
  [['Network Experiments', 'Networks'], ['Visualizing Change', 'Data'], ['Security Design Basics', 'Security'], ['Algorithm Design Lab', 'Theory']],
  [['Measuring Software Quality', 'Programming'], ['Interactive Prototype Lab', 'Programming'], ['Simulation Workshop', 'Math'], ['Connected Systems Lab', 'Networks']],
  [['Computing Project Studio', 'Programming'], ['Systems Evaluation', 'Theory'], ['Data Ethics Workshop', 'Data'], ['Interface Research Lab', 'Programming']]
];

const electiveTopics = [
  ['Keyboard Interaction Lab', 'Programming', ['S1', 'S3']],
  ['Designing with Motion', 'Signals', ['S1', 'S6']],
  ['Data Cleaning Clinic', 'Data', ['S2', 'S3']],
  ['Mapping Public Spaces', 'Data', ['S2', 'S6']],
  ['Failure Recovery Studio', 'Programming', ['S3', 'S4']],
  ['State and Synchronization', 'Theory', ['S1', 'S3']],
  ['Low-Power Devices', 'Hardware', ['S4', 'S5']],
  ['Cooperative Sensors', 'Networks', ['S2', 'S4']],
  ['Modeling Queues', 'Math', ['S2', 'S5']],
  ['Optimization Sketchbook', 'Theory', ['S3', 'S5']],
  ['Procedural Drawing', 'Programming', ['S5', 'S6']],
  ['Sound and Interaction', 'Signals', ['S1', 'S6']],
  ['Information Displays', 'Data', ['S1', 'S2']],
  ['Reproducible Notebooks', 'Data', ['S2', 'S5']],
  ['Maintainable Build Tools', 'Programming', ['S3', 'S6']],
  ['Protocol Design Clinic', 'Networks', ['S3', 'S4']],
  ['Edge Measurements', 'Hardware', ['S2', 'S4']],
  ['Privacy in Sensor Systems', 'Security', ['S3', 'S4']],
  ['Sampling and Prediction', 'AI', ['S2', 'S5']],
  ['Games and Search', 'AI', ['S5', 'S6']],
  ['Generative Patterns', 'Math', ['S5', 'S6']],
  ['Image Compositing Studio', 'Signals', ['S1', 'S6']]
];

const coreCourses = coreBySemester.flatMap((entries, term) =>
  entries.map(([name, category], index) => ({
    id: `DEMO-${101 + term * 4 + index}`,
    name,
    type: 'core',
    semester: term + 1,
    ects: 6,
    specs: [],
    categories: [category]
  }))
);

const electiveCourses = electiveTopics.map(([name, category, specs], index) => ({
  id: `DEMO-${301 + index}`,
  name,
  type: 'elective',
  defaultSemester: 5 + index % 4,
  ects: 5,
  specs,
  categories: [category]
}));

export const allCourses = [
  ...coreCourses,
  ...electiveCourses,
  { id: THESIS_ID, name: 'Capstone Project', type: 'core', semester: 8, ects: 20, specs: [], categories: [] },
  { id: INTERNSHIP_ID, name: 'Project Practicum', type: 'elective', defaultSemester: 8, ects: 10, specs: [], categories: [] }
];
