const outlines = {
  'DEMO-101': {
    description: 'Sketch three ways to navigate a small inventory app. Compare the sketches by asking a partner to find an item without guidance.',
    activities: ['Draw a paper prototype.', 'Observe a short navigation task.', 'Revise the screen hierarchy.']
  },
  'DEMO-102': {
    description: 'Explore how a short rule can generate a large pattern. State a conjecture and test it using small cases before drafting a proof.',
    activities: ['Generate examples.', 'Find a counterexample.', 'Write a proof outline.']
  },
  'DEMO-301': {
    description: 'Build a searchable list that can be used from the keyboard. Compare two focus orders and explain where each is easier to follow.',
    activities: ['Choose a focus order.', 'Implement a keyboard shortcut.', 'Test it with a partner.']
  }
};

export function getCourseSyllabus(course) {
  return outlines[course.id] ?? {
    description: `${course.name} is a fictional course used to demonstrate course selection and credit planning.`,
    activities: []
  };
}
