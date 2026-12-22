// Create studio and Community content: the one file to edit for tools, weekly challenges,
// open problems and featured example projects.
// status: 'live' = works fully in the browser, 'local' = works but saves only in this browser,
// 'planned' = needs accounts and a server and is not built yet. Keep these honest.

export const TOOLS = [
  { href: 'index.html#designlab', icon: '🛠️', title: '3D Design Lab', status: 'live', text: 'Build LED, solar, battery, cooling and cable setups in 3D. The lab checks your design with real formulas.', c: '#39e58c' },
  { href: '#lab3d', icon: '☀️', title: 'Solar and wind experiments', status: 'live', text: 'Tilt a 3D solar panel against the sun and size a wind turbine with real physics.', c: '#facc15' },
  { href: 'robots.html', icon: '🤖', title: 'Robotics lab', status: 'live', text: '50 famous robots in 3D: parts, wiring, building, programming and deployment.', c: '#22d3ee' },
  { href: 'space.html', icon: '🪐', title: 'Planet explorer', status: 'live', text: 'The Sun, eight planets and the Moon in 3D: zoom, look inside, sounds, voice and a jump test.', c: '#a78bfa' },
  { href: 'space.html#earth', icon: '🌍', title: 'Every country on Earth', status: 'live', text: '250 countries and places on a 3D globe, with facts, a passport and a find-the-country game.', c: '#38bdf8' },
  { href: 'space.html#physics', icon: '🧮', title: 'Space physics', status: 'live', text: 'Ten lessons on gravity, orbits, light and rockets, with calculators and questions.', c: '#facc15' },
  { href: 'drive.html', icon: '🌍', title: 'World Explorer', status: 'live', text: 'Walk, ride or drive on the real streets of any city, with live time and weather and real places to find.', c: '#f87171' },
  { href: 'robots.html#course', icon: '🎓', title: 'Robotics course', status: 'live', text: 'Ten lessons with real formulas, live calculators, voice and a check question each.', c: '#39e58c' },
  { href: 'robots.html#design', icon: '📐', title: 'Robot Design Studio', status: 'live', text: 'Choose motors, gears, sizes and battery for nine real jobs. Physics decides if your robot works.', c: '#fb923c' },
  { href: 'models.html', icon: '🧊', title: '1000 3D models', status: 'live', text: 'Original 3D designs to view, recolour and download as GLB, STL, OBJ or PNG.', c: '#a78bfa' },
  { href: 'tools.html#canvas', icon: '🎨', title: 'Design canvas', status: 'live', text: 'Sketch diagrams and product ideas, then export a PNG.', c: '#f472b6' },
  { href: 'code.html', icon: '⌨', title: 'Code playground', status: 'live', text: 'Prototype in HTML, JavaScript, Python and five more languages in the browser.', c: '#60a5fa' },
  { href: 'index.html#simulation', icon: '📊', title: 'Data center simulation', status: 'live', text: 'Run a solar-powered campus through a day and see where energy goes.', c: '#22d3ee' },
  { href: '#projects', icon: '📋', title: 'Project dashboard', status: 'local', text: 'Plan projects with milestones. Export and import as a file.', c: '#38bdf8' },
  { href: '#ideas', icon: '💡', title: 'Idea development', status: 'local', text: 'Shape an idea into problem, solution and test, then make it a project.', c: '#facc15' },
  { href: '#portfolio', icon: '🗂️', title: 'Portfolio', status: 'local', text: 'Your projects and badges on one page, ready to print or download.', c: '#39e58c' },
  { href: '#showcase', icon: '🌍', title: 'Community showcase', status: 'planned', text: 'A public gallery of member projects. Needs accounts and moderation first.', c: '#c084fc' },
  { href: 'community.html#status', icon: '🤝', title: 'Live team collaboration', status: 'planned', text: 'Work on one project together in real time. Needs a server.', c: '#fb923c' },
];

// One challenge per ISO week, chosen in order (week number modulo the list length).
export const WEEKLY = [
  { id: 'w-solar-charger', title: 'Solar phone charger', subject: 'engineering', text: 'Design a charger that fully charges a 15 Wh phone battery in one sunny day.', milestones: ['Work out the energy needed with losses', 'Size the panel using the solar experiment', 'Choose battery and charge controller', 'Draw the circuit', 'Write a one-page test plan'] },
  { id: 'w-water-saver', title: 'Smart water saver', subject: 'env', text: 'Cut water waste at home or school by 20% using measurement and a simple device or habit change.', milestones: ['Measure current daily use', 'Find the three biggest wastes', 'Design one fix', 'Measure again for a week', 'Report the saving in litres'] },
  { id: 'w-quiz-bot', title: 'Study quiz app', subject: 'programming', text: 'Build a small web app that quizzes you on any subject and remembers your score.', milestones: ['Write 10 questions as JSON', 'Show one question at a time', 'Score and explain answers', 'Save best score in localStorage', 'Ask a friend to test it'] },
  { id: 'w-line-robot', title: 'Line-following robot plan', subject: 'robotics', text: 'Plan a robot that follows a black line using two sensors and simple control.', milestones: ['List parts and costs', 'Write the control rules', 'Simulate the logic in code', 'Draw the wiring', 'Explain how you would tune it'] },
  { id: 'w-air-map', title: 'Air quality map', subject: 'env', text: 'Collect public air quality data for your city and present one clear finding.', milestones: ['Find an open data source', 'Collect two weeks of data', 'Chart PM2.5 by day', 'Find a pattern', 'Write a 200-word summary'] },
  { id: 'w-pendulum', title: 'Measure gravity', subject: 'physics', text: 'Use a pendulum to measure g within 3% and explain your sources of error.', milestones: ['Build a pendulum', 'Time 20 swings at 3 lengths', 'Compute g for each', 'Compare with 9.81 m/s²', 'List error sources'] },
  { id: 'w-image-sorter', title: 'Teach a computer to sort images', subject: 'ml', text: 'Train a simple classifier to tell two kinds of objects apart and measure its accuracy.', milestones: ['Collect 50 images per class', 'Split train and test', 'Train with a free tool', 'Measure test accuracy', 'Show 3 mistakes and why'] },
  { id: 'w-explain', title: 'Explain a technology', subject: 'languages', text: 'Explain how one technology on this site works to a 12-year-old in under 2 minutes.', milestones: ['Pick the technology', 'Write a 150-word script', 'Make one diagram', 'Record yourself', 'Improve from feedback'] },
];

export const PROBLEMS = [
  { id: 'p-heat', icon: '🌡️', title: 'Classrooms that are too hot', subject: 'engineering', text: 'Many schools have no air conditioning. Design low-cost, low-energy ways to cool a classroom by 3 °C.' },
  { id: 'p-ewaste', icon: '♻️', title: 'Electronic waste', subject: 'env', text: 'Old phones and chargers end up in landfill. Design a collection or reuse system for your area.' },
  { id: 'p-farm', icon: '🌾', title: 'Water for small farms', subject: 'robotics', text: 'Design a sensor-based irrigation controller that a small farmer could afford and repair.' },
  { id: 'p-access', icon: '♿', title: 'Accessible websites', subject: 'programming', text: 'Audit a local website for accessibility and build a fixed version of one page.' },
  { id: 'p-power', icon: '🔋', title: 'Power cuts during exams', subject: 'electronics', text: 'Design a safe backup light and phone charger for students during power cuts.' },
  { id: 'p-misinfo', icon: '🔎', title: 'Fake science news', subject: 'ai', text: 'Build a checklist or tool that helps people check a science claim before sharing it.' },
  { id: 'p-math', icon: '📐', title: 'Math anxiety', subject: 'math', text: 'Create an interactive way to learn fractions or percentages that beginners enjoy.' },
  { id: 'p-plastic', icon: '🧴', title: 'Single-use plastic at school', subject: 'biology', text: 'Measure plastic waste for a week and design a change that halves it.' },
];

// Example projects written by the ApNamaCroSasS team to show the standard. Not user submissions.
export const FEATURED = [
  { icon: '☀️', title: 'Off-grid study lamp', subject: 'Electronics', text: 'A 5 W LED lamp with a 10 W panel and a 20 Wh battery that gives 4 hours of light after a cloudy day.', learned: 'Battery sizing, charge controllers, LED resistors.' },
  { icon: '🤖', title: 'Grid path-finder', subject: 'AI', text: 'A browser visualisation comparing BFS and A* on random mazes, counting cells explored.', learned: 'Heuristics and why admissibility matters.' },
  { icon: '🌬️', title: 'Rooftop wind check', subject: 'Engineering', text: 'One month of wind speed logging showed a small turbine would give under 5% of the energy a solar panel of the same cost would.', learned: 'v³ means average wind speed is everything.' },
  { icon: '🧬', title: 'DNA toolkit', subject: 'Biology', text: 'Python functions for complement, transcription, GC content and codon counting, tested on a real gene.', learned: 'Turning biology rules into tested code.' },
];
