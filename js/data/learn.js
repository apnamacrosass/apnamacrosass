// Learning Center content: the one file to edit for subjects, learning paths, quizzes,
// practice challenges, projects, free resources and research papers.
// Each subject has three levels (0 Beginner, 1 Intermediate, 2 Advanced). Each level has key
// ideas to understand and a 3-question quiz; passing means 2 of 3 right.
// Challenges are checked automatically: answer is a number (with tolerance) or a list of accepted words.

export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

export const SUBJECTS = [
  {
    id: 'math', name: 'Mathematics', icon: '∑', color: '#22d3ee',
    why: 'The language behind every model, circuit and algorithm on this site.',
    levels: [
      { ideas: [['Ratios and percentages', 'A percentage is a ratio out of 100; 15% of 80 is 0.15 × 80 = 12.'], ['Linear equations', 'Solve by doing the same operation to both sides until x is alone.'], ['Coordinates and graphs', 'y = mx + c is a straight line with slope m and y-intercept c.']],
        quiz: [
          { q: 'What is 15% of 240?', o: ['24', '36', '30', '40'], a: 1, why: '0.15 × 240 = 36.' },
          { q: 'Solve 3x + 7 = 22.', o: ['x = 3', 'x = 5', 'x = 7', 'x = 9'], a: 1, why: '3x = 15, so x = 5.' },
          { q: 'What is the slope of y = 4x − 2?', o: ['−2', '2', '4', '−4'], a: 2, why: 'In y = mx + c the slope is m = 4.' },
        ] },
      { ideas: [['Functions and exponents', 'Exponential growth multiplies by the same factor each step: aⁿ.'], ['Derivatives', 'The derivative is the rate of change; d/dx of xⁿ is n·xⁿ⁻¹.'], ['Probability', 'P(A and B) = P(A)·P(B) when A and B are independent.']],
        quiz: [
          { q: 'What is the derivative of x³?', o: ['3x²', 'x²', '3x', 'x⁴/4'], a: 0, why: 'Power rule: n·xⁿ⁻¹ = 3x².' },
          { q: 'A fair coin is tossed twice. P(two heads)?', o: ['1/2', '1/3', '1/4', '1/8'], a: 2, why: '1/2 × 1/2 = 1/4.' },
          { q: 'What is 2¹⁰?', o: ['512', '1000', '1024', '2048'], a: 2, why: '2¹⁰ = 1024, which is why 1 KiB = 1024 bytes.' },
        ] },
      { ideas: [['Linear algebra', 'Matrices transform vectors; neural networks are mostly matrix multiplications.'], ['Integrals', 'An integral adds up tiny pieces: the area under a curve, total energy from power.'], ['Eigenvalues', 'Av = λv: directions a matrix only stretches, used in PCA and vibration analysis.']],
        quiz: [
          { q: 'A 2×3 matrix times a 3×4 matrix gives a matrix of size…', o: ['2×4', '3×3', '4×2', 'Not defined'], a: 0, why: 'Inner sizes (3) match; the result takes the outer sizes 2×4.' },
          { q: '∫₀² 3x² dx = ?', o: ['6', '8', '12', '4'], a: 1, why: 'The antiderivative x³ gives 2³ − 0 = 8.' },
          { q: 'If Av = 5v for a non-zero v, then 5 is…', o: ['a determinant', 'an eigenvalue', 'a trace', 'a pivot'], a: 1, why: 'By definition λ = 5 is an eigenvalue and v an eigenvector.' },
        ] },
    ],
    challenge: { q: 'A solar farm makes 1,200 kWh on Monday and 15% more on Tuesday. How many kWh on Tuesday?', answer: 1380, tol: 0.5, unit: 'kWh', hint: 'Multiply by 1.15.', explain: '1,200 × 1.15 = 1,380 kWh.' },
    project: { title: 'Plot your own growth curve', steps: ['Pick something that grows: savings with interest, a plant, followers.', 'Write the rule as a formula (linear or exponential).', 'Compute 12 steps in the code playground and print them.', 'Compare the formula with real numbers and explain the difference.'], tool: ['tools.html#play', 'Open the code playground'] },
    resources: [['Khan Academy: Math', 'https://www.khanacademy.org/math', 'Free lessons and practice from basics to calculus'], ['3Blue1Brown: Essence of linear algebra', 'https://www.3blue1brown.com/topics/linear-algebra', 'Visual intuition for vectors and matrices'], ['MIT OpenCourseWare 18.06 Linear Algebra', 'https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/', 'Full university course with video lectures'], ['OpenStax Calculus Volume 1', 'https://openstax.org/details/books/calculus-volume-1', 'Free peer-reviewed textbook']],
    papers: [['A Mathematical Theory of Communication', 'C. E. Shannon', 1948, 'https://doi.org/10.1002/j.1538-7305.1948.tb01338.x']],
  },
  {
    id: 'physics', name: 'Physics', icon: '⚛', color: '#a78bfa',
    why: 'Explains energy, motion, light and electricity: how solar panels and chips actually work.',
    levels: [
      { ideas: [['Speed and acceleration', 'Speed = distance ÷ time; acceleration is how fast speed changes.'], ['Force', 'Newton\'s second law: F = m·a (newtons = kg·m/s²).'], ['Energy and power', 'Power is energy per second: 1 watt = 1 joule per second.']],
        quiz: [
          { q: 'A car travels 150 km in 2 hours. Average speed?', o: ['300 km/h', '75 km/h', '50 km/h', '152 km/h'], a: 1, why: '150 ÷ 2 = 75 km/h.' },
          { q: 'Force needed to accelerate 10 kg at 3 m/s²?', o: ['3.3 N', '13 N', '30 N', '300 N'], a: 2, why: 'F = m·a = 10 × 3 = 30 N.' },
          { q: 'A 100 W bulb runs for 10 hours. Energy used?', o: ['1 kWh', '10 kWh', '0.1 kWh', '1,000 kWh'], a: 0, why: '100 W × 10 h = 1,000 Wh = 1 kWh.' },
        ] },
      { ideas: [['Ohm\'s law and power', 'V = I·R and P = V·I: the basis of every circuit.'], ['Waves', 'Speed = frequency × wavelength for sound, light and radio.'], ['Thermodynamics', 'Energy is conserved; heat flows from hot to cold.']],
        quiz: [
          { q: 'Current through a 12 Ω resistor at 6 V?', o: ['2 A', '0.5 A', '72 A', '18 A'], a: 1, why: 'I = V/R = 6/12 = 0.5 A.' },
          { q: 'Light travels at about…', o: ['3×10⁵ m/s', '3×10⁸ m/s', '340 m/s', '3×10¹⁰ m/s'], a: 1, why: 'About 300,000 km/s = 3×10⁸ m/s in vacuum.' },
          { q: 'A radio wave at 100 MHz has a wavelength of about…', o: ['3 m', '30 m', '0.3 m', '300 m'], a: 0, why: 'λ = c/f = 3×10⁸ / 10⁸ = 3 m.' },
        ] },
      { ideas: [['Quantum basics', 'Light comes in photons with energy E = h·f; electrons occupy discrete levels.'], ['Special relativity', 'Moving clocks run slow; E = mc² links mass and energy.'], ['Semiconductors', 'A band gap decides which photons a solar cell can absorb.']],
        quiz: [
          { q: 'A photon\'s energy is proportional to its…', o: ['wavelength', 'frequency', 'speed', 'amplitude'], a: 1, why: 'E = h·f.' },
          { q: 'Silicon\'s band gap is roughly…', o: ['0.1 eV', '1.1 eV', '5 eV', '13.6 eV'], a: 1, why: 'About 1.12 eV at room temperature, good for sunlight.' },
          { q: 'In E = mc², c is…', o: ['the speed of sound', 'Coulomb\'s constant', 'the speed of light', 'heat capacity'], a: 2, why: 'c is the speed of light in vacuum.' },
        ] },
    ],
    challenge: { q: 'A 400 W solar panel gets full sun for 5 hours. How many kWh does it produce (ignore losses)?', answer: 2, tol: 0.01, unit: 'kWh', hint: 'Energy = power × time, then ÷ 1000.', explain: '400 W × 5 h = 2,000 Wh = 2 kWh.' },
    project: { title: 'Measure gravity with a pendulum', steps: ['Tie a small weight to a string of length L (e.g. 1 m).', 'Time 20 swings and divide by 20 to get the period T.', 'Compute g = 4π²L / T².', 'Repeat with 3 lengths and explain your error.'], tool: ['index.html#designlab', 'Try the 3D Design Lab'] },
    resources: [['PhET Interactive Simulations', 'https://phet.colorado.edu/', 'Free physics simulations from the University of Colorado'], ['OpenStax University Physics', 'https://openstax.org/details/books/university-physics-volume-1', 'Free peer-reviewed textbook'], ['The Feynman Lectures on Physics', 'https://www.feynmanlectures.caltech.edu/', 'Free online edition from Caltech']],
    papers: [['On the Electrodynamics of Moving Bodies', 'A. Einstein', 1905, 'https://doi.org/10.1002/andp.19053221004'], ['Observation of Gravitational Waves from a Binary Black Hole Merger', 'LIGO and Virgo Collaborations', 2016, 'https://arxiv.org/abs/1602.03837']],
  },
  {
    id: 'cs', name: 'Computer Science', icon: '⌘', color: '#60a5fa',
    why: 'How computers store, compute and communicate: the base of software, AI and the internet.',
    levels: [
      { ideas: [['Binary', 'Computers store everything as bits; 8 bits make a byte with 256 values.'], ['Algorithms', 'A precise step-by-step recipe that always finishes.'], ['How the internet works', 'Data travels in packets addressed by IP, delivered reliably by TCP.']],
        quiz: [
          { q: 'Binary 1011 in decimal is…', o: ['9', '10', '11', '13'], a: 2, why: '8 + 0 + 2 + 1 = 11.' },
          { q: 'How many values can one byte hold?', o: ['8', '128', '255', '256'], a: 3, why: '2⁸ = 256 values (0 to 255).' },
          { q: 'Which protocol resends lost packets?', o: ['IP', 'TCP', 'UDP', 'DNS'], a: 1, why: 'TCP adds ordering and retransmission on top of IP.' },
        ] },
      { ideas: [['Big-O', 'How running time grows with input size: O(n), O(n log n), O(n²).'], ['Data structures', 'Arrays, hash tables, trees and graphs each make some operations fast.'], ['Recursion', 'A function that solves a problem by calling itself on smaller parts.']],
        quiz: [
          { q: 'Binary search on a sorted list of n items takes…', o: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], a: 1, why: 'Each step halves the remaining items.' },
          { q: 'Best structure for fast lookup by key on average?', o: ['Linked list', 'Hash table', 'Stack', 'Queue'], a: 1, why: 'Hash tables give O(1) average lookups.' },
          { q: 'A stack is…', o: ['FIFO', 'LIFO', 'sorted', 'random access only'], a: 1, why: 'Last in, first out.' },
        ] },
      { ideas: [['Computability', 'Some problems, like the halting problem, can never be solved by any program.'], ['Operating systems', 'Processes, scheduling, virtual memory and file systems share one machine safely.'], ['Distributed systems', 'Many machines cooperate; networks fail, so you design for partial failure.']],
        quiz: [
          { q: 'The halting problem is…', o: ['solvable in O(n)', 'undecidable', 'NP-complete', 'solved by quantum computers'], a: 1, why: 'Turing proved no program can decide it for all programs.' },
          { q: 'Virtual memory mainly lets programs…', o: ['run faster always', 'use addresses mapped by the OS to RAM or disk', 'avoid the CPU cache', 'share one stack'], a: 1, why: 'The OS maps each process\'s virtual pages to physical memory.' },
          { q: 'The CAP theorem trades consistency and availability during a…', o: ['power cut', 'network partition', 'cache miss', 'deadlock'], a: 1, why: 'When the network splits you must give up one of them.' },
        ] },
    ],
    challenge: { q: 'How many comparisons does binary search need at most for a sorted list of 1,024 items?', answer: 11, tol: 0, unit: 'comparisons', accept: [10, 11], hint: 'Count how many times you can halve 1,024.', explain: '1,024 halves to 1 in 10 steps; with the final check it is 11 at most (10 is also accepted).' },
    project: { title: 'Build a sorting visualiser', steps: ['Generate 30 random numbers in the code playground (HTML mode).', 'Draw them as bars.', 'Animate bubble sort, then insertion sort.', 'Count comparisons and compare with O(n²).'], tool: ['tools.html#play', 'Open the code playground'] },
    resources: [['Harvard CS50', 'https://cs50.harvard.edu/x/', 'Free intro to computer science'], ['MIT 6.006 Introduction to Algorithms', 'https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/', 'Full course on OpenCourseWare'], ['Teach Yourself Computer Science', 'https://teachyourselfcs.com/', 'A self-study roadmap with free books']],
    papers: [['On Computable Numbers, with an Application to the Entscheidungsproblem', 'A. M. Turing', 1936, 'https://doi.org/10.1112/plms/s2-42.1.230'], ['MapReduce: Simplified Data Processing on Large Clusters', 'J. Dean, S. Ghemawat', 2004, 'https://research.google/pubs/mapreduce-simplified-data-processing-on-large-clusters/']],
  },
  {
    id: 'ai', name: 'Artificial Intelligence', icon: '🧠', color: '#f472b6',
    why: 'How machines search, reason, plan and use language, and how to use them responsibly.',
    levels: [
      { ideas: [['What AI is', 'Programs that perform tasks we associate with intelligence: perceiving, deciding, generating.'], ['Search', 'Many problems are searching a space of states for a goal (maps, puzzles, games).'], ['Responsible AI', 'Check outputs, protect privacy, watch for bias; AI can be confidently wrong.']],
        quiz: [
          { q: 'Which is an AI task?', o: ['Adding two numbers', 'Recognising a face in a photo', 'Saving a file', 'Turning on a light'], a: 1, why: 'Perception tasks like recognition are classic AI.' },
          { q: 'A large language model can…', o: ['never be wrong', 'state false things confidently', 'only do arithmetic', 'see the internet live always'], a: 1, why: 'LLMs can "hallucinate"; always verify important facts.' },
          { q: 'Breadth-first search explores…', o: ['deepest nodes first', 'nearest levels first', 'random nodes', 'only the goal'], a: 1, why: 'BFS expands all nodes at depth d before depth d+1.' },
        ] },
      { ideas: [['Heuristic search', 'A* uses cost so far plus an estimate to the goal; with an admissible estimate it finds the shortest path.'], ['Knowledge and reasoning', 'Logic rules let systems infer new facts.'], ['Language models', 'Predict the next token from context; trained on huge text corpora.']],
        quiz: [
          { q: 'A* is guaranteed optimal when the heuristic…', o: ['overestimates', 'never overestimates', 'is random', 'is zero only'], a: 1, why: 'An admissible heuristic never overestimates the true cost.' },
          { q: 'A token for an LLM is…', o: ['always a whole sentence', 'a chunk of text such as a word piece', 'a password', 'a GPU core'], a: 1, why: 'Text is split into sub-word tokens.' },
          { q: 'Minimax is used in…', o: ['two-player games', 'image compression', 'sorting', 'databases'], a: 0, why: 'It picks the move that is best against a best-playing opponent.' },
        ] },
      { ideas: [['Transformers', 'Self-attention lets every token weigh every other token in parallel.'], ['Reinforcement learning', 'An agent learns a policy from rewards by trial and error.'], ['Evaluation and alignment', 'Measure models on held-out tasks and make them follow human intent safely.']],
        quiz: [
          { q: 'The key mechanism of the Transformer is…', o: ['convolution', 'self-attention', 'recurrence only', 'decision trees'], a: 1, why: '"Attention Is All You Need" introduced it in 2017.' },
          { q: 'In RL, the agent tries to maximise…', o: ['loss', 'expected cumulative reward', 'number of layers', 'dataset size'], a: 1, why: 'The return: discounted sum of rewards.' },
          { q: 'Why keep a held-out test set?', o: ['To train faster', 'To measure performance on unseen data', 'To save memory', 'It is not needed'], a: 1, why: 'Testing on training data hides overfitting.' },
        ] },
    ],
    challenge: { q: 'A model answers 180 of 200 test questions correctly. What is its accuracy in percent?', answer: 90, tol: 0.01, unit: '%', hint: 'Correct ÷ total × 100.', explain: '180 / 200 = 0.9 = 90%.' },
    project: { title: 'Path-finding robot on a grid', steps: ['Draw a 10×10 grid with walls in the playground.', 'Implement breadth-first search to reach a goal.', 'Upgrade to A* with Manhattan distance.', 'Compare how many cells each explores.'], tool: ['tools.html#play', 'Open the code playground'] },
    resources: [['Elements of AI', 'https://www.elementsofai.com/', 'Free course from the University of Helsinki'], ['AI: A Modern Approach (book site)', 'https://aima.cs.berkeley.edu/', 'Standard textbook, with free code and slides'], ['Claude documentation', 'https://docs.claude.com/', 'How to build with a large language model API']],
    papers: [['Attention Is All You Need', 'A. Vaswani et al.', 2017, 'https://arxiv.org/abs/1706.03762'], ['Mastering the game of Go with deep neural networks and tree search', 'D. Silver et al.', 2016, 'https://doi.org/10.1038/nature16961']],
  },
  {
    id: 'ml', name: 'Machine Learning', icon: '📈', color: '#39e58c',
    why: 'Learning patterns from data: the engine behind modern AI.',
    levels: [
      { ideas: [['Supervised learning', 'Learn from examples with correct answers (labels).'], ['Training vs testing', 'Train on one part of the data, test on data the model never saw.'], ['Features', 'Measurable inputs such as size, colour or word counts.']],
        quiz: [
          { q: 'Predicting house prices from size is…', o: ['classification', 'regression', 'clustering', 'compression'], a: 1, why: 'The output is a number, so regression.' },
          { q: 'Grouping customers without labels is…', o: ['supervised', 'unsupervised', 'reinforcement', 'regression'], a: 1, why: 'Clustering finds structure without labels.' },
          { q: 'Overfitting means the model…', o: ['is too simple', 'memorises training data and fails on new data', 'trains too slowly', 'has no parameters'], a: 1, why: 'It fits noise instead of the pattern.' },
        ] },
      { ideas: [['Gradient descent', 'Move parameters a small step against the gradient of the loss.'], ['Loss functions', 'Mean squared error for regression; cross-entropy for classification.'], ['Regularisation', 'Penalties, dropout or more data reduce overfitting.']],
        quiz: [
          { q: 'If the learning rate is far too large, training often…', o: ['converges perfectly', 'diverges or oscillates', 'stops using data', 'needs no GPU'], a: 1, why: 'Steps overshoot the minimum.' },
          { q: 'Errors 1, −1, 2. Mean squared error?', o: ['2/3', '2', '6', '0.5'], a: 1, why: '(1 + 1 + 4) / 3 = 2.' },
          { q: 'Precision = TP / (TP + …)', o: ['FN', 'FP', 'TN', 'TP'], a: 1, why: 'Of everything predicted positive, how many were right.' },
        ] },
      { ideas: [['Neural networks', 'Layers of weighted sums plus non-linear activations; trained by backpropagation.'], ['CNNs and embeddings', 'Convolutions for images; embeddings turn words into vectors.'], ['Scaling and compute', 'Bigger models and data need GPUs: see the GPU chooser on the home page.']],
        quiz: [
          { q: 'Backpropagation computes…', o: ['the dataset', 'gradients with the chain rule', 'the learning rate', 'the test score'], a: 1, why: 'It applies the chain rule layer by layer.' },
          { q: 'ReLU(x) equals…', o: ['1/(1+e⁻ˣ)', 'max(0, x)', 'x²', 'tanh x'], a: 1, why: 'Rectified linear unit.' },
          { q: 'A 7-billion-parameter model in 16-bit needs about how much memory just for weights?', o: ['7 GB', '14 GB', '28 GB', '1.4 GB'], a: 1, why: '7×10⁹ × 2 bytes ≈ 14 GB.' },
        ] },
    ],
    challenge: { q: 'Gradient descent: w = 4, gradient = 10, learning rate = 0.1. What is the new w?', answer: 3, tol: 0.001, unit: '', hint: 'w_new = w − lr × gradient.', explain: '4 − 0.1 × 10 = 3.' },
    project: { title: 'Linear regression from scratch', steps: ['Make 50 points y = 2x + 1 + noise.', 'Start with w = 0, b = 0.', 'Run 200 steps of gradient descent on MSE.', 'Plot the loss and compare w, b with 2 and 1.'], tool: ['tools.html#play', 'Open the Python playground'] },
    resources: [['Google Machine Learning Crash Course', 'https://developers.google.com/machine-learning/crash-course', 'Free, practical intro'], ['fast.ai Practical Deep Learning', 'https://course.fast.ai/', 'Free top-down course'], ['Dive into Deep Learning', 'https://d2l.ai/', 'Free interactive textbook with code'], ['scikit-learn user guide', 'https://scikit-learn.org/stable/user_guide.html', 'Classic ML in Python']],
    papers: [['ImageNet Classification with Deep Convolutional Neural Networks', 'A. Krizhevsky, I. Sutskever, G. Hinton', 2012, 'https://papers.nips.cc/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html'], ['Deep Residual Learning for Image Recognition', 'K. He et al.', 2015, 'https://arxiv.org/abs/1512.03385'], ['Adam: A Method for Stochastic Optimization', 'D. Kingma, J. Ba', 2014, 'https://arxiv.org/abs/1412.6980']],
  },
  {
    id: 'robotics', name: 'Robotics', icon: '🤖', color: '#fb923c',
    why: 'Sensing, deciding and moving in the real world: mechanics, electronics and code together.',
    levels: [
      { ideas: [['Sense, think, act', 'Robots read sensors, decide, then drive motors, in a loop.'], ['Sensors', 'Ultrasonic for distance, IMU for orientation, encoders for wheel turns.'], ['Actuators', 'DC motors spin, servos hold angles, steppers move in exact steps.']],
        quiz: [
          { q: 'Which sensor measures distance with sound echoes?', o: ['LDR', 'Ultrasonic', 'Thermistor', 'Hall sensor'], a: 1, why: 'It times an echo: distance = speed of sound × time / 2.' },
          { q: 'A servo motor is best for…', o: ['continuous high speed', 'holding a set angle', 'measuring light', 'storing energy'], a: 1, why: 'Hobby servos move to and hold a commanded angle.' },
          { q: 'An echo returns after 2 ms. Distance (sound 343 m/s)?', o: ['0.34 m', '0.69 m', '3.4 m', '6.9 m'], a: 0, why: '343 × 0.002 / 2 ≈ 0.34 m.' },
        ] },
      { ideas: [['Feedback control', 'PID control corrects the error between target and measurement.'], ['Kinematics', 'Joint angles determine where the hand ends up (forward kinematics).'], ['Microcontrollers', 'Arduino or ESP32 read pins and drive outputs in real time.']],
        quiz: [
          { q: 'In PID, the "I" term mainly removes…', o: ['noise', 'steady-state error', 'overshoot always', 'power use'], a: 1, why: 'Integrating the error pushes a lingering offset to zero.' },
          { q: 'A 2-link arm, both links 1 m, straight out. Reach?', o: ['1 m', '1.41 m', '2 m', '0.5 m'], a: 2, why: 'Fully extended, the lengths add.' },
          { q: 'PWM controls motor speed by changing…', o: ['frequency of the battery', 'duty cycle', 'wire colour', 'voltage rating'], a: 1, why: 'The fraction of time the signal is on.' },
        ] },
      { ideas: [['SLAM', 'Build a map while locating yourself in it.'], ['ROS', 'The Robot Operating System connects nodes by topics and messages.'], ['Learning-based control', 'Reinforcement learning and imitation learning for complex skills.']],
        quiz: [
          { q: 'SLAM stands for…', o: ['Simple Linear Actuator Motion', 'Simultaneous Localization and Mapping', 'Sensor Logic And Memory', 'Smart Lidar Array Module'], a: 1, why: 'Mapping and locating at the same time.' },
          { q: 'In ROS, nodes exchange data mainly through…', o: ['topics', 'spreadsheets', 'email', 'BIOS'], a: 0, why: 'Publish and subscribe on named topics.' },
          { q: 'A Kalman filter combines…', o: ['colours', 'a prediction and noisy measurements', 'two motors', 'code and comments'], a: 1, why: 'It fuses a motion model with sensor data optimally for Gaussian noise.' },
        ] },
    ],
    challenge: { q: 'An ultrasonic echo returns after 5.8 ms. Speed of sound 343 m/s. Distance to the wall in cm?', answer: 99.5, tol: 1.5, unit: 'cm', hint: 'distance = 343 × time ÷ 2, then convert to cm.', explain: '343 × 0.0058 / 2 = 0.995 m ≈ 99.5 cm.' },
    project: { title: 'Obstacle-avoiding robot (simulation first)', steps: ['Write the sense-think-act loop in pseudocode.', 'Simulate distance readings in the playground.', 'Add a rule: turn when distance < 20 cm.', 'If you have an Arduino, build it with an HC-SR04 and two motors.'], tool: ['tools.html#play', 'Open the code playground'] },
    resources: [['ROS 2 documentation', 'https://docs.ros.org/', 'Official tutorials'], ['Arduino documentation', 'https://docs.arduino.cc/', 'Hardware and code reference'], ['Modern Robotics (Lynch and Park)', 'http://hades.mech.northwestern.edu/index.php/Modern_Robotics', 'Free textbook and videos from Northwestern']],
    papers: [['ORB-SLAM: a Versatile and Accurate Monocular SLAM System', 'R. Mur-Artal, J. M. M. Montiel, J. D. Tardós', 2015, 'https://arxiv.org/abs/1502.00956']],
  },
  {
    id: 'programming', name: 'Programming', icon: '⌨', color: '#facc15',
    why: 'Turn ideas into working software. Practise in the built-in code playground.',
    levels: [
      { ideas: [['Variables and types', 'Names that hold numbers, text, true/false, lists.'], ['Conditions and loops', 'if/else decides; for/while repeat.'], ['Functions', 'Reusable named blocks that take inputs and return outputs.']],
        quiz: [
          { q: 'In Python, what does len([3, 5, 7]) return?', o: ['3', '15', '7', '[3,5,7]'], a: 0, why: 'There are 3 items.' },
          { q: 'In JavaScript, "2" + 2 gives…', o: ['4', '"22"', 'error', 'NaN'], a: 1, why: '+ with a string joins text.' },
          { q: 'How many times does for i in range(5) run?', o: ['4', '5', '6', 'forever'], a: 1, why: 'i = 0, 1, 2, 3, 4.' },
        ] },
      { ideas: [['Data structures in code', 'Lists, dictionaries/objects, sets.'], ['Debugging', 'Read the error, reproduce, isolate, fix, test.'], ['Version control', 'Git records changes so you can collaborate and undo.']],
        quiz: [
          { q: 'Best Python type for looking up a phone number by name?', o: ['list', 'dict', 'tuple', 'str'], a: 1, why: 'A dict maps keys to values.' },
          { q: 'git commit…', o: ['uploads to GitHub', 'records a snapshot locally', 'deletes a branch', 'installs Git'], a: 1, why: 'git push uploads; commit saves locally.' },
          { q: 'An off-by-one error is…', o: ['a typo in a string', 'a loop running one time too many or too few', 'a network error', 'a syntax error'], a: 1, why: 'Common with < vs <= in loop bounds.' },
        ] },
      { ideas: [['Asynchronous code', 'Promises and async/await keep apps responsive while waiting.'], ['Testing', 'Unit tests check small pieces automatically on every change.'], ['Security basics', 'Never trust input, never put secret keys in front-end code.']],
        quiz: [
          { q: 'Where should an API secret key live in a web app?', o: ['In front-end JavaScript', 'On the server in an environment variable', 'In the HTML', 'In localStorage'], a: 1, why: 'Anything in the browser can be read by users.' },
          { q: 'await can be used inside…', o: ['any loop', 'an async function (or module top level)', 'CSS', 'JSON'], a: 1, why: 'await pauses an async function until a promise settles.' },
          { q: 'Concatenating user input into SQL risks…', o: ['SQL injection', 'faster queries', 'nothing', 'CORS'], a: 0, why: 'Use parameterised queries.' },
        ] },
    ],
    challenge: { q: 'What does this print? total = 0; for i in range(1, 5): total += i; print(total)', answer: 10, tol: 0, unit: '', hint: 'range(1, 5) is 1, 2, 3, 4.', explain: '1 + 2 + 3 + 4 = 10.' },
    project: { title: 'Build a to-do app', steps: ['In the HTML playground, make an input and a list.', 'Add items on Enter, remove with a button.', 'Save the list in localStorage.', 'Add a filter: all, done, not done.'], tool: ['tools.html#play', 'Open the code playground'] },
    resources: [['MDN Web Docs', 'https://developer.mozilla.org/', 'The reference for HTML, CSS and JavaScript'], ['The Python Tutorial', 'https://docs.python.org/3/tutorial/', 'Official tutorial'], ['freeCodeCamp', 'https://www.freecodecamp.org/', 'Free certifications with projects'], ['The Odin Project', 'https://www.theodinproject.com/', 'Free full-stack web curriculum']],
    papers: [['Go To Statement Considered Harmful', 'E. W. Dijkstra', 1968, 'https://doi.org/10.1145/362929.362947']],
  },
  {
    id: 'biology', name: 'Biology', icon: '🧬', color: '#4ade80',
    why: 'Life from molecules to ecosystems, and how computing is transforming medicine.',
    levels: [
      { ideas: [['Cells', 'The basic unit of life; plant cells add a wall and chloroplasts.'], ['DNA', 'Instructions written in four bases: A, T, C, G.'], ['Photosynthesis', 'Plants turn light, water and CO₂ into sugar and oxygen.']],
        quiz: [
          { q: 'Which organelle makes most of a cell\'s ATP?', o: ['Nucleus', 'Mitochondrion', 'Ribosome', 'Vacuole'], a: 1, why: 'Mitochondria run cellular respiration.' },
          { q: 'In DNA, adenine pairs with…', o: ['cytosine', 'guanine', 'thymine', 'uracil'], a: 2, why: 'A–T and C–G.' },
          { q: 'Photosynthesis releases…', o: ['CO₂', 'O₂', 'N₂', 'CH₄'], a: 1, why: 'Oxygen comes from splitting water.' },
        ] },
      { ideas: [['Genes to proteins', 'DNA → RNA (transcription) → protein (translation).'], ['Evolution', 'Natural selection changes populations over generations.'], ['Human body systems', 'Nervous, circulatory, immune systems work together.']],
        quiz: [
          { q: 'A codon is made of how many bases?', o: ['2', '3', '4', '20'], a: 1, why: 'Three bases code for one amino acid.' },
          { q: 'Transcription produces…', o: ['protein', 'mRNA', 'DNA', 'lipids'], a: 1, why: 'DNA is copied into messenger RNA.' },
          { q: 'Vaccines train the…', o: ['digestive system', 'immune system', 'skeleton', 'kidneys'], a: 1, why: 'They teach immune cells to recognise a pathogen.' },
        ] },
      { ideas: [['Genomics', 'Sequencing reads whole genomes; bioinformatics analyses them.'], ['CRISPR', 'A guide RNA directs Cas9 to cut DNA at a chosen site.'], ['Protein structure', 'Shape determines function; AI now predicts structures.']],
        quiz: [
          { q: 'In CRISPR-Cas9, the cut site is chosen by…', o: ['a guide RNA', 'heat', 'a virus coat', 'ATP'], a: 0, why: 'The guide RNA matches the target DNA.' },
          { q: 'The human genome has roughly how many base pairs?', o: ['3 million', '3 billion', '3 trillion', '30,000'], a: 1, why: 'About 3.1 billion base pairs.' },
          { q: 'AlphaFold predicts…', o: ['weather', 'protein 3D structures', 'DNA sequences', 'stock prices'], a: 1, why: 'From amino-acid sequences.' },
        ] },
    ],
    challenge: { q: 'An mRNA has 900 bases including the stop codon. How many amino acids does the protein have?', answer: 299, tol: 0, unit: 'amino acids', hint: 'Bases ÷ 3 codons, minus the stop codon.', explain: '900 / 3 = 300 codons; the stop codon adds none, so 299.' },
    project: { title: 'DNA tools in code', steps: ['Write a function that returns the complementary DNA strand.', 'Translate DNA to mRNA (T → U).', 'Count GC content in percent.', 'Test with a real gene sequence from NCBI.'], tool: ['tools.html#play', 'Open the Python playground'] },
    resources: [['Khan Academy: Biology', 'https://www.khanacademy.org/science/biology', 'Free lessons and practice'], ['OpenStax Biology 2e', 'https://openstax.org/details/books/biology-2e', 'Free peer-reviewed textbook'], ['NCBI', 'https://www.ncbi.nlm.nih.gov/', 'Public genes, genomes and research papers']],
    papers: [['Molecular Structure of Nucleic Acids', 'J. D. Watson, F. H. C. Crick', 1953, 'https://doi.org/10.1038/171737a0'], ['Highly accurate protein structure prediction with AlphaFold', 'J. Jumper et al.', 2021, 'https://doi.org/10.1038/s41586-021-03819-2']],
  },
  {
    id: 'env', name: 'Environmental Science', icon: '🌍', color: '#34d399',
    why: 'Energy, climate, water and ecosystems: the problems this site\'s green data center is built around.',
    levels: [
      { ideas: [['Greenhouse effect', 'Gases like CO₂ trap outgoing heat and warm the planet.'], ['Renewable energy', 'Solar, wind and hydro do not burn fuel to make electricity.'], ['Carbon cycle', 'Carbon moves between air, oceans, plants and rocks.']],
        quiz: [
          { q: 'Which gas is the main long-lived driver of human-caused warming?', o: ['Oxygen', 'CO₂', 'Nitrogen', 'Argon'], a: 1, why: 'CO₂ from fossil fuels is the largest contributor.' },
          { q: 'Which is renewable?', o: ['Coal', 'Natural gas', 'Wind', 'Diesel'], a: 2, why: 'Wind is replenished naturally.' },
          { q: 'Trees mainly take carbon from…', o: ['soil only', 'the air as CO₂', 'rain', 'sunlight'], a: 1, why: 'Through photosynthesis.' },
        ] },
      { ideas: [['Energy efficiency', 'Using less energy for the same result is the cheapest clean energy.'], ['Life-cycle thinking', 'Count impacts from materials to disposal, not just use.'], ['Water and air quality', 'PM2.5, ozone and water pollutants affect health.']],
        quiz: [
          { q: 'PUE of a data center = total facility power ÷ …', o: ['IT equipment power', 'cooling power', 'solar power', 'number of servers'], a: 0, why: 'PUE 1.0 would mean zero overhead.' },
          { q: 'PM2.5 refers to particles smaller than…', o: ['2.5 mm', '2.5 µm', '25 µm', '2.5 nm'], a: 1, why: 'Fine particles that reach deep into lungs.' },
          { q: 'An LED uses about how much less energy than an incandescent bulb for the same light?', o: ['10%', 'About 75–80% less', 'More energy', 'The same'], a: 1, why: 'LEDs are several times more efficient.' },
        ] },
      { ideas: [['Climate models', 'Physics-based simulations project warming under emission scenarios.'], ['Planetary boundaries', 'Safe limits for climate, biodiversity, nitrogen and more.'], ['Grid decarbonisation', 'Storage, transmission and flexible demand make high-renewable grids work.']],
        quiz: [
          { q: 'Which body produces the main scientific climate assessments?', o: ['IPCC', 'IMF', 'FIFA', 'IEEE'], a: 0, why: 'The Intergovernmental Panel on Climate Change.' },
          { q: 'Batteries on a solar grid mainly help with…', o: ['making more sunlight', 'shifting energy to when it is needed', 'cooling panels', 'raising voltage permanently'], a: 1, why: 'They store midday solar for the evening.' },
          { q: 'Capacity factor of a wind farm is…', o: ['its height', 'actual energy ÷ energy at full power all year', 'blade count', 'its price'], a: 1, why: 'Typical onshore values are roughly 25–45%.' },
        ] },
    ],
    challenge: { q: 'A data center uses 1,300 kW in total, of which 1,000 kW is IT equipment. What is its PUE?', answer: 1.3, tol: 0.001, unit: '', hint: 'Total ÷ IT.', explain: '1,300 / 1,000 = 1.3.' },
    project: { title: 'Energy audit of your home or school', steps: ['List devices with their watts and daily hours.', 'Compute kWh per day and per month.', 'Find the top 3 users and one fix for each.', 'Estimate savings and the CO₂ avoided.'], tool: ['index.html#lab', 'See the 3D green energy campus'] },
    resources: [['IPCC Sixth Assessment Report', 'https://www.ipcc.ch/assessment-report/ar6/', 'The scientific consensus on climate'], ['NASA Climate Change', 'https://science.nasa.gov/climate-change/', 'Data and explainers'], ['Our World in Data: Energy', 'https://ourworldindata.org/energy', 'Open charts and data']],
    papers: [['A safe operating space for humanity', 'J. Rockström et al.', 2009, 'https://doi.org/10.1038/461472a']],
  },
  {
    id: 'electronics', name: 'Electronics', icon: '🔌', color: '#38bdf8',
    why: 'From LEDs to GPUs: how voltage, current and transistors do useful work.',
    levels: [
      { ideas: [['Voltage, current, resistance', 'V pushes, I flows, R resists: V = I·R.'], ['Series and parallel', 'Series resistors add; parallel ones share current.'], ['LEDs need resistors', 'R = (V_supply − V_LED) / I_LED.']],
        quiz: [
          { q: 'Two 100 Ω resistors in series give…', o: ['50 Ω', '100 Ω', '200 Ω', '10 kΩ'], a: 2, why: 'Series adds: 200 Ω.' },
          { q: 'Two 100 Ω resistors in parallel give…', o: ['50 Ω', '100 Ω', '200 Ω', '0 Ω'], a: 0, why: '1/R = 1/100 + 1/100, so R = 50 Ω.' },
          { q: 'Resistor for a 2 V, 20 mA LED on 5 V?', o: ['100 Ω', '150 Ω', '250 Ω', '1 kΩ'], a: 1, why: '(5 − 2) / 0.02 = 150 Ω.' },
        ] },
      { ideas: [['Capacitors and inductors', 'Store energy in electric and magnetic fields; RC time constant τ = R·C.'], ['Diodes and transistors', 'Diodes pass one way; transistors are switches and amplifiers.'], ['Digital logic', 'AND, OR, NOT gates build adders and memory.']],
        quiz: [
          { q: 'τ for 10 kΩ and 100 µF?', o: ['0.1 s', '1 s', '10 s', '1 ms'], a: 1, why: '10,000 × 0.0001 = 1 s.' },
          { q: 'A NAND gate outputs 0 only when…', o: ['both inputs are 0', 'both inputs are 1', 'inputs differ', 'never'], a: 1, why: 'NAND = NOT AND.' },
          { q: 'A MOSFET in a chip mainly acts as a…', o: ['switch', 'battery', 'speaker', 'antenna'], a: 0, why: 'Billions of switching transistors form logic.' },
        ] },
      { ideas: [['Power electronics', 'Converters and inverters change DC/AC efficiently using fast switching.'], ['Signals', 'Sampling must be at least twice the highest frequency (Nyquist).'], ['Chip design', 'Logic is written in HDL, synthesised and placed onto silicon.']],
        quiz: [
          { q: 'To sample audio up to 20 kHz you need at least…', o: ['10 kHz', '20 kHz', '40 kHz', '200 kHz'], a: 2, why: 'Nyquist: 2 × 20 kHz.' },
          { q: 'A solar inverter converts…', o: ['AC to DC', 'DC to AC', 'heat to light', 'light to sound'], a: 1, why: 'Panels make DC; the grid uses AC.' },
          { q: 'Verilog and VHDL are used to…', o: ['style websites', 'describe digital hardware', 'train models', 'edit video'], a: 1, why: 'Hardware description languages.' },
        ] },
    ],
    challenge: { q: 'A 12 V supply drives 3 A through a heater. What power in watts?', answer: 36, tol: 0.01, unit: 'W', hint: 'P = V × I.', explain: '12 × 3 = 36 W.' },
    project: { title: 'Design an LED panel safely', steps: ['Pick an LED and supply voltage.', 'Compute the resistor and its power rating.', 'Check it in the 3D Design Lab LED experiment.', 'Draw the circuit and explain each value.'], tool: ['index.html#designlab', 'Open the 3D Design Lab'] },
    resources: [['All About Circuits textbook', 'https://www.allaboutcircuits.com/textbook/', 'Free electronics textbook'], ['Falstad circuit simulator', 'https://www.falstad.com/circuit/', 'Simulate circuits in the browser'], ['MIT 6.002 Circuits and Electronics', 'https://ocw.mit.edu/courses/6-002-circuits-and-electronics-spring-2007/', 'Full course on OpenCourseWare']],
    papers: [['Cramming More Components Onto Integrated Circuits (reprint)', 'G. E. Moore', 1965, 'https://doi.org/10.1109/JPROC.1998.658762']],
  },
  {
    id: 'engineering', name: 'Engineering', icon: '⚙', color: '#f59e0b',
    why: 'Turning science into safe, reliable things: design, test, iterate.',
    levels: [
      { ideas: [['The design process', 'Define the problem, generate ideas, prototype, test, improve.'], ['Units and estimates', 'Always carry units; a quick estimate catches big mistakes.'], ['Safety factor', 'Design for loads larger than expected.']],
        quiz: [
          { q: 'A beam must hold 2 kN with a safety factor of 3. Design load?', o: ['0.67 kN', '2 kN', '5 kN', '6 kN'], a: 3, why: '2 × 3 = 6 kN.' },
          { q: '1 kWh equals how many joules?', o: ['1,000', '3,600', '3.6 million', '60,000'], a: 2, why: '1,000 W × 3,600 s = 3.6 × 10⁶ J.' },
          { q: 'The first step of the design process is…', o: ['build', 'define the problem', 'sell', 'paint'], a: 1, why: 'A clear problem drives everything else.' },
        ] },
      { ideas: [['Stress and strain', 'Stress = force ÷ area; materials stretch elastically up to a limit.'], ['Efficiency', 'Useful output ÷ input; losses become heat.'], ['Manufacturing', 'Cutting, casting, forging, 3D printing: see the explainers on this site.']],
        quiz: [
          { q: '1,000 N on 10 mm² of steel gives a stress of…', o: ['10 MPa', '100 MPa', '1,000 MPa', '1 MPa'], a: 1, why: '1,000 N / 10×10⁻⁶ m² = 100×10⁶ Pa.' },
          { q: 'A motor takes 500 W and delivers 400 W. Efficiency?', o: ['80%', '125%', '20%', '90%'], a: 0, why: '400 / 500 = 0.8.' },
          { q: 'Which process melts metal into a mould?', o: ['Forging', 'Casting', 'Milling', 'Laser cutting'], a: 1, why: 'Casting pours liquid metal into a mould.' },
        ] },
      { ideas: [['Systems engineering', 'Requirements, interfaces and verification for complex systems.'], ['Reliability', 'MTBF and redundancy (N+1) keep critical systems running.'], ['Solar limits', 'Single-junction silicon cannot exceed about 33% efficiency (Shockley–Queisser).']],
        quiz: [
          { q: 'N+1 redundancy means…', o: ['one spare unit beyond what is needed', 'one unit only', 'double everything', 'no backups'], a: 0, why: 'One failure can be tolerated.' },
          { q: 'The Shockley–Queisser limit for a single junction is about…', o: ['10%', '33%', '60%', '90%'], a: 1, why: 'About 33% under standard sunlight.' },
          { q: 'Verification asks…', o: ['did we build it right?', 'is it pretty?', 'how much did it cost?', 'who built it?'], a: 0, why: 'Validation asks if we built the right thing.' },
        ] },
    ],
    challenge: { q: 'A pump takes 2 kW of electricity at 75% efficiency. How many kW of useful output?', answer: 1.5, tol: 0.001, unit: 'kW', hint: 'Output = input × efficiency.', explain: '2 × 0.75 = 1.5 kW.' },
    project: { title: 'Design a solar-powered phone charger', steps: ['Set requirements: phone battery Wh, charge time.', 'Size the panel and battery with a safety factor.', 'Choose a charge controller and protection.', 'Test the numbers with the solar experiment in Create.'], tool: ['create.html#lab3d', 'Open the solar experiment'] },
    resources: [['MIT OpenCourseWare', 'https://ocw.mit.edu/', 'Free course materials from MIT'], ['NPTEL', 'https://nptel.ac.in/', 'Free engineering courses from IITs and IISc'], ['The Engineering ToolBox', 'https://www.engineeringtoolbox.com/', 'Formulas, tables and material data']],
    papers: [['Detailed Balance Limit of Efficiency of p-n Junction Solar Cells', 'W. Shockley, H. J. Queisser', 1961, 'https://doi.org/10.1063/1.1736034']],
  },
  {
    id: 'languages', name: 'Languages and Communication', icon: '💬', color: '#c084fc',
    why: 'Ideas only spread if you can explain them clearly, in writing and out loud.',
    levels: [
      { ideas: [['Clear sentences', 'One idea per sentence; use the active voice.'], ['Audience', 'Write for the reader you have, not for yourself.'], ['Listening', 'Repeat back what you heard before you answer.']],
        quiz: [
          { q: 'Which sentence is in the active voice?', o: ['The test was passed by the robot.', 'The robot passed the test.', 'The test has been passed.', 'Passing was done.'], a: 1, why: 'The subject does the action.' },
          { q: 'Best first line of an email asking for help?', o: ['A long story about your week', 'Your specific question', 'Nothing', 'Only an emoji'], a: 1, why: 'Lead with what you need.' },
          { q: '"Their", "there" and "they\'re": which means "they are"?', o: ['Their', 'There', 'They\'re', 'Theyre'], a: 2, why: 'The apostrophe marks the missing letter.' },
        ] },
      { ideas: [['Structure', 'Problem → idea → evidence → next step.'], ['Technical writing', 'Define terms, use numbered steps, show units.'], ['Presenting', 'One message per slide; tell them what you will tell them.']],
        quiz: [
          { q: 'A good project summary starts with…', o: ['the problem it solves', 'your font choice', 'a list of tools only', 'a joke'], a: 0, why: 'Readers need to know why it matters.' },
          { q: 'In instructions, numbered steps help because…', o: ['they look nice', 'order matters and people can track progress', 'they are longer', 'they hide detail'], a: 1, why: 'Sequence is clear.' },
          { q: 'Constructive feedback is…', o: ['vague and harsh', 'specific, kind and actionable', 'only praise', 'about the person'], a: 1, why: 'Comment on the work and suggest a fix.' },
        ] },
      { ideas: [['Academic writing', 'Abstract, method, results, discussion; cite sources.'], ['Cross-cultural communication', 'Avoid idioms and slang with a global audience.'], ['Persuasion with evidence', 'Claims need data, not volume.']],
        quiz: [
          { q: 'An abstract should…', o: ['list every reference', 'summarise problem, method, results and conclusion', 'be the longest part', 'contain only opinions'], a: 1, why: 'It lets readers decide quickly.' },
          { q: 'For a global team, best to…', o: ['use local slang', 'use plain words and define jargon', 'write in all capitals', 'avoid writing'], a: 1, why: 'Plain language translates better.' },
          { q: 'Plagiarism is…', o: ['quoting with a citation', 'presenting someone else\'s work as your own', 'paraphrasing with credit', 'peer review'], a: 1, why: 'Always credit sources.' },
        ] },
    ],
    challenge: { q: 'Type the one word that makes this correct: "Please send me ___ project report." (your / you\'re)', answer: ['your'], unit: '', hint: '"You\'re" means "you are".', explain: '"Your" shows ownership: your project report.' },
    project: { title: 'Explain one idea in 3 formats', steps: ['Pick a concept you learned here.', 'Write a 100-word explanation for a 12-year-old.', 'Make a one-slide diagram in the design canvas.', 'Record a 60-second talk and ask a friend for feedback.'], tool: ['tools.html#canvas', 'Open the design canvas'] },
    resources: [['BBC Learning English', 'https://www.bbc.co.uk/learningenglish/', 'Free English lessons'], ['Purdue Online Writing Lab', 'https://owl.purdue.edu/', 'Writing and citation guides'], ['Duolingo', 'https://www.duolingo.com/', 'Free language practice']],
    papers: [['Three models for the description of language', 'N. Chomsky', 1956, 'https://doi.org/10.1109/TIT.1956.1056813']],
  },
];
