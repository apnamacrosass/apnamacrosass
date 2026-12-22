// The 50 robots, what each part does, and the text for building, programming and deploying each robot type.
// [id, name, maker, country, category, builder, options, what it is for, a fact to remember, official site]
export const CATS = [
  { id: 'human', n: 'Humanoid', i: '🧍' }, { id: 'dog', n: 'Robot dogs', i: '🐕' }, { id: 'care', n: 'Medical and service', i: '🏥' },
  { id: 'factory', n: 'Factory arms', i: '🏭' }, { id: 'ware', n: 'Warehouse', i: '📦' }, { id: 'home', n: 'Home and field', i: '🏡' },
  { id: 'space', n: 'Space', i: '🚀' }, { id: 'india', n: 'India', i: '🇮🇳' },
];
const R = [
  ['atlas', 'Atlas (electric)', 'Boston Dynamics', 'USA', 'human', 'humanoid', { color: 0xdbe4ee, accent: 0x2563eb, head: 'ring', hands: 'grip', bulk: 1.12 }, 'Moving parts and doing heavy work in factories', 'The older hydraulic Atlas was retired in 2024 and replaced by this all-electric design.', 'https://bostondynamics.com'],
  ['optimus', 'Optimus', 'Tesla', 'USA', 'human', 'humanoid', { color: 0xf1f5f9, accent: 0x111827 }, 'General factory work, being developed and tested by Tesla', 'It is designed to reuse camera-based AI ideas from Tesla cars.', 'https://www.tesla.com/AI'],
  ['figure02', 'Figure 02', 'Figure AI', 'USA', 'human', 'humanoid', { color: 0x4b5563, accent: 0x94a3b8 }, 'Loading parts and handling packages', 'It was tested on a BMW car production line in the USA.', 'https://www.figure.ai'],
  ['digit', 'Digit', 'Agility Robotics', 'USA', 'human', 'humanoid', { color: 0x0f766e, accent: 0xe2e8f0, head: 'flat', hands: 'paddle', back: true }, 'Carrying plastic totes in warehouses', 'Its knees bend backwards, a bit like a bird, so it can get close to shelves.', 'https://www.agilityrobotics.com'],
  ['g1', 'G1', 'Unitree', 'China', 'human', 'humanoid', { color: 0xcbd5e1, accent: 0x1f2937, scale: 0.75, bulk: 0.9, lidar: true }, 'Research, teaching and AI training', 'It is small and light for a humanoid, so many university labs can use one.', 'https://www.unitree.com'],
  ['h1', 'H1', 'Unitree', 'China', 'human', 'humanoid', { color: 0x1f2937, accent: 0x94a3b8, head: 'ring', bulk: 0.95, lidar: true }, 'Research on fast walking and running', 'It is a full-size humanoid that uses electric motors in every joint.', 'https://www.unitree.com'],
  ['apollo', 'Apollo', 'Apptronik', 'USA', 'human', 'humanoid', { color: 0xf8fafc, accent: 0x0ea5e9, head: 'round', bulk: 1.08 }, 'Factory and warehouse work next to people', 'Its battery packs can be swapped, so work does not wait for charging.', 'https://apptronik.com'],
  ['neo', 'NEO', '1X', 'Norway / USA', 'human', 'humanoid', { color: 0xd6cfc4, accent: 0xa8a29e, head: 'round', bulk: 0.95 }, 'Helping with simple jobs at home', 'It wears a soft knitted cover, so it is gentler to touch.', 'https://www.1x.tech'],
  ['asimo', 'ASIMO', 'Honda', 'Japan', 'human', 'humanoid', { color: 0xffffff, accent: 0xe5e7eb, scale: 0.8, bulk: 1.1 }, 'Research and public shows of walking robots', 'First shown in 2000. Honda has since retired it, but it taught the world a lot about balance.', 'https://global.honda'],
  ['nao', 'NAO', 'Aldebaran', 'France', 'human', 'humanoid', { color: 0xf8fafc, accent: 0xf97316, head: 'round', scale: 0.42, bulk: 1.15 }, 'Teaching programming in schools and universities', 'It is only about 58 cm tall and has been used in RoboCup football.', ''],
  ['pepper', 'Pepper', 'SoftBank / Aldebaran', 'Japan / France', 'care', 'service', { color: 0xffffff, accent: 0x94a3b8 }, 'Greeting people in shops and offices', 'It moves on wheels, not legs, which saves energy and is easier to balance.', ''],
  ['ameca', 'Ameca', 'Engineered Arts', 'UK', 'care', 'half', { color: 0x9ca3af, accent: 0x6b7280, head: 'face', face: true }, 'Talking with people at events and in research', 'Its face has many tiny motors, which is why its expressions look so real.', 'https://engineeredarts.com'],
  ['sophia', 'Sophia', 'Hanson Robotics', 'Hong Kong', 'care', 'half', { color: 0xe5e7eb, accent: 0x9ca3af, head: 'face', face: true }, 'Interviews, events and research on how people react to robots', 'In 2017 Saudi Arabia announced that it had given Sophia citizenship.', 'https://www.hansonrobotics.com'],
  ['davinci', 'da Vinci Xi', 'Intuitive', 'USA', 'care', 'surgical', { color: 0xe8edf3, accent: 0x0ea5e9, arms: 4 }, 'Helping surgeons operate through very small cuts', 'It does not operate on its own. A surgeon controls every movement from a console.', 'https://www.intuitive.com'],
  ['mako', 'Mako', 'Stryker', 'USA', 'care', 'surgical', { color: 0xf8fafc, accent: 0xf59e0b, arms: 1 }, 'Helping surgeons with knee and hip replacement', 'The arm resists if the surgeon moves outside the planned area.', 'https://www.stryker.com'],
  ['moxi', 'Moxi', 'Diligent Robotics', 'USA', 'care', 'service', { color: 0xf8fafc, accent: 0x14b8a6, hands: 'grip', head: 'round' }, 'Carrying medicines and samples inside hospitals', 'It does the walking jobs, so nurses get more time with patients.', 'https://www.diligentrobots.com'],
  ['servi', 'Servi', 'Bear Robotics', 'USA', 'care', 'amr', { shape: 'tall', color: 0x1f2937, accent: 0x94a3b8 }, 'Carrying food and dishes in restaurants', 'Its trays sense weight, so it knows when a plate has been taken.', 'https://www.bearrobotics.ai'],
  ['spot', 'Spot', 'Boston Dynamics', 'USA', 'dog', 'quad', { color: 0xfacc15, accent: 0x111827, arm: true, lidar: false }, 'Inspecting plants, construction sites and dangerous places', 'It can climb stairs, and an arm can be added to open doors.', 'https://bostondynamics.com'],
  ['go2', 'Go2', 'Unitree', 'China', 'dog', 'quad', { color: 0xd1d5db, accent: 0x374151, dome: true }, 'Learning AI, patrolling and fun', 'A small laser sensor under its chin scans the ground around it.', 'https://www.unitree.com'],
  ['anymal', 'ANYmal', 'ANYbotics', 'Switzerland', 'dog', 'quad', { color: 0xb91c1c, accent: 0x111827 }, 'Inspecting oil, gas, chemical and mining sites', 'It reads gauges and listens for faults, then returns to its charging dock.', 'https://www.anybotics.com'],
  ['dr02', 'DR02', 'DEEP Robotics', 'China', 'human', 'humanoid', { color: 0x334155, accent: 0xf97316, bulk: 1.08 }, 'Outdoor industrial patrol in rain, dust and bad weather', 'It is a humanoid, not a robot dog. The maker rates it IP66 and says it works from -20 °C to 55 °C.', 'https://www.deeprobotics.cn/en'],
  ['valkyrie', 'Valkyrie (R5)', 'NASA', 'USA', 'space', 'humanoid', { color: 0xf8fafc, accent: 0x1d4ed8, bulk: 1.2, head: 'ring' }, 'Research on robots that prepare places for astronauts', 'NASA first built it for the DARPA Robotics Challenge in 2013.', 'https://www.nasa.gov'],
  ['ur5e', 'UR5e', 'Universal Robots', 'Denmark', 'factory', 'arm', { color: 0xcbd5e1, accent: 0x38bdf8, fat: 0.75, mount: 'bench' }, 'Light assembly, packing and machine loading next to people', 'It is a cobot: it feels a push and stops. Its rated load is 5 kg.', 'https://www.universal-robots.com'],
  ['m2000', 'M-2000iA', 'FANUC', 'Japan', 'factory', 'arm', { color: 0xfacc15, accent: 0x111827, fat: 1.7, reach: 1.25 }, 'Lifting whole car bodies and heavy castings', 'The largest version can lift 2.3 tonnes. FANUC calls it the strongest six-axis robot on the market.', 'https://www.fanuc.com'],
  ['yumi', 'YuMi', 'ABB', 'Switzerland / Sweden', 'factory', 'arm', { color: 0xe5e7eb, accent: 0xef4444, fat: 0.6, mount: 'bench', dual: true, reach: 0.8 }, 'Assembling small electronic parts', 'It has two arms with soft padding, so it can share a table with people.', 'https://www.abb.com'],
  ['iiwa', 'LBR iiwa', 'KUKA', 'Germany', 'factory', 'arm', { color: 0xd1d5db, accent: 0xf97316, fat: 0.85 }, 'Careful assembly where the robot must feel force', 'It has a force sensor in each joint. The real robot has seven joints. This model shows six.', 'https://www.kuka.com'],
  ['franka', 'Franka Research 3', 'Franka Robotics', 'Germany', 'factory', 'arm', { color: 0xf8fafc, accent: 0x111827, fat: 0.7, mount: 'bench' }, 'Robot learning and AI research', 'It is very common in AI labs. The real robot has seven joints. This model shows six.', 'https://franka.de'],
  ['quantec', 'KR QUANTEC', 'KUKA', 'Germany', 'factory', 'arm', { color: 0xf97316, accent: 0x111827, fat: 1.4, reach: 1.15, tool: 'weld' }, 'Heavy welding, handling and assembly in car factories', 'One car body line can use hundreds of welding robots.', 'https://www.kuka.com'],
  ['unimate', 'Unimate', 'Unimation', 'USA', 'factory', 'unimate', { color: 0xd8dee6, accent: 0x7f1d1d }, 'The first industrial robot: moving hot metal parts at General Motors in 1961', 'Its first job was unloading hot die castings. Spot welding came later. It stored its moves on a magnetic drum.', 'https://www.thehenryford.org'],
  ['stretch', 'Stretch', 'Boston Dynamics', 'USA', 'ware', 'arm', { color: 0xfacc15, accent: 0x111827, mount: 'mobile', tool: 'suction', fat: 1.1 }, 'Unloading boxes from trucks', 'It holds boxes with suction cups, not fingers.', 'https://bostondynamics.com'],
  ['proteus', 'Proteus', 'Amazon', 'USA', 'ware', 'amr', { shape: 'flat', color: 0x22c55e, accent: 0x111827 }, 'Moving heavy carts through warehouses', 'It is made to move safely around people, without a fence.', 'https://www.aboutamazon.com'],
  ['locus', 'Locus Origin', 'Locus Robotics', 'USA', 'ware', 'amr', { shape: 'tall', color: 0x1d4ed8, accent: 0xe2e8f0, trays: [0.35] }, 'Bringing orders to the people who pick products', 'It shows a picture of the item on its screen, so picking is faster.', 'https://locusrobotics.com'],
  ['skypod', 'Skypod', 'Exotec', 'France', 'ware', 'storage', { mode: 'climb', color: 0xf8fafc, accent: 0xef4444 }, 'Climbing tall racks to bring back bins', 'It drives on the floor and also climbs the rack by itself.', 'https://www.exotec.com'],
  ['autostore', 'AutoStore R5', 'AutoStore', 'Norway', 'ware', 'storage', { mode: 'grid', color: 0xdc2626, accent: 0x111827 }, 'Storing and sorting bins in a dense grid', 'Bins are stacked under the robot. It lifts out the top ones to reach a bin below.', 'https://www.autostoresystem.com'],
  ['roomba', 'Roomba', 'iRobot', 'USA', 'home', 'amr', { shape: 'disc', color: 0x1f2937, accent: 0x9ca3af, brush: true, lidar: false }, 'Vacuuming floors at home', 'The first Roomba was sold in 2002.', 'https://www.irobot.com'],
  ['automower', 'Automower', 'Husqvarna', 'Sweden', 'home', 'amr', { shape: 'disc', color: 0x4b5563, accent: 0xf97316, blade: true, lidar: false, scale: 1.4 }, 'Cutting grass a little every day', 'When its battery is low it drives back to its charger.', 'https://www.husqvarna.com'],
  ['starship', 'Starship delivery robot', 'Starship Technologies', 'Estonia / USA', 'home', 'amr', { shape: 'box', color: 0xf8fafc, accent: 0x111827 }, 'Delivering food and small parcels on footpaths', 'Its six wheels help it climb kerbs.', 'https://www.starship.xyz'],
  ['agras', 'Agras farm drone', 'DJI', 'China', 'home', 'drone', { color: 0xe5e7eb, accent: 0x2563eb }, 'Spraying and spreading on farm fields', 'The tank is the heaviest part, so it hangs in the middle for balance.', 'https://www.dji.com'],
  ['packbot', 'PackBot', 'iRobot / Teledyne FLIR', 'USA', 'home', 'tracked', { color: 0x57534e, accent: 0x111827 }, 'Checking dangerous places from a safe distance', 'PackBots were sent into the Fukushima nuclear plant in 2011.', 'https://www.flir.com'],
  ['turtlebot', 'TurtleBot 4', 'Clearpath Robotics', 'Canada', 'home', 'amr', { shape: 'disc', color: 0x111827, accent: 0x22c55e }, 'Learning robot programming with ROS 2', 'It is one of the best-known robots for learning ROS.', 'https://www.turtlebot.com'],
  ['perseverance', 'Perseverance', 'NASA', 'USA', 'space', 'rover', { power: 'rtg', ground: 'mars' }, 'Looking for signs of ancient life on Mars and collecting samples', 'It landed in February 2021 and carried the Ingenuity helicopter.', 'https://science.nasa.gov/mission/mars-2020-perseverance'],
  ['curiosity', 'Curiosity', 'NASA', 'USA', 'space', 'rover', { power: 'rtg', ground: 'mars', color: 0xe5e7eb }, 'Studying the climate and rocks of Mars', 'It landed in 2012. Heat from its nuclear power unit also helps keep it warm.', 'https://science.nasa.gov/mission/msl-curiosity'],
  ['robonaut', 'Robonaut 2', 'NASA and General Motors', 'USA', 'space', 'half', { color: 0xf8fafc, accent: 0xd4a437, low: true, bulk: 1.12 }, 'Testing work beside astronauts on the Space Station', 'It reached the Space Station in 2011 and came back to Earth in 2018.', 'https://www.nasa.gov'],
  ['canadarm2', 'Canadarm2', 'Canadian Space Agency (built by MDA)', 'Canada', 'space', 'spacearm', {}, 'Catching spacecraft and moving heavy equipment outside the Space Station', 'Both ends can hold on, so it moves along the station like a caterpillar.', 'https://www.asc-csa.gc.ca'],
  ['pragyan', 'Pragyan rover', 'ISRO', 'India', 'space', 'rover', { power: 'solar', small: true, ground: 'moon', color: 0xd4a437 }, 'Studying the chemistry of Moon soil on Chandrayaan-3', 'It landed near the south pole of the Moon in August 2023 and confirmed sulphur there.', 'https://www.isro.gov.in'],
  ['taara', 'TAARA', 'General Autonomy', 'India', 'india', 'humanoid', { color: 0x4d5d3a, accent: 0x1f2937, bulk: 1.02, scale: 0.84 }, 'A general-purpose humanoid shown for work in dangerous places', 'Shown in New Delhi in December 2026. Reports give 1.43 m, 60 kg and 23 joints. No Army order has been announced.', ''],
  ['daksh', 'Daksh', 'DRDO', 'India', 'india', 'tracked', { color: 0x4d5d3a, accent: 0x111827, big: true, wheels: true }, 'Finding and handling suspected explosives from a safe distance', 'It is remote controlled from up to about 500 m and can climb stairs. It drives on solid rubber wheels made to survive a blast.', 'https://www.drdo.gov.in'],
  ['vyommitra', 'Vyommitra', 'ISRO', 'India', 'india', 'half', { color: 0xf8fafc, accent: 0xf97316, head: 'face', face: true, hair: true, low: true }, 'Testing the Gaganyaan capsule before people fly in it', 'It is a half-humanoid with no legs. As of December 2026 it has not flown yet.', 'https://www.isro.gov.in'],
  ['svan', 'Svan M2', 'xTerra Robotics', 'India', 'india', 'quad', { color: 0x1e3a8a, accent: 0xf97316 }, 'Research, industrial inspection and patrol', 'Made by a startup from IIT Kanpur. It weighs about 12 kg and carries about 5 kg.', ''],
  ['ira', 'IRA 2.0', 'HDFC Bank with Invento and Senseforth', 'India', 'india', 'service', { color: 0xf8fafc, accent: 0x1d4ed8 }, 'Greeting bank customers and answering questions', 'It started work at the Koramangala branch in Bengaluru in 2018.', 'https://www.hdfcbank.com'],
];
export const ROBOTS = R.map(([id, n, maker, country, cat, kind, opts, use, fact, url], i) => ({ num: i + 1, id, n, maker, country, cat, kind, opts, use, fact, url }));

// part id: [name, what it does, how to connect it]
export const PARTS = {
  frame: ['Frame', 'The skeleton. It carries every load and gives each part a fixed place.', 'Bolt it first. Leave open channels so wires can pass inside it.'],
  chassis: ['Chassis', 'The base plate that carries the wheels, battery and electronics.', 'Fix heavy parts low and in the middle, so the robot does not tip.'],
  stand: ['Base', 'Holds the robot steady on the floor or table.', 'Bolt it down before you switch on any motor.'],
  leg: ['Lower leg', 'A light tube. Less weight at the foot means faster steps.', 'The knee motor sits at the top, and the wires run inside the tube.'],
  mast: ['Mast', 'Lifts the cameras high for a better view.', 'Camera wires run down inside it.'],
  rocker: ['Rocker suspension', 'Linked bars that keep all six wheels on the ground over rocks.', 'It needs no motor or springs. Wheel wires are tied along the bars.'],
  caster: ['Caster', 'A small free wheel for balance.', 'It has no wire.'],
  tray: ['Tray', 'Holds the load.', 'Some robots add a weight sensor under it.'],
  bin: ['Storage bin', 'Holds the dust, food or parcel.', 'A small switch can tell the computer if it is closed.'],
  tank: ['Tank', 'Holds the liquid to spray.', 'The pump hose connects at the bottom.'],
  fixture: ['Power fixture', 'The fixed point on the station. It gives the arm power, data and a strong hold.', 'The arm end locks here and its connectors plug in.'],
  hip: ['Hip motor', 'Swings the whole leg. It needs high torque.', 'Red power wire from the power board, blue data wire from the motor controller.'],
  thigh: ['Thigh motor', 'Moves the leg forward and back.', 'The data wire comes from the hip motor.'],
  knee: ['Knee motor', 'Bends the leg and pushes the body up.', 'The data wire comes from the motor above it, one after another.'],
  ankle: ['Ankle motor', 'Tilts the foot to keep balance.', 'It is the last motor on the leg data line.'],
  waist: ['Waist motor', 'Turns the upper body.', 'The data wire comes from the motor controller.'],
  neck: ['Neck motor', 'Turns the head and its cameras.', 'The data wire comes from the motor controller. Leave a loop so it can turn.'],
  shoulder: ['Shoulder motor', 'Lifts the arm. It is the strongest motor in the arm.', 'Power from the power board, data from the motor controller.'],
  elbow: ['Elbow motor', 'Bends the arm.', 'The data wire comes from the shoulder motor.'],
  wrist: ['Wrist motor', 'Turns the hand or tool.', 'The data wire comes from the elbow motor.'],
  hand: ['Hand', 'Holds objects. Small motors pull each finger.', 'The data wire comes from the wrist.'],
  gripper: ['Gripper or tool', 'The part that does the job: hold, suck or weld.', 'Its wire runs through the last joint.'],
  j1: ['Joint 1 (base)', 'Turns the whole arm left and right.', 'Power and data come from the control cabinet.'],
  j2: ['Joint 2 (shoulder)', 'Moves the arm forward and back. It carries the most weight.', 'Wired from joint 1.'],
  j3: ['Joint 3 (elbow)', 'Moves the forearm up and down.', 'Wired from joint 2.'],
  j4: ['Joint 4', 'Rolls the forearm.', 'Wired from joint 3.'], j5: ['Joint 5', 'Bends the wrist.', 'Wired from joint 4.'], j6: ['Joint 6', 'Spins the tool.', 'Wired from joint 5. The tool plugs in here.'],
  wheel: ['Wheel', 'Grips the floor and moves the robot.', 'It fits on the motor shaft. It has no wire.'],
  wheelmotor: ['Wheel motor', 'Turns a wheel. Different left and right speeds make the robot turn.', 'Power from the power board, data from the motor controller.'],
  steer: ['Steering motor', 'Points the corner wheels, so the rover can turn on the spot.', 'Data from the motor controller.'],
  track: ['Track', 'A rubber belt that spreads the weight, so it crosses stairs and rubble.', 'It is driven by the track motor. It has no wire.'],
  trackmotor: ['Track motor', 'Drives one track. Left and right motors steer the robot.', 'Power from the power board, data from the motor controller.'],
  flipper: ['Flipper', 'Pushes down to climb stairs or stand up again.', 'Data from the motor controller.'],
  toolmotor: ['Tool motor', 'Runs the brush, blade, lift or pump.', 'Data from the motor controller.'],
  lift: ['Lift plate', 'Rises to pick up a cart or shelf.', 'Data from the motor controller.'],
  hoist: ['Bin hoist', 'Goes down on belts, grabs a bin and pulls it up.', 'It is pulled by the tool motor above.'],
  climber: ['Climbing gears', 'Hold the teeth on the rack and lift the robot.', 'Turned by the tool motor.'],
  brush: ['Brush', 'Sweeps dirt into the bin.', 'Turned by the tool motor.'], blade: ['Blade disc', 'Small sharp blades that cut the grass.', 'Turned by the tool motor. It must stop when the robot is lifted.'],
  rotor: ['Propeller motor', 'Spins a propeller very fast to make lift.', 'Three power wires come from its speed controller.'],
  propeller: ['Propeller', 'Pushes air down. Neighbours spin in opposite directions.', 'Fit it last, after every motor test is finished.'],
  drill: ['Drill and tool head', 'Takes samples from rock.', 'The data wire comes from the elbow.'],
  tool: ['Instrument', 'A thin tool that enters through a small cut.', 'It clips on the arm and moves with thin cables.'],
  endeff: ['Latching end', 'Grabs a fixture and locks. The arm has one at each end.', 'Power and data pass through it.'],
  actuator: ['Hydraulic actuator', 'Moves one joint with oil pressure.', 'Oil comes from the servo valves.'],
  battery: ['Battery', 'Stores the energy. It is usually a lithium pack with its own protection circuit.', 'Plug it in last. The red wire goes through the emergency stop first.'],
  mains: ['Mains supply', 'Changes wall power into the voltage the robot uses.', 'Only a trained electrician should wire this side.'],
  rtg: ['Nuclear power unit (RTG)', 'Turns heat from plutonium into electricity, day and night.', 'It charges the battery all the time.'],
  solar: ['Solar panel', 'Turns sunlight into electricity.', 'It charges the battery through a charge controller.'],
  pump: ['Hydraulic pump', 'Pushes oil at high pressure.', 'Mains power runs it, through the emergency stop.'],
  estop: ['Emergency stop', 'One press cuts motor power.', 'It sits between the battery and the power board, so nothing moves without it.'],
  pdb: ['Power board', 'Shares battery power and gives each part the right voltage, with a fuse on each line.', 'The input comes from the emergency stop. Outputs go to the computer and the motors.'],
  computer: ['Main computer', 'The brain. It reads the sensors, plans, and sends commands.', 'Power from the power board. Sensors plug in here.'],
  drive: ['Motor controller', 'Turns “move 30 degrees” into exact motor current, many times a second.', 'It gets commands from the computer and sends them to the motors.'],
  esc: ['Speed controller', 'Controls one propeller motor.', 'Power from the power board, signal from the flight computer.'],
  cabinet: ['Control cabinet', 'A closed metal box for the power supply, computer and motor controllers.', 'It is earthed, and the door stays locked.'],
  console: ['Surgeon console', 'The surgeon sits here, sees in 3D and moves the tools.', 'Its data cable goes to the main computer.'],
  drum: ['Magnetic drum memory', 'Stored the list of moves in 1961, before microchips.', 'It sends each step to the servo valves.'],
  valves: ['Servo valves', 'Open and close to send oil to each joint.', 'Oil from the pump, signals from the drum.'],
  camera: ['Camera', 'Sees objects, people and depth.', 'A USB or Ethernet wire goes to the main computer.'],
  lidar: ['LiDAR', 'A laser that measures distance all around, to make a map.', 'An Ethernet wire goes to the main computer.'],
  imu: ['Balance sensor (IMU)', 'Feels tilt and turning, like your inner ear.', 'Mount it near the middle. A short signal wire goes to the computer.'],
  foot: ['Foot and contact sensor', 'Feels when the foot touches the ground.', 'A thin signal wire runs up the leg to the computer.'],
  bumper: ['Bumper sensor', 'Feels a touch and stops the robot.', 'A simple switch wired to the computer.'],
  screen: ['Touch screen', 'Shows information and takes input from people.', 'A display wire goes to the main computer.'],
  force: ['Force sensor', 'Feels how hard the robot is pushing.', 'A signal wire runs back to the controller.'],
  encoder: ['Position sensor', 'Tells how far a joint has moved.', 'A signal wire goes back to the memory unit.'],
  trackpos: ['Position sensor', 'Counts the grid or floor marks, so the robot knows where it is.', 'A signal wire goes to the computer.'],
  antenna: ['Antenna', 'Sends video and receives commands by radio.', 'A shielded cable goes to the computer. Keep it away from motors.'],
  gps: ['GPS', 'Finds the position outdoors.', 'Mount it on top, away from power wires.'],
  science: ['Science instrument', 'Studies soil and rock.', 'A signal wire goes to the computer.'],
  cover: ['Outer cover', 'Keeps out dust and water, and keeps fingers away from moving parts.', 'Fit it last, after every wire is tested.'],
};

const G = {
  legged: ['humanoid', 'quad'], hand: ['half'], wheel: ['service', 'amr', 'storage', 'tracked', 'rover'], arm: ['arm', 'spacearm', 'surgical'], old: ['unimate'], fly: ['drone'],
};
export const group = kind => Object.keys(G).find(g => G[g].includes(kind));

// Build stages. t: title, d: text (per group where it differs), tool, check
export const STAGES = [
  { t: 'Build the frame', tool: 'Allen keys, thread lock, ruler', d: { _: 'Join the frame first. Make sure it is straight, because every other part is measured from it.', arm: 'Fix the base and join the arm links. Check that the base is level.', fly: 'Join the four arms to the centre plate. All arms must have equal length.', old: 'Set the heavy steel base and the arm housing.' }, check: 'Push it gently. Nothing should bend or shake.' },
  { t: 'Fit the motors and joints', tool: 'Torque wrench, bearings, grease', d: { _: 'Fit a motor with its gearbox at each joint. Turn every joint by hand and feel that it moves smoothly.', wheel: 'Fit the drive motors first, then the wheels or tracks.', fly: 'Fit one motor at each arm end. Leave the propellers off for now.', old: 'Fit the hydraulic actuators. They use oil pressure, not electric motors.' }, check: 'Turn each joint by hand. It must not rub or click.' },
  { t: 'Add the power system', tool: 'Multimeter, crimp tool, fuses', d: { _: 'Fit the battery, emergency stop and power board. Put them low and in the middle. Do not connect the battery yet.', arm: 'Fit the power supply, emergency stop and power board. The mains side must be done by a trained person.', old: 'Fit the mains supply, the emergency stop and the hydraulic pump.' }, check: 'With the power off, use a multimeter to check that red and black are not touching.' },
  { t: 'Add the brain', tool: 'Screwdriver, antistatic strap', d: { _: 'Fit the main computer and the motor controllers. Leave space around them, because they get hot.', old: 'Fit the magnetic drum and the servo valves. This was the “computer” in 1961.', fly: 'Fit the flight computer flat and in the middle, with one speed controller for each motor.' }, check: 'No metal part should touch the back of a circuit board.' },
  { t: 'Add the sensors', tool: 'Small screwdriver, soft cloth', d: { _: 'Fit the cameras and other sensors. Write down exactly where each one is, because the software needs those numbers.', old: 'Fit the position sensors on each joint. Unimate had no camera, so it could not see.' }, check: 'Nothing should block the view of a camera or laser.' },
  { t: 'Connect the wires', tool: 'Wire stripper, crimp tool, labels, cable ties', d: { _: 'Connect one wire at a time: power first, then motor data, then sensors. Put a label on both ends. Leave a small loop at each moving joint.', old: 'Connect the oil lines and the signal wires. Check each oil joint for leaks.' }, check: 'Move every joint fully by hand. No wire should pull tight or get pinched.' },
  { t: 'Test it, then close the covers', tool: 'Bench power supply, stand', d: { _: 'Lift the robot so it cannot run away. Switch on, test one motor at a time, press the emergency stop, and only then fit the covers.', fly: 'Test every motor without propellers. Fit the covers, and fit the propellers last of all.' }, check: 'The emergency stop must cut motor power every single time.' },
];

export const DEPLOY = [
  ['Test in simulation', 'Run the program on a computer model first. A crash there costs nothing.'],
  ['Test on a stand', 'Lift the robot or tie it, then test every joint at low speed.'],
  ['Check the emergency stop', 'Press it while the robot is moving slowly. Motor power must cut every time.'],
  ['Prepare the place', 'Make a map or mark the work area. Remove loose cables and wet spots.'],
  ['Make a safety plan', 'Decide where people may stand, who holds the stop button, and which rules apply in your country.'],
  ['Do a slow first run', 'Run at low speed with a person watching. Write down everything that goes wrong.'],
  ['Watch and maintain', 'Save logs, check the battery and screws, and update the software after testing.'],
];

export const PROGRAMS = {
  move: { sample: 'forward 1.5\nturn 90\nforward 1\nwait 1\nturn 90\nforward 1.5', help: 'forward or back (metres) · turn (degrees, minus for the other way) · wait (seconds)' },
  fly: { sample: 'forward 1.5\nturn 90\nforward 1\nwait 2\nturn 180\nforward 1', help: 'forward or back (metres) · turn (degrees) · wait (seconds). It takes off first and lands at the end.' },
  arm: { sample: 'base 50\nshoulder 35\nelbow 75\ngrip\nwait 1\nshoulder 5\nbase -50\nshoulder 35\nrelease\nhome', help: 'base, shoulder, elbow, wrist (degrees) · grip · release · wait (seconds) · home' },
  still: { sample: 'move 4\nwait 1\nmove 3', help: 'move (seconds): runs its work motion · wait (seconds)' },
};
export const ROS = {
  move: `# ROS 2 (Python): drive forward for 2 seconds, then stop
import time
import rclpy
from geometry_msgs.msg import Twist

rclpy.init()
node = rclpy.create_node('my_first_drive')
pub = node.create_publisher(Twist, '/cmd_vel', 10)
time.sleep(1.0)            # wait until the robot is connected

go = Twist()
go.linear.x = 0.2          # metres per second, keep it slow
end = time.time() + 2.0
while time.time() < end:
    pub.publish(go)
    time.sleep(0.1)

pub.publish(Twist())       # all zeros means stop
time.sleep(0.2)
rclpy.shutdown()`,
  arm: `# ROS 2 (Python): send one position to a joint controller
import time
import rclpy
from builtin_interfaces.msg import Duration
from trajectory_msgs.msg import JointTrajectory, JointTrajectoryPoint

rclpy.init()
node = rclpy.create_node('my_first_arm_move')
# The topic and joint names depend on your robot. Check them first.
pub = node.create_publisher(
    JointTrajectory, '/joint_trajectory_controller/joint_trajectory', 10)
time.sleep(1.0)

msg = JointTrajectory()
msg.joint_names = ['joint1', 'joint2', 'joint3', 'joint4', 'joint5', 'joint6']
point = JointTrajectoryPoint()
point.positions = [0.0, -0.8, 1.2, 0.0, 0.6, 0.0]   # radians
point.time_from_start = Duration(sec=4)              # slow and safe
msg.points = [point]
pub.publish(msg)
time.sleep(0.5)
rclpy.shutdown()`,
};
